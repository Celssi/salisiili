import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  setDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
  serverTimestamp,
  limit,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { db } from './firebase';
import { User, Workout, UserExerciseStats, WorkoutProgram } from '@/types';
import {
  computeExerciseStatsFromWorkouts,
  exercisesWithCompletedSets,
  optimalWeightInWorkout,
  revertedTemplateWeight,
} from './derivedWorkoutData';

// Collections
const COLLECTIONS = {
  USERS: 'users',
  WORKOUTS: 'workouts',
  EXERCISE_STATS: 'exercise_stats',
  EXERCISES: 'exercises',
  WORKOUT_PROGRAMS: 'workout_programs',
} as const;

/** Builds a Workout from a Firestore doc; optionally fills missing timestamps. */
const workoutFromDoc = (
  id: string,
  data: DocumentData,
  fillMissingTimestamps: boolean
): Workout => {
  if (fillMissingTimestamps) {
    return {
      id,
      ...data,
      date: data.date || Timestamp.now(),
      createdAt: data.createdAt || Timestamp.now(),
      updatedAt: data.updatedAt || Timestamp.now(),
    } as Workout;
  }
  return { id, ...data } as Workout;
};

/** Builds a WorkoutProgram; missing createdAt/updatedAt become Timestamp.now(). */
const programFromDoc = (id: string, data: DocumentData): WorkoutProgram =>
  ({
    id,
    ...data,
    createdAt: data.createdAt || Timestamp.now(),
    updatedAt: data.updatedAt || Timestamp.now(),
  }) as WorkoutProgram;

// User operations
export const createUser = async (userData: Omit<User, 'id' | 'createdAt'>) => {
  const userRef = doc(db, COLLECTIONS.USERS, userData.email);

  // Check if user already exists to avoid overwriting
  const existingUser = await getDoc(userRef);

  if (existingUser.exists()) {
    return userRef.id;
  }

  await setDoc(
    userRef,
    {
      ...userData,
      weeklyGymFrequency: userData.weeklyGymFrequency || 3,
      defaultSets: userData.defaultSets || 3,
      defaultReps: userData.defaultReps || 10,
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
  return userRef.id;
};

export const getUser = async (email: string): Promise<User | null> => {
  const userRef = doc(db, COLLECTIONS.USERS, email);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    return { id: userSnap.id, ...userSnap.data() } as User;
  }
  return null;
};

export const updateUserProfile = async (
  userEmail: string,
  updates: Partial<
    Pick<User, 'weeklyGymFrequency' | 'defaultSets' | 'defaultReps'>
  >
) => {
  const userRef = doc(db, COLLECTIONS.USERS, userEmail);
  try {
    // Use setDoc with merge to ensure the document exists and gets updated
    await setDoc(userRef, updates, { merge: true });
  } catch (error) {
    console.error('updateUserProfile error:', error);
    throw error;
  }
};

/** Saves the weeks marked as a break (sick or on holiday). */
export const savePausedWeeks = async (userEmail: string, weeks: string[]) => {
  await setDoc(
    doc(db, COLLECTIONS.USERS, userEmail),
    { pausedWeeks: weeks },
    { merge: true }
  );
};

export const updateUserAIData = async (
  userEmail: string,
  updates: Partial<
    Pick<
      User,
      | 'lastAICheckIn'
      | 'fitnessLevel'
      | 'primaryGoals'
      | 'equipmentAccess'
      | 'injuries'
      | 'currentWeight'
      | 'targetWeight'
    >
  >
) => {
  const userRef = doc(db, COLLECTIONS.USERS, userEmail);
  try {
    // Use setDoc with merge to ensure the document exists and gets updated
    await setDoc(userRef, updates, { merge: true });
  } catch (error) {
    console.error('updateUserAIData error:', error);
    throw error;
  }
};

// Workout operations
export const createWorkout = async (
  workoutData: Omit<Workout, 'id' | 'createdAt' | 'updatedAt'>
) => {
  const workoutsRef = collection(db, COLLECTIONS.WORKOUTS);
  const docRef = await addDoc(workoutsRef, {
    ...workoutData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const updateWorkout = async (
  workoutId: string,
  updates: Partial<Omit<Workout, 'id' | 'createdAt' | 'userId'>>
) => {
  const workoutRef = doc(db, COLLECTIONS.WORKOUTS, workoutId);
  await updateDoc(workoutRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
};

/**
 * Deletes a workout and rebuilds what was derived from it: the exercise_stats
 * of its exercises and, if it was the latest workout that set them, the
 * target weights in the active program ("mallit"). Derived updates are
 * best-effort; the delete itself never fails because of them.
 */
export const deleteWorkout = async (workoutId: string) => {
  const workoutRef = doc(db, COLLECTIONS.WORKOUTS, workoutId);
  const deleted = await getWorkout(workoutId).catch(() => null);
  await deleteDoc(workoutRef);
  if (!deleted) return;
  try {
    await recomputeDerivedDataAfterDelete(deleted);
  } catch (error) {
    console.error('Error recomputing stats after workout delete:', error);
  }
};

export const getUserWorkoutsOnce = async (
  userId: string
): Promise<Workout[]> => {
  const q = query(
    collection(db, COLLECTIONS.WORKOUTS),
    where('userId', '==', userId),
    orderBy('date', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => workoutFromDoc(d.id, d.data(), false));
};

/** Overwrite (or remove) one exercise_stats doc from the given history. */
const writeRecomputedExerciseStats = async (
  userId: string,
  exerciseId: string,
  history: Workout[]
) => {
  const statsRef = doc(
    db,
    COLLECTIONS.EXERCISE_STATS,
    `${userId}_${exerciseId}`
  );
  const snap = await getDoc(statsRef);
  if (!snap.exists()) return;
  const recomputed = computeExerciseStatsFromWorkouts(history, exerciseId);
  if (!recomputed) {
    // Only the deleted workout had sets for this exercise.
    await deleteDoc(statsRef);
    return;
  }
  await updateDoc(statsRef, {
    maxWeight: recomputed.maxWeight,
    lastWeight: recomputed.lastWeight,
    totalSets: recomputed.totalSets,
    totalReps: recomputed.totalReps,
    lastWorkoutDate: Timestamp.fromMillis(recomputed.lastSetMillis),
    updatedAt: serverTimestamp(),
  });
};

const revertActiveProgramTemplates = async (
  userId: string,
  deleted: Workout,
  remaining: Workout[],
  exerciseIds: string[]
) => {
  const program = await getActiveWorkoutProgram(userId);
  if (!program?.templates?.length) return;
  let changed = false;
  const affectedExercises = new Set(exerciseIds);
  const templates = program.templates.map(template => ({
    ...template,
    exercises: template.exercises.map(templateExercise => {
      if (!affectedExercises.has(templateExercise.exerciseId)) {
        return templateExercise;
      }
      const restored = revertedTemplateWeight(
        templateExercise.targetWeight,
        deleted,
        remaining,
        templateExercise.exerciseId
      );
      if (restored === null) return templateExercise;
      changed = true;
      return { ...templateExercise, targetWeight: restored };
    }),
  }));
  if (changed) {
    await updateWorkoutProgram(program.id, { templates });
  }
};

const recomputeDerivedDataAfterDelete = async (deleted: Workout) => {
  const exerciseIds = exercisesWithCompletedSets(deleted);
  if (exerciseIds.length === 0 || !deleted.userId) return;
  const remaining = (await getUserWorkoutsOnce(deleted.userId)).filter(
    w => w.id !== deleted.id
  );
  await Promise.all(
    exerciseIds.map(exerciseId =>
      writeRecomputedExerciseStats(deleted.userId, exerciseId, remaining)
    )
  );
  await revertActiveProgramTemplates(
    deleted.userId,
    deleted,
    remaining,
    exerciseIds
  );
};

/**
 * One-off repair for stats left behind by a workout that was deleted before
 * deleteWorkout recomputed derived data. Touches an exercise only when its
 * stats are newer than every remaining set (i.e. they came from a workout
 * that no longer exists); then rebuilds them from the remaining history and
 * restores a program target weight that still equals the orphaned weight.
 * Returns a short description of what changed, for logging.
 */
export const repairOrphanedExerciseStats = async (
  userId: string,
  exerciseId: string
): Promise<string> => {
  const statsRef = doc(
    db,
    COLLECTIONS.EXERCISE_STATS,
    `${userId}_${exerciseId}`
  );
  const snap = await getDoc(statsRef);
  if (!snap.exists()) return 'no stats';
  const stats = snap.data() as UserExerciseStats;
  const history = await getUserWorkoutsOnce(userId);
  const recomputed = computeExerciseStatsFromWorkouts(history, exerciseId);
  const statsMillis = stats.lastWorkoutDate?.toMillis?.() ?? 0;
  const TOLERANCE_MS = 5 * 60 * 1000;
  if (recomputed && statsMillis <= recomputed.lastSetMillis + TOLERANCE_MS) {
    return 'stats match history';
  }
  if (!recomputed) return 'no remaining history; left unchanged';

  const orphanWeight = stats.lastWeight;
  await updateDoc(statsRef, {
    maxWeight: recomputed.maxWeight,
    lastWeight: recomputed.lastWeight,
    totalSets: recomputed.totalSets,
    totalReps: recomputed.totalReps,
    lastWorkoutDate: Timestamp.fromMillis(recomputed.lastSetMillis),
    updatedAt: serverTimestamp(),
  });
  let summary = `stats lastWeight ${orphanWeight} -> ${recomputed.lastWeight}`;

  const latestCompleted = history
    .filter(w => w.completed && optimalWeightInWorkout(w, exerciseId) > 0)
    .sort((a, b) => b.date.toMillis() - a.date.toMillis())[0];
  const program = await getActiveWorkoutProgram(userId);
  // Only touch a template when the orphaned weight really differs from the
  // remaining history (the leftover test set), never on a timing quirk alone.
  if (
    latestCompleted &&
    program?.templates?.length &&
    orphanWeight !== recomputed.lastWeight
  ) {
    const restored = optimalWeightInWorkout(latestCompleted, exerciseId);
    let changed = false;
    const templates = program.templates.map(template => ({
      ...template,
      exercises: template.exercises.map(templateExercise => {
        if (
          templateExercise.exerciseId === exerciseId &&
          templateExercise.targetWeight === orphanWeight &&
          restored !== orphanWeight
        ) {
          changed = true;
          return { ...templateExercise, targetWeight: restored };
        }
        return templateExercise;
      }),
    }));
    if (changed) {
      await updateWorkoutProgram(program.id, { templates });
      summary += `; template target ${orphanWeight} -> ${restored}`;
    }
  }
  return summary;
};

const getWorkout = async (workoutId: string): Promise<Workout | null> => {
  const workoutRef = doc(db, COLLECTIONS.WORKOUTS, workoutId);
  const workoutSnap = await getDoc(workoutRef);

  if (workoutSnap.exists()) {
    return workoutFromDoc(workoutSnap.id, workoutSnap.data(), false);
  }
  return null;
};

// Get workouts for a user
export const getUserWorkouts = (
  userId: string,
  callback: (workouts: Workout[]) => void
) => {
  const q = query(
    collection(db, COLLECTIONS.WORKOUTS),
    where('userId', '==', userId),
    orderBy('date', 'desc')
  );

  return onSnapshot(q, snapshot => {
    const workouts: Workout[] = [];
    snapshot.forEach(docSnap => {
      workouts.push(workoutFromDoc(docSnap.id, docSnap.data(), true));
    });
    callback(workouts);
  });
};

// Get workouts for a specific date range
export const getUserWorkoutsByDateRange = async (
  userId: string,
  startDate: Timestamp,
  endDate: Timestamp
): Promise<Workout[]> => {
  const q = query(
    collection(db, COLLECTIONS.WORKOUTS),
    where('userId', '==', userId),
    where('date', '>=', startDate),
    where('date', '<=', endDate),
    orderBy('date', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => workoutFromDoc(d.id, d.data(), true));
};

// Get ongoing (incomplete) workout for a user
export const getUserOngoingWorkout = async (
  userId: string
): Promise<Workout | null> => {
  try {
    const q = query(
      collection(db, COLLECTIONS.WORKOUTS),
      where('userId', '==', userId),
      where('completed', '==', false),
      orderBy('updatedAt', 'desc'),
      limit(1)
    );

    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return null;
    }

    const docSnap = querySnapshot.docs[0];
    if (!docSnap) return null;
    return workoutFromDoc(docSnap.id, docSnap.data(), true);
  } catch (error) {
    console.error('Error getting ongoing workout:', error);
    return null;
  }
};

// Exercise Stats operations
export const updateExerciseStats = async (
  userId: string,
  exerciseId: string,
  weight: number
) => {
  const statsRef = doc(
    db,
    COLLECTIONS.EXERCISE_STATS,
    `${userId}_${exerciseId}`
  );
  const statsSnap = await getDoc(statsRef);

  if (statsSnap.exists()) {
    const currentStats = statsSnap.data() as UserExerciseStats;
    await updateDoc(statsRef, {
      maxWeight: Math.max(currentStats.maxWeight, weight),
      lastWeight: weight,
      totalSets: currentStats.totalSets + 1,
      lastWorkoutDate: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(statsRef, {
      exerciseId,
      userId,
      maxWeight: weight,
      lastWeight: weight,
      totalSets: 1,
      totalReps: 1,
      lastWorkoutDate: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
};

// Save weight for an exercise without incrementing totalSets (e.g. when replacing exercise)
export const saveExerciseWeight = async (
  userId: string,
  exerciseId: string,
  weight: number
) => {
  if (weight <= 0) return;

  const statsRef = doc(
    db,
    COLLECTIONS.EXERCISE_STATS,
    `${userId}_${exerciseId}`
  );
  const statsSnap = await getDoc(statsRef);

  if (statsSnap.exists()) {
    const currentStats = statsSnap.data() as UserExerciseStats;
    await updateDoc(statsRef, {
      maxWeight: Math.max(currentStats.maxWeight, weight),
      lastWeight: weight,
      lastWorkoutDate: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(statsRef, {
      exerciseId,
      userId,
      maxWeight: weight,
      lastWeight: weight,
      totalSets: 0,
      totalReps: 0,
      lastWorkoutDate: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
};

export const getUserExerciseStats = async (
  userId: string,
  exerciseId: string
): Promise<UserExerciseStats | null> => {
  const statsRef = doc(
    db,
    COLLECTIONS.EXERCISE_STATS,
    `${userId}_${exerciseId}`
  );
  const statsSnap = await getDoc(statsRef);

  if (statsSnap.exists()) {
    return statsSnap.data() as UserExerciseStats;
  }
  return null;
};

export const getAllUserExerciseStats = async (
  userId: string
): Promise<UserExerciseStats[]> => {
  const q = query(
    collection(db, COLLECTIONS.EXERCISE_STATS),
    where('userId', '==', userId)
  );

  const snapshot = await getDocs(q);
  const stats: UserExerciseStats[] = [];

  snapshot.forEach(doc => {
    stats.push(doc.data() as UserExerciseStats);
  });

  return stats;
};

// Get exercise progress history for stats
export const getExerciseProgressHistory = async (
  userId: string,
  exerciseId: string,
  limitCount: number = 20
): Promise<{ date: Timestamp; maxWeight: number }[]> => {
  const q = query(
    collection(db, COLLECTIONS.WORKOUTS),
    where('userId', '==', userId),
    orderBy('date', 'desc'),
    limit(limitCount)
  );

  const snapshot = await getDocs(q);
  const progress: { date: Timestamp; maxWeight: number }[] = [];

  snapshot.forEach(doc => {
    const workout = doc.data() as Workout;
    const exercise = workout.exercises.find(ex => ex.exerciseId === exerciseId);

    if (exercise) {
      const completedSets = exercise.sets.filter(set => set.completed);
      if (completedSets.length === 0) {
        return;
      }
      const maxWeightInWorkout = Math.max(
        ...completedSets.map(set => set.weight)
      );

      if (maxWeightInWorkout > 0) {
        progress.push({
          date: workout.date,
          maxWeight: maxWeightInWorkout,
        });
      }
    }
  });

  return progress.reverse(); // Return in chronological order
};

// Workout Program operations
export const createWorkoutProgram = async (
  programData: Omit<WorkoutProgram, 'id' | 'createdAt' | 'updatedAt'>
) => {
  const programsRef = collection(db, COLLECTIONS.WORKOUT_PROGRAMS);
  const docRef = await addDoc(programsRef, {
    ...programData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const updateWorkoutProgram = async (
  programId: string,
  updates: Partial<Omit<WorkoutProgram, 'id' | 'createdAt' | 'userId'>>
) => {
  const programRef = doc(db, COLLECTIONS.WORKOUT_PROGRAMS, programId);
  await updateDoc(programRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
};

export const deleteWorkoutProgram = async (programId: string) => {
  const programRef = doc(db, COLLECTIONS.WORKOUT_PROGRAMS, programId);
  await deleteDoc(programRef);
};

export const getUserWorkoutPrograms = async (
  userId: string
): Promise<WorkoutProgram[]> => {
  const q = query(
    collection(db, COLLECTIONS.WORKOUT_PROGRAMS),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => programFromDoc(d.id, d.data()));
};

export const getActiveWorkoutProgram = async (
  userId: string
): Promise<WorkoutProgram | null> => {
  const q = query(
    collection(db, COLLECTIONS.WORKOUT_PROGRAMS),
    where('userId', '==', userId),
    where('isActive', '==', true),
    limit(1)
  );

  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;

  const docSnap = snapshot.docs[0];
  if (!docSnap) return null;
  return programFromDoc(docSnap.id, docSnap.data());
};

export const setActiveWorkoutProgram = async (
  userId: string,
  programId: string
) => {
  // First, deactivate all existing programs
  const userProgramsQuery = query(
    collection(db, COLLECTIONS.WORKOUT_PROGRAMS),
    where('userId', '==', userId),
    where('isActive', '==', true)
  );

  const snapshot = await getDocs(userProgramsQuery);
  const batch = snapshot.docs.map(doc =>
    updateDoc(doc.ref, { isActive: false, updatedAt: serverTimestamp() })
  );

  await Promise.all(batch);

  // Then activate the selected program
  const programRef = doc(db, COLLECTIONS.WORKOUT_PROGRAMS, programId);
  await updateDoc(programRef, {
    isActive: true,
    updatedAt: serverTimestamp(),
  });
};

const DELETE_BATCH_SIZE = 400;

async function deleteDocsByIds(
  collectionName: string,
  ids: string[]
): Promise<void> {
  const unique = [...new Set(ids.filter(Boolean))];
  for (let index = 0; index < unique.length; index += DELETE_BATCH_SIZE) {
    const batch = writeBatch(db);
    for (const id of unique.slice(index, index + DELETE_BATCH_SIZE)) {
      batch.delete(doc(db, collectionName, id));
    }
    await batch.commit();
  }
}

/**
 * Deletes the signed-in user's workouts, programs, exercise stats, and
 * profile document. Shared exercise library entries are left untouched.
 */
export async function deleteAllUserData(userEmail: string): Promise<{
  workouts: number;
  programs: number;
  stats: number;
}> {
  const [workoutsSnap, programsSnap, statsSnap] = await Promise.all([
    getDocs(
      query(
        collection(db, COLLECTIONS.WORKOUTS),
        where('userId', '==', userEmail)
      )
    ),
    getDocs(
      query(
        collection(db, COLLECTIONS.WORKOUT_PROGRAMS),
        where('userId', '==', userEmail)
      )
    ),
    getDocs(
      query(
        collection(db, COLLECTIONS.EXERCISE_STATS),
        where('userId', '==', userEmail)
      )
    ),
  ]);

  await deleteDocsByIds(
    COLLECTIONS.WORKOUTS,
    workoutsSnap.docs.map(d => d.id)
  );
  await deleteDocsByIds(
    COLLECTIONS.WORKOUT_PROGRAMS,
    programsSnap.docs.map(d => d.id)
  );
  await deleteDocsByIds(
    COLLECTIONS.EXERCISE_STATS,
    statsSnap.docs.map(d => d.id)
  );
  await deleteDoc(doc(db, COLLECTIONS.USERS, userEmail));

  return {
    workouts: workoutsSnap.size,
    programs: programsSnap.size,
    stats: statsSnap.size,
  };
}
