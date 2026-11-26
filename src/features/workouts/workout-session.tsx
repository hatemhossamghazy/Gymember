"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Clock3,
  Dumbbell,
  Info,
  Plus,
  Save,
  Timer,
  Trash2,
  Trophy,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

import {
  clearActiveWorkoutSession,
  createSessionExercise,
  createStandaloneWorkoutSession,
  createWorkoutSessionFromPlan,
  getStoredWorkoutSession,
  loadActiveWorkoutSession,
  saveActiveWorkoutSession,
  saveCompletedWorkoutSession,
} from "./repository";
import type {
  Exercise,
  SessionExercise,
  WorkoutSession as WorkoutSessionData,
  WorkoutSetLog,
} from "./types";

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function getCompletedSets(session: WorkoutSessionData) {
  return session.exercises.reduce(
    (total, exercise) => total + exercise.sets.filter((set) => set.isCompleted).length,
    0,
  );
}

function getTotalSets(session: WorkoutSessionData) {
  return session.exercises.reduce((total, exercise) => total + exercise.sets.length, 0);
}

function getTotalVolume(session: WorkoutSessionData) {
  return session.exercises.reduce(
    (total, exercise) =>
      total +
      exercise.sets.reduce(
        (setTotal, set) =>
          setTotal +
          (set.isCompleted &&
          typeof set.weightValue === "number" &&
          Number.isFinite(set.weightValue) &&
          set.weightValue >= 0 &&
          typeof set.reps === "number" &&
          Number.isInteger(set.reps) &&
          set.reps > 0
            ? set.weightValue * set.reps
            : 0),
        0,
      ),
    0,
  );
}

function SetRow({
  set,
  onChange,
  onToggle,
}: {
  set: WorkoutSetLog;
  onChange: (field: "weightValue" | "reps", value: number | null) => void;
  onToggle: () => void;
}) {
  return (
    <div className={`grid grid-cols-[36px_1fr_1fr_44px] items-center gap-2 rounded-xl p-2 ${set.isCompleted ? "bg-primary/[0.08]" : "bg-white/[0.025]"}`}>
      <span className="text-center text-xs font-semibold text-muted-foreground">{set.setNumber}</span>
      <label className="flex items-center gap-1 rounded-lg border border-white/[0.08] px-2">
        <input
          aria-label={`Set ${set.setNumber} weight`}
          type="number"
          min="0"
          step="0.5"
          inputMode="decimal"
          value={set.weightValue ?? ""}
          onChange={(event) => onChange("weightValue", event.target.value ? Number(event.target.value) : null)}
          className="min-w-0 w-full bg-transparent py-2 text-xs outline-none"
          placeholder="Weight"
        />
        <span className="text-[10px] text-muted-foreground">kg</span>
      </label>
      <label className="flex items-center gap-1 rounded-lg border border-white/[0.08] px-2">
        <input
          aria-label={`Set ${set.setNumber} reps`}
          type="number"
          min="0"
          step="1"
          inputMode="numeric"
          value={set.reps ?? ""}
          onChange={(event) => onChange("reps", event.target.value ? Number(event.target.value) : null)}
          className="min-w-0 w-full bg-transparent py-2 text-xs outline-none"
          placeholder="Reps"
        />
        <span className="text-[10px] text-muted-foreground">reps</span>
      </label>
      <button
        type="button"
        onClick={onToggle}
        aria-label={`${set.isCompleted ? "Unmark" : "Mark"} set ${set.setNumber} complete`}
        className={`flex size-8 items-center justify-center rounded-lg transition-colors ${
          set.isCompleted ? "bg-primary text-primary-foreground" : "border border-white/[0.1] text-muted-foreground hover:border-primary/40 hover:text-primary"
        }`}
      >
        <Check className="size-4" />
      </button>
    </div>
  );
}

function ExerciseCard({
  exercise,
  onSetChange,
  onSetToggle,
  onSetAdd,
  onSetRemove,
  onRemove,
}: {
  exercise: SessionExercise;
  onSetChange: (setId: string, field: "weightValue" | "reps", value: number | null) => void;
  onSetToggle: (setId: string) => void;
  onSetAdd: () => void;
  onSetRemove: (setId: string) => void;
  onRemove: () => void;
}) {
  const completedSets = exercise.sets.filter((set) => set.isCompleted).length;

  return (
    <article className="rounded-2xl border border-white/[0.07] bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Dumbbell className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold">{exercise.exerciseName}</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {exercise.primaryMuscle} · Target {exercise.targetSets} sets · {exercise.repRange}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Timer className="size-3" /> {exercise.restSeconds}s rest
          </span>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${exercise.exerciseName} from session`}
            className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 px-2">
        <div className="grid flex-1 grid-cols-[36px_1fr_1fr_44px] gap-2 text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
          <span>Set</span>
          <span>Weight</span>
          <span>Reps</span>
          <span className="sr-only">Done</span>
        </div>
        <button type="button" onClick={onSetAdd} className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary hover:text-primary/80">
          <Plus className="size-3" /> Add set
        </button>
      </div>
      <div className="mt-1 space-y-1.5">
        {exercise.sets.map((set) => (
          <div key={set.id} className="flex items-center gap-1">
            <div className="min-w-0 flex-1">
              <SetRow
                set={set}
                onChange={(field, value) => onSetChange(set.id, field, value)}
                onToggle={() => onSetToggle(set.id)}
              />
            </div>
            <button type="button" onClick={() => onSetRemove(set.id)} disabled={exercise.sets.length <= 1} aria-label={`Remove set ${set.setNumber}`} className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-30">
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        {completedSets} of {exercise.sets.length} sets completed
      </p>
    </article>
  );
}

export function WorkoutSession({
  initialSession,
  exerciseLibrary,
  sessionId,
  startRequest,
}: {
  initialSession: WorkoutSessionData | null;
  exerciseLibrary: Exercise[];
  sessionId?: string;
  startRequest?: { planId?: string; dayId?: string; exerciseId?: string };
}) {
  const [session, setSession] = useState(initialSession);
  const [isHydrated, setIsHydrated] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [persistenceError, setPersistenceError] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const restoreSession = async () => {
      const storedSession = sessionId
        ? await getStoredWorkoutSession(sessionId)
        : await loadActiveWorkoutSession();
      if (cancelled) return;

      if (storedSession) {
        setSession(storedSession);
      } else if (initialSession && !sessionId) {
        setSession(initialSession);
        const saved = await saveActiveWorkoutSession(initialSession);
        if (!saved && !cancelled) setPersistenceError(true);
      } else {
        const createdSession = startRequest?.planId && startRequest.dayId
          ? await createWorkoutSessionFromPlan(startRequest.planId, startRequest.dayId)
          : startRequest?.exerciseId
            ? await createStandaloneWorkoutSession(startRequest.exerciseId)
            : null;
        if (createdSession) {
          setSession(createdSession.session);
          const saved = await saveActiveWorkoutSession(createdSession.session);
          if (!saved && !cancelled) setPersistenceError(true);
        } else {
          setLoadError(true);
        }
      }
      if (!cancelled) setIsHydrated(true);
    };

    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, [initialSession, sessionId, startRequest]);

  useEffect(() => {
    if (!session || !isHydrated || session.status === "completed") return;
    const persistSession = async () => {
      const saved = await saveActiveWorkoutSession(session);
      if (!saved) setPersistenceError(true);
    };
    void persistSession();
  }, [isHydrated, session]);

  useEffect(() => {
    if (!session || !isHydrated || session.status === "completed") return;
    const updateElapsed = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - Date.parse(session.startedAt)) / 1000)));
    };
    updateElapsed();
    const interval = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(interval);
  }, [isHydrated, session]);

  const availableExercises = useMemo(
    () => {
      const currentExercises = session?.exercises ?? [];
      return exerciseLibrary.filter((exercise) =>
        !currentExercises.some((item) => item.exerciseId === exercise.id),
      );
    },
    [exerciseLibrary, session],
  );

  if (!isHydrated) {
    return (
      <main className="min-h-screen bg-background px-4 pb-12 pt-6 sm:px-7 sm:pt-9 lg:px-10">
        <div className="mx-auto max-w-[1100px] animate-pulse space-y-5">
          <div className="h-4 w-36 rounded bg-white/[0.08]" />
          <div className="h-10 w-64 rounded bg-white/[0.08]" />
          <div className="h-24 rounded-2xl bg-card" />
          <div className="h-56 rounded-2xl bg-card" />
        </div>
      </main>
    );
  }

  if (!session || loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md rounded-2xl border border-white/[0.08] bg-card p-6 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-destructive">Session unavailable</p>
          <h1 className="mt-2 text-xl font-semibold">This local session could not be found</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            It may have been cleared from this browser. Return to your workout plan to start a new one.
          </p>
          <Link href="/workout" className={buttonVariants({ className: "mt-5 rounded-xl" })}>
            Back to workout plan
          </Link>
        </div>
      </main>
    );
  }

  const completedSets = getCompletedSets(session);
  const totalSets = getTotalSets(session);
  const totalVolume = getTotalVolume(session);
  const durationSeconds = session.status === "completed" ? session.durationSeconds ?? elapsedSeconds : elapsedSeconds;

  function updateSet(exerciseId: string, setId: string, field: "weightValue" | "reps", value: number | null) {
    setSession((current) => {
      if (!current) return current;
      return {
      ...current,
      exercises: current.exercises.map((exercise) =>
        exercise.id === exerciseId
          ? {
              ...exercise,
              sets: exercise.sets.map((set) => (set.id === setId ? { ...set, [field]: value } : set)),
            }
          : exercise,
      ),
      };
    });
  }

  function toggleSet(exerciseId: string, setId: string) {
    setSession((current) => {
      if (!current) return current;
      return {
        ...current,
        exercises: current.exercises.map((exercise) =>
          exercise.id === exerciseId
            ? {
                ...exercise,
                sets: exercise.sets.map((set) =>
                  set.id === setId ? { ...set, isCompleted: !set.isCompleted } : set,
                ),
              }
            : exercise,
        ),
      };
    });
  }

  function addSet(exerciseId: string) {
    setSession((current) => {
      if (!current) return current;
      return {
        ...current,
        exercises: current.exercises.map((exercise) => {
          if (exercise.id !== exerciseId) return exercise;
          const nextSetNumber = exercise.sets.length + 1;
          return {
            ...exercise,
            sets: [
              ...exercise.sets,
              {
                id: `set-${exercise.exerciseId}-${Date.now()}-${nextSetNumber}`,
                setNumber: nextSetNumber,
                weightValue: null,
                weightUnit: "kg" as const,
                reps: null,
                isCompleted: false,
              },
            ],
          };
        }),
      };
    });
  }

  function removeSet(exerciseId: string, setId: string) {
    setSession((current) => {
      if (!current) return current;
      return {
        ...current,
        exercises: current.exercises.map((exercise) => {
          if (exercise.id !== exerciseId || exercise.sets.length <= 1) return exercise;
          return {
            ...exercise,
            sets: exercise.sets
              .filter((set) => set.id !== setId)
              .map((set, index) => ({ ...set, setNumber: index + 1 })),
          };
        }),
      };
    });
  }

  function addExercise(exercise: Exercise) {
    setSession((current) =>
      current ? { ...current, exercises: [...current.exercises, createSessionExercise(exercise)] } : current,
    );
  }

  function removeExercise(exerciseId: string) {
    setSession((current) =>
      current
        ? {
            ...current,
            exercises: current.exercises.filter((exercise) => exercise.id !== exerciseId),
          }
        : current,
    );
  }

  async function finishSession() {
    if (!session) return;
    const completedSession: WorkoutSessionData = {
      ...session,
      status: "completed" as const,
      completedAt: new Date().toISOString(),
      durationSeconds: elapsedSeconds,
    };
    setSession(completedSession);
    const saved = await saveCompletedWorkoutSession(completedSession);
    if (!saved) {
      setPersistenceError(true);
    } else {
      const cleared = await clearActiveWorkoutSession();
      if (!cleared) setPersistenceError(true);
      window.location.replace(`/workout/session?session=${encodeURIComponent(completedSession.id)}`);
    }
  }

  const persistenceNotice = persistenceError ? (
    <p className="mt-3 text-[11px] font-medium text-destructive">
      Local storage is unavailable. Keep this page open or your changes may be lost.
    </p>
  ) : null;

  if (session.status === "completed") {
    return (
      <main className="min-h-screen bg-background px-4 pb-12 pt-6 sm:px-7 sm:pt-9 lg:px-10">
        <div className="mx-auto max-w-[760px]">
          <Link href="/workout" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-3.5" /> Back to workouts
          </Link>
          <div className="mt-12 rounded-3xl border border-primary/20 bg-card p-6 text-center sm:p-10">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <Trophy className="size-7" />
            </span>
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Session complete</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{session.planDayName}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              This session is stored locally in this browser and is not synced to an account or server.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-3 text-left sm:grid-cols-4">
              {[
                ["Exercises", session.exercises.length],
                ["Completed sets", completedSets],
                ["Duration", formatDuration(durationSeconds)],
                ["Volume", `${totalVolume.toLocaleString()} kg`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
                  <p className="mt-1 text-sm font-semibold">{value}</p>
                </div>
              ))}
            </div>
            {persistenceNotice}
            <Link href="/workout" className={buttonVariants({ className: "mt-8 rounded-xl" })}>
              Return to workout plan
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 pb-12 pt-6 sm:px-7 sm:pt-9 lg:px-10">
      <div className="mx-auto max-w-[1100px]">
        <Link href="/workout" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Back to workout plan
        </Link>
        <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Active workout</p>
            <h1 className="text-3xl font-semibold tracking-tight">{session.planDayName}</h1>
            <p className="mt-2 text-sm text-muted-foreground">Log each set as you go. You can adjust this local draft during the session.</p>
            {persistenceNotice}
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 rounded-xl border border-white/[0.07] bg-card px-3 py-2 text-sm font-semibold">
              <Clock3 className="size-4 text-primary" /> {formatDuration(durationSeconds)}
            </span>
            <button type="button" onClick={finishSession} className={buttonVariants({ className: "rounded-xl" })}>
              <Save className="size-3.5" /> Finish Workout
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.07] bg-card p-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Session progress</p>
            <p className="mt-1 text-xl font-semibold">{completedSets} / {totalSets} sets</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${totalSets ? (completedSets / totalSets) * 100 : 0}%` }} />
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-card p-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Exercises</p>
            <p className="mt-1 text-xl font-semibold">{session.exercises.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">Planned and added movements</p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-card p-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Logged volume</p>
            <p className="mt-1 text-xl font-semibold">{totalVolume.toLocaleString()} kg</p>
            <p className="mt-1 text-xs text-muted-foreground">Completed sets only</p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section aria-labelledby="session-exercises-title">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 id="session-exercises-title" className="text-lg font-semibold">Exercises</h2>
                <p className="mt-1 text-xs text-muted-foreground">Enter your actual load and reps, then mark each set complete.</p>
              </div>
            </div>
            {session.exercises.length > 0 ? (
              <div className="space-y-3">
                {session.exercises.map((exercise) => (
                  <ExerciseCard
                    key={exercise.id}
                    exercise={exercise}
                    onSetChange={(setId, field, value) => updateSet(exercise.id, setId, field, value)}
                    onSetToggle={(setId) => toggleSet(exercise.id, setId)}
                    onSetAdd={() => addSet(exercise.id)}
                    onSetRemove={(setId) => removeSet(exercise.id, setId)}
                    onRemove={() => removeExercise(exercise.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center">
                <Dumbbell className="mx-auto size-7 text-muted-foreground/60" />
                <h2 className="mt-3 text-sm font-semibold">No exercises in this session</h2>
                <p className="mt-1 text-xs text-muted-foreground">Add an exercise from the session library.</p>
              </div>
            )}
          </section>

          <aside className="h-fit rounded-2xl border border-white/[0.07] bg-card p-5" aria-labelledby="session-library-title">
            <h2 id="session-library-title" className="text-sm font-semibold">Add exercise</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Adjust the session without changing your saved plan.</p>
            <div className="mt-4 space-y-2">
              {availableExercises.length > 0 ? (
                availableExercises.map((exercise) => (
                  <div key={exercise.id} className="flex items-center gap-2 rounded-xl border border-white/[0.06] p-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{exercise.name}</p>
                      <p className="mt-1 text-[10px] text-muted-foreground">{exercise.primaryMuscle} · {exercise.equipment}</p>
                    </div>
                    <button type="button" onClick={() => addExercise(exercise)} aria-label={`Add ${exercise.name}`} className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary hover:bg-primary/20">
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-xs text-muted-foreground">
                  All library exercises are already in this session.
                </div>
              )}
            </div>
            <div className="mt-5 flex gap-2 rounded-xl border border-primary/15 bg-primary/[0.055] p-3">
              <Info className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-[11px] leading-5 text-muted-foreground">
                This session is stored locally in this browser only. It is not synced to an account or server.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
