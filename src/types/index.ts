import { Timestamp } from 'firebase/firestore';
import type {
  InactivityCheckRecommendations,
  WeeklyCheckInAIResponse,
} from './ai';

// Muscle group translations
const MUSCLE_GROUP_TRANSLATIONS: Record<string, string> = {
  biceps: 'hauikset',
  triceps: 'ojentajat',
  shoulders: 'olkapäät',
  chest: 'rinta',
  back: 'selkä',
  abs: 'vatsa',
  obliques: 'vinolihakset',
  glutes: 'pakarat',
  quads: 'etureisi',
  hamstrings: 'takareisi',
  calves: 'pohkeet',
  cardio: 'kardio',
};

// Helper function to translate muscle groups
export const translateMuscleGroup = (muscleGroup: string): string => {
  return MUSCLE_GROUP_TRANSLATIONS[muscleGroup] || muscleGroup;
};

export interface User {
  id: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  createdAt: Timestamp;
  // Gym-specific user preferences
  weeklyGymFrequency: number; // How many times per week
  defaultSets: number;
  defaultReps: number;
  // AI-related preferences
  fitnessLevel?: 'beginner' | 'intermediate' | 'advanced';
  primaryGoals?: ('strength' | 'muscle_gain' | 'endurance' | 'weight_loss')[];
  equipmentAccess?: (
    'dumbbells' | 'barbells' | 'machines' | 'bodyweight' | 'cables'
  )[];
  injuries?: string[];
  currentWeight?: number;
  targetWeight?: number;
  lastAICheckIn?: Timestamp;
  /** Mondays (YYYY-MM-DD) of weeks marked as a break; they never break the week chain. */
  pausedWeeks?: string[];
}

/** Goals collected when generating or checking in an AI workout program. */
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

export type ExerciseMeasurementType = 'weight' | 'duration' | 'reps';

export interface Exercise {
  id: string;
  name: string;
  muscle_groups: string[];
  equipment?: string;
  instructions?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  measurementType?: ExerciseMeasurementType;
}

export interface ExerciseSet {
  id: string;
  reps: number;
  /** Kilograms for weight exercises, seconds for duration exercises. */
  weight: number;
  restTime?: number; // seconds of rest after this set
  completed: boolean;
  completedAt?: Timestamp;
}

export interface WorkoutExercise {
  exerciseId: string;
  exercise: Exercise;
  /** Default kilograms or hold seconds, depending on the exercise measurement type. */
  targetWeight: number;
  sets: ExerciseSet[];
  notes?: string;
}

export interface Workout {
  id: string;
  userId: string;
  date: Timestamp;
  exercises: WorkoutExercise[];
  duration?: number; // total workout duration in minutes
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  completed: boolean;
  templateId?: string; // ID of the template used to start this workout
}

export interface UserExerciseStats {
  exerciseId: string;
  userId: string;
  maxWeight: number;
  lastWeight: number;
  totalSets: number;
  totalReps: number;
  lastWorkoutDate: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type WorkoutView =
  'calendar' | 'stats' | 'history' | 'current' | 'profile' | 'exercises';

// Workout Program Types
export interface WorkoutTemplate {
  id: string;
  name: string;
  exercises: {
    exerciseId: string;
    targetSets: number;
    targetReps: number;
    targetWeight?: number;
  }[];
  restTime?: number; // default rest time for this template
}

export interface WorkoutProgram {
  id: string;
  userId: string;
  name: string;
  description?: string;
  weeklyFrequency: number;
  templates: WorkoutTemplate[];
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  // AI-related metadata
  aiGenerated?: boolean;
  aiMetadata?: {
    userGoals?: UserGoals;
    generatedAt?: Timestamp;
    progressionPlan?: string;
    notes?: string;
    lastCheckIn?: Timestamp;
    lastRecommendations?: WeeklyCheckInAIResponse;
    lastInactivityCheck?: Timestamp;
    inactivityAdjustment?: InactivityCheckRecommendations;
  };
}

// AI-related types
export interface AICheckInQuestion {
  id: string;
  question: string;
  type: 'scale' | 'text' | 'boolean' | 'multiple_choice';
  options?: string[];
  required: boolean;
}

export interface AICheckInResponse {
  questionId: string;
  answer: string | number | boolean;
}

export interface AIRecommendation {
  type:
    'weight_adjustment' | 'exercise_change' | 'set_rep_change' | 'rest_change';
  exerciseId?: string;
  currentValue?: number;
  recommendedValue?: number;
  reason: string;
  priority: 'low' | 'medium' | 'high';
}

// Predefined exercises (can be extended)
export const DEFAULT_EXERCISES: Exercise[] = [
  // HAUIKSET (BICEPS)
  {
    id: 'hauiskaanto-kasipainoilla',
    name: 'Hauiskääntö käsipainoilla',
    muscle_groups: ['biceps'],
    equipment: 'käsipainot',
    instructions:
      'Seiso suorassa, pidä käsipainot sivuillasi. Nosta painot kohti olkapäitä koukistamalla kyynärpäitä. Laske hallitusti takaisin lähtöasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=MJ5b-fl19HM',
  },
  {
    id: 'hauiskaanto-tangolla',
    name: 'Hauiskääntö tangolla',
    muscle_groups: ['biceps'],
    equipment: 'tanko',
    instructions:
      'Seiso suorassa, pidä tanko käsissäsi alhaalla, kädet olkapäiden levyisessä otteessa. Nosta tanko hitaasti koukistamalla kyynärpäitä kohti rintaa. Pidä kyynärpäät kiinni kehossa. Laske tanko hallitusti takaisin lähtöasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=Iq8bs-EoBeA',
  },
  {
    id: 'hauiskaanto-scott-penkissa',
    name: 'Hauiskääntö Scott-penkissä käsipainoilla',
    muscle_groups: ['biceps'],
    equipment: 'käsipainot',
    instructions:
      'Istu Scott-penkissä, aseta kyynärvarret tukipinnalle. Pidä käsipainot käsissäsi, kyynärpäät hieman koukussa. Korkeuta painot koukistamalla kyynärpäitä. Laske hallitusti takaisin alkuasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=u_Iwn3Db85g',
  },
  {
    id: 'hauiskaanto-vinopenkissa',
    name: 'Hauiskääntö vinopenkissä käsipainoilla',
    muscle_groups: ['biceps'],
    equipment: 'käsipainot',
    instructions:
      'Istu vinopenkissä, selkä tukevasti kiinni. Pidä käsipainot käsissäsi kädet riippuen sivuilla. Nosta painot vuorotellen tai yhtäaikaa koukistamalla kyynärpäitä. Laske hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=MGsaE6OQu_Y',
  },
  {
    id: 'vinopenkki-laitteessa',
    name: 'Vinopenkki laitteessa',
    muscle_groups: ['chest', 'triceps', 'shoulders'],
    equipment: 'laite',
    instructions:
      'Istu vinopenkkilaitteessa selkä tukevasti kiinni. Tartu kahvoihin ja paina ne suoraan ylös kunnes kädet ovat lähes suorat. Laske hallitusti takaisin lähtöasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=yeHz-E25r-k',
  },
  {
    id: 'hauiskaanto-taljassa',
    name: 'Hauiskääntö taljassa suoralla kahvalla',
    muscle_groups: ['biceps'],
    equipment: 'talja',
    instructions:
      'Seiso suorassa taljaputoamin edessä, pidä suora kahva käsissäsi alhaalla. Vedä kahva ylös koukistamalla kyynärpäitä. Pidä kyynärpäät kiinni kehossa. Laske hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=6YUu6iNwJpk',
  },
  {
    id: 'hammer-kaanto-kasipainolla',
    name: 'Hammer-kääntö käsipainolla',
    muscle_groups: ['biceps'],
    equipment: 'käsipainot',
    instructions:
      'Seiso suorassa, pidä käsipainot sivuillasi neutraaliötteellä (peukalo ylöspäin). Nosta painot vuorotellen tai yhtäaikaa koukistamalla kyynärpäitä. Pidä neutraaliote koko liikkeen ajan.',
    videoUrl: 'https://www.youtube.com/watch?v=XjbWJq8sggM',
  },
  {
    id: 'hauiskaanto-kierroilla-kasipainoilla',
    name: 'Hauiskääntö kierroilla käsipainoilla',
    muscle_groups: ['biceps'],
    equipment: 'käsipainot',
    instructions:
      'Seiso suorassa, pidä käsipainot sivuillasi neutraaliötteellä. Nosta painot koukistamalla kyynärpäitä ja kierrä samalla ranteita niin että peukalo kääntyy ulospäin. Laske hallitusti takaisin kierrättäen ranteet takaisin neutraaliasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=uFcALwQDAWo',
  },

  // OJENTAJA (TRICEPS)
  {
    id: 'ojentaja-niskan-takaa-taljassa',
    name: 'Ojentaja niskan takaa taljassa, suora kahva',
    muscle_groups: ['triceps'],
    equipment: 'talja',
    instructions:
      'Seiso taljaputoamin vieressä, ota kahva pään yläpuolelle molemmilla käsillä. Ojenna kädet suoriksi eteenpäin koukistamalla kyynärpäitä. Pidä olkavarret paikallaan. Palaa hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=IMQXt7UKgp4',
  },
  {
    id: 'pushdown-suoralla-kahvalla',
    name: 'Pushdown suoralla kahvalla',
    muscle_groups: ['triceps'],
    equipment: 'talja',
    instructions:
      'Seiso taljaputoamin edessä, pidä suora kahva rinnan korkeudella. Paina kahva alas ojentamalla käsiä. Pidä kyynärpäät kiinni vartalossa. Nosta hallitusti takaisin lähtöasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=qAs1JvHS09E',
  },
  {
    id: 'ranskalainen-punnerrus-vinopenkissa',
    name: 'Ranskalainen punnerrus vinopenkissä käsipainoilla',
    muscle_groups: ['triceps'],
    equipment: 'käsipainot',
    instructions:
      'Makaa vinopenkissä, pidä käsipainot suorilla käsillä pään yläpuolella. Laske painot otsaa kohti koukistamalla vain kyynärpäitä. Pidä olkavarret paikallaan. Ojenna takaisin alkuasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=OY54H4MYap4',
  },
  {
    id: 'ojentaja-niskan-takaa-kasipainolla',
    name: 'Ojentaja niskan takaa käsipainolla',
    muscle_groups: ['triceps'],
    equipment: 'käsipainot',
    instructions:
      'Seiso tai istu, pidä käsipaino molemmilla käsillä pään yläpuolella. Laske paino niskan taakse koukistamalla kyynärpäitä. Pidä olkavarret pystysuorassa. Ojenna takaisin ylös.',
    videoUrl: 'https://www.youtube.com/watch?v=-Vyt2QdsR7E',
  },
  {
    id: 'pushdown-koydella',
    name: 'Pushdown köydellä',
    muscle_groups: ['triceps'],
    equipment: 'talja',
    instructions:
      'Seiso taljaputoamin edessä, pidä köyttä molemmilla käsillä. Paina köyttä alas ojentamalla käsiä, vedendo köyden päät sivuille. Pidä kyynärpäät kiinni vartalossa. Nosta hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=h5lDaavNV8A',
  },

  // OLKAPÄÄ (SHOULDERS)
  {
    id: 'vipunostot-kasipainoilla',
    name: 'Vipunostot käsipainoilla',
    muscle_groups: ['shoulders'],
    equipment: 'käsipainot',
    instructions:
      'Seiso suorassa, pidä käsipainot sivuillasi. Nosta kädet sivulle hartiatason yhökorkuisiksi, kyynärpäät hieman koukussa. Laske hallitusti takaisin sivuille.',
    videoUrl: 'https://www.youtube.com/watch?v=a16ZdVTQV3Q',
  },
  {
    id: 'pystypunnerrus-kasipainoilla',
    name: 'Pystypunnerrus käsipainoilla',
    muscle_groups: ['shoulders', 'triceps'],
    equipment: 'käsipainot',
    instructions:
      'Seiso tai istu, pidä käsipainot olkapään korkeudella. Paina painot suoraan ylös kunnes kädet ovat lähes suorat. Laske hallitusti takaisin olkapään korkeudelle.',
    videoUrl: 'https://www.youtube.com/watch?v=Rg2CfCrklBk',
  },
  {
    id: 'vipunostot-vinopenkissa',
    name: 'Vipunostot vinopenkissä käsipainoilla',
    muscle_groups: ['shoulders'],
    equipment: 'käsipainot',
    instructions:
      'Istu vinopenkissä kasvot alaspäin, pidä käsipainot käsissäsi. Nosta kädet sivulle hartiatason korkeudelle, kyynärpäät hieman koukussa. Keskity takimmaisen olkapään lihaksiin.',
    videoUrl: 'https://www.youtube.com/watch?v=EPN-9_ST638',
  },
  {
    id: 'pystypunnerrus-smith-laitteessa',
    name: 'Pystypunnerrus Smith-laitteessa',
    muscle_groups: ['shoulders', 'triceps'],
    equipment: 'Smith-laite',
    instructions:
      'Seiso Smith-laitteen alla, ota tanko otteeseen olkapäiden leveydeltä. Paina tanko suoraan ylös kunnes kädet ovat lähes suorat. Laske hallitusti takaisin olkapäiden tasolle.',
    videoUrl: 'https://www.youtube.com/watch?v=zTic1T-W-D0',
  },
  {
    id: 'vipunostot-2s-pidoilla',
    name: 'Vipunostot käsipainoilla 2s pidoilla',
    muscle_groups: ['shoulders'],
    equipment: 'käsipainot',
    instructions:
      'Tee vipunostot käsipainoilla normaalisti, mutta pidä kädet ylhaalla 2 sekuntia ennen laskemista. Tämä lisää lihasten aikaatyön kuormitusta ja tehostaa harjoitusta.',
    videoUrl: 'https://www.youtube.com/watch?v=3OwPNv33Gfo',
  },
  {
    id: 'face-pull',
    name: 'Face pull',
    muscle_groups: ['shoulders', 'back'],
    equipment: 'talja',
    instructions:
      'Seiso taljaputoamin edessä, pidä köyttä molemmilla käsillä. Vedä köysi kasvoja kohti, vetäen kyynärpäät taaksepäin ja ylös. Purista lapaluita yhteen lopussa.',
    videoUrl: 'https://www.youtube.com/watch?v=0Po47vvj9g4',
  },
  {
    id: 'pystypunnerrus-laitteessa',
    name: 'Pystypunnerrus laitteessa',
    muscle_groups: ['shoulders', 'triceps'],
    equipment: 'laite',
    instructions:
      'Istu laitteessa selkä tukevasti kiinni. Tartu kahvoihin ja paina ne suoraan ylös kunnes kädet ovat lähes suorat. Laske hallitusti takaisin lähtöasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=_CBojM4IVak',
  },
  {
    id: 'yhden-kaden-pystypunnerrus',
    name: 'Yhden käden pystypunnerrus käsipainolla',
    muscle_groups: ['shoulders', 'triceps'],
    equipment: 'käsipainot',
    instructions:
      'Seiso tai istu, pidä käsipaino yhdessä kädessä olkapään korkeudella. Paina paino suoraan ylös. Tee kaikki toistot yhdellä kädellä ennen vaihtoa.',
    videoUrl: 'https://www.youtube.com/watch?v=WNIXYj843vE',
  },

  // RINTA (CHEST)
  {
    id: 'penkkipunnerrus-kasipainoilla',
    name: 'Penkkipunnerrus käsipainoilla',
    muscle_groups: ['chest', 'triceps', 'shoulders'],
    equipment: 'käsipainot',
    instructions:
      'Makaa selällään penkillä, pidä käsipainot rinnan yläpuolella suorin käsin. Laske painot hallitusti alas kunnes ne koskettavat rintaa. Paina takaisin ylös alkuasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=k1wXUn1KkGk',
  },
  {
    id: 'pec-deck-suorilla-kasilla',
    name: 'Pec deck suorilla käsillä',
    muscle_groups: ['chest'],
    equipment: 'laite',
    instructions:
      'Istu laitteessa selkä tukevasti kiinni. Pidä kädet suorina tai hieman koukussa tyynyjä vasten. Purista käsiä yhteen rinnan edessä ja palaa hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=eGjt4lk6g34',
  },
  {
    id: 'rintaprassi',
    name: 'Rintaprässi',
    muscle_groups: ['chest', 'triceps', 'shoulders'],
    equipment: 'laite',
    instructions:
      'Istu laitteessa selkä tukevasti kiinni. Tartu kahvoihin ja paina ne suoraan eteenpäin kunnes kädet ovat lähes suorat. Laske hallitusti takaisin lähtöasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=MKaLpcVr7c0',
  },
  {
    id: 'vaakaprassi',
    name: 'Vaakaprässi',
    muscle_groups: ['glutes', 'quads', 'hamstrings'],
    equipment: 'laite',
    instructions:
      'Makaa vaakaprässilaitteessa selkä tukevasti kiinni. Tartu kahvoihin ja paina ne suoraan ylös kunnes kädet ovat lähes suorat. Laske hallitusti takaisin lähtöasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=aNUAQh8p1sU',
  },
  {
    id: 'ristikkaistalja-alas',
    name: 'Ristikkäistalja alas',
    muscle_groups: ['chest'],
    equipment: 'talja',
    instructions:
      'Seiso ristikkäistaljojen välissä, ota kahvat kumpaankin käteen. Vedä kahvat alas ja ympäri kohti lonkkia kaartavalla liikkeellä. Purista rintalihas keskellä.',
    videoUrl: 'https://www.youtube.com/watch?v=B_X8QKKSL9A',
  },
  {
    id: 'penkkipunnerrus-vinopenkissa-kasipainoilla',
    name: 'Penkkipunnerrus vinopenkissä käsipainoilla',
    muscle_groups: ['chest', 'triceps', 'shoulders'],
    equipment: 'käsipainot',
    instructions:
      'Makaa vinopenkissä (n. 30-45 astetta), pidä käsipainot rinnan yläpuolella. Laske painot hallitusti alas kunnes ne koskettavat rintaa. Paina takaisin ylös lähtöasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=OXJtFOcviYc',
  },
  {
    id: 'penkkipunnerrus-kapealla-otteella',
    name: 'Penkkipunnerrus kapealla otteella',
    muscle_groups: ['chest', 'triceps'],
    equipment: 'tanko',
    instructions:
      'Makaa penkissä, ota tanko kapealla otteella (kädet n. 30cm päässä toisistaan). Laske tanko hallitusti rintaan ja paina takaisin ylös. Keskity ojentajalihaksiin.',
    videoUrl: 'https://www.youtube.com/watch?v=FgIcYEA1JDs',
  },
  {
    id: 'pec-deck-1-5-toistot',
    name: 'Pec deck suorin käsin 1.5 toistot',
    muscle_groups: ['chest'],
    equipment: 'laite',
    instructions:
      'Tee pec deck normaalisti, mutta jokaisessa toistossa puolivälissä palaa lähtöasentoon ja sitten jatka täyteen supistukseen. Tämä on yksi 1.5 toisto.',
    videoUrl: 'https://www.youtube.com/watch?v=eYxYW2x1Vhw',
  },
  {
    id: 'penkkipunnerrus-vinopenkissa',
    name: 'Penkkipunnerrus vinopenkissä',
    muscle_groups: ['chest', 'triceps', 'shoulders'],
    equipment: 'tanko',
    instructions:
      'Makaa vinopenkissä (n. 30-45 astetta), ota tanko olkapäiden levyisellä otteella. Laske tanko hallitusti ylärintaan ja paina takaisin ylös.',
    videoUrl: 'https://www.youtube.com/watch?v=zSjumuNO4ZQ',
  },
  {
    id: 'dipit-laitteessa',
    name: 'Dipit laitteessa',
    muscle_groups: ['triceps', 'chest'],
    equipment: 'laite',
    instructions:
      'Istu laitteessa, tartu kahvoihin ja nosta itsesi ylös. Laske vartalo alas koukistamalla kyynärpäitä, sitten työnnä itsesi takaisin ylös.',
    videoUrl: 'https://www.youtube.com/watch?v=6meVfeb7hQg',
  },

  // SELKÄ (BACK)
  {
    id: 'pullover-taljassa-suora-kahva',
    name: 'Pullover taljassa, suora kahva',
    muscle_groups: ['back', 'chest'],
    equipment: 'talja',
    instructions:
      'Seiso taljaputoamin edessä, ota suora kahva molemmilla käsillä pään yläpuolelle. Vedä kahva alas ja taakse kaartavalla liikkeellä lonkkien tasolle. Palaa hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=PknyAmgPLwE',
  },
  {
    id: 'yhden-kaden-kulmasoutu',
    name: 'Yhden käden kulmasoutu käsipainolla',
    muscle_groups: ['back', 'biceps'],
    equipment: 'käsipainot',
    instructions:
      'Nojaa penkkiä vasten yhdellä kädellä ja polvella. Pidä käsipaino toisessa kädessä. Vedä paino ylös kylkeä vasten, kyynärpää loppussa taaksepäin.',
    videoUrl: 'https://www.youtube.com/watch?v=gfUg6qWohTk',
  },
  {
    id: 'yhden-kaden-ylatalja',
    name: 'Yhden käden ylätalja',
    muscle_groups: ['back', 'biceps'],
    equipment: 'talja',
    instructions:
      'Istu laitteessa, ota kahva yhdellä kädellä. Vedä kahva alas ja taaksepäin kylkeä vasten. Purista lapaluu loppussa. Tee kaikki toistot yhdellä kädellä ennen vaihtoa.',
    videoUrl: 'https://www.youtube.com/watch?v=v90P4AqEVzA',
  },
  {
    id: 'pullover-taljassa-koysi',
    name: 'Pullover taljassa, köysi',
    muscle_groups: ['back', 'chest'],
    equipment: 'talja',
    instructions:
      'Seiso taljaputoamin edessä, ota köysi molemmilla käsillä pään yläpuolelle. Vedä köysi alas ja taakse kaartavalla liikkeellä. Vetäen köyden päät erilleen lopussa.',
    videoUrl: 'https://www.youtube.com/watch?v=QZtpHOArR4s',
  },
  {
    id: 'ylatalja-myotaotteella',
    name: 'Ylätalja myötäotteella',
    muscle_groups: ['back', 'biceps'],
    equipment: 'talja',
    instructions:
      'Istu laitteessa, ota tangosta myötäote (peukalo samaan suuntaan kuin sormet). Vedä tanko alas rintaan asti. Purista lapaluita yhteen lopussa.',
    videoUrl: 'https://www.youtube.com/watch?v=zSy4iA-JQt8',
  },
  {
    id: 'alatalja-suoralla-kahvalla-vastaotteella',
    name: 'Alatalja suoralla kahvalla vastaotteella',
    muscle_groups: ['back', 'biceps'],
    equipment: 'talja',
    instructions:
      'Istu laitteessa, ota suorasta kahvasta vastaote (peukalo eri suuntaan kuin sormet). Vedä kahva vatsaa kohti. Purista lapaluita yhteen lopussa.',
    videoUrl: 'https://www.youtube.com/watch?v=vXrXUHqMW4o',
  },
  {
    id: 'ylatalja-vastaotteella',
    name: 'Ylätalja vastaotteella',
    muscle_groups: ['back', 'biceps'],
    equipment: 'talja',
    instructions:
      'Istu laitteessa, ota tangosta vastaote. Vedä tanko alas rintaan asti. Tämä ote korostaa enemmän hauislihaksia kuin myötäote.',
    videoUrl: 'https://www.youtube.com/watch?v=VprlTxpB1rk',
  },
  {
    id: 'pullover-taljassa-1-5-toistot',
    name: 'Pullover taljassa suoralla kahvalla, 1.5 toistot',
    muscle_groups: ['back', 'chest'],
    equipment: 'talja',
    instructions:
      'Tee pullover normaalisti, mutta jokaisessa toistossa puolivälissä palaa ylös ja sitten jatka täyteen supistukseen alas. Tämä on yksi 1.5 toisto.',
    videoUrl: 'https://www.youtube.com/watch?v=G9uNaXGTJ4w',
  },
  {
    id: 'ylatalja-v-kahvalla',
    name: 'Ylätalja V-kahvalla',
    muscle_groups: ['back', 'biceps'],
    equipment: 'talja',
    instructions:
      'Istu laitteessa, ota V-kahva molemmilla käsillä. Vedä kahva alas rintaan asti neutraaliötteellä. Purista lapaluita yhteen lopussa.',
    videoUrl: 'https://www.youtube.com/watch?v=O94yEoGXtBY',
  },
  {
    id: 'alatalja-v-kahvalla',
    name: 'Alatalja V-kahvalla',
    muscle_groups: ['back', 'biceps'],
    equipment: 'talja',
    instructions:
      'Istu laitteessa, ota V-kahva molemmilla käsillä neutraaliötteellä. Vedä kahva vatsaa kohti. Purista lapaluita yhteen lopussa ja pidä selkä suorana.',
    videoUrl: 'https://www.youtube.com/watch?v=sP_4vybjVJs',
  },
  {
    id: 'low-row',
    name: 'Low-row',
    muscle_groups: ['back', 'biceps'],
    equipment: 'talja',
    instructions:
      'Istu alataljalaitteessa, jalat tukevasti jalkatukia vasten. Vedä kahva vatsaa kohti pitäen selkä suorana. Purista lapaluita yhteen lopussa ja laske hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=NYok5zjbDcw',
  },
  {
    id: 'selanojennus-laitteessa',
    name: 'Selänojennus laitteessa',
    muscle_groups: ['back', 'glutes', 'hamstrings'],
    equipment: 'laite',
    instructions:
      'Säädä laite niin, että lantio on juuri tyynyjen yläreunan yläpuolella ja nilkat lukittuvat tukiin. Pidä selkä suorana ja kädet ristissä rinnalla. Laske ylävartalo hallitusti alas taivuttamalla lantiosta. Nouse takaisin suoraan linjaan selän ojentajilla ja pakaroilla, älä yliojenna ylhäällä.',
    videoUrl: 'https://www.youtube.com/watch?v=ph3pddpKzzw',
  },

  // VATSA (ABS)
  {
    id: 'vatsarutistus-taljassa',
    name: 'Vatsarutistus taljassa',
    muscle_groups: ['abs'],
    equipment: 'talja',
    instructions:
      'Polvistu taljaputoamin eteen, ota köysi molemmilla käsillä pään viereen. Rutista vatsalihaksia ja taivuta ylävartalo alas eteenpäin. Palaa hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=HhXl6NAxUAo',
  },
  {
    id: 'vatsarutistus-vatsapenkissa',
    name: 'Vatsarutistus vatsapenkissä',
    muscle_groups: ['abs'],
    equipment: 'penkki',
    instructions:
      'Makaa vatsapenkissä jalat kiinni, kädet ristissä rinnan päällä. Nosta ylävartalo ylös rutistamalla vatsalihaksia. Laske hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=FRzQXeN1hro',
  },
  {
    id: 'vatsarutistus-laitteessa',
    name: 'Vatsarutistus laitteessa',
    muscle_groups: ['abs'],
    equipment: 'laite',
    instructions:
      'Istu laitteessa selkä tukevasti kiinni. Rutista vatsalihaksia ja taivuta ylävartalo eteenpäin. Palaa hallitusti takaisin lähtöasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=_O1xunCfYEM',
  },
  {
    id: 'kierrot-taljassa',
    name: 'Kierrot taljassa',
    muscle_groups: ['abs', 'obliques'],
    equipment: 'talja',
    instructions:
      'Seiso sivuttain taljaputoamiin nähden, pidä kahva molemmilla käsillä. Käännä ylävartalo poispain putkami ja takaisin. Keskity vinolihaksiin.',
    videoUrl: 'https://www.youtube.com/watch?v=pAplQXk3dkU',
  },
  {
    id: 'vatsarutistus',
    name: 'Vatsarutistus',
    muscle_groups: ['abs'],
    equipment: 'kehonpaino',
    instructions:
      'Makaa selällään, polvet koukussa, jalat lattiassa. Nosta olkapäät irti lattiasta rutistamalla vatsalihaksia. Laske hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=xmCHVg4e5Y0',
  },

  // KEHONPAINO / EI VÄLINEITÄ
  {
    id: 'polkkahyppely',
    name: 'Polkkahyppely (Jumping jacks)',
    muscle_groups: ['cardio', 'quads', 'glutes'],
    equipment: 'kehonpaino',
    instructions:
      'Seiso suorassa, jalat yhteen, kädet sivuilla. Hypätessäsi levitä jalat ja nosta kädet ylös pään yläpuolelle. Palaa takaisin lähtöasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=c4DAnQ6DtF8',
  },
  {
    id: 'vuoripunnerrus',
    name: 'Vuoripunnerrus (Mountain climbers)',
    muscle_groups: ['abs', 'quads'],
    equipment: 'kehonpaino',
    instructions:
      'Aloita lankkuasennosta. Vedä vuorotellen polvet kohti rintaa nopeasti, pitäen vatsalihaksia kireinä.',
    videoUrl: 'https://www.youtube.com/watch?v=nmwgirgXLYM',
  },
  {
    id: 'burpee',
    name: 'Burpee',
    muscle_groups: ['cardio', 'quads', 'glutes', 'chest'],
    equipment: 'kehonpaino',
    instructions:
      'Aloita seisomalla. Kyykisty, laske kädet lattialle, hyppää jalat taakse lankkuasentoon. Tee rintapunnerrus, hyppää jalat käsiin ja nouse ylös hypäten.',
    videoUrl: 'https://www.youtube.com/watch?v=TU8QYVW0gDU',
  },
  {
    id: 'korkeat-polvet',
    name: 'Korkeat polvet (High knees)',
    muscle_groups: ['cardio', 'quads', 'glutes'],
    equipment: 'kehonpaino',
    instructions:
      'Juokse paikallaan nostamalla polvet mahdollisimman korkealle. Pidä vauhti tasaisena ja kädet liikkeessä.',
    videoUrl: 'https://www.youtube.com/watch?v=oDdkytliOqQ',
  },
  {
    id: 'lankku',
    name: 'Lankku (Plank)',
    muscle_groups: ['abs'],
    equipment: 'kehonpaino',
    measurementType: 'duration',
    instructions:
      'Aloita käsillä ja varpailla, kyynärpäät suorat. Pidä vartalo suorana linjana pään ja jalkojen välillä. Pidä vatsalihaksia kireinä.',
    videoUrl: 'https://www.youtube.com/watch?v=pSHjTRCQxIw',
  },
  {
    id: 'sivulankku',
    name: 'Sivulankku (Side plank)',
    muscle_groups: ['abs', 'obliques'],
    equipment: 'kehonpaino',
    measurementType: 'duration',
    instructions:
      'Makaat kyljelläsi, nojaa kyynärpäähän. Nosta lantio ylös niin että vartalo on suorassa linjassa. Pidä vatsalihaksia kireinä.',
    videoUrl: 'https://www.youtube.com/watch?v=K2VljzCC16g',
  },
  {
    id: 'hyppykyykky',
    name: 'Hyppykyykky (Jump squat)',
    muscle_groups: ['quads', 'glutes', 'cardio'],
    equipment: 'kehonpaino',
    instructions:
      'Kyykisty alas normaalisti, sitten räjähdysmäisesti hyppää ylös. Laskeudut pehmeästi takaisin kyykkyyn ja toista.',
    videoUrl: 'https://www.youtube.com/watch?v=CVaEhXayLm8',
  },
  {
    id: 'rintapunnerrus',
    name: 'Rintapunnerrus (Push-ups)',
    muscle_groups: ['chest', 'triceps', 'shoulders'],
    equipment: 'kehonpaino',
    instructions:
      'Aloita käsillä ja varpailla, kädet hartioiden alla. Laske rintaa kohti koukistamalla kyynärpäitä. Työnnä takaisin ylös.',
    videoUrl: 'https://www.youtube.com/watch?v=IODxDxX7oi4',
  },
  {
    id: 'istumaannousu',
    name: 'Istumaannousu (Sit-up)',
    muscle_groups: ['abs'],
    equipment: 'kehonpaino',
    instructions:
      'Makaa selällään, polvet koukussa. Nosta ylävartalon ylös kunnes olet istuva-asennossa. Laske hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=1fbU_MkV7NE',
  },

  // PAKARA (GLUTES)
  {
    id: 'jalkaprassi',
    name: 'Jalkaprässi',
    muscle_groups: ['glutes', 'quads', 'hamstrings'],
    equipment: 'laite',
    instructions:
      'Istu jalkaprässilaitteessa, jalat tason päällä hartioiden levyisessä haara-asennossa. Työnnä taso poispain jalgoilla, laske hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=KSx2XcyTkAY',
  },
  {
    id: 'takakyykky',
    name: 'Takakyykky',
    muscle_groups: ['glutes', 'quads', 'hamstrings'],
    equipment: 'tanko',
    instructions:
      'Aseta tanko olkapäiden päälle telineestä. Seiso leveydeltään hartioiden levyisessä haara-asennossa. Kyykisty alas kunnes reidet ovat vaakasuorassa. Nouse takaisin ylös.',
    videoUrl: 'https://www.youtube.com/watch?v=my0tLDaWyDU',
  },
  {
    id: 'romanialainen-maastaveto',
    name: 'Romanialainen maastaveto',
    muscle_groups: ['glutes', 'hamstrings', 'back'],
    equipment: 'tanko',
    instructions:
      'Seiso tanko käsissä edessä, jalat hieman koukussa. Taivuta lantiota taaksepäin ja laske tanko sääriä pitkin alas. Nouse takaisin ojentamalla lantio eteenpäin.',
    videoUrl: 'https://www.youtube.com/watch?v=5zmlnbWb-g4',
  },
  {
    id: 'etukyykky',
    name: 'Etukyykky',
    muscle_groups: ['glutes', 'quads'],
    equipment: 'tanko',
    instructions:
      'Aseta tanko rintakehän eteen, pidä kyynärpäät korkealla. Kyykisty alas pitäen ylävartalo pystyssä. Nouse takaisin ylös.',
    videoUrl: 'https://www.youtube.com/watch?v=v-mQm_droHg',
  },
  {
    id: 'deficit-maastaveto',
    name: 'Deficit maastaveto',
    muscle_groups: ['glutes', 'hamstrings', 'back'],
    equipment: 'tanko',
    instructions:
      'Seiso korokkeella (levy/astinlauta), tanko jalkojen vieressä. Kyykisty alas ja tartu tankoon. Nosta tanko ylös ojentamalla jalat ja selkä. Laske hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=X-uKkAukJVA',
  },
  {
    id: 'maastaveto',
    name: 'Maastaveto',
    muscle_groups: ['glutes', 'hamstrings', 'back'],
    equipment: 'tanko',
    instructions:
      'Seiso tanko jalkojen vieressä. Kyykisty alas ja tartu tankoon. Nosta tanko ylös ojentamalla jalat ja selkä samanaikaisesti. Laske hallitusti takaisin lattialle.',
    videoUrl: 'https://www.youtube.com/watch?v=XxWcirHIwVo',
  },
  {
    id: 'hack-kyykky',
    name: 'Hack-kyykky',
    muscle_groups: ['glutes', 'quads'],
    equipment: 'laite',
    instructions:
      'Asetu hack-kyykky-laitteeseen selkä tukea vasten. Laske alas kyykkyyn kunnes polvet ovat 90 asteen kulmassa. Nouse takaisin ylös.',
    videoUrl: 'https://www.youtube.com/watch?v=4cxt_Tldugw',
  },
  {
    id: 'yhden-jalan-jalkaprassi',
    name: 'Yhden jalan jalkaprässi',
    muscle_groups: ['glutes', 'quads'],
    equipment: 'laite',
    instructions:
      'Tee jalkaprässiä yhdellä jalalla kerrallaan. Tämä lisää tasapainon ja yksipuolisen voiman haasteita. Tee kaikki toistot yhdellä jalalla ennen vaihtoa.',
    videoUrl: 'https://www.youtube.com/watch?v=x4vaHXRfKrg',
  },
  {
    id: 'bulgarialainen-kyykky-tangolla',
    name: 'Bulgarialainen kyykky tangolla',
    muscle_groups: ['glutes', 'quads'],
    equipment: 'tanko',
    instructions:
      'Aseta takimmainen jalka penkin päälle, tanko olkapäillä. Kyykisty etummaisen jalan varassa alas. Nouse takaisin ylös. Vaihda jalkaa sarjojen välissä.',
    videoUrl: 'https://www.youtube.com/watch?v=YkFCiPLdcAE',
  },
  {
    id: 'loitonnukset-laitteessa',
    name: 'Loitonnukset laitteessa',
    muscle_groups: ['glutes'],
    equipment: 'laite',
    instructions:
      'Istu laitteessa, jalat tyynyjä vasten. Loitonna jalkoja toisistaan työntämällä tyynyjä ulkospäin. Purista pakaralihaksia lopussa. Palaa hallitusti takaisin.',
    videoUrl: 'https://www.youtube.com/watch?v=2b97cvyH9sE',
  },

  // ETUREISI (QUADS)
  {
    id: 'polven-ojennus',
    name: 'Polven ojennus',
    muscle_groups: ['quads'],
    equipment: 'laite',
    instructions:
      'Istu laitteessa, sääret tyynyjä vasten. Ojenna jalkoja suoriksi nostamalla tyynyä ylös. Laske hallitusti takaisin lähtöasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=ljO4jkwv8wQ',
  },
  {
    id: 'yhden-jalan-polven-ojennus',
    name: 'Yhden jalan polven ojennus',
    muscle_groups: ['quads'],
    equipment: 'laite',
    instructions:
      'Tee polven ojennus yhdellä jalalla kerrallaan. Tämä mahdollistaa paremman keskittymisen ja tasapainon korjaamisen jalkojen välillä.',
    videoUrl: 'https://www.youtube.com/watch?v=I1F58vIjbvc',
  },

  // TAKAREISI (HAMSTRINGS)
  {
    id: 'polven-koukistus-istuen',
    name: 'Polven koukistus istuen',
    muscle_groups: ['hamstrings'],
    equipment: 'laite',
    instructions:
      'Istu laitteessa, sääret tyynyjä vasten. Koukista jalkoja vetämällä kantapäät kohti pakaroita. Laske hallitusti takaisin lähtöasentoon.',
    videoUrl: 'https://www.youtube.com/watch?v=ELOCsoDSmrg',
  },
  {
    id: 'yhden-jalan-polven-koukistus',
    name: 'Yhden jalan polven koukistus istuen',
    muscle_groups: ['hamstrings'],
    equipment: 'laite',
    instructions:
      'Tee polven koukistus yhdellä jalalla kerrallaan. Tämä mahdollistaa paremman keskittymisen ja tasapainon korjaamisen jalkojen välillä.',
    videoUrl: 'https://www.youtube.com/watch?v=N6FVnaasdq0',
  },

  // POHJE (CALVES)
  {
    id: 'pohjenousut-smith-laitteessa',
    name: 'Pohjenousut Smith-laitteessa',
    muscle_groups: ['calves'],
    equipment: 'Smith-laite',
    instructions:
      'Aseta tanko olkapäille Smith-laitteessa, seiso varpaillasi korokkeen päällä. Nouse varpaillesi mahdollisimman korkealle ja laske kantapäät alas.',
    videoUrl: 'https://www.youtube.com/watch?v=hh5516HCu4k',
  },
  {
    id: 'pohjenousut-jalkaprassissa',
    name: 'Pohjenousut jalkaprässissä',
    muscle_groups: ['calves'],
    equipment: 'laite',
    instructions:
      'Istu jalkaprässilaitteessa, aseta jalat tason alaosaan vain varpaillesi. Työnnä taso varpaillasi ja laske kantapäät alas venytyksen saamiseksi.',
    videoUrl: 'https://www.youtube.com/watch?v=-qsRtp_PbVM',
  },
  {
    id: 'pohjenousut-istuen',
    name: 'Pohjenousut istuen',
    muscle_groups: ['calves'],
    equipment: 'laite',
    instructions:
      'Istu laitteessa, aseta jalat korokkeen päälle varpaillesi, tyyny reisien päällä. Nouse varpaillesi ylös ja laske kantapäät alas.',
    videoUrl: 'https://www.youtube.com/watch?v=esdQSIxteQg',
  },
];
