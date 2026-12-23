import { GoogleGenAI } from '@google/genai';
import {
  DEFAULT_EXERCISES,
  type Exercise,
  type User,
  type UserGoals,
} from '@/types';
import type {
  GeneratedWorkoutProgram,
  WeeklyCheckInAIResponse,
  ExerciseSuggestionsResponse,
} from '@/types/ai';
import { parseJsonFromAiText } from '@/lib/aiJson';
import {
  EXERCISE_SUGGESTIONS_SCHEMA,
  GENERATED_PROGRAM_SCHEMA,
  WEEKLY_CHECKIN_SCHEMA,
} from '@/lib/aiSchemas';
import {
  getExerciseMeasurementType,
  normalizeGeneratedProgram,
} from '@/lib/exerciseMeasurement';
import {
  sanitizeExerciseSuggestions,
  sanitizeGeneratedProgram,
  sanitizeWeeklyCheckIn,
} from '@/lib/generatedProgram';
import {
  resolveVertexApiEndpoint,
  resolveVertexLocation,
} from '@/lib/vertexEndpoint';

export type { UserGoals };

const project =
  process.env.VERTEX_AI_PROJECT_ID ||
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  'celssi';
const location = resolveVertexLocation(
  process.env.VERTEX_AI_LOCATION || process.env.GOOGLE_CLOUD_LOCATION || 'eu'
);
const apiEndpoint = resolveVertexApiEndpoint(
  location,
  process.env.VERTEX_AI_API_ENDPOINT ||
    process.env.GOOGLE_VERTEX_API_ENDPOINT ||
    process.env.API_ENDPOINT
);
const MODEL = 'gemini-3.5-flash-lite';

let client: GoogleGenAI | undefined;

try {
  const isProduction = process.env.NODE_ENV === 'production';
  const googleAuthOptions: { keyFilename?: string } = {};

  if (!isProduction && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    googleAuthOptions.keyFilename = './gcp-key.json';
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    googleAuthOptions.keyFilename = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  }

  client = new GoogleGenAI({
    enterprise: true,
    project,
    location,
    googleAuthOptions:
      googleAuthOptions.keyFilename != null ? googleAuthOptions : undefined,
    httpOptions: { baseUrl: `https://${apiEndpoint}` },
  });
} catch (initError) {
  console.error('Failed to initialize Vertex AI client:', initError);
}

export interface AIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

async function generateJson<T>(
  prompt: string,
  schema: object
): Promise<AIResponse<T>> {
  if (!client) {
    console.error('Vertex AI model not initialized');
    return { success: false, error: 'AI service not available' };
  }
  const result = await client.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      maxOutputTokens: 8192,
      temperature: 0.2,
      topP: 0.8,
      responseMimeType: 'application/json',
      responseJsonSchema: schema,
    },
  });
  const content = result.text?.trim() ?? '';
  if (!content) {
    return { success: false, error: 'No content received from AI' };
  }
  const parsed = parseJsonFromAiText<T>(content);
  if (!parsed.ok) {
    console.error('Failed to parse AI response:', parsed.error);
    return { success: false, error: 'Failed to parse AI response' };
  }
  return { success: true, data: parsed.data };
}

export async function generateWorkoutTemplate(
  userGoals: UserGoals,
  _currentStats?: unknown
): Promise<AIResponse<GeneratedWorkoutProgram>> {
  if (!client) {
    console.error('Vertex AI model not initialized');
    return { success: false, error: 'AI service not available' };
  }

  try {
    const prompt = `Luo treeniohjelma seuraavien tietojen perusteella:

Käyttäjä:
- Taso: ${userGoals.fitnessLevel}
- Tavoitteet: ${userGoals.primaryGoals.join(', ')}
- Päivää/viikko: ${userGoals.availableDays}
- Kesto: ${userGoals.sessionDuration}min
- Laitteet: ${userGoals.equipmentAccess.join(', ')}
${userGoals.injuries?.length ? `- Vammat: ${userGoals.injuries.join(', ')}` : ''}
${userGoals.currentWeight ? `- Paino: ${userGoals.currentWeight}kg` : ''}
${userGoals.targetWeight ? `- Tavoite: ${userGoals.targetWeight}kg` : ''}

Käytä VAIN näitä exerciseId:tä:
${JSON.stringify(availableExercises, null, 2)}

Mittayksiköt:
- measurementType "weight": targetWeight on kiloja, targetReps on toistoja.
- measurementType "duration": targetWeight on pitoaika SEKUNTEINA, ei kiloina. targetReps on aina 1.
- measurementType "reps": vain toistot, targetWeight 0.

Älä koskaan anna isometrisille pidolle (lankku, sivulankku, wall sit, dead hang, hollow hold) kiloja. Esimerkki: lankku targetWeight 45, targetReps 1.

Palauta JSON:
{
  "programName": "string",
  "description": "string (lyhyt, 1-2 lausetta)",
  "weeklyFrequency": number,
  "templates": [
    {
      "name": "string",
      "exercises": [
        {
          "exerciseId": "string (vain listasta)",
          "targetSets": number,
          "targetReps": number,
          "targetWeight": number
        }
      ],
      "restTime": number
    }
  ],
  "progressionPlan": "string (lyhyt)",
  "notes": "string (lyhyt)"
}

Painot kuntotason mukaan (vain weight-liikkeet): aloittelija 5-15kg, keskitaso 10-25kg, edistynyt 15-40kg.
Pitoajat duration-liikkeille: aloittelija 20-40s, keskitaso 30-60s, edistynyt 45-90s.
Lepoajat: voima 180-300s, lihaskasvu 60-180s, kestävyys 30-60s.`;

    const parsed = await generateJson<GeneratedWorkoutProgram>(
      prompt,
      GENERATED_PROGRAM_SCHEMA
    );
    if (!parsed.success || !parsed.data) {
      return {
        success: false,
        error: parsed.error || 'Failed to parse AI response. Please try again.',
      };
    }

    const sanitized = sanitizeGeneratedProgram(parsed.data);
    if (!sanitized) {
      return {
        success: false,
        error: 'Invalid response structure from AI. Please try again.',
      };
    }

    return {
      success: true,
      data: normalizeGeneratedProgram(sanitized),
    };
  } catch (error) {
    console.error('Vertex AI error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function weeklyCheckIn(
  _userGoals: UserGoals,
  currentProgram: unknown,
  recentWorkouts: unknown[],
  userFeedback: {
    difficultyRating: number;
    enjoymentRating: number;
    energyLevel: number;
    progressSatisfaction: number;
    challenges?: string;
    achievements?: string;
    goalsChanged?: boolean;
    newGoals?: string;
  },
  userExerciseStats: {
    exerciseId: string;
    lastWeight: number;
    maxWeight: number;
  }[] = []
): Promise<AIResponse<WeeklyCheckInAIResponse>> {
  if (!client) {
    console.error('Vertex AI model not initialized');
    return { success: false, error: 'AI service not available' };
  }

  try {
    const prompt = `
Olet personal trainer, joka pitää viikoittaisen tarkistuksen asiakkaansa kanssa. Anna ohjelmamuutossuosituksia heidän palautteensa ja viimeaikaisen treenisuorituksen perusteella.

Nykyinen ohjelma:
${JSON.stringify(currentProgram, null, 2)}

Viimeaikaiset treenit (viimeiset 7 päivää):
${JSON.stringify(recentWorkouts, null, 2)}

Käyttäjän painohistoria per liike (exerciseId, lastWeight, maxWeight kg):
${JSON.stringify(userExerciseStats, null, 2)}

Käyttäjän palaute:
- Vaikeusarvio: ${userFeedback.difficultyRating}/10
- Nautinto: ${userFeedback.enjoymentRating}/10
- Energiataso: ${userFeedback.energyLevel}/10
- Edistymistyytyväisyys: ${userFeedback.progressSatisfaction}/10
- Haasteet: ${userFeedback.challenges || 'Ei mainittua'}
- Saavutukset: ${userFeedback.achievements || 'Ei mainittua'}
- Tavoitteet muuttuneet: ${userFeedback.goalsChanged ? 'Kyllä' : 'Ei'}
- Uudet tavoitteet: ${userFeedback.newGoals || 'Ei ole'}

Please provide recommendations in this format:
{
  "shouldUpdateProgram": boolean,
  "recommendations": {
    "weightAdjustments": [
      {
        "exerciseId": "string",
        "currentWeight": number,
        "recommendedWeight": number,
        "reason": "string"
      }
    ],
    "exerciseChanges": [
      {
        "action": "add" | "remove" | "replace",
        "exerciseId": "string",
        "newExerciseId": "string (for replace action, MUST be from available exercises list)",
        "reason": "string"
      }
    ],
    "setRepAdjustments": [
      {
        "exerciseId": "string",
        "currentSets": number,
        "recommendedSets": number,
        "currentReps": number,
        "recommendedReps": number,
        "reason": "string"
      }
    ],
    "motivationalMessage": "string",
    "nextWeekFocus": "string"
  },
  "questions": [
    {
      "question": "string",
      "type": "scale" | "text" | "boolean",
      "options": ["string"] (for scale type)
    }
  ]
}

Available Exercises for reference (ONLY use IDs from this list):
${JSON.stringify(availableExercises, null, 2)}

Guidelines:
- If difficulty is 8+, consider reducing weights or reps
- If difficulty is <4, consider increasing intensity
- If enjoyment is <6, suggest exercise variations
- If energy is consistently low, suggest recovery adjustments
- Consider workout consistency and completion rates
- Provide specific, actionable recommendations
- Be encouraging and supportive
- IMPORTANT: Only suggest exercises that exist in the available exercises list above

Weight adjustment rules:
- ALWAYS use lastWeight/maxWeight from painohistoria when suggesting weightAdjustments. Do NOT guess weights.
- Prefer small increments: 2.5-5% increases when difficulty is low (<4) and user completes sets well
- Avoid large jumps; never suggest more than 10% increase in one step
- Consider completion rate and rep performance from recent workouts
- Only suggest weight changes when you have sufficient data (recent workouts, user feedback, or painohistoria)
- For bodyweight exercises (kehonpaino), do not suggest weight adjustments
- For duration/isometric holds (measurementType duration: lankku, plank, wall sit, dead hang), do not suggest kilogram weightAdjustments. If you adjust them, recommendedWeight is seconds (e.g. 40 -> 50), never kg.

Return only valid JSON without any markdown formatting.
`;

    const parsed = await generateJson<WeeklyCheckInAIResponse>(
      prompt,
      WEEKLY_CHECKIN_SCHEMA
    );
    if (!parsed.success || !parsed.data) {
      return {
        success: false,
        error: parsed.error || 'Failed to parse AI response',
      };
    }
    return { success: true, data: sanitizeWeeklyCheckIn(parsed.data) };
  } catch (error) {
    console.error('Vertex AI error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function suggestAlternativeExercises(
  exerciseToReplace: Exercise,
  allExercises: Exercise[],
  userProfile?: Partial<User>
): Promise<AIResponse<ExerciseSuggestionsResponse>> {
  if (!client) {
    console.error('Vertex AI model not initialized');
    return { success: false, error: 'AI service not available' };
  }

  try {
    const prompt = `
Olet personal trainer. Asiakas haluaa korvata liikkeen "${exerciseToReplace.name}" toisella liikkeellä.

Korvattava liike:
${JSON.stringify(exerciseToReplace, null, 2)}

Käytettävissä olevat liikkeet (valitse VAIN näistä):
${JSON.stringify(allExercises, null, 2)}

${userProfile ? `Käyttäjäprofiili:\n${JSON.stringify(userProfile, null, 2)}` : ''}

Anna 3-5 parasta korvaavaa liikettä, jotka:
1. Työstävät samoja lihaksia tai lähes samoja lihaksia
2. Sopivat käyttäjän tasoon ja tavoitteisiin
3. Käyttävät saatavilla olevia välineitä
4. Ovat turvallisia ja sopivia

Palauta JSON-muodossa:
{
  "suggestions": [
    {
      "exerciseId": "string (täsmälleen listasta)",
      "name": "string",
      "reason": "string (miksi tämä on hyvä korvike, suomeksi)",
      "similarity": number (0-100, kuinka samankaltainen alkuperäisen kanssa),
      "difficulty": "beginner" | "intermediate" | "advanced",
      "muscleGroupMatch": number (0-100, kuinka hyvin lihakset osuvat yhteen)
    }
  ],
  "originalExerciseAnalysis": {
    "primaryMuscles": ["string"],
    "secondaryMuscles": ["string"],
    "equipment": "string",
    "difficulty": "beginner" | "intermediate" | "advanced"
  }
}

Järjestä ehdotukset paremmuusjärjestyksessä (paras ensin).
Älä ehdota samaa liikettä kuin alkuperäinen.
Palauta vain kelvollista JSON-dataa ilman markdown-muotoilua.
`;

    const parsed = await generateJson<ExerciseSuggestionsResponse>(
      prompt,
      EXERCISE_SUGGESTIONS_SCHEMA
    );
    if (!parsed.success || !parsed.data) {
      return {
        success: false,
        error: parsed.error || 'Failed to parse AI response',
      };
    }
    return {
      success: true,
      data: sanitizeExerciseSuggestions(parsed.data, exerciseToReplace.id),
    };
  } catch (error) {
    console.error('Vertex AI error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

const availableExercises = DEFAULT_EXERCISES.map(exercise => ({
  id: exercise.id,
  name: exercise.name,
  measurementType: getExerciseMeasurementType(exercise),
}));
