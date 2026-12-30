import React, { useState } from 'react';
import {
  Copy,
  Dumbbell,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { formatRelativeDate } from '../lib/sound';
import type { WorkoutTemplate } from '../types';

interface WorkoutsViewProps {
  workouts: WorkoutTemplate[];
  loading: boolean;
  hasActiveDraft: boolean;
  activeDraftName?: string;
  onResumeDraft: () => void;
  onNewWorkout: () => void;
  onStartWorkout: (workout: WorkoutTemplate) => void;
  onEditWorkout: (workout: WorkoutTemplate) => void;
  onDuplicateWorkout: (workout: WorkoutTemplate) => Promise<void>;
  onDeleteWorkout: (workoutId: string) => Promise<void>;
  onLoadStarters: () => Promise<void>;
}

export const WorkoutsView: React.FC<WorkoutsViewProps> = ({
  workouts,
  loading,
  hasActiveDraft,
  activeDraftName,
  onResumeDraft,
  onNewWorkout,
  onStartWorkout,
  onEditWorkout,
  onDuplicateWorkout,
  onDeleteWorkout,
  onLoadStarters,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [loadingStarters, setLoadingStarters] = useState(false);

  const handleLoadStarters = async () => {
    setLoadingStarters(true);
    try {
      await onLoadStarters();
    } finally {
      setLoadingStarters(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Primary Action */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight leading-none text-[#F4F5F7]">
            Workouts
          </h1>
          <p className="text-sm text-[#939AA8] mt-1.5">
            {workouts.length === 0
              ? 'Create unlimited named routines for the gym.'
              : `${workouts.length} saved ${workouts.length === 1 ? 'routine' : 'routines'}`}
          </p>
        </div>

        <button
          type="button"
          onClick={onNewWorkout}
          className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold hover:bg-[#D4F755] active:scale-[0.99] transition whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          New workout
        </button>
      </div>

      {/* Resume active workout banner */}
      {hasActiveDraft && (
        <button
          type="button"
          onClick={onResumeDraft}
          className="w-full rounded-2xl bg-[#C8F135]/10 border border-[#C8F135]/35 p-4 flex items-center justify-between gap-4 text-left hover:bg-[#C8F135]/15 transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#C8F135]">
              Session in progress
            </p>
            <p className="font-display text-2xl font-bold text-[#F4F5F7] truncate mt-0.5">
              {activeDraftName || 'Active workout'}
            </p>
          </div>
          <span className="min-h-[40px] px-4 rounded-xl bg-[#C8F135] text-[#0A0B0D] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0">
            Resume
            <Play className="w-3.5 h-3.5 fill-current" />
          </span>
        </button>
      )}

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-48 rounded-2xl bg-[#131519] border border-white/6 animate-pulse"
            />
          ))}
        </div>
      ) : workouts.length === 0 ? (
        <div className="rounded-3xl bg-[#131519] border border-white/8 p-8 sm:p-12 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-[#C8F135]/10 text-[#C8F135] flex items-center justify-center mx-auto">
            <Dumbbell className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="font-display text-3xl font-bold text-[#F4F5F7]">
              Build your first routine
            </h2>
            <p className="text-sm text-[#939AA8] leading-relaxed">
              Name a workout, pull exercises from the 800+ gym library, and set
              your target sets and reps. Or start fast with 3 classic routines.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onNewWorkout}
              className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold hover:bg-[#D4F755] transition-colors cursor-pointer"
            >
              Create workout
            </button>
            <button
              type="button"
              disabled={loadingStarters}
              onClick={() => void handleLoadStarters()}
              className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl border border-white/15 text-sm font-semibold text-[#F4F5F7] hover:bg-white/6 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loadingStarters
                ? 'Adding starters...'
                : 'Load Push / Pull / Legs'}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {workouts.map((workout) => {
            const totalSets = workout.exercises.reduce(
              (acc, ex) => acc + ex.targetSets,
              0
            );
            const lastMs = workout.lastCompletedAt?.toMillis();
            return (
              <article
                key={workout.id}
                className="rounded-2xl bg-[#131519] border border-white/8 p-5 flex flex-col justify-between gap-5 hover:border-white/16 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-2xl font-bold text-[#F4F5F7] leading-tight truncate">
                      {workout.name}
                    </h2>
                    <div className="flex items-center gap-0.5 shrink-0 -mr-1.5 -mt-1">
                      <button
                        type="button"
                        onClick={() => onEditWorkout(workout)}
                        aria-label={`Edit ${workout.name}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#939AA8] hover:text-[#F4F5F7] hover:bg-white/6 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDuplicateWorkout(workout)}
                        aria-label={`Duplicate ${workout.name}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#939AA8] hover:text-[#F4F5F7] hover:bg-white/6 cursor-pointer"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(workout.id)}
                        aria-label={`Delete ${workout.name}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#939AA8] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Zero-pill metadata */}
                  <p className="text-xs text-[#939AA8] font-mono-num">
                    {workout.exercises.length} exercises · {totalSets} sets ·{' '}
                    {formatRelativeDate(lastMs)}
                  </p>

                  {/* Compact preview of first exercises */}
                  <div className="pt-1 space-y-1">
                    {workout.exercises.slice(0, 4).map((ex, i) => (
                      <div
                        key={`${ex.exerciseId}-${i}`}
                        className="flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="text-[#C8CDD8] truncate">
                          {ex.name}
                        </span>
                        <span className="font-mono-num text-[#6B7280] shrink-0">
                          {ex.targetSets}×{ex.targetReps}
                        </span>
                      </div>
                    ))}
                    {workout.exercises.length > 4 && (
                      <p className="text-xs text-[#6B7280]">
                        +{workout.exercises.length - 4} more
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartWorkout(workout)}
                  className="w-full min-h-[46px] rounded-xl bg-[#C8F135] text-[#0A0B0D] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#D4F755] active:scale-[0.99] transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start workout
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#131519] border border-white/12 p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold text-[#F4F5F7]">
              Delete workout template?
            </h3>
            <p className="text-sm text-[#939AA8]">
              Past completed sessions stay safely in your History.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-white/8 text-sm font-semibold text-[#F4F5F7] hover:bg-white/14 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDeleteId;
                  setConfirmDeleteId(null);
                  await onDeleteWorkout(id);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-500 text-white text-sm font-semibold hover:bg-rose-600 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
