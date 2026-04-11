/** AI-generated program payload from `/api/ai/generate-program`. */
export interface GeneratedWorkoutProgram {
  programName: string;
  description: string;
  weeklyFrequency: number;
  templates: Array<{
    name: string;
    exercises: Array<{
      exerciseId: string;
      targetSets: number;
      targetReps: number;
      targetWeight: number;
    }>;
    restTime: number;
  }>;
  progressionPlan: string;
  notes: string;
}

export interface WeeklyCheckInWeightAdjustment {
  exerciseId: string;
  currentWeight: number;
  recommendedWeight: number;
  reason: string;
}

export interface WeeklyCheckInExerciseChange {
  action: 'add' | 'remove' | 'replace';
  exerciseId: string;
  newExerciseId?: string;
  reason: string;
}

export interface WeeklyCheckInSetRepAdjustment {
  exerciseId: string;
  currentSets: number;
  recommendedSets: number;
  currentReps: number;
  recommendedReps: number;
  reason: string;
}

export interface WeeklyCheckInRecommendationsPayload {
  weightAdjustments?: WeeklyCheckInWeightAdjustment[];
  exerciseChanges?: WeeklyCheckInExerciseChange[];
  setRepAdjustments?: WeeklyCheckInSetRepAdjustment[];
  motivationalMessage?: string;
  nextWeekFocus?: string;
}

export interface WeeklyCheckInAIResponse {
  shouldUpdateProgram: boolean;
  recommendations?: WeeklyCheckInRecommendationsPayload;
  questions?: unknown[];
}

export interface InactivityWeightAdjustment {
  exerciseId: string;
  currentWeight: number;
  recommendedWeight: number;
  reductionPercentage?: number;
  reason?: string;
}

export interface InactivityAIResponse {
  message?: string;
  weightAdjustments?: InactivityWeightAdjustment[];
  easeBackProgram?: unknown;
  motivationalTips?: string[];
  shouldModifyProgram?: boolean;
}

/** Local fallback when user has no workouts in the lookback window. */
export interface InactivityRestartRecommendations {
  message: string;
  shouldRestartProgram: true;
  weightReduction: number;
}

export type InactivityCheckRecommendations =
  | InactivityAIResponse
  | InactivityRestartRecommendations
  | null;

export interface ExerciseSuggestionItem {
  exerciseId: string;
  name: string;
  reason: string;
  similarity: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  muscleGroupMatch: number;
}

export interface ExerciseSuggestionsResponse {
  suggestions?: ExerciseSuggestionItem[];
  originalExerciseAnalysis?: unknown;
}
