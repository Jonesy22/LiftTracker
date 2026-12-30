import { Timestamp } from 'firebase/firestore';

export type WeightUnit = 'lbs' | 'kg';

export type AppTab = 'workouts' | 'library' | 'progress' | 'settings';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  weightUnit: WeightUnit;
  defaultRestSeconds: number;
  autoStartRestTimer: boolean;
  showWeightColumn: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ExerciseCatalogItem {
  id: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string;
  category: string;
  level: string;
  instructions: string[];
  isCustom?: boolean;
}

export interface CustomExerciseDoc {
  id: string;
  ownerId: string;
  name: string;
  primaryMuscle: string;
  equipment: string;
  category: string;
  instructions: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface WorkoutExerciseTarget {
  exerciseId: string;
  name: string;
  primaryMuscle: string;
  equipment: string;
  targetSets: number;
  targetReps: string;
  targetWeight: number | null;
  restSeconds: number;
}

export interface WorkoutTemplate {
  id: string;
  ownerId: string;
  name: string;
  notes: string;
  exercises: WorkoutExerciseTarget[];
  lastCompletedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface LoggedSet {
  setNumber: number;
  reps: number;
  weight: number;
  completed: boolean;
}

export interface LoggedExercise {
  exerciseId: string;
  name: string;
  primaryMuscle: string;
  equipment: string;
  sets: LoggedSet[];
}

export interface ActiveSessionDraft {
  workoutId: string;
  workoutName: string;
  startedAtMs: number;
  exercises: Array<{
    exerciseId: string;
    name: string;
    primaryMuscle: string;
    equipment: string;
    restSeconds: number;
    targetReps: string;
    sets: LoggedSet[];
  }>;
}

export interface WorkoutSessionDoc {
  id: string;
  ownerId: string;
  workoutId: string;
  workoutName: string;
  startedAt: Timestamp;
  completedAt: Timestamp;
  durationSeconds: number;
  totalSetsCompleted: number;
  totalReps: number;
  totalVolume: number;
  weightUnit: WeightUnit;
  exercises: LoggedExercise[];
}

export const FIELD_LIMITS = {
  workoutNameMax: 80,
  workoutNotesMax: 400,
  maxExercisesPerWorkout: 40,
  exerciseNameMax: 100,
  muscleMax: 40,
  equipmentMax: 40,
  categoryMax: 40,
  instructionsMax: 1000,
  minRestSeconds: 10,
  maxRestSeconds: 600,
  maxSetsPerExercise: 20,
  maxRepsPerSet: 999,
  maxWeightPerSet: 2500,
  idPattern: /^[a-zA-Z0-9_-]+$/,
} as const;
