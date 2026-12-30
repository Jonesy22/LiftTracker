import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { formatDuration, formatShortDate } from '../lib/sound';
import type { WeightUnit, WorkoutSessionDoc } from '../types';

interface ProgressViewProps {
  sessions: WorkoutSessionDoc[];
  weightUnit: WeightUnit;
  loading: boolean;
  onDeleteSession: (sessionId: string) => Promise<void>;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  sessions,
  weightUnit,
  loading,
  onDeleteSession,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<string>('');
  const [metric, setMetric] = useState<'maxWeight' | 'est1RM' | 'totalReps'>(
    'maxWeight'
  );

  // Totals summary
  const totals = useMemo(() => {
    let totalSets = 0;
    let totalReps = 0;
    let totalVolume = 0;
    for (const s of sessions) {
      totalSets += s.totalSetsCompleted;
      totalReps += s.totalReps;
      totalVolume += s.totalVolume;
    }
    return {
      workouts: sessions.length,
      totalSets,
      totalReps,
      totalVolume: Math.round(totalVolume),
    };
  }, [sessions]);

  // Volume over time (chronological ascending)
  const volumeChartData = useMemo(() => {
    return [...sessions]
      .reverse()
      .slice(-24)
      .map((s) => ({
        date: formatShortDate(s.completedAt?.toMillis() || Date.now()),
        volume: s.totalVolume,
        sets: s.totalSetsCompleted,
        name: s.workoutName,
      }));
  }, [sessions]);

  // Distinct exercises present in history
  const trackedExercises = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    for (const s of sessions) {
      for (const ex of s.exercises) {
        if (!ex.sets.some((set) => set.completed)) continue;
        const existing = map.get(ex.exerciseId);
        if (existing) {
          existing.count += 1;
        } else {
          map.set(ex.exerciseId, {
            id: ex.exerciseId,
            name: ex.name,
            count: 1,
          });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [sessions]);

  const activeExerciseId =
    selectedExercise && trackedExercises.some((e) => e.id === selectedExercise)
      ? selectedExercise
      : trackedExercises[0]?.id || '';

  const exerciseChartData = useMemo(() => {
    if (!activeExerciseId) return [];
    const points: Array<{
      date: string;
      maxWeight: number;
      est1RM: number;
      totalReps: number;
    }> = [];

    for (const s of [...sessions].reverse()) {
      const ex = s.exercises.find((item) => item.exerciseId === activeExerciseId);
      if (!ex) continue;
      const done = ex.sets.filter((set) => set.completed);
      if (done.length === 0) continue;

      let maxWeight = 0;
      let est1RM = 0;
      let totalReps = 0;
      for (const set of done) {
        totalReps += set.reps;
        if (set.weight > maxWeight) maxWeight = set.weight;
        const e1rm =
          set.reps === 1
            ? set.weight
            : set.weight * (1 + Math.min(set.reps, 30) / 30);
        if (e1rm > est1RM) est1RM = e1rm;
      }

      points.push({
        date: formatShortDate(s.completedAt?.toMillis() || Date.now()),
        maxWeight: Math.round(maxWeight * 10) / 10,
        est1RM: Math.round(est1RM * 10) / 10,
        totalReps,
      });
    }
    return points;
  }, [sessions, activeExerciseId]);

  const metricLabel =
    metric === 'maxWeight'
      ? `Max weight (${weightUnit})`
      : metric === 'est1RM'
      ? `Est. 1RM (${weightUnit})`
      : 'Total reps';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-bold tracking-tight leading-none text-[#F4F5F7]">
          Progress
        </h1>
        <p className="text-sm text-[#939AA8] mt-1.5">
          Completed sessions, training volume, and per-exercise trends.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-[#131519] border border-white/6 animate-pulse"
            />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-3xl bg-[#131519] border border-white/8 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#C8F135]/10 text-[#C8F135] flex items-center justify-center mx-auto">
            <BarChart3 className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F4F5F7]">
            No logged workouts yet
          </h2>
          <p className="text-sm text-[#939AA8] max-w-sm mx-auto">
            Complete a workout from your Workouts tab to unlock volume charts,
            personal records, and session history.
          </p>
        </div>
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-[#131519] border border-white/8 p-4">
              <p className="text-xs text-[#939AA8]">Workouts</p>
              <p className="font-mono-num text-2xl font-bold text-[#F4F5F7] mt-1">
                {totals.workouts}
              </p>
            </div>
            <div className="rounded-2xl bg-[#131519] border border-white/8 p-4">
              <p className="text-xs text-[#939AA8]">Sets completed</p>
              <p className="font-mono-num text-2xl font-bold text-[#F4F5F7] mt-1">
                {totals.totalSets.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl bg-[#131519] border border-white/8 p-4">
              <p className="text-xs text-[#939AA8]">Total reps</p>
              <p className="font-mono-num text-2xl font-bold text-[#F4F5F7] mt-1">
                {totals.totalReps.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl bg-[#131519] border border-white/8 p-4">
              <p className="text-xs text-[#939AA8]">
                Total volume ({weightUnit})
              </p>
              <p className="font-mono-num text-2xl font-bold text-[#C8F135] mt-1">
                {totals.totalVolume.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Session Volume Chart */}
            <section className="rounded-2xl bg-[#131519] border border-white/8 p-5 space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#F4F5F7]">
                  Session volume
                </h2>
                <p className="text-xs text-[#939AA8] mt-0.5">
                  Weight × reps across recent sessions ({weightUnit})
                </p>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={volumeChartData}>
                    <defs>
                      <linearGradient id="voltFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#C8F135" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#C8F135" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      stroke="#6B7280"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#6B7280"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      width={48}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A0B0D',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: '#F4F5F7',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="volume"
                      stroke="#C8F135"
                      strokeWidth={2}
                      fill="url(#voltFill)"
                      name={`Volume (${weightUnit})`}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Exercise Trend Chart */}
            <section className="rounded-2xl bg-[#131519] border border-white/8 p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#F4F5F7]">
                    Exercise trend
                  </h2>
                  <p className="text-xs text-[#939AA8] mt-0.5">{metricLabel}</p>
                </div>

                {trackedExercises.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Select exercise"
                      value={activeExerciseId}
                      onChange={(e) => setSelectedExercise(e.target.value)}
                      className="min-h-[38px] max-w-[190px] px-3 rounded-lg bg-[#0A0B0D] border border-white/10 text-xs font-medium text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
                    >
                      {trackedExercises.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Select metric"
                      value={metric}
                      onChange={(e) =>
                        setMetric(
                          e.target.value as 'maxWeight' | 'est1RM' | 'totalReps'
                        )
                      }
                      className="min-h-[38px] px-3 rounded-lg bg-[#0A0B0D] border border-white/10 text-xs font-medium text-[#F4F5F7] focus:outline-none focus:border-[#C8F135]"
                    >
                      <option value="maxWeight">Max weight</option>
                      <option value="est1RM">Est. 1RM</option>
                      <option value="totalReps">Total reps</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={exerciseChartData}>
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      stroke="#6B7280"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#6B7280"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      width={44}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A0B0D',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: '#F4F5F7',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey={metric}
                      stroke="#C8F135"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#C8F135', strokeWidth: 0 }}
                      activeDot={{ r: 5 }}
                      name={metricLabel}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* History List */}
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-bold text-[#F4F5F7]">
              History
            </h2>

            <div className="rounded-2xl bg-[#131519] border border-white/8 divide-y divide-white/6 overflow-hidden">
              {sessions.map((session) => {
                const isExpanded = expandedId === session.id;
                const dateLabel = session.completedAt
                  ? new Date(session.completedAt.toMillis()).toLocaleDateString(
                      undefined,
                      { weekday: 'short', month: 'short', day: 'numeric' }
                    )
                  : 'Recent';
                return (
                  <div key={session.id} className="px-4 sm:px-5 py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : session.id)
                        }
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <h3 className="text-base font-semibold text-[#F4F5F7] truncate">
                          {session.workoutName}
                        </h3>
                        <p className="text-xs text-[#939AA8] mt-0.5 font-mono-num">
                          {dateLabel} · {formatDuration(session.durationSeconds)}{' '}
                          · {session.totalSetsCompleted} sets ·{' '}
                          {session.totalVolume.toLocaleString()}{' '}
                          {session.weightUnit}
                        </p>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void onDeleteSession(session.id)}
                          aria-label={`Delete ${session.workoutName} log`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#939AA8] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : session.id)
                          }
                          aria-label={isExpanded ? 'Collapse log' : 'Expand log'}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#939AA8] hover:text-[#F4F5F7] hover:bg-white/6 cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-white/6 space-y-3">
                        {session.exercises.map((ex, i) => {
                          const done = ex.sets.filter((s) => s.completed);
                          if (done.length === 0) return null;
                          return (
                            <div key={`${ex.exerciseId}-${i}`} className="space-y-1">
                              <p className="text-xs font-semibold text-[#F4F5F7]">
                                {ex.name}
                              </p>
                              <p className="text-xs text-[#939AA8] font-mono-num">
                                {done
                                  .map((s) =>
                                    s.weight > 0
                                      ? `${s.weight} ${session.weightUnit} × ${s.reps}`
                                      : `${s.reps} reps`
                                  )
                                  .join('  ·  ')}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
