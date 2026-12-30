import type { WorkoutExerciseTarget } from '../types';

export interface StarterTemplateSeed {
  name: string;
  notes: string;
  exercises: WorkoutExerciseTarget[];
}

export const STARTER_WORKOUT_TEMPLATES: StarterTemplateSeed[] = [
  {
    name: 'Push Day',
    notes: 'Chest, shoulders, and triceps focused strength session.',
    exercises: [
      { exerciseId: 'Barbell_Bench_Press_-_Medium_Grip', name: 'Barbell Bench Press', primaryMuscle: 'Chest', equipment: 'Barbell', targetSets: 4, targetReps: '8', targetWeight: 135, restSeconds: 120 },
      { exerciseId: 'Incline_Dumbbell_Press', name: 'Incline Dumbbell Press', primaryMuscle: 'Chest', equipment: 'Dumbbell', targetSets: 3, targetReps: '10', targetWeight: 50, restSeconds: 90 },
      { exerciseId: 'Dumbbell_Shoulder_Press', name: 'Seated Dumbbell Press', primaryMuscle: 'Shoulders', equipment: 'Dumbbell', targetSets: 3, targetReps: '10', targetWeight: 40, restSeconds: 90 },
      { exerciseId: 'Side_Lateral_Raise', name: 'Dumbbell Lateral Raise', primaryMuscle: 'Shoulders', equipment: 'Dumbbell', targetSets: 3, targetReps: '15', targetWeight: 15, restSeconds: 60 },
      { exerciseId: 'Triceps_Pushdown_-_Rope_Attachment', name: 'Rope Triceps Pushdown', primaryMuscle: 'Triceps', equipment: 'Cable', targetSets: 3, targetReps: '12', targetWeight: 45, restSeconds: 60 },
    ],
  },
  {
    name: 'Pull Day',
    notes: 'Upper back thickness, lats, rear delts, and biceps.',
    exercises: [
      { exerciseId: 'Wide-Grip_Lat_Pulldown', name: 'Lat Pulldown', primaryMuscle: 'Lats', equipment: 'Cable', targetSets: 4, targetReps: '10', targetWeight: 110, restSeconds: 90 },
      { exerciseId: 'Seated_Cable_Rows', name: 'Seated Cable Row', primaryMuscle: 'Middle Back', equipment: 'Cable', targetSets: 3, targetReps: '10', targetWeight: 100, restSeconds: 90 },
      { exerciseId: 'One-Arm_Dumbbell_Row', name: 'One-Arm Dumbbell Row', primaryMuscle: 'Middle Back', equipment: 'Dumbbell', targetSets: 3, targetReps: '10', targetWeight: 55, restSeconds: 75 },
      { exerciseId: 'Face_Pull', name: 'Cable Face Pull', primaryMuscle: 'Shoulders', equipment: 'Cable', targetSets: 3, targetReps: '15', targetWeight: 35, restSeconds: 60 },
      { exerciseId: 'Hammer_Curls', name: 'Hammer Curls', primaryMuscle: 'Biceps', equipment: 'Dumbbell', targetSets: 3, targetReps: '12', targetWeight: 25, restSeconds: 60 },
    ],
  },
  {
    name: 'Leg Day',
    notes: 'Quads, hamstrings, glutes, and calves.',
    exercises: [
      { exerciseId: 'Barbell_Full_Squat', name: 'Barbell Back Squat', primaryMuscle: 'Quadriceps', equipment: 'Barbell', targetSets: 4, targetReps: '8', targetWeight: 155, restSeconds: 150 },
      { exerciseId: 'Romanian_Deadlift', name: 'Romanian Deadlift', primaryMuscle: 'Hamstrings', equipment: 'Barbell', targetSets: 3, targetReps: '10', targetWeight: 135, restSeconds: 120 },
      { exerciseId: 'Leg_Press', name: 'Leg Press', primaryMuscle: 'Quadriceps', equipment: 'Machine', targetSets: 3, targetReps: '12', targetWeight: 270, restSeconds: 90 },
      { exerciseId: 'Lying_Leg_Curls', name: 'Lying Leg Curls', primaryMuscle: 'Hamstrings', equipment: 'Machine', targetSets: 3, targetReps: '12', targetWeight: 80, restSeconds: 75 },
      { exerciseId: 'Standing_Calf_Raises', name: 'Standing Calf Raise', primaryMuscle: 'Calves', equipment: 'Machine', targetSets: 4, targetReps: '15', targetWeight: 120, restSeconds: 60 },
    ],
  },
];
