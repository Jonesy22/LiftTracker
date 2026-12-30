import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  Dumbbell,
  Settings,
} from 'lucide-react';
import { ActiveSessionView } from './components/ActiveSessionView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExerciseLibraryView } from './components/ExerciseLibraryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProgressView } from './components/ProgressView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RestTimerDock } from './components/RestTimerDock';
import { SettingsView } from './components/SettingsView';
import { SignInView } from './components/SignInView';
import { WorkoutEditor } from './components/WorkoutEditor';
import { WorkoutsView } from './components/WorkoutsView';
import { loadExerciseCatalog } from './lib/exerciseCatalog';
import {
  auth,
  FIREBASE_CONSOLE_DB_URL,
  googleProvider,
  isQuotaError,
  testConnection,
} from './lib/firebase';
import {
  createCustomExercise,
  createWorkout,
  deleteCustomExercise,
  deleteSession,
  deleteWorkout,
  ensureUserProfile,
  fetchCustomExercises,
  fetchSessions,
  fetchWorkouts,
  loadStarterWorkouts,
  saveWorkoutSession,
  updateCustomExercise,
  updateUserSettings,
  updateWorkout,
} from './lib/firestoreRepo';
import { configureNativeStatusBar, triggerSetHaptic } from './lib/native';
import { playTimerChime } from './lib/sound';
import type {
  ActiveSessionDraft,
  AppTab,
  CustomExerciseDoc,
  ExerciseCatalogItem,
  UserProfile,
  WorkoutExerciseTarget,
  WorkoutSessionDoc,
  WorkoutTemplate,
} from './types';

const DRAFT_KEY_PREFIX = 'lifttracker_active_draft_';

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'workouts', label: 'Workouts', icon: Dumbbell },
  { id: 'library', label: 'Library', icon: BookOpen },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function LiftTrackerApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutTemplate[]>([]);
  const [customExercises, setCustomExercises] = useState<CustomExerciseDoc[]>([]);
  const [sessions, setSessions] = useState<WorkoutSessionDoc[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(
    null
  );

  // Public 800+ exercise catalog
  const [baseCatalog, setBaseCatalog] = useState<ExerciseCatalogItem[]>([]);
  const [catalogSource, setCatalogSource] = useState<
    'remote' | 'cache' | 'fallback'
  >('cache');
  const [catalogLoading, setCatalogLoading] = useState(true);

  // Navigation & mode state
  const [activeTab, setActiveTab] = useState<AppTab>('workouts');
  const [editorMode, setEditorMode] = useState<{
    open: boolean;
    workout: WorkoutTemplate | null;
  }>({ open: false, workout: null });
  const [activeDraft, setActiveDraft] = useState<ActiveSessionDraft | null>(null);
  const [sessionOpen, setSessionOpen] = useState(false);

  // Wall-clock rest timer state
  const [timerOpen, setTimerOpen] = useState(false);
  const [timerTotalSec, setTimerTotalSec] = useState(90);
  const [timerRemainingSec, setTimerRemainingSec] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);
  const timerEndRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  }, []);

  const reportError = useCallback(
    (err: unknown) => {
      if (isQuotaError(err)) {
        showToast(
          `Database daily quota reached. Resets midnight Pacific. (${FIREBASE_CONSOLE_DB_URL})`,
          true
        );
        return;
      }
      const msg = err instanceof Error ? err.message : 'Request failed.';
      showToast(msg.length > 120 ? 'Could not sync changes. Try again.' : msg, true);
    },
    [showToast]
  );

  // Startup Firestore connection check + native status bar + public exercise catalog load
  useEffect(() => {
    void configureNativeStatusBar();
    void testConnection();
    void loadExerciseCatalog().then((res) => {
      setBaseCatalog(res.items);
      setCatalogSource(res.source);
      setCatalogLoading(false);
    });
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setWorkouts([]);
        setCustomExercises([]);
        setSessions([]);
        setActiveDraft(null);
        setSessionOpen(false);
        setEditorMode({ open: false, workout: null });
      }
    });
    return unsub;
  }, []);

  // Load user profile & collections once authenticated
  const refreshAllData = useCallback(
    async (uid: string) => {
      setDataLoading(true);
      try {
        const [wk, cx, ses] = await Promise.all([
          fetchWorkouts(uid),
          fetchCustomExercises(uid),
          fetchSessions(uid),
        ]);
        setWorkouts(wk);
        setCustomExercises(cx);
        setSessions(ses);
      } catch (err) {
        reportError(err);
      } finally {
        setDataLoading(false);
      }
    },
    [reportError]
  );

  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    const bootstrap = async () => {
      try {
        const userProf = await ensureUserProfile(user);
        if (cancelled) return;
        setProfile(userProf);
        setTimerTotalSec(userProf.defaultRestSeconds);
        setTimerRemainingSec(userProf.defaultRestSeconds);
        await refreshAllData(user.uid);
      } catch (err) {
        if (!cancelled) reportError(err);
      }
    };

    void bootstrap();

    // Restore active workout draft from localStorage if present
    try {
      const savedDraft = localStorage.getItem(`${DRAFT_KEY_PREFIX}${user.uid}`);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft) as ActiveSessionDraft;
        if (parsed && Array.isArray(parsed.exercises)) {
          setActiveDraft(parsed);
        }
      }
    } catch {
      // Ignore corrupt draft
    }

    return () => {
      cancelled = true;
    };
  }, [authReady, user, refreshAllData, reportError]);

  // Persist active draft locally so locking phone or refreshing never loses sets
  useEffect(() => {
    if (!user) return;
    const key = `${DRAFT_KEY_PREFIX}${user.uid}`;
    try {
      if (activeDraft) {
        localStorage.setItem(key, JSON.stringify(activeDraft));
      } else {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  }, [activeDraft, user]);

  // Wall-clock rest timer tick
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      if (timerEndRef.current === null) return;
      const left = Math.ceil((timerEndRef.current - Date.now()) / 1000);
      if (left <= 0) {
        timerEndRef.current = null;
        setTimerRemainingSec(0);
        setTimerRunning(false);
        setTimerFinished(true);
        playTimerChime();
      } else {
        setTimerRemainingSec(left);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const startRestTimer = useCallback((seconds: number) => {
    const safe = Math.max(10, Math.min(600, Math.round(seconds)));
    timerEndRef.current = Date.now() + safe * 1000;
    setTimerTotalSec(safe);
    setTimerRemainingSec(safe);
    setTimerFinished(false);
    setTimerRunning(true);
    setTimerOpen(true);
  }, []);

  const handleToggleTimerPause = () => {
    if (timerFinished) {
      startRestTimer(timerTotalSec);
      return;
    }
    if (timerRunning) {
      timerEndRef.current = null;
      setTimerRunning(false);
    } else {
      timerEndRef.current = Date.now() + timerRemainingSec * 1000;
      setTimerRunning(true);
    }
  };

  const handleAdjustTimer = (delta: number) => {
    const base = timerFinished ? 0 : timerRemainingSec;
    const next = Math.max(5, Math.min(600, base + delta));
    setTimerFinished(false);
    setTimerRemainingSec(next);
    setTimerTotalSec((prev) => Math.max(prev, next));
    if (timerRunning || timerFinished) {
      timerEndRef.current = Date.now() + next * 1000;
      setTimerRunning(true);
    }
  };

  const handleResetTimer = () => {
    timerEndRef.current = null;
    setTimerFinished(false);
    setTimerRunning(false);
    setTimerRemainingSec(timerTotalSec);
  };

  // Merge user custom exercises ahead of the 800+ public catalog
  const mergedCatalog = useMemo<ExerciseCatalogItem[]>(() => {
    const customItems: ExerciseCatalogItem[] = customExercises.map((c) => ({
      id: c.id,
      name: c.name,
      primaryMuscle: c.primaryMuscle,
      secondaryMuscles: [],
      equipment: c.equipment,
      category: c.category,
      level: 'Custom',
      instructions: c.instructions ? [c.instructions] : [],
      isCustom: true,
    }));
    return [...customItems, ...baseCatalog];
  }, [customExercises, baseCatalog]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Sign-in was canceled or blocked. Please try again.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleUpdateSettings = async (
    patch: Partial<
      Pick<
        UserProfile,
        | 'weightUnit'
        | 'defaultRestSeconds'
        | 'autoStartRestTimer'
        | 'showWeightColumn'
      >
    >
  ) => {
    if (!user || !profile) return;
    setProfile({ ...profile, ...patch });
    try {
      await updateUserSettings(user.uid, patch);
    } catch (err) {
      reportError(err);
    }
  };

  const handleSaveWorkout = async (data: {
    id?: string;
    name: string;
    notes: string;
    exercises: WorkoutExerciseTarget[];
  }) => {
    if (!user) return;
    if (data.id) {
      await updateWorkout(user.uid, data.id, data);
      showToast('Workout updated');
    } else {
      await createWorkout(user.uid, data);
      showToast('Workout created');
    }
    const updated = await fetchWorkouts(user.uid);
    setWorkouts(updated);
    setEditorMode({ open: false, workout: null });
  };

  const handleDuplicateWorkout = async (workout: WorkoutTemplate) => {
    if (!user) return;
    try {
      await createWorkout(user.uid, {
        name: `${workout.name} Copy`.slice(0, 80),
        notes: workout.notes,
        exercises: workout.exercises,
      });
      setWorkouts(await fetchWorkouts(user.uid));
      showToast('Workout duplicated');
    } catch (err) {
      reportError(err);
    }
  };

  const handleDeleteWorkout = async (workoutId: string) => {
    if (!user) return;
    try {
      await deleteWorkout(user.uid, workoutId);
      setWorkouts((prev) => prev.filter((w) => w.id !== workoutId));
      showToast('Workout deleted');
    } catch (err) {
      reportError(err);
    }
  };

  const handleLoadStarters = async () => {
    if (!user) return;
    try {
      await loadStarterWorkouts(user.uid);
      setWorkouts(await fetchWorkouts(user.uid));
      showToast('Added Push, Pull, and Leg Day templates');
    } catch (err) {
      reportError(err);
    }
  };

  const handleCreateCustomExercise = async (data: {
    name: string;
    primaryMuscle: string;
    equipment: string;
    category: string;
    instructions: string;
  }): Promise<ExerciseCatalogItem> => {
    if (!user) throw new Error('Not signed in.');
    const id = await createCustomExercise(user.uid, data);
    const updated = await fetchCustomExercises(user.uid);
    setCustomExercises(updated);
    showToast(`Added "${data.name}"`);
    return {
      id,
      name: data.name,
      primaryMuscle: data.primaryMuscle,
      secondaryMuscles: [],
      equipment: data.equipment,
      category: data.category,
      level: 'Custom',
      instructions: data.instructions ? [data.instructions] : [],
      isCustom: true,
    };
  };

  const handleUpdateCustomExercise = async (
    id: string,
    data: {
      name: string;
      primaryMuscle: string;
      equipment: string;
      category: string;
      instructions: string;
    }
  ) => {
    if (!user) return;
    await updateCustomExercise(user.uid, id, data);
    setCustomExercises(await fetchCustomExercises(user.uid));
    showToast('Exercise updated');
  };

  const handleDeleteCustomExercise = async (id: string) => {
    if (!user) return;
    try {
      await deleteCustomExercise(user.uid, id);
      setCustomExercises((prev) => prev.filter((c) => c.id !== id));
      showToast('Custom exercise deleted');
    } catch (err) {
      reportError(err);
    }
  };

  const startWorkoutSession = (workout: WorkoutTemplate) => {
    const draft: ActiveSessionDraft = {
      workoutId: workout.id,
      workoutName: workout.name,
      startedAtMs: Date.now(),
      exercises: workout.exercises.map((ex) => {
        const parsedReps = parseInt(ex.targetReps, 10);
        const defaultReps = Number.isFinite(parsedReps) && parsedReps > 0 ? parsedReps : 10;
        return {
          exerciseId: ex.exerciseId,
          name: ex.name,
          primaryMuscle: ex.primaryMuscle,
          equipment: ex.equipment,
          restSeconds: ex.restSeconds || profile?.defaultRestSeconds || 90,
          targetReps: ex.targetReps || '10',
          sets: Array.from({ length: ex.targetSets }, (_, i) => ({
            setNumber: i + 1,
            reps: defaultReps,
            weight: ex.targetWeight ?? 0,
            completed: false,
          })),
        };
      }),
    };
    setActiveDraft(draft);
    setSessionOpen(true);
    setEditorMode({ open: false, workout: null });
    setActiveTab('workouts');
  };

  const handleFinishSession = async (durationSeconds: number) => {
    if (!user || !profile || !activeDraft) return;
    const workoutExists = workouts.some((w) => w.id === activeDraft.workoutId);
    await saveWorkoutSession(user.uid, {
      workoutId: activeDraft.workoutId,
      workoutName: activeDraft.workoutName,
      startedAtMs: activeDraft.startedAtMs,
      durationSeconds,
      weightUnit: profile.weightUnit,
      exercises: activeDraft.exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        name: ex.name,
        primaryMuscle: ex.primaryMuscle,
        equipment: ex.equipment,
        sets: ex.sets,
      })),
      workoutExists,
    });
    setActiveDraft(null);
    setSessionOpen(false);
    setTimerRunning(false);
    setTimerOpen(false);
    const [wk, ses] = await Promise.all([
      fetchWorkouts(user.uid),
      fetchSessions(user.uid),
    ]);
    setWorkouts(wk);
    setSessions(ses);
    setActiveTab('progress');
    showToast('Workout saved to History');
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!user) return;
    try {
      await deleteSession(user.uid, sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      showToast('Session removed');
    } catch (err) {
      reportError(err);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0A0B0D] flex items-center justify-center">
        <div className="w-10 h-10 rounded-xl overflow-hidden animate-pulse">
          <img
            src="/src/assets/images/lifttracker_icon_1798590626090.jpg"
            alt="LiftTracker"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <OfflineIndicator />
        <SignInView onSignIn={handleSignIn} errorMessage={authError} />
      </>
    );
  }

  const weightUnit = profile?.weightUnit ?? 'lbs';
  const defaultRestSeconds = profile?.defaultRestSeconds ?? 90;
  const showWeightColumn = profile?.showWeightColumn ?? true;
  const autoStartRestTimer = profile?.autoStartRestTimer ?? true;

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-[#F4F5F7] flex">
      <OfflineIndicator />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#131519] border-r border-white/8 p-5 justify-between">
        <div className="space-y-8">
          <div className="flex items-center gap-3 px-1">
            <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0">
              <img
                src="/src/assets/images/lifttracker_icon_1798590626090.jpg"
                alt="LiftTracker"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-display text-2xl font-bold tracking-tight whitespace-nowrap">
              LiftTracker
            </span>
          </div>

          <nav className="space-y-1.5" aria-label="Primary">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id && !editorMode.open && !sessionOpen;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    setEditorMode({ open: false, workout: null });
                    setSessionOpen(false);
                  }}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#C8F135] text-[#0A0B0D] font-semibold'
                      : 'text-[#939AA8] hover:text-[#F4F5F7] hover:bg-white/6'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <PWAInstallButton />
          <div className="px-1 pt-2 border-t border-white/8">
            <p className="text-xs font-medium text-[#F4F5F7] truncate">
              {profile?.displayName || user.displayName || 'Lifter'}
            </p>
            <p className="text-[11px] text-[#6B7280] truncate">{user.email}</p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-20 h-14 px-4 bg-[#0A0B0D]/90 backdrop-blur-md border-b border-white/8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0">
              <img
                src="/src/assets/images/lifttracker_icon_1798590626090.jpg"
                alt="LiftTracker"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-display text-xl font-bold tracking-tight whitespace-nowrap">
              LiftTracker
            </span>
          </div>
          <PWAInstallButton compact />
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 pb-28 lg:pb-12">
          {sessionOpen && activeDraft ? (
            <ActiveSessionView
              draft={activeDraft}
              weightUnit={weightUnit}
              showWeightColumn={showWeightColumn}
              defaultRestSeconds={defaultRestSeconds}
              sessions={sessions}
              exercisesCatalog={mergedCatalog}
              catalogSource={catalogSource}
              catalogLoading={catalogLoading}
              onChangeDraft={setActiveDraft}
              onToggleWeightColumn={() =>
                void handleUpdateSettings({
                  showWeightColumn: !showWeightColumn,
                })
              }
              onSetCompleted={(restSec) => {
                void triggerSetHaptic();
                if (autoStartRestTimer) startRestTimer(restSec);
              }}
              onOpenTimer={() => {
                if (!timerOpen) {
                  startRestTimer(defaultRestSeconds);
                } else {
                  setTimerOpen(true);
                }
              }}
              onFinish={handleFinishSession}
              onDiscard={() => {
                setActiveDraft(null);
                setSessionOpen(false);
                setTimerRunning(false);
                setTimerOpen(false);
              }}
              onCreateCustomExercise={handleCreateCustomExercise}
            />
          ) : editorMode.open ? (
            <WorkoutEditor
              initialWorkout={editorMode.workout}
              weightUnit={weightUnit}
              defaultRestSeconds={defaultRestSeconds}
              exercisesCatalog={mergedCatalog}
              catalogSource={catalogSource}
              catalogLoading={catalogLoading}
              onSave={handleSaveWorkout}
              onCancel={() => setEditorMode({ open: false, workout: null })}
              onCreateCustomExercise={handleCreateCustomExercise}
            />
          ) : activeTab === 'workouts' ? (
            <WorkoutsView
              workouts={workouts}
              loading={dataLoading}
              hasActiveDraft={Boolean(activeDraft)}
              activeDraftName={activeDraft?.workoutName}
              onResumeDraft={() => setSessionOpen(true)}
              onNewWorkout={() => setEditorMode({ open: true, workout: null })}
              onStartWorkout={startWorkoutSession}
              onEditWorkout={(w) => setEditorMode({ open: true, workout: w })}
              onDuplicateWorkout={handleDuplicateWorkout}
              onDeleteWorkout={handleDeleteWorkout}
              onLoadStarters={handleLoadStarters}
            />
          ) : activeTab === 'library' ? (
            <ExerciseLibraryView
              catalog={mergedCatalog}
              customExercises={customExercises}
              catalogSource={catalogSource}
              loading={catalogLoading}
              onCreateCustom={handleCreateCustomExercise}
              onUpdateCustom={handleUpdateCustomExercise}
              onDeleteCustom={handleDeleteCustomExercise}
            />
          ) : activeTab === 'progress' ? (
            <ProgressView
              sessions={sessions}
              weightUnit={weightUnit}
              loading={dataLoading}
              onDeleteSession={handleDeleteSession}
            />
          ) : profile ? (
            <SettingsView
              profile={profile}
              onUpdateSettings={handleUpdateSettings}
              onSignOut={handleSignOut}
            />
          ) : (
            <div className="h-48 rounded-2xl bg-[#131519] animate-pulse" />
          )}
        </main>
      </div>

      {/* Collapsible Rest Timer Dock */}
      <RestTimerDock
        remainingSeconds={timerRemainingSec}
        totalSeconds={timerTotalSec}
        isRunning={timerRunning}
        isOpen={timerOpen}
        hasFinished={timerFinished}
        onToggleOpen={() => {}}
        onStartPreset={startRestTimer}
        onAdjust={handleAdjustTimer}
        onTogglePause={handleToggleTimerPause}
        onReset={handleResetTimer}
        onDismiss={() => {
          timerEndRef.current = null;
          setTimerRunning(false);
          setTimerFinished(false);
          setTimerOpen(false);
        }}
      />

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-20 bg-[#0A0B0D]/95 backdrop-blur-md border-t border-white/10 pb-safe"
      >
        <div className="grid grid-cols-4 items-center h-16">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id && !editorMode.open && !sessionOpen;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setEditorMode({ open: false, workout: null });
                  setSessionOpen(false);
                }}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[#C8F135]' : 'text-[#939AA8]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Lightweight Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed top-16 lg:top-6 right-4 z-50 max-w-sm rounded-xl px-4 py-3 text-xs font-semibold shadow-xl border ${
            toast.isError
              ? 'bg-rose-500 text-white border-rose-400'
              : 'bg-[#131519] text-[#F4F5F7] border-[#C8F135]/40'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LiftTrackerApp />
    </ErrorBoundary>
  );
}
