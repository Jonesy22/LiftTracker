import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  type ExerciseCatalogItem,
  type WeightUnit,
  type WorkoutExerciseTarget,
  type WorkoutTemplate,
} from '../types';
import { ExercisePickerModal } from './ExercisePickerModal';

interface WorkoutEditorProps {
  initialWorkout: WorkoutTemplate | null;
  weightUnit: WeightUnit;
  defaultRestSeconds: number;
  exercisesCatalog: ExerciseCatalogItem[];
  catalogSource: 'remote' | 'cache' | 'fallback';
  catalogLoading: boolean;
  onSave: (data: {
    id?: string;
    name: string;
    notes: string;
    exercises: WorkoutExerciseTarget[];
  }) => Promise<void>;
  onCancel: () => void;
  onCreateCustomExercise: (data: {
    name: string;
    primaryMuscle: string;
    equipment: string;
    category: string;
    instructions: string;
  }) => Promise<ExerciseCatalogItem>;
}

export const WorkoutEditor: React.FC<WorkoutEditorProps> = ({
  initialWorkout,
  weightUnit,
  defaultRestSeconds,
  exercisesCatalog,
  catalogSource,
  catalogLoading,
  onSave,
  onCancel,
  onCreateCustomExercise,
}) => {
  const [name, setName] = useState(initialWorkout?.name || '');
  const [notes, setNotes] = useState(initialWorkout?.notes || '');
  const [exercises, setExercises] = useState<WorkoutExerciseTarget[]>(
    initialWorkout?.exercises || []
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedIds = useMemo(
    () => new Set(exercises.map((e) => e.exerciseId)),
    [exercises]
  );

  const handleAddExercise = (item: ExerciseCatalogItem) => {
    if (exercises.length >= FIELD_LIMITS.maxExercisesPerWorkout) {
      setError(`Max ${FIELD_LIMITS.maxExercisesPerWorkout} exercises per workout.`);
      setPickerOpen(false);
      return;
    }
    setExercises((prev) => [
      ...prev,
      {
        exerciseId: item.id,
        name: item.name,
        primaryMuscle: item.primaryMuscle,
        equipment: item.equipment,
        targetSets: 3,
        targetReps: '10',
        targetWeight: null,
        restSeconds: defaultRestSeconds,
      },
    ]);
    setPickerOpen(false);
    setError(null);
  };

  const updateRow = (
    index: number,
    patch: Partial<WorkoutExerciseTarget>
  ) => {
    setExercises((prev) =>
      prev.map((row, i) => (i === index ? { ...row, ...patch } : row))
    );
  };

  const moveRow = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= exercises.length) return;
    setExercises((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removeRow = (index: number) => {
    setExercises((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Give your workout a name first.');
      return;
    }
    if (exercises.length === 0) {
      setError('Add at least one exercise to save this workout.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave({
        id: initialWorkout?.id,
        name: trimmedName,
        notes: notes.trim(),
        exercises,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save workout.');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6 pb-24">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Back to workouts"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#131519] border border-white/10 text-[#F4F5F7] hover:bg-[#1A1D23] shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-3xl font-bold tracking-tight truncate">
            {initialWorkout ? 'Edit workout' : 'New workout'}
          </h1>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold hover:bg-[#D4F755] transition-colors disabled:opacity-60 shrink-0 whitespace-nowrap cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      {error && (
        <p className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      {/* Name & Notes */}
      <div className="rounded-2xl bg-[#131519] border border-white/8 p-5 space-y-4">
        <div>
          <label
            htmlFor="workout-name"
            className="block text-xs font-medium text-[#939AA8] mb-1.5"
          >
            Workout name
          </label>
          <input
            id="workout-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={FIELD_LIMITS.workoutNameMax}
            placeholder="e.g., Upper Body A, Push Day, Quick Full Body"
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#0A0B0D] border border-white/12 text-base font-medium text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8F135]"
          />
        </div>
        <div>
          <label
            htmlFor="workout-notes"
            className="block text-xs font-medium text-[#939AA8] mb-1.5"
          >
            Notes (optional)
          </label>
          <input
            id="workout-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={FIELD_LIMITS.workoutNotesMax}
            placeholder="Focus cues, warm-up reminders..."
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#0A0B0D] border border-white/12 text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8F135]"
          />
        </div>
      </div>

      {/* Exercises List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-[#F4F5F7]">
            Exercises
            <span className="ml-2 text-base font-mono-num font-normal text-[#939AA8]">
              {exercises.length}
            </span>
          </h2>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl border border-white/15 bg-[#131519] text-xs font-semibold text-[#F4F5F7] hover:bg-[#1A1D23] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#C8F135]" />
            Add exercise
          </button>
        </div>

        {exercises.length === 0 ? (
          <div className="rounded-2xl bg-[#131519] border border-dashed border-white/15 p-10 text-center space-y-4">
            <p className="text-sm text-[#939AA8]">
              No exercises yet. Search 800+ gym lifts or create your own.
            </p>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold hover:bg-[#D4F755] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Browse exercise library
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {exercises.map((ex, idx) => (
              <div
                key={`${ex.exerciseId}-${idx}`}
                className="rounded-2xl bg-[#131519] border border-white/8 p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono-num text-xs text-[#C8F135]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h3 className="text-base font-semibold text-[#F4F5F7] truncate">
                        {ex.name}
                      </h3>
                    </div>
                    <p className="text-xs text-[#939AA8] mt-0.5 pl-6">
                      {ex.primaryMuscle} · {ex.equipment}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveRow(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move up"
                      className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg text-[#939AA8] hover:text-[#F4F5F7] hover:bg-white/6 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveRow(idx, 1)}
                      disabled={idx === exercises.length - 1}
                      aria-label="Move down"
                      className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg text-[#939AA8] hover:text-[#F4F5F7] hover:bg-white/6 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      aria-label="Remove exercise"
                      className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg text-[#939AA8] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Sets / Reps / Optional Weight / Rest */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-[#939AA8] mb-1">
                      Sets
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={FIELD_LIMITS.maxSetsPerExercise}
                      value={ex.targetSets}
                      onChange={(e) =>
                        updateRow(idx, {
                          targetSets: Math.max(
                            1,
                            Math.min(
                              FIELD_LIMITS.maxSetsPerExercise,
                              Number(e.target.value) || 1
                            )
                          ),
                        })
                      }
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#0A0B0D] border border-white/10 font-mono-num text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#939AA8] mb-1">
                      Reps
                    </label>
                    <input
                      type="text"
                      maxLength={20}
                      value={ex.targetReps}
                      onChange={(e) =>
                        updateRow(idx, { targetReps: e.target.value })
                      }
                      placeholder="10"
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#0A0B0D] border border-white/10 font-mono-num text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#939AA8] mb-1">
                      Weight ({weightUnit})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      max={FIELD_LIMITS.maxWeightPerSet}
                      value={ex.targetWeight ?? ''}
                      onChange={(e) =>
                        updateRow(idx, {
                          targetWeight:
                            e.target.value === ''
                              ? null
                              : Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      placeholder="Optional"
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#0A0B0D] border border-white/10 font-mono-num text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#C8F135]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#939AA8] mb-1">
                      Rest (sec)
                    </label>
                    <input
                      type="number"
                      min={FIELD_LIMITS.minRestSeconds}
                      max={FIELD_LIMITS.maxRestSeconds}
                      step={5}
                      value={ex.restSeconds}
                      onChange={(e) =>
                        updateRow(idx, {
                          restSeconds: Math.max(
                            FIELD_LIMITS.minRestSeconds,
                            Math.min(
                              FIELD_LIMITS.maxRestSeconds,
                              Number(e.target.value) || defaultRestSeconds
                            )
                          ),
                        })
                      }
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#0A0B0D] border border-white/10 font-mono-num text-sm text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
                    />
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="w-full min-h-[48px] rounded-xl border border-dashed border-white/15 text-sm font-medium text-[#939AA8] hover:text-[#F4F5F7] hover:border-white/30 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add another exercise
            </button>
          </div>
        )}
      </div>

      <ExercisePickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        exercises={exercisesCatalog}
        catalogSource={catalogSource}
        loading={catalogLoading}
        alreadySelectedIds={selectedIds}
        onSelect={handleAddExercise}
        onCreateCustom={onCreateCustomExercise}
      />
    </form>
  );
};
