import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Plus,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { formatDuration } from '../lib/sound';
import {
  FIELD_LIMITS,
  type ActiveSessionDraft,
  type ExerciseCatalogItem,
  type WeightUnit,
  type WorkoutSessionDoc,
} from '../types';
import { ExercisePickerModal } from './ExercisePickerModal';

interface ActiveSessionViewProps {
  draft: ActiveSessionDraft;
  weightUnit: WeightUnit;
  showWeightColumn: boolean;
  defaultRestSeconds: number;
  sessions: WorkoutSessionDoc[];
  exercisesCatalog: ExerciseCatalogItem[];
  catalogSource: 'remote' | 'cache' | 'fallback';
  catalogLoading: boolean;
  onChangeDraft: (next: ActiveSessionDraft) => void;
  onToggleWeightColumn: () => void;
  onSetCompleted: (restSeconds: number) => void;
  onOpenTimer: () => void;
  onFinish: (durationSeconds: number) => Promise<void>;
  onDiscard: () => void;
  onCreateCustomExercise: (data: {
    name: string;
    primaryMuscle: string;
    equipment: string;
    category: string;
    instructions: string;
  }) => Promise<ExerciseCatalogItem>;
}

export const ActiveSessionView: React.FC<ActiveSessionViewProps> = ({
  draft,
  weightUnit,
  showWeightColumn,
  defaultRestSeconds,
  sessions,
  exercisesCatalog,
  catalogSource,
  catalogLoading,
  onChangeDraft,
  onToggleWeightColumn,
  onSetCompleted,
  onOpenTimer,
  onFinish,
  onDiscard,
  onCreateCustomExercise,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(() =>
    Math.max(0, Math.floor((Date.now() - draft.startedAtMs) / 1000))
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - draft.startedAtMs) / 1000))
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [draft.startedAtMs]);

  // Previous best / last session reference per exercise ID
  const lastPerformanceMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const ses of sessions) {
      for (const ex of ses.exercises) {
        if (!map.has(ex.exerciseId)) {
          const refs = ex.sets
            .filter((s) => s.completed)
            .map((s) =>
              s.weight > 0 ? `${s.weight}×${s.reps}` : `${s.reps} reps`
            );
          if (refs.length > 0) map.set(ex.exerciseId, refs);
        }
      }
    }
    return map;
  }, [sessions]);

  const stats = useMemo(() => {
    let completedSets = 0;
    let totalSets = 0;
    let totalVolume = 0;
    for (const ex of draft.exercises) {
      for (const s of ex.sets) {
        totalSets += 1;
        if (s.completed) {
          completedSets += 1;
          totalVolume += s.reps * s.weight;
        }
      }
    }
    return { completedSets, totalSets, totalVolume: Math.round(totalVolume) };
  }, [draft.exercises]);

  const updateSet = (
    exIdx: number,
    setIdx: number,
    patch: { reps?: number; weight?: number; completed?: boolean }
  ) => {
    const nextExercises = draft.exercises.map((ex, i) => {
      if (i !== exIdx) return ex;
      const nextSets = ex.sets.map((s, j) =>
        j === setIdx ? { ...s, ...patch } : s
      );
      return { ...ex, sets: nextSets };
    });
    onChangeDraft({ ...draft, exercises: nextExercises });

    if (patch.completed === true) {
      onSetCompleted(draft.exercises[exIdx].restSeconds || defaultRestSeconds);
    }
  };

  const addSet = (exIdx: number) => {
    const ex = draft.exercises[exIdx];
    if (ex.sets.length >= FIELD_LIMITS.maxSetsPerExercise) return;
    const prev = ex.sets[ex.sets.length - 1];
    const nextSet = {
      setNumber: ex.sets.length + 1,
      reps: prev ? prev.reps : 10,
      weight: prev ? prev.weight : 0,
      completed: false,
    };
    const nextExercises = draft.exercises.map((item, i) =>
      i === exIdx ? { ...item, sets: [...item.sets, nextSet] } : item
    );
    onChangeDraft({ ...draft, exercises: nextExercises });
  };

  const removeSet = (exIdx: number, setIdx: number) => {
    const nextExercises = draft.exercises.map((item, i) => {
      if (i !== exIdx || item.sets.length <= 1) return item;
      const filtered = item.sets
        .filter((_, j) => j !== setIdx)
        .map((s, k) => ({ ...s, setNumber: k + 1 }));
      return { ...item, sets: filtered };
    });
    onChangeDraft({ ...draft, exercises: nextExercises });
  };

  const addExerciseToSession = (item: ExerciseCatalogItem) => {
    if (draft.exercises.length >= FIELD_LIMITS.maxExercisesPerWorkout) {
      setPickerOpen(false);
      return;
    }
    onChangeDraft({
      ...draft,
      exercises: [
        ...draft.exercises,
        {
          exerciseId: item.id,
          name: item.name,
          primaryMuscle: item.primaryMuscle,
          equipment: item.equipment,
          restSeconds: defaultRestSeconds,
          targetReps: '10',
          sets: [
            { setNumber: 1, reps: 10, weight: 0, completed: false },
            { setNumber: 2, reps: 10, weight: 0, completed: false },
            { setNumber: 3, reps: 10, weight: 0, completed: false },
          ],
        },
      ],
    });
    setPickerOpen(false);
  };

  const handleFinish = async () => {
    if (stats.completedSets === 0) {
      setError('Check off at least one completed set before finishing.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onFinish(elapsedSeconds);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save session.');
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 pb-36">
      {/* Compact Active Header */}
      <div className="rounded-2xl bg-[#131519] border border-white/10 p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-bold text-[#F4F5F7] leading-tight truncate">
              {draft.workoutName}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#939AA8] mt-1 font-mono-num">
              <span>{formatDuration(elapsedSeconds)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {stats.completedSets}/{stats.totalSets} sets
              </span>
              {showWeightColumn && stats.totalVolume > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {stats.totalVolume.toLocaleString()} {weightUnit}
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleFinish()}
            disabled={saving}
            className="min-h-[44px] px-5 rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold hover:bg-[#D4F755] transition-colors shrink-0 whitespace-nowrap disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Finish'}
          </button>
        </div>

        {/* Utility row: keeps logging minimal & distraction-free */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/8">
          <button
            type="button"
            onClick={onToggleWeightColumn}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-white/6 text-xs font-medium text-[#F4F5F7] hover:bg-white/12 transition-colors cursor-pointer"
          >
            {showWeightColumn ? (
              <Eye className="w-3.5 h-3.5 text-[#C8F135]" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-[#939AA8]" />
            )}
            {showWeightColumn ? 'Weight shown' : 'Reps only'}
          </button>
          <button
            type="button"
            onClick={onOpenTimer}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-white/6 text-xs font-medium text-[#F4F5F7] hover:bg-white/12 transition-colors cursor-pointer"
          >
            <Timer className="w-3.5 h-3.5 text-[#C8F135]" />
            Rest timer
          </button>
          <button
            type="button"
            onClick={() => setConfirmDiscard(true)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg text-xs font-medium text-[#939AA8] hover:text-rose-400 hover:bg-rose-500/10 transition-colors ml-auto cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Discard
          </button>
        </div>
      </div>

      {error && (
        <p className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      {/* Exercise Cards */}
      <div className="space-y-4">
        {draft.exercises.map((ex, exIdx) => {
          const prevRefs = lastPerformanceMap.get(ex.exerciseId) || [];
          return (
            <section
              key={`${ex.exerciseId}-${exIdx}`}
              className="rounded-2xl bg-[#131519] border border-white/8 overflow-hidden"
            >
              <div className="px-4 sm:px-5 pt-4 pb-3 flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-[#F4F5F7] truncate">
                    {ex.name}
                  </h2>
                  <p className="text-xs text-[#939AA8] mt-0.5">
                    {ex.primaryMuscle} · {ex.equipment} · Rest{' '}
                    <span className="font-mono-num">{ex.restSeconds}s</span>
                  </p>
                </div>
              </div>

              {/* Column Headers */}
              <div
                className={`grid items-center gap-2 px-4 sm:px-5 py-2 text-[11px] font-medium text-[#939AA8] border-y border-white/6 ${
                  showWeightColumn
                    ? 'grid-cols-[36px_1fr_84px_76px_48px]'
                    : 'grid-cols-[36px_1fr_92px_48px]'
                }`}
              >
                <span>Set</span>
                <span>Prev</span>
                {showWeightColumn && (
                  <span className="text-center">{weightUnit}</span>
                )}
                <span className="text-center">Reps</span>
                <span className="text-center">Done</span>
              </div>

              {/* Set Rows */}
              <div className="divide-y divide-white/5">
                {ex.sets.map((set, setIdx) => (
                  <div
                    key={setIdx}
                    className={`grid items-center gap-2 px-4 sm:px-5 py-2 transition-colors ${
                      set.completed ? 'bg-[#C8F135]/[0.06]' : ''
                    } ${
                      showWeightColumn
                        ? 'grid-cols-[36px_1fr_84px_76px_48px]'
                        : 'grid-cols-[36px_1fr_92px_48px]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => removeSet(exIdx, setIdx)}
                      title={ex.sets.length > 1 ? 'Tap to remove set' : 'Set 1'}
                      className="font-mono-num text-sm font-semibold text-[#939AA8] hover:text-rose-400 text-left min-h-[44px] flex items-center cursor-pointer"
                    >
                      {set.setNumber}
                    </button>

                    <span className="font-mono-num text-xs text-[#6B7280] truncate">
                      {prevRefs[setIdx] || '—'}
                    </span>

                    {showWeightColumn && (
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        max={FIELD_LIMITS.maxWeightPerSet}
                        value={set.weight === 0 ? '' : set.weight}
                        onChange={(e) =>
                          updateSet(exIdx, setIdx, {
                            weight: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        placeholder="0"
                        className="w-full min-h-[44px] px-2 rounded-xl bg-[#0A0B0D] border border-white/10 text-center font-mono-num text-sm font-medium text-[#F4F5F7] placeholder:text-[#4B5563] focus:outline-none focus:border-[#C8F135]"
                      />
                    )}

                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={FIELD_LIMITS.maxRepsPerSet}
                      value={set.reps === 0 ? '' : set.reps}
                      onChange={(e) =>
                        updateSet(exIdx, setIdx, {
                          reps: Math.max(
                            0,
                            Math.min(
                              FIELD_LIMITS.maxRepsPerSet,
                              Math.round(Number(e.target.value) || 0)
                            )
                          ),
                        })
                      }
                      placeholder={ex.targetReps}
                      className="w-full min-h-[44px] px-2 rounded-xl bg-[#0A0B0D] border border-white/10 text-center font-mono-num text-sm font-medium text-[#F4F5F7] placeholder:text-[#4B5563] focus:outline-none focus:border-[#C8F135]"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        updateSet(exIdx, setIdx, { completed: !set.completed })
                      }
                      aria-label={
                        set.completed ? 'Mark set incomplete' : 'Complete set'
                      }
                      className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-all active:scale-95 cursor-pointer ${
                        set.completed
                          ? 'bg-[#C8F135] text-[#0A0B0D]'
                          : 'bg-white/8 text-[#939AA8] hover:bg-white/15'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="px-4 sm:px-5 py-2.5 border-t border-white/6">
                <button
                  type="button"
                  onClick={() => addSet(exIdx)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-semibold text-[#C8F135] hover:text-[#D4F755] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add set
                </button>
              </div>
            </section>
          );
        })}

        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="w-full min-h-[48px] rounded-xl border border-dashed border-white/15 text-sm font-medium text-[#939AA8] hover:text-[#F4F5F7] hover:border-white/30 transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add exercise to session
        </button>
      </div>

      {/* Discard Confirmation Modal */}
      {confirmDiscard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#131519] border border-white/12 p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold text-[#F4F5F7]">
              Discard this workout?
            </h3>
            <p className="text-sm text-[#939AA8] leading-relaxed">
              Your logged sets from this active session won't be saved to
              history.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-white/8 text-sm font-semibold text-[#F4F5F7] hover:bg-white/14 cursor-pointer"
              >
                Keep going
              </button>
              <button
                type="button"
                onClick={onDiscard}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-500 text-white text-sm font-semibold hover:bg-rose-600 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      <ExercisePickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        exercises={exercisesCatalog}
        catalogSource={catalogSource}
        loading={catalogLoading}
        onSelect={addExerciseToSession}
        onCreateCustom={onCreateCustomExercise}
      />
    </div>
  );
};
