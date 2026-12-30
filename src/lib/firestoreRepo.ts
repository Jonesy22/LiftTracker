import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { STARTER_WORKOUT_TEMPLATES } from './starterTemplates';
import {
  FIELD_LIMITS,
  type CustomExerciseDoc,
  type LoggedExercise,
  type UserProfile,
  type WeightUnit,
  type WorkoutExerciseTarget,
  type WorkoutSessionDoc,
  type WorkoutTemplate,
} from '../types';

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function makeDocId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now()}_${rand}`.slice(0, 120);
}

function sanitizeExerciseTargets(
  exercises: WorkoutExerciseTarget[]
): WorkoutExerciseTarget[] {
  return exercises.slice(0, FIELD_LIMITS.maxExercisesPerWorkout).map((ex) => ({
    exerciseId: clampString(ex.exerciseId || 'custom', 120) || 'custom',
    name: clampString(ex.name, 120) || 'Exercise',
    primaryMuscle: clampString(ex.primaryMuscle || 'Full Body', FIELD_LIMITS.muscleMax) || 'Full Body',
    equipment: clampString(ex.equipment || 'Body Only', FIELD_LIMITS.equipmentMax) || 'Body Only',
    targetSets: Math.round(clampNumber(ex.targetSets, 1, FIELD_LIMITS.maxSetsPerExercise)),
    targetReps: clampString(String(ex.targetReps || '10'), 20) || '10',
    targetWeight:
      ex.targetWeight === null || !Number.isFinite(ex.targetWeight)
        ? null
        : clampNumber(ex.targetWeight, 0, FIELD_LIMITS.maxWeightPerSet),
    restSeconds: Math.round(
      clampNumber(ex.restSeconds, FIELD_LIMITS.minRestSeconds, FIELD_LIMITS.maxRestSeconds)
    ),
  }));
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const displayName = clampString(user.displayName || 'Lifter', 100);
    const email = clampString(user.email || 'user@example.com', 254);
    await setDoc(ref, {
      uid: user.uid,
      displayName,
      email,
      weightUnit: 'lbs' as WeightUnit,
      defaultRestSeconds: 90,
      autoStartRestTimer: true,
      showWeightColumn: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const created = await getDoc(ref);
    return created.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserSettings(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'weightUnit'
      | 'defaultRestSeconds'
      | 'autoStartRestTimer'
      | 'showWeightColumn'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const safe: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.displayName !== undefined) {
    safe.displayName = clampString(updates.displayName, 100);
  }
  if (updates.weightUnit !== undefined) {
    safe.weightUnit = updates.weightUnit === 'kg' ? 'kg' : 'lbs';
  }
  if (updates.defaultRestSeconds !== undefined) {
    safe.defaultRestSeconds = Math.round(
      clampNumber(
        updates.defaultRestSeconds,
        FIELD_LIMITS.minRestSeconds,
        FIELD_LIMITS.maxRestSeconds
      )
    );
  }
  if (updates.autoStartRestTimer !== undefined) {
    safe.autoStartRestTimer = Boolean(updates.autoStartRestTimer);
  }
  if (updates.showWeightColumn !== undefined) {
    safe.showWeightColumn = Boolean(updates.showWeightColumn);
  }
  try {
    await updateDoc(ref, safe);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchWorkouts(uid: string): Promise<WorkoutTemplate[]> {
  const path = `users/${uid}/workouts`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<WorkoutTemplate, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createWorkout(
  uid: string,
  data: { name: string; notes: string; exercises: WorkoutExerciseTarget[] }
): Promise<string> {
  const id = makeDocId('wk');
  const path = `users/${uid}/workouts/${id}`;
  const safeName = clampString(data.name, FIELD_LIMITS.workoutNameMax);
  if (!safeName) {
    throw new Error('Workout name is required.');
  }
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      name: safeName,
      notes: clampString(data.notes, FIELD_LIMITS.workoutNotesMax),
      exercises: sanitizeExerciseTargets(data.exercises),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWorkout(
  uid: string,
  workoutId: string,
  data: { name: string; notes: string; exercises: WorkoutExerciseTarget[] }
): Promise<void> {
  const path = `users/${uid}/workouts/${workoutId}`;
  const safeName = clampString(data.name, FIELD_LIMITS.workoutNameMax);
  if (!safeName) {
    throw new Error('Workout name is required.');
  }
  try {
    await updateDoc(doc(db, path), {
      name: safeName,
      notes: clampString(data.notes, FIELD_LIMITS.workoutNotesMax),
      exercises: sanitizeExerciseTargets(data.exercises),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWorkout(
  uid: string,
  workoutId: string
): Promise<void> {
  const path = `users/${uid}/workouts/${workoutId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadStarterWorkouts(uid: string): Promise<void> {
  const path = `users/${uid}/workouts`;
  try {
    const batch = writeBatch(db);
    for (const tpl of STARTER_WORKOUT_TEMPLATES) {
      const id = makeDocId('wk');
      const ref = doc(db, path, id);
      batch.set(ref, {
        ownerId: uid,
        name: clampString(tpl.name, FIELD_LIMITS.workoutNameMax),
        notes: clampString(tpl.notes, FIELD_LIMITS.workoutNotesMax),
        exercises: sanitizeExerciseTargets(tpl.exercises),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCustomExercises(
  uid: string
): Promise<CustomExerciseDoc[]> {
  const path = `users/${uid}/customExercises`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('name', 'asc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CustomExerciseDoc, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCustomExercise(
  uid: string,
  data: {
    name: string;
    primaryMuscle: string;
    equipment: string;
    category: string;
    instructions: string;
  }
): Promise<string> {
  const id = makeDocId('ex');
  const path = `users/${uid}/customExercises/${id}`;
  const safeName = clampString(data.name, FIELD_LIMITS.exerciseNameMax);
  if (!safeName) {
    throw new Error('Exercise name is required.');
  }
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      name: safeName,
      primaryMuscle: clampString(data.primaryMuscle, FIELD_LIMITS.muscleMax) || 'Full Body',
      equipment: clampString(data.equipment, FIELD_LIMITS.equipmentMax) || 'Body Only',
      category: clampString(data.category, FIELD_LIMITS.categoryMax) || 'Strength',
      instructions: clampString(data.instructions, FIELD_LIMITS.instructionsMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCustomExercise(
  uid: string,
  exerciseId: string,
  data: {
    name: string;
    primaryMuscle: string;
    equipment: string;
    category: string;
    instructions: string;
  }
): Promise<void> {
  const path = `users/${uid}/customExercises/${exerciseId}`;
  const safeName = clampString(data.name, FIELD_LIMITS.exerciseNameMax);
  if (!safeName) {
    throw new Error('Exercise name is required.');
  }
  try {
    await updateDoc(doc(db, path), {
      name: safeName,
      primaryMuscle: clampString(data.primaryMuscle, FIELD_LIMITS.muscleMax) || 'Full Body',
      equipment: clampString(data.equipment, FIELD_LIMITS.equipmentMax) || 'Body Only',
      category: clampString(data.category, FIELD_LIMITS.categoryMax) || 'Strength',
      instructions: clampString(data.instructions, FIELD_LIMITS.instructionsMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomExercise(
  uid: string,
  exerciseId: string
): Promise<void> {
  const path = `users/${uid}/customExercises/${exerciseId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchSessions(uid: string): Promise<WorkoutSessionDoc[]> {
  const path = `users/${uid}/sessions`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('completedAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<WorkoutSessionDoc, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveWorkoutSession(
  uid: string,
  payload: {
    workoutId: string;
    workoutName: string;
    startedAtMs: number;
    durationSeconds: number;
    weightUnit: WeightUnit;
    exercises: LoggedExercise[];
    workoutExists: boolean;
  }
): Promise<string> {
  const sessionId = makeDocId('ses');
  const sessionPath = `users/${uid}/sessions/${sessionId}`;

  const safeExercises = payload.exercises
    .slice(0, FIELD_LIMITS.maxExercisesPerWorkout)
    .map((ex) => ({
      exerciseId: clampString(ex.exerciseId, 120) || 'custom',
      name: clampString(ex.name, 120) || 'Exercise',
      primaryMuscle: clampString(ex.primaryMuscle || 'Full Body', FIELD_LIMITS.muscleMax) || 'Full Body',
      equipment: clampString(ex.equipment || 'Body Only', FIELD_LIMITS.equipmentMax) || 'Body Only',
      sets: ex.sets.slice(0, FIELD_LIMITS.maxSetsPerExercise).map((s, idx) => ({
        setNumber: idx + 1,
        reps: Math.round(clampNumber(s.reps, 0, FIELD_LIMITS.maxRepsPerSet)),
        weight: clampNumber(s.weight, 0, FIELD_LIMITS.maxWeightPerSet),
        completed: Boolean(s.completed),
      })),
    }));

  let totalSetsCompleted = 0;
  let totalReps = 0;
  let totalVolume = 0;

  for (const ex of safeExercises) {
    for (const s of ex.sets) {
      if (s.completed) {
        totalSetsCompleted += 1;
        totalReps += s.reps;
        totalVolume += s.reps * s.weight;
      }
    }
  }

  const safeWorkoutId = FIELD_LIMITS.idPattern.test(payload.workoutId)
    ? payload.workoutId.slice(0, 128)
    : 'quick_workout';

  try {
    await setDoc(doc(db, sessionPath), {
      ownerId: uid,
      workoutId: safeWorkoutId,
      workoutName: clampString(payload.workoutName, FIELD_LIMITS.workoutNameMax) || 'Workout',
      startedAt: Timestamp.fromMillis(payload.startedAtMs),
      completedAt: serverTimestamp(),
      durationSeconds: Math.round(clampNumber(payload.durationSeconds, 0, 86400)),
      totalSetsCompleted: clampNumber(totalSetsCompleted, 0, 500),
      totalReps: clampNumber(totalReps, 0, 10000),
      totalVolume: Math.round(clampNumber(totalVolume, 0, 5000000)),
      weightUnit: payload.weightUnit === 'kg' ? 'kg' : 'lbs',
      exercises: safeExercises,
    });

    if (payload.workoutExists && FIELD_LIMITS.idPattern.test(payload.workoutId)) {
      const workoutPath = `users/${uid}/workouts/${payload.workoutId}`;
      try {
        await updateDoc(doc(db, workoutPath), {
          lastCompletedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Template might have been deleted while session was running; keep saved session.
      }
    }

    return sessionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, sessionPath);
  }
}

export async function deleteSession(
  uid: string,
  sessionId: string
): Promise<void> {
  const path = `users/${uid}/sessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
