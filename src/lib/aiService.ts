import { UserGoals } from './vertexai';
import type {
  WeeklyCheckInAIResponse,
  InactivityCheckRecommendations,
  InactivityRestartRecommendations,
  InactivityAIResponse,
} from '@/types/ai';
import { getAuthHeaders } from './apiAuthClient';
import {
  createWorkoutProgram,
  updateWorkoutProgram,
  getUserWorkoutPrograms,
  getActiveWorkoutProgram,
  getUserWorkoutsByDateRange,
  getAllUserExerciseStats,
  getUser,
  updateUserAIData,
} from './firestore';
import { Timestamp } from 'firebase/firestore';
import { User, DEFAULT_EXERCISES } from '@/types';

export interface AICheckInData {
  userId: string;
  lastCheckInDate?: Timestamp;
  weeklyCheckInDue: boolean;
  inactivityDays: number;
  needsWeightAdjustment: boolean;
}

export interface WeeklyCheckInQuestions {
  difficultyRating: number;
  enjoymentRating: number;
  energyLevel: number;
  progressSatisfaction: number;
  challenges?: string;
  achievements?: string;
  goalsChanged?: boolean;
  newGoals?: string;
}

// Create AI-generated workout program
export async function createAIWorkoutProgram(
  userId: string,
  userGoals: UserGoals
): Promise<{ success: boolean; programId?: string; error?: string }> {
  try {
    // Get user's current exercise stats for context
    const userStats = await getAllUserExerciseStats(userId);

    // Generate workout template using AI API
    const headers = await getAuthHeaders();
    const response = await fetch('/api/ai/generate-program', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        userGoals,
        currentStats: userStats,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errorData.error || 'Failed to generate workout template',
      };
    }

    const aiProgram = await response.json();

    // Deactivate existing programs first
    const existingPrograms = await getUserWorkoutPrograms(userId);
    for (const program of existingPrograms) {
      if (program.isActive) {
        await updateWorkoutProgram(program.id, { isActive: false });
      }
    }

    // Create new workout program
    const programData = {
      userId,
      name: aiProgram.programName,
      description: aiProgram.description,
      weeklyFrequency: aiProgram.weeklyFrequency,
      templates: aiProgram.templates,
      isActive: true,
      aiGenerated: true,
      aiMetadata: {
        userGoals,
        generatedAt: Timestamp.now(),
        progressionPlan: aiProgram.progressionPlan,
        notes: aiProgram.notes,
      },
    };

    const programId = await createWorkoutProgram(programData);

    return { success: true, programId };
  } catch (error) {
    console.error('Error creating AI workout program:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Helper function to get the start of the current week (Monday)
function getStartOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
  d.setDate(diff);
  d.setHours(0, 0, 0, 0); // Set to start of day
  return d;
}

// Helper function to check if two dates are in the same week
function isSameWeek(date1: Date, date2: Date): boolean {
  const startOfWeek1 = getStartOfWeek(date1);
  const startOfWeek2 = getStartOfWeek(date2);
  return startOfWeek1.getTime() === startOfWeek2.getTime();
}

// Check if user needs weekly AI check-in
export async function checkWeeklyAICheckIn(
  userId: string
): Promise<AICheckInData> {
  try {
    // Get user profile to check last check-in date
    const userProfile = await getUser(userId);

    // Get active workout program to check creation/update dates
    const activeProgram = await getActiveWorkoutProgram(userId);

    // Get user's workouts to check if they've worked out and when
    const endDate = Timestamp.now();
    const allTimeStartDate = Timestamp.fromDate(new Date(0)); // Get all workouts
    const allWorkouts = await getUserWorkoutsByDateRange(
      userId,
      allTimeStartDate,
      endDate
    );

    // Get recent workouts (last 7 days)
    const recentStartDate = Timestamp.fromDate(
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    );
    const recentWorkouts = await getUserWorkoutsByDateRange(
      userId,
      recentStartDate,
      endDate
    );

    const lastWorkout = recentWorkouts[0];

    let inactivityDays = 0;
    const lastCheckInDate = userProfile?.lastAICheckIn;

    if (lastWorkout) {
      const daysSinceLastWorkout = Math.floor(
        (Date.now() - lastWorkout.date.toMillis()) / (1000 * 60 * 60 * 24)
      );
      inactivityDays = daysSinceLastWorkout;
    } else {
      inactivityDays = 7; // No workouts in the last week
    }

    // Grace period checks
    let weeklyCheckInDue = false;

    // 1. Check if user has ever worked out
    if (allWorkouts.length === 0) {
      weeklyCheckInDue = false;
    }
    // 2. Check if active program exists
    else if (!activeProgram) {
      weeklyCheckInDue = false;
    }
    // 3. Check program age and workout history
    else {
      const now = Date.now();
      const programAge = now - activeProgram.createdAt.toMillis();
      const programAgeInDays = programAge / (1000 * 60 * 60 * 24);

      // Check if program is at least 7 days old
      if (programAgeInDays < 7) {
        weeklyCheckInDue = false;
      } else {
        // Program is old enough; outer branch guarantees allWorkouts.length > 0
        if (!lastCheckInDate) {
          weeklyCheckInDue = true;
        } else {
          const now = new Date();
          const lastCheckInDateObj = lastCheckInDate.toDate();

          // Check if we're in a different week than the last check-in
          if (!isSameWeek(now, lastCheckInDateObj)) {
            weeklyCheckInDue = true;
          } else {
            weeklyCheckInDue = false;
          }
        }
      }
    }

    // Need weight adjustment if inactive for 7+ days (but only if user has worked out before)
    const needsWeightAdjustment = allWorkouts.length > 0 && inactivityDays >= 7;

    return {
      userId,
      lastCheckInDate,
      weeklyCheckInDue,
      inactivityDays,
      needsWeightAdjustment,
    };
  } catch (error) {
    console.error('Error checking weekly AI check-in:', error);
    return {
      userId,
      weeklyCheckInDue: false,
      inactivityDays: 0,
      needsWeightAdjustment: false,
    };
  }
}

// Perform weekly AI check-in and update program
export async function performWeeklyCheckIn(
  userId: string,
  userGoals: UserGoals,
  checkInAnswers: WeeklyCheckInQuestions
): Promise<{
  success: boolean;
  recommendations?: WeeklyCheckInAIResponse;
  error?: string;
}> {
  try {
    // Get current active program
    const activeProgram = await getActiveWorkoutProgram(userId);
    if (!activeProgram) {
      return { success: false, error: 'No active workout program found' };
    }

    // Get recent workouts (last 7 days) and exercise stats for weight context
    const endDate = Timestamp.now();
    const startDate = Timestamp.fromDate(
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    );
    const [recentWorkouts, userExerciseStats] = await Promise.all([
      getUserWorkoutsByDateRange(userId, startDate, endDate),
      getAllUserExerciseStats(userId),
    ]);

    // Get AI recommendations via API
    const headers = await getAuthHeaders();
    const response = await fetch('/api/ai/weekly-checkin', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        userGoals,
        currentProgram: activeProgram,
        recentWorkouts,
        userFeedback: checkInAnswers,
        userExerciseStats,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errorData.error || 'Failed to get AI recommendations',
      };
    }

    const recommendations = (await response.json()) as WeeklyCheckInAIResponse;

    // Apply recommendations if shouldUpdateProgram is true
    const recPayload = recommendations.recommendations;
    if (recommendations.shouldUpdateProgram && recPayload) {
      const updatedTemplates = [...activeProgram.templates];

      // Apply weight adjustments
      if (recPayload.weightAdjustments) {
        for (const adj of recPayload.weightAdjustments) {
          for (const template of updatedTemplates) {
            const exercise = template.exercises.find(
              ex => ex.exerciseId === adj.exerciseId
            );
            if (exercise) {
              exercise.targetWeight = adj.recommendedWeight;
            }
          }
        }
      }

      // Apply set/rep adjustments
      if (recPayload.setRepAdjustments) {
        for (const adj of recPayload.setRepAdjustments) {
          for (const template of updatedTemplates) {
            const exercise = template.exercises.find(
              ex => ex.exerciseId === adj.exerciseId
            );
            if (exercise) {
              exercise.targetSets = adj.recommendedSets;
              exercise.targetReps = adj.recommendedReps;
            }
          }
        }
      }

      // Apply exercise changes
      if (recPayload.exerciseChanges) {
        for (const change of recPayload.exerciseChanges) {
          for (const template of updatedTemplates) {
            const exerciseIndex = template.exercises.findIndex(
              ex => ex.exerciseId === change.exerciseId
            );

            if (change.action === 'remove' && exerciseIndex !== -1) {
              template.exercises.splice(exerciseIndex, 1);
            } else if (
              change.action === 'replace' &&
              exerciseIndex !== -1 &&
              change.newExerciseId
            ) {
              const newExercise = DEFAULT_EXERCISES.find(
                ex => ex.id === change.newExerciseId
              );
              if (newExercise) {
                template.exercises[exerciseIndex] = {
                  ...template.exercises[exerciseIndex],
                  exerciseId: change.newExerciseId,
                };
              }
            } else if (change.action === 'add' && change.newExerciseId) {
              const newExercise = DEFAULT_EXERCISES.find(
                ex => ex.id === change.newExerciseId
              );
              if (newExercise) {
                template.exercises.push({
                  exerciseId: change.newExerciseId,
                  targetSets: 3,
                  targetReps: 10,
                  targetWeight: 10, // Default weight
                });
              }
            }
          }
        }
      }

      // Update the program with new recommendations
      await updateWorkoutProgram(activeProgram.id, {
        templates: updatedTemplates,
        aiMetadata: {
          ...activeProgram.aiMetadata,
          lastCheckIn: Timestamp.now(),
          lastRecommendations: recommendations,
        },
      });
    }

    // Update user's last check-in date
    await updateUserAIData(userId, {
      lastAICheckIn: Timestamp.now(),
    });

    return { success: true, recommendations };
  } catch (error) {
    console.error('Error performing weekly check-in:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Handle inactivity and provide weight adjustment recommendations
export async function handleInactivityCheck(
  userId: string,
  userProfile: User
): Promise<{
  success: boolean;
  recommendations?: InactivityCheckRecommendations;
  error?: string;
}> {
  try {
    // Get current active program
    const activeProgram = await getActiveWorkoutProgram(userId);
    if (!activeProgram) {
      return { success: false, error: 'No active workout program found' };
    }

    // Get last workout date
    const recentWorkouts = await getUserWorkoutsByDateRange(
      userId,
      Timestamp.fromDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)), // Last 30 days
      Timestamp.now()
    );

    if (recentWorkouts.length === 0) {
      // No workouts in the last 30 days - suggest program restart
      const restartRec: InactivityRestartRecommendations = {
        message: 'Tervetuloa takaisin! Aloitetaan rauhallisesti uudelleen.',
        shouldRestartProgram: true,
        weightReduction: 50, // 50% reduction for complete restart
      };
      return {
        success: true,
        recommendations: restartRec,
      };
    }

    const lastWorkout = recentWorkouts[0];
    const daysSinceLastWorkout = Math.floor(
      (Date.now() - lastWorkout.date.toMillis()) / (1000 * 60 * 60 * 24)
    );

    if (daysSinceLastWorkout >= 7) {
      // Get AI recommendations for inactivity via API
      const headers = await getAuthHeaders();
      const response = await fetch('/api/ai/inactivity-check', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          userProgram: activeProgram,
          lastWorkoutDate: lastWorkout.date.toDate().toISOString(),
          daysSinceLastWorkout,
          userProfile,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return {
          success: false,
          error: errorData.error || 'Failed to get inactivity recommendations',
        };
      }

      const recommendations = (await response.json()) as InactivityAIResponse;

      // Apply weight adjustments if user agrees
      if (
        recommendations.shouldModifyProgram &&
        recommendations.weightAdjustments
      ) {
        const updatedTemplates = [...activeProgram.templates];

        for (const adj of recommendations.weightAdjustments) {
          for (const template of updatedTemplates) {
            const exercise = template.exercises.find(
              ex => ex.exerciseId === adj.exerciseId
            );
            if (exercise) {
              exercise.targetWeight = adj.recommendedWeight;
            }
          }
        }

        // Update the program
        await updateWorkoutProgram(activeProgram.id, {
          templates: updatedTemplates,
          aiMetadata: {
            ...activeProgram.aiMetadata,
            lastInactivityCheck: Timestamp.now(),
            inactivityAdjustment: recommendations,
          },
        });
      }

      return { success: true, recommendations };
    }

    return { success: true, recommendations: null }; // No action needed
  } catch (error) {
    console.error('Error handling inactivity check:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Get user's fitness goals from profile or prompt for input
export function extractUserGoalsFromProfile(user: User): Partial<UserGoals> {
  return {
    availableDays: user.weeklyGymFrequency || 3,
    sessionDuration: 60, // Default to 60 minutes
    fitnessLevel: 'intermediate', // Default - should be collected from user
    primaryGoals: ['muscle_gain'], // Default - should be collected from user
    equipmentAccess: ['dumbbells', 'machines', 'cables'], // Default - should be collected from user
  };
}
