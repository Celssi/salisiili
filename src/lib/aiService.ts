import { UserGoals } from './vertexai';
import type { WeeklyCheckInAIResponse } from '@/types/ai';
import { getAuthHeaders } from './apiAuthClient';
import {
  createWorkoutProgram,
  updateWorkoutProgram,
  getUserWorkoutPrograms,
  getActiveWorkoutProgram,
  getUserWorkoutsByDateRange,
  getAllUserExerciseStats,
  updateUserAIData,
} from './firestore';
import { Timestamp } from 'firebase/firestore';
import { User, DEFAULT_EXERCISES, type WorkoutTemplate } from '@/types';
import type { WeeklyCheckInExerciseChange } from '@/types/ai';
import {
  createTemplateExerciseDefaults,
  normalizeGeneratedProgram,
} from '@/lib/exerciseMeasurement';
import {
  clampRecommendedReps,
  clampRecommendedSets,
  clampRecommendedWeight,
  isKnownExerciseId,
  sanitizeGeneratedProgram,
} from '@/lib/generatedProgram';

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

    const aiProgram = sanitizeGeneratedProgram(await response.json());
    if (!aiProgram) {
      return {
        success: false,
        error: 'AI returned an unusable workout program',
      };
    }

    // Deactivate existing programs first
    const existingPrograms = await getUserWorkoutPrograms(userId);
    const deactivatePromises: ReturnType<typeof updateWorkoutProgram>[] = [];
    for (const program of existingPrograms) {
      if (program.isActive) {
        deactivatePromises.push(
          updateWorkoutProgram(program.id, { isActive: false })
        );
      }
    }
    await Promise.all(deactivatePromises);

    // Create new workout program
    const programData = {
      userId,
      name: aiProgram.programName,
      description: aiProgram.description,
      weeklyFrequency: aiProgram.weeklyFrequency,
      templates: normalizeGeneratedProgram(aiProgram).templates.map(
        (template, index) => ({
          id: `template_${Date.now()}_${index}`,
          name: template.name,
          exercises: template.exercises,
          restTime: template.restTime,
        })
      ),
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

type TemplateExercise = WorkoutTemplate['exercises'][number];

const DEFAULT_EXERCISES_BY_ID = new Map(
  DEFAULT_EXERCISES.map(exercise => [exercise.id, exercise])
);

function indexExercisesById(
  templates: WorkoutTemplate[]
): Map<string, TemplateExercise[]> {
  const index = new Map<string, TemplateExercise[]>();
  for (const template of templates) {
    for (const exercise of template.exercises) {
      const existing = index.get(exercise.exerciseId);
      if (existing) {
        existing.push(exercise);
      } else {
        index.set(exercise.exerciseId, [exercise]);
      }
    }
  }
  return index;
}

function buildExerciseLocationIndex(
  templates: WorkoutTemplate[]
): Map<string, { template: WorkoutTemplate; index: number }[]> {
  const index = new Map<
    string,
    { template: WorkoutTemplate; index: number }[]
  >();
  for (const template of templates) {
    template.exercises.forEach((exercise, exerciseIndex) => {
      const locations = index.get(exercise.exerciseId) ?? [];
      locations.push({ template, index: exerciseIndex });
      index.set(exercise.exerciseId, locations);
    });
  }
  return index;
}

function applyWeightAdjustments(
  exerciseIndex: Map<string, TemplateExercise[]>,
  adjustments: Array<{ exerciseId: string; recommendedWeight: number }>
): void {
  for (const adj of adjustments) {
    if (!isKnownExerciseId(adj.exerciseId)) continue;
    const recommendedWeight = clampRecommendedWeight(adj.recommendedWeight);
    if (recommendedWeight === null) continue;
    const exercises = exerciseIndex.get(adj.exerciseId);
    if (!exercises) continue;
    for (const exercise of exercises) {
      exercise.targetWeight = recommendedWeight;
    }
  }
}

function applySetRepAdjustments(
  exerciseIndex: Map<string, TemplateExercise[]>,
  adjustments: Array<{
    exerciseId: string;
    recommendedSets: number;
    recommendedReps: number;
  }>
): void {
  for (const adj of adjustments) {
    if (!isKnownExerciseId(adj.exerciseId)) continue;
    const recommendedSets = clampRecommendedSets(adj.recommendedSets);
    const recommendedReps = clampRecommendedReps(adj.recommendedReps);
    if (recommendedSets === null || recommendedReps === null) continue;
    const exercises = exerciseIndex.get(adj.exerciseId);
    if (!exercises) continue;
    for (const exercise of exercises) {
      exercise.targetSets = recommendedSets;
      exercise.targetReps = recommendedReps;
    }
  }
}

function applyExerciseChanges(
  templates: WorkoutTemplate[],
  changes: WeeklyCheckInExerciseChange[]
): void {
  for (const change of changes) {
    if (change.action === 'add' && change.newExerciseId) {
      if (!DEFAULT_EXERCISES_BY_ID.has(change.newExerciseId)) continue;
      for (const template of templates) {
        template.exercises.push(
          createTemplateExerciseDefaults(change.newExerciseId)
        );
      }
      continue;
    }

    const locationIndex = buildExerciseLocationIndex(templates);
    const locations = locationIndex.get(change.exerciseId) ?? [];

    if (change.action === 'remove') {
      const indicesByTemplate = new Map<WorkoutTemplate, number[]>();
      for (const { template, index } of locations) {
        const indices = indicesByTemplate.get(template) ?? [];
        indices.push(index);
        indicesByTemplate.set(template, indices);
      }
      for (const [template, indices] of indicesByTemplate) {
        indices.sort((a, b) => b - a);
        for (const index of indices) {
          template.exercises.splice(index, 1);
        }
      }
    } else if (
      change.action === 'replace' &&
      change.newExerciseId &&
      DEFAULT_EXERCISES_BY_ID.has(change.newExerciseId)
    ) {
      for (const { template, index } of locations) {
        template.exercises[index] = {
          ...template.exercises[index],
          exerciseId: change.newExerciseId,
        };
      }
    }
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
      const exerciseIndex = indexExercisesById(updatedTemplates);

      if (recPayload.weightAdjustments) {
        applyWeightAdjustments(exerciseIndex, recPayload.weightAdjustments);
      }

      if (recPayload.setRepAdjustments) {
        applySetRepAdjustments(exerciseIndex, recPayload.setRepAdjustments);
      }

      if (recPayload.exerciseChanges) {
        applyExerciseChanges(updatedTemplates, recPayload.exerciseChanges);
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
