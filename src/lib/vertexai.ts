import {
  VertexAI,
  type GenerativeModel,
  type VertexInit,
} from '@google-cloud/vertexai';
import { DEFAULT_EXERCISES, type Exercise, type User } from '@/types';
import type {
  GeneratedWorkoutProgram,
  WeeklyCheckInAIResponse,
  InactivityAIResponse,
  ExerciseSuggestionsResponse,
} from '@/types/ai';
import {
  parseJsonFromAiText,
  stripMarkdownCodeFence,
  textFromVertexResponse,
} from '@/lib/aiJson';
import {
  getExerciseMeasurementType,
  normalizeGeneratedProgram,
} from '@/lib/exerciseMeasurement';
import {
  resolveVertexApiEndpoint,
  resolveVertexLocation,
} from '@/lib/vertexEndpoint';

// Project configuration - use VERTEX_AI_PROJECT_ID for Vertex AI (billing required), falls back to Firebase project
const project =
  process.env.VERTEX_AI_PROJECT_ID ||
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  'celssi';
// Gemini 3.x: global / eu / us. `eu` needs the REP hostname (see apiEndpoint).
const location = resolveVertexLocation(
  process.env.VERTEX_AI_LOCATION || process.env.GOOGLE_CLOUD_LOCATION || 'eu'
);
const apiEndpoint = resolveVertexApiEndpoint(
  location,
  process.env.VERTEX_AI_API_ENDPOINT ||
    process.env.GOOGLE_VERTEX_API_ENDPOINT ||
    process.env.API_ENDPOINT
);

// Initialize Vertex AI client with credentials
let slowModel: GenerativeModel | undefined;
let fastModel: GenerativeModel | undefined;

try {
  // In production, use Application Default Credentials (ADC)
  // In local development, use the service account key file
  const isProduction = process.env.NODE_ENV === 'production';

  const vertexAIConfig: VertexInit = {
    project: project,
    location: location,
    apiEndpoint,
  };

  if (!isProduction && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    // Local development with key file
    vertexAIConfig.googleAuthOptions = {
      keyFilename: './gcp-key.json',
    };
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    // Environment variable set
    vertexAIConfig.googleAuthOptions = {
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    };
  } else {
    // Production - use Application Default Credentials (metadata service)
  }

  const vertexAI = new VertexAI(vertexAIConfig);

  // Initialize the generative model
  fastModel = vertexAI.getGenerativeModel({
    model: 'gemini-3.5-flash-lite',
    generationConfig: {
      maxOutputTokens: 8192,
      temperature: 0.2,
      topP: 0.8,
    },
  });

  slowModel = vertexAI.getGenerativeModel({
    model: 'gemini-3.5-flash-lite',
    generationConfig: {
      maxOutputTokens: 8192,
      temperature: 0.2,
      topP: 0.8,
    },
  });
} catch (initError) {
  console.error('Failed to initialize Vertex AI client:', initError);
}

export interface UserGoals {
  fitnessLevel: 'beginner' | 'intermediate' | 'advanced';
  primaryGoals: ('strength' | 'muscle_gain' | 'endurance' | 'weight_loss')[];
  availableDays: number; // Days per week
  sessionDuration: number; // Minutes per session
  equipmentAccess: (
    'dumbbells' | 'barbells' | 'machines' | 'bodyweight' | 'cables'
  )[];
  injuries?: string[];
  preferredMuscleGroups?: string[];
  currentWeight?: number;
  targetWeight?: number;
}

export interface AIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

// Helper function to attempt JSON repair for truncated responses
function attemptJSONRepair(content: string): string | null {
  try {
    // If it's already valid JSON, return as is
    JSON.parse(content);
    return content;
  } catch {
    // Try to fix common truncation issues
    let repaired = content.trim();

    // If missing closing quote for description, try to close it
    if (
      repaired.includes('"description": "') &&
      !repaired.includes('",\n  "weeklyFrequency"')
    ) {
      const descStart =
        repaired.indexOf('"description": "') + '"description": "'.length;
      const afterDesc = repaired.substring(descStart);
      const nextField = afterDesc.indexOf('\n  "');

      if (nextField === -1) {
        // Description was cut off, add closing quote and remaining structure
        repaired =
          repaired.substring(0, descStart) +
          'Kattava treeniohjelma tavoitteidesi mukaan.",\n  "weeklyFrequency": ' +
          (repaired.includes('availableDays": 2') ? '2' : '3') +
          ',\n  "templates": [],\n  "progressionPlan": "Progressio painoja nostamalla.",\n  "notes": "Muista lämmittely."\n}';
      }
    }

    // Try to close unfinished JSON structure
    if (!repaired.endsWith('}')) {
      const openBraces = (repaired.match(/{/g) || []).length;
      const closeBraces = (repaired.match(/}/g) || []).length;
      const missingBraces = openBraces - closeBraces;

      if (missingBraces > 0) {
        repaired += '}'.repeat(missingBraces);
      }
    }

    // Test if repaired version is valid
    try {
      JSON.parse(repaired);
      return repaired;
    } catch {
      return null;
    }
  }
}

// Generate workout template based on user goals
export async function generateWorkoutTemplate(
  userGoals: UserGoals,
  currentStats?: unknown
): Promise<AIResponse<GeneratedWorkoutProgram>> {
  if (!slowModel) {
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

    const result = await slowModel.generateContent(prompt);
    const response = await result.response;
    let content = textFromVertexResponse(response);

    if (!content) {
      return { success: false, error: 'No content received from AI' };
    }

    content = stripMarkdownCodeFence(content);

    // Validate that we have a complete JSON response
    if (!content.startsWith('{') || !content.endsWith('}')) {
      console.error('Incomplete JSON response detected');
      console.error('Response starts with:', content.substring(0, 50));
      console.error(
        'Response ends with:',
        content.substring(content.length - 50)
      );
      return {
        success: false,
        error: 'Incomplete response from AI. Please try again.',
      };
    }

    // Check for basic JSON structure validity before parsing
    const openBraces = (content.match(/{/g) || []).length;
    const closeBraces = (content.match(/}/g) || []).length;
    const openBrackets = (content.match(/\[/g) || []).length;
    const closeBrackets = (content.match(/]/g) || []).length;

    if (openBraces !== closeBraces || openBrackets !== closeBrackets) {
      console.error('Malformed JSON structure detected');
      console.error('Open braces:', openBraces, 'Close braces:', closeBraces);
      console.error(
        'Open brackets:',
        openBrackets,
        'Close brackets:',
        closeBrackets
      );
      return {
        success: false,
        error: 'Malformed response from AI. Please try again.',
      };
    }

    try {
      const workoutData = JSON.parse(content);

      // Validate that the response has the expected structure
      if (
        !workoutData.programName ||
        !workoutData.templates ||
        !Array.isArray(workoutData.templates)
      ) {
        console.error('Response missing required fields');
        console.error('Has programName:', !!workoutData.programName);
        console.error('Has templates:', !!workoutData.templates);
        console.error(
          'Templates is array:',
          Array.isArray(workoutData.templates)
        );
        return {
          success: false,
          error: 'Invalid response structure from AI. Please try again.',
        };
      }

      return {
        success: true,
        data: normalizeGeneratedProgram(workoutData as GeneratedWorkoutProgram),
      };
    } catch (parseError) {
      console.error(
        'Failed to parse AI response, attempting repair:',
        parseError
      );

      // Attempt to repair the JSON
      const repairedContent = attemptJSONRepair(content);

      if (repairedContent) {
        try {
          const workoutData = JSON.parse(repairedContent) as
            GeneratedWorkoutProgram | Record<string, unknown>;

          // Still validate the repaired response
          if (
            !workoutData ||
            typeof workoutData !== 'object' ||
            !('programName' in workoutData) ||
            !workoutData.programName
          ) {
            return {
              success: false,
              error:
                'Could not repair incomplete AI response. Please try again.',
            };
          }

          return {
            success: true,
            data: normalizeGeneratedProgram(
              workoutData as GeneratedWorkoutProgram
            ),
          };
        } catch (repairParseError) {
          console.error('Failed to parse repaired JSON:', repairParseError);
        }
      }

      console.error('Raw response length:', content.length);
      console.error('Raw response preview:', content.substring(0, 200) + '...');
      console.error(
        'Raw response ending:',
        content.substring(content.length - 100)
      );
      return {
        success: false,
        error: 'Failed to parse AI response. Please try again.',
      };
    }
  } catch (error) {
    console.error('Vertex AI error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Weekly check-in with AI for program updates
export async function weeklyCheckIn(
  _userGoals: UserGoals,
  currentProgram: unknown,
  recentWorkouts: unknown[],
  userFeedback: {
    difficultyRating: number; // 1-10
    enjoymentRating: number; // 1-10
    energyLevel: number; // 1-10
    progressSatisfaction: number; // 1-10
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
  if (!slowModel) {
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

    const result = await slowModel.generateContent(prompt);
    const response = await result.response;
    const content = textFromVertexResponse(response);

    if (!content) {
      return { success: false, error: 'No content received from AI' };
    }

    const parsed = parseJsonFromAiText<WeeklyCheckInAIResponse>(content);
    if (!parsed.ok) {
      console.error('Failed to parse AI response:', parsed.error);
      console.error('Raw response:', content);
      return { success: false, error: 'Failed to parse AI response' };
    }
    return { success: true, data: parsed.data };
  } catch (error) {
    console.error('Vertex AI error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Inactivity check and weight adjustment recommendations
export async function checkInactivityAndRecommend(
  userProgram: unknown,
  lastWorkoutDate: Date,
  daysSinceLastWorkout: number,
  userProfile: unknown
): Promise<AIResponse<InactivityAIResponse>> {
  if (!slowModel) {
    console.error('Vertex AI model not initialized');
    return { success: false, error: 'AI service not available' };
  }

  try {
    const prompt = `
Olet kuntovalmentaja, joka tarkistaa asiakkaan tilannetta, joka ei ole treenannut ${daysSinceLastWorkout} päivään. 
Heidän viimeinen treeni oli ${lastWorkoutDate.toLocaleDateString()}.

Nykyinen ohjelma:
${JSON.stringify(userProgram, null, 2)}

Käyttäjäprofiili:
${JSON.stringify(userProfile, null, 2)}

Anna suositukset treeniin palaamista varten inaktiivisuusjakson perusteella:

{
  "message": "string (rohkaiseva viesti treeniin palaamisesta, suomeksi)",
  "weightAdjustments": [
    {
      "exerciseId": "string",
      "currentWeight": number,
      "recommendedWeight": number,
      "reductionPercentage": number,
      "reason": "string (syy suomeksi)"
    }
  ],
  "easeBackProgram": {
    "firstWeekAdjustments": {
      "reduceIntensity": number, // prosenttivähennys
      "reduceSets": number, // vähennettävät sarjat
      "extendRest": number // lisäleposekunnit
    },
    "returnToNormalWeeks": number
  },
  "motivationalTips": ["string (motivaatiovinkkejä suomeksi)"],
  "shouldModifyProgram": boolean
}

Ohjeet:
- 7-14 päivää: vähennä painoja 10-15%
- 15-30 päivää: vähennä painoja 20-25%
- 30+ päivää: vähennä painoja 30%+ ja harkitse sarjojen vähentämistä
- Duration/isometrisille pidolle (lankku yms.) älä ehdota kilovähennyksiä. Jos säädät niitä, recommendedWeight on sekunteja.
- Ole rohkaiseva ja tukeva
- Anna asteittainen paluu-treenisuunnitelma
- Keskity vammojen ehkäisyyn

Palauta vain kelvollista JSON-dataa ilman markdown-muotoilua.
`;

    const result = await slowModel.generateContent(prompt);
    const response = await result.response;
    const content = textFromVertexResponse(response);

    if (!content) {
      return { success: false, error: 'No content received from AI' };
    }

    const parsed = parseJsonFromAiText<InactivityAIResponse>(content);
    if (!parsed.ok) {
      console.error('Failed to parse AI response:', parsed.error);
      console.error('Raw response:', content);
      return { success: false, error: 'Failed to parse AI response' };
    }
    return { success: true, data: parsed.data };
  } catch (error) {
    console.error('Vertex AI error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Suggest alternative exercises for a given exercise
export async function suggestAlternativeExercises(
  exerciseToReplace: Exercise,
  allExercises: Exercise[],
  userProfile?: Partial<User>
): Promise<AIResponse<ExerciseSuggestionsResponse>> {
  if (!fastModel) {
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

    const result = await fastModel.generateContent(prompt);
    const response = await result.response;
    const content = textFromVertexResponse(response);

    if (!content) {
      return { success: false, error: 'No content received from AI' };
    }

    const parsed = parseJsonFromAiText<ExerciseSuggestionsResponse>(content);
    if (!parsed.ok) {
      console.error('Failed to parse AI response:', parsed.error);
      console.error('Raw response:', content);
      return { success: false, error: 'Failed to parse AI response' };
    }
    return { success: true, data: parsed.data };
  } catch (error) {
    console.error('Vertex AI error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Helper function to get available exercises for AI context (Finnish names only)
const availableExercises = DEFAULT_EXERCISES.map(exercise => ({
  id: exercise.id,
  name: exercise.name,
  measurementType: getExerciseMeasurementType(exercise),
}));
