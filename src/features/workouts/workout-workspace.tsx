"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock3,
  Dumbbell,
  Filter,
  History,
  Info,
  Plus,
  Play,
  Search,
  Timer,
  Trash2,
} from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

import {
  clearActiveWorkoutPlanId,
  getActiveWorkoutPlanId,
  getCompletedWorkoutSessions,
  getExerciseCatalog,
  getWorkoutHistory,
  getWorkoutPlans,
  loadActiveWorkoutSession,
  setActiveWorkoutPlanId,
  activeWorkoutSessionChangedEvent,
  activeWorkoutPlanChangedEvent,
  workoutDataChangedEvent,
} from "./repository";
import type {
  Exercise,
  PlannedExercise,
  WorkoutHistoryItem,
  WorkoutPlan,
  WorkoutSession,
  WorkoutWorkspace,
} from "./types";
import { getNextWorkoutDay } from "./workout-schedule";

function formatRest(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function ExerciseRow({
  exercise,
  onRemove,
  draft,
}: {
  exercise: PlannedExercise;
  onRemove?: () => void;
  draft?: boolean;
}) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-card p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Dumbbell className="size-[18px]" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{exercise.name}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {exercise.primaryMuscle} · {exercise.equipment}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-3 text-xs sm:border-t-0 sm:pt-0">
        <div>
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Sets</p>
          <p className="mt-1 font-semibold">{exercise.targetSets}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Reps</p>
          <p className="mt-1 font-semibold">{exercise.repRange}</p>
        </div>
        <div>
          <p className="flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            <Timer className="size-3" /> Rest
          </p>
          <p className="mt-1 font-semibold">{formatRest(exercise.restSeconds)}</p>
        </div>
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${exercise.name}`}
          className="self-end rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive sm:self-auto"
        >
          <Trash2 className="size-4" />
        </button>
      )}
      {draft && (
        <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary">
          Draft
        </span>
      )}
    </article>
  );
}

function toPlannedExercise(exercise: Exercise): PlannedExercise {
  return {
    ...exercise,
    targetSets: 3,
    repRange: "8–12 reps",
    restSeconds: 90,
  };
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes} min`;
}

function formatHistoryDate(value: string) {
  return value.slice(0, 10).replaceAll("-", "/");
}

export function WorkoutWorkspace({
  initialData,
  history,
}: {
  initialData: WorkoutWorkspace;
  history: WorkoutHistoryItem[];
}) {
  const [workspace, setWorkspace] = useState<WorkoutWorkspace | null>(null);
  const [availablePlans, setAvailablePlans] = useState<WorkoutPlan[]>([]);
  const [completedSessions, setCompletedSessions] = useState<WorkoutSession[]>([]);
  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(null);
  const [exerciseLibrary, setExerciseLibrary] = useState(initialData.exerciseLibrary);
  const [selectedDayId, setSelectedDayId] = useState("");
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState(false);
  const [planSelectionError, setPlanSelectionError] = useState(false);
  const [savingPlanSelection, setSavingPlanSelection] = useState(false);
  const [query, setQuery] = useState("");
  const [savedHistory, setSavedHistory] = useState(history);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadPlans() {
      try {
        const [plans, activePlanId, catalog, sessions, activeWorkoutSession] = await Promise.all([
          getWorkoutPlans(),
          getActiveWorkoutPlanId(),
          getExerciseCatalog(),
          getCompletedWorkoutSessions(),
          loadActiveWorkoutSession(),
        ]);
        if (cancelled) return;
        setAvailablePlans(plans);
        setExerciseLibrary(catalog);
        setCompletedSessions(sessions);
        setActiveSession(activeWorkoutSession);
        const activePlan = plans.find((plan) => plan.id === activePlanId);
        setWorkspace(activePlan ? { plan: activePlan, exerciseLibrary: catalog } : null);
        setSelectedDayId((current) =>
          activePlan?.days.some((day) => day.id === current)
            ? current
            : activePlan?.days.find((day) => day.dayType === "workout")?.id ??
              activePlan?.days[0]?.id ??
              "",
        );
      } catch {
        if (!cancelled) setPlansError(true);
      } finally {
        if (!cancelled) setPlansLoading(false);
      }
    }

    async function refreshActiveSession() {
      try {
        setActiveSession(await loadActiveWorkoutSession());
      } catch {
        setPlansError(true);
      }
    }

    const handleActiveSessionChange = () => void refreshActiveSession();
    void loadPlans();
    window.addEventListener(activeWorkoutPlanChangedEvent, loadPlans);
    window.addEventListener(workoutDataChangedEvent, loadPlans);
    window.addEventListener(activeWorkoutSessionChangedEvent, handleActiveSessionChange);
    window.addEventListener("storage", loadPlans);
    return () => {
      cancelled = true;
      window.removeEventListener(activeWorkoutPlanChangedEvent, loadPlans);
      window.removeEventListener(workoutDataChangedEvent, loadPlans);
      window.removeEventListener(activeWorkoutSessionChangedEvent, handleActiveSessionChange);
      window.removeEventListener("storage", loadPlans);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getWorkoutHistory()
      .then((storedHistory) => {
        if (!cancelled) setSavedHistory(storedHistory);
      })
      .catch(() => {
        if (!cancelled) setHistoryError(true);
      })
      .finally(() => {
        if (!cancelled) setHistoryLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedDay = workspace?.plan.days.find((day) => day.id === selectedDayId);
  const savedPlan = availablePlans.find((plan) => plan.id === workspace?.plan.id);
  const nextWorkoutDay = workspace
    ? getNextWorkoutDay(workspace.plan, completedSessions)
    : null;
  const workoutToDisplay = activeSession ?? nextWorkoutDay;
  const filteredExercises = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return exerciseLibrary;
    return exerciseLibrary.filter((exercise) =>
      `${exercise.name} ${exercise.primaryMuscle} ${exercise.equipment}`
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [query, exerciseLibrary]);

  async function selectPlan(planId: string) {
    setPlanSelectionError(false);
    setSavingPlanSelection(true);
    try {
      if (!planId) {
        if (!(await clearActiveWorkoutPlanId())) {
          setPlanSelectionError(true);
          return;
        }
        setWorkspace(null);
        setSelectedDayId("");
        return;
      }

      const plan = availablePlans.find((item) => item.id === planId);
      if (!plan || !(await setActiveWorkoutPlanId(plan.id))) {
        setPlanSelectionError(true);
        return;
      }
      setWorkspace({ plan, exerciseLibrary });
      setSelectedDayId(
        plan.days.find((day) => day.dayType === "workout")?.id ??
          plan.days[0]?.id ??
          "",
      );
    } catch {
      setPlanSelectionError(true);
    } finally {
      setSavingPlanSelection(false);
    }
  }

  function addExercise(exercise: Exercise) {
    if (!workspace || !selectedDay || selectedDay.dayType === "rest") return;
    if (selectedDay.exercises.some((item) => item.id === exercise.id)) return;
    const nextExercise = toPlannedExercise(exercise);
    setWorkspace((current) => {
      if (!current) return current;
      return {
        ...current,
        plan: {
          ...current.plan,
          days: current.plan.days.map((day) =>
            day.id === selectedDay.id
              ? { ...day, exercises: [...day.exercises, nextExercise] }
              : day,
          ),
        },
      };
    });
  }

  function removeExercise(exerciseId: string) {
    if (!workspace || !selectedDay) return;
    setWorkspace((current) => {
      if (!current) return current;
      return {
        ...current,
        plan: {
          ...current.plan,
          days: current.plan.days.map((day) =>
            day.id === selectedDay.id
              ? { ...day, exercises: day.exercises.filter((exercise) => exercise.id !== exerciseId) }
              : day,
          ),
        },
      };
    });
  }

  return (
    <main className="min-h-screen bg-background px-4 pb-12 pt-6 sm:px-7 sm:pt-9 lg:px-10">
      <div className="mx-auto max-w-[1280px]">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Back to overview
        </Link>

        <div className="mt-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
              Workout core · Phase 2
            </p>
            <h1 className="text-3xl font-semibold tracking-tight">Plan your training</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Choose a plan to view its training days and exercises.
            </p>
          </div>
        </div>

        <section className="mt-7 rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6" aria-labelledby="active-plan-title">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                Plan selection
              </p>
              <h2 id="active-plan-title" className="mt-1 text-xl font-semibold">My Active Plan</h2>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                {workspace
                  ? `Currently using ${workspace.plan.name}. Switch plans whenever you like.`
                  : "No plan selected. Choose a predefined or custom plan to get started."}
              </p>
            </div>
            {workspace && (
              <button
                type="button"
                onClick={() => void selectPlan("")}
                disabled={savingPlanSelection}
                className="rounded-xl border border-white/[0.1] px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                Clear active plan
              </button>
            )}
          </div>

          {plansError && (
            <p role="alert" className="mt-4 rounded-xl border border-destructive/20 bg-destructive/[0.06] p-3 text-xs text-destructive">
              Available workout plans could not be loaded.
            </p>
          )}
          {planSelectionError && (
            <p role="alert" className="mt-4 rounded-xl border border-destructive/20 bg-destructive/[0.06] p-3 text-xs text-destructive">
              The active plan could not be saved in this browser. Your previous selection was kept.
            </p>
          )}

          {plansLoading ? (
            <div role="status" className="mt-5 rounded-xl border border-white/[0.06] px-4 py-6 text-center text-xs text-muted-foreground">
              Loading your available plans...
            </div>
          ) : availablePlans.length > 0 ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {availablePlans.map((plan) => {
                const isActive = workspace?.plan.id === plan.id;
                const dayCount = plan.days.filter((day) => day.dayType === "workout").length;
                const exerciseCount = plan.days.reduce((total, day) => total + day.exercises.length, 0);
                return (
                  <article
                    key={plan.id}
                    className={`rounded-xl border p-4 transition-colors ${
                      isActive
                        ? "border-primary/35 bg-primary/[0.06]"
                        : "border-white/[0.07] bg-white/[0.02]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                        {plan.isCustom ? "Custom plan" : "Predefined"}
                      </span>
                      {isActive && <span className="rounded-full bg-primary/10 px-2 py-1 text-[9px] font-bold text-primary">Active</span>}
                    </div>
                    <h3 className="mt-3 text-sm font-semibold">{plan.name}</h3>
                    <p className="mt-1 line-clamp-2 min-h-10 text-[11px] leading-5 text-muted-foreground">
                      {plan.description || "No description yet."}
                    </p>
                    <p className="mt-3 text-[10px] text-muted-foreground">
                      {dayCount} workout days · {exerciseCount} exercises
                    </p>
                    <button
                      type="button"
                      onClick={() => void selectPlan(plan.id)}
                      disabled={isActive || savingPlanSelection}
                      aria-pressed={isActive}
                      className="mt-4 w-full rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-primary-foreground transition-opacity disabled:cursor-default disabled:opacity-70"
                    >
                      {isActive ? "Active plan" : workspace ? "Switch to this plan" : "Use this plan"}
                    </button>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="mt-5 rounded-xl border border-dashed border-white/10 p-5 text-center text-xs text-muted-foreground">
              No workout plans are available in this browser yet.
            </p>
          )}
        </section>

        {workspace ? (
          <>
          <section
            className="mt-7 rounded-2xl border border-primary/20 bg-primary/[0.055] p-5 sm:p-6"
            aria-labelledby="next-workout-title"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary/75">
                  {activeSession
                    ? `In progress · ${activeSession.planDayName}`
                    : workspace.plan.name}
                </p>
                <h2 id="next-workout-title" className="mt-1 text-xl font-semibold">Next Workout</h2>
                {workoutToDisplay ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {activeSession
                      ? `${activeSession.exercises.length} exercises · your current session is saved on this device`
                      : `${nextWorkoutDay?.name} · ${nextWorkoutDay?.exercises.length} exercises · about ${nextWorkoutDay?.durationMinutes} minutes`}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">
                    This plan has no workout days yet.
                  </p>
                )}
              </div>
              {workoutToDisplay && (
                <a
                  href={activeSession
                    ? "/workout/session/"
                    : nextWorkoutDay
                      ? `/workout/session?plan=${encodeURIComponent(workspace.plan.id)}&day=${encodeURIComponent(nextWorkoutDay.id)}`
                      : "/workout/session/"}
                  className={buttonVariants({ className: "rounded-xl text-xs" })}
                >
                  <Play className="size-3.5" />
                  {activeSession ? "Continue Your Workout" : "Start Next Workout"}
                </a>
              )}
            </div>
            {workoutToDisplay && (activeSession ? activeSession.exercises.length > 0 : nextWorkoutDay && nextWorkoutDay.exercises.length > 0) && (
              <p className="mt-4 border-t border-primary/10 pt-3 text-xs text-muted-foreground">
                {activeSession
                  ? activeSession.exercises.map((exercise) => exercise.exerciseName).join(" · ")
                  : nextWorkoutDay?.exercises.map((exercise) => exercise.name).join(" · ")}
              </p>
            )}
          </section>

          <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_360px]">
          <section aria-labelledby="plan-overview-title" className="min-w-0">
            <div className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {workspace.plan.isCustom ? "Custom plan" : "Predefined plan"}
                  </p>
                  <h2 id="plan-overview-title" className="mt-1 text-xl font-semibold">
                    {workspace.plan.name}
                  </h2>
                  <p className="mt-2 max-w-lg text-xs leading-5 text-muted-foreground">
                    {workspace.plan.description}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-semibold">
                    {workspace.plan.days.length} workout and recovery days
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {workspace.plan.days.map((day) => {
                  const selected = day.id === selectedDayId;
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => setSelectedDayId(day.id)}
                      className={`rounded-xl border px-3 py-3 text-left transition-colors ${
                        selected
                          ? "border-primary/35 bg-primary/10 text-primary"
                          : "border-white/[0.06] bg-white/[0.02] text-muted-foreground hover:bg-white/[0.05]"
                      }`}
                    >
                      <span className="block truncate text-xs font-semibold">{day.name}</span>
                      <span className="mt-1 flex items-center gap-1 text-[10px]">
                        {day.dayType === "rest" ? (
                          "Recovery"
                        ) : (
                          <>
                            <Clock3 className="size-3" /> {day.durationMinutes} min
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedDay ? (
              <div className="mt-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">{selectedDay.name}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {selectedDay.dayType === "rest"
                        ? "A planned recovery day keeps the week sustainable."
                        : `${selectedDay.exercises.length} exercises · about ${selectedDay.durationMinutes} minutes`}
                    </p>
                  </div>
                  {selectedDay.dayType !== "rest" && (
                    <div className="flex flex-wrap items-center justify-end gap-3">
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Check className="size-3.5 text-primary" /> Plan structure saved
                      </span>
                      <a
                        href={`/workout/session?plan=${encodeURIComponent(workspace.plan.id)}&day=${encodeURIComponent(selectedDay.id)}`}
                        className={buttonVariants({
                          className: "rounded-xl text-xs",
                        })}
                      >
                        <Play className="size-3.5" /> Start Workout
                      </a>
                    </div>
                  )}
                </div>
                {selectedDay.exercises.length > 0 ? (
                  <div className="space-y-2.5">
                    {selectedDay.exercises.map((exercise) => (
                      <ExerciseRow
                        key={exercise.id}
                        exercise={exercise}
                        draft={savedPlan?.days
                          .find((day) => day.id === selectedDay.id)
                          ?.exercises.every((item) => item.id !== exercise.id)}
                        onRemove={() => removeExercise(exercise.id)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-12 text-center">
                    <Dumbbell className="mx-auto size-7 text-muted-foreground/60" />
                    <h3 className="mt-3 text-sm font-semibold">No exercises planned yet</h3>
                    <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
                      Add an exercise from the library to shape this training day.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-muted-foreground">
                Select a training day to view its exercises.
              </div>
            )}
          </section>

          <aside className="h-fit rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6" aria-labelledby="library-title">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Exercise library
                </p>
                <h2 id="library-title" className="mt-1 text-lg font-semibold">
                  Add to your day
                </h2>
              </div>
              <Filter className="size-4 text-muted-foreground" />
            </div>
            <label className="mt-5 flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5">
              <Search className="size-4 text-muted-foreground" />
              <span className="sr-only">Search exercises</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, muscle, equipment"
                className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground/60"
              />
            </label>
            <div className="mt-4 space-y-2">
              {filteredExercises.length > 0 ? (
                filteredExercises.map((exercise) => {
                  const alreadyAdded = selectedDay?.exercises.some((item) => item.id === exercise.id);
                  const disabled = !selectedDay || selectedDay.dayType === "rest" || alreadyAdded;
                  return (
                    <div
                      key={exercise.id}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.06] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">{exercise.name}</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {exercise.primaryMuscle} · {exercise.difficulty}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => addExercise(exercise)}
                        aria-label={`Add ${exercise.name}`}
                        className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        {alreadyAdded ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center">
                  <Search className="mx-auto size-5 text-muted-foreground/60" />
                  <p className="mt-2 text-xs font-semibold">No matching exercises</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Try a muscle group or equipment type.
                  </p>
                </div>
              )}
            </div>
            <div className="mt-5 flex gap-2 rounded-xl border border-primary/15 bg-primary/[0.055] p-3">
              <Info className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-[11px] leading-5 text-muted-foreground">
                Use custom plans to save your own workout structure in this browser. Session logs and progress remain local as well.
              </p>
            </div>
            <Link
              href="/"
              className={buttonVariants({
                variant: "outline",
                className: "mt-4 w-full rounded-xl text-xs",
              })}
            >
              Save plan later
            </Link>
          </aside>
        </div>
          </>
        ) : !plansLoading ? (
          <div className="mt-7 rounded-2xl border border-dashed border-white/10 px-6 py-10 text-center">
            <Dumbbell className="mx-auto size-7 text-muted-foreground/60" />
            <h2 className="mt-3 text-sm font-semibold">Choose a plan to see its workouts</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Select any plan above to load its days and exercises here.
            </p>
          </div>
        ) : null}

        <section className="mt-8 rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6" aria-labelledby="history-title">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Training history
              </p>
              <h2 id="history-title" className="mt-1 text-xl font-semibold">
                Recent sessions
              </h2>
            </div>
            <History className="size-5 text-muted-foreground" />
          </div>
          {historyLoading ? (
            <div className="mt-5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-8 text-center text-xs text-muted-foreground">
              Loading local workout history...
            </div>
          ) : historyError ? (
            <div className="mt-5 rounded-xl border border-destructive/20 bg-destructive/[0.06] px-4 py-8 text-center text-xs text-muted-foreground">
              Local workout history could not be loaded.
            </div>
          ) : savedHistory.length > 0 ? (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {savedHistory.map((item) => (
                <a
                  key={item.id}
                  href={`/workout/session?session=${encodeURIComponent(item.id)}`}
                  className="block rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition-colors hover:border-primary/25 hover:bg-white/[0.04]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold">{item.planDayName}</h3>
                      <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <CalendarDays className="size-3" /> {formatHistoryDate(item.completedAt)}
                      </p>
                    </div>
                    <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary">
                      Completed
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Duration</p>
                      <p className="mt-1 font-semibold">{formatDuration(item.durationSeconds)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Exercises</p>
                      <p className="mt-1 font-semibold">{item.totalExercises}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Sets</p>
                      <p className="mt-1 font-semibold">{item.completedSets}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Volume</p>
                      <p className="mt-1 font-semibold">{item.totalVolume.toLocaleString()} {item.weightUnit}</p>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-dashed border-white/10 px-6 py-10 text-center">
              <History className="mx-auto size-6 text-muted-foreground/60" />
              <p className="mt-2 text-sm font-semibold">No completed workouts yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Finished sessions will appear here once workout history is connected.
              </p>
            </div>
          )}
          <div className="mt-5 flex gap-2 rounded-xl border border-primary/15 bg-primary/[0.055] p-3">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" />
            <p className="text-[11px] leading-5 text-muted-foreground">
              Sessions are stored locally in this browser only. They are not synced to an account or server.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
