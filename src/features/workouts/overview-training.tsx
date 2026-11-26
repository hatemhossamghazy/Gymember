"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, Dumbbell, Moon } from "lucide-react";

import {
  activeWorkoutPlanChangedEvent,
  getActiveWorkoutPlanId,
  getCompletedWorkoutSessions,
  getWorkoutPlanById,
  workoutDataChangedEvent,
} from "./repository";
import type { WorkoutDay, WorkoutPlan, WorkoutSession } from "./types";
import { getMostRecentCompletedWorkout } from "./workout-schedule";

const weekDays = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

type WeeklySlot = {
  label: string;
  workouts: WorkoutDay[];
};

function isInCurrentWeek(session: WorkoutSession) {
  const completedAt = new Date(session.completedAt ?? session.startedAt);
  if (!Number.isFinite(completedAt.getTime())) return false;

  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const nextWeekStart = new Date(weekStart);
  nextWeekStart.setDate(nextWeekStart.getDate() + 7);
  return completedAt >= weekStart && completedAt < nextWeekStart;
}

function createWeeklySchedule(plan: WorkoutPlan): WeeklySlot[] {
  const schedule = weekDays.map((label) => ({ label, workouts: [] as WorkoutDay[] }));
  const workoutDays = plan.days.filter((day) => day.dayType === "workout");
  if (workoutDays.length === 0) return schedule;

  if (workoutDays.length > schedule.length) {
    workoutDays.forEach((day, index) => {
      const slot = Math.floor((index * schedule.length) / workoutDays.length);
      schedule[slot].workouts.push(day);
    });
    return schedule;
  }

  const restDays = schedule.length - workoutDays.length;
  let slot = 0;
  workoutDays.forEach((day, index) => {
    schedule[slot].workouts.push(day);
    slot += 1;
    slot +=
      Math.floor(((index + 1) * restDays) / workoutDays.length + 0.5) -
      Math.floor((index * restDays) / workoutDays.length + 0.5);
  });
  return schedule;
}

function WeeklyTraining({
  plan,
  sessions,
  loading,
  error,
}: {
  plan: WorkoutPlan | null;
  sessions: WorkoutSession[];
  loading: boolean;
  error: boolean;
}) {
  const schedule = plan ? createWeeklySchedule(plan) : [];

  return (
    <section
      id="training"
      className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6"
      aria-labelledby="training-title"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Active plan schedule
          </p>
          <h2 id="training-title" className="mt-1 text-lg font-semibold">Weekly schedule</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {plan ? plan.name : "Choose an active plan to see its schedule."}
          </p>
        </div>
        <Link
          href="/workout"
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
        >
          {plan ? "Change plan" : "Choose a plan"} <ArrowRight className="size-3.5" />
        </Link>
      </div>

      {loading ? (
        <div role="status" className="mt-6 h-24 animate-pulse rounded-xl bg-white/[0.035]" />
      ) : error ? (
        <p role="alert" className="mt-5 rounded-xl border border-destructive/20 bg-destructive/[0.06] p-4 text-xs text-destructive">
          The active workout plan and completion data could not be loaded.
        </p>
      ) : plan ? (
        <>
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
            {schedule.map(({ label, workouts }) => {
              const isWorkoutDay = workouts.length > 0;
              const completedCount = workouts.filter((day) =>
                sessions.some((session) =>
                  session.status === "completed" &&
                  session.planId === plan.id &&
                  session.planDayId === day.id &&
                  isInCurrentWeek(session),
                ),
              ).length;
              const isComplete = isWorkoutDay && completedCount === workouts.length;
              return (
                <div
                  key={label}
                  className={`flex min-h-28 flex-col items-center rounded-xl px-2 py-3 text-center ${
                    isWorkoutDay ? "bg-primary/[0.06]" : "bg-white/[0.025]"
                  }`}
                  aria-label={`${label}: ${workouts.map((day) => day.name).join(", ") || "Rest"}${isComplete ? ", completed this week" : ""}`}
                >
                  <span className="text-[9px] font-medium text-muted-foreground">{label}</span>
                  <div className="mt-2 flex flex-1 flex-col items-center justify-center gap-1">
                    {isWorkoutDay ? (
                      workouts.map((day) => (
                        <span
                          key={day.id}
                          title={day.name}
                          className="line-clamp-2 text-[10px] font-semibold"
                        >
                          {day.name}
                        </span>
                      ))
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                        <Moon className="size-3" /> Rest
                      </span>
                    )}
                  </div>
                  {isWorkoutDay && (
                    <span
                      className={`mt-2 flex size-5 items-center justify-center rounded-full ${
                        isComplete ? "bg-primary text-primary-foreground" : "text-primary"
                      }`}
                      aria-label={isComplete ? "Completed this week" : "Not completed this week"}
                      title={isComplete ? "Completed this week" : "Not completed this week"}
                    >
                      {isComplete ? <Check className="size-3" /> : <span className="size-1.5 rounded-full bg-primary" />}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CalendarDays className="size-3.5" />
              Rest days are spaced across the remaining days of the week.
            </div>
            <span className="hidden items-center gap-1.5 text-[10px] text-muted-foreground sm:flex">
              <Check className="size-3 text-primary" /> Completed this week
            </span>
          </div>
        </>
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center">
          <CalendarDays className="mx-auto size-6 text-muted-foreground/60" />
          <p className="mt-2 text-xs font-semibold">No active plan schedule</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Select a plan to build your week.</p>
        </div>
      )}
    </section>
  );
}

function CurrentPlan({
  plan,
  loading,
  error,
}: {
  plan: WorkoutPlan | null;
  loading: boolean;
  error: boolean;
}) {
  const workoutDays = plan?.days.filter((day) => day.dayType === "workout") ?? [];
  const exerciseCount = workoutDays.reduce((count, day) => count + day.exercises.length, 0);

  return (
    <section
      id="starter-plan"
      className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6"
      aria-labelledby="plan-title"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            My Active Plan
          </p>
          <h2 id="plan-title" className="mt-1 text-lg font-semibold">
            {loading ? "Loading plan..." : plan?.name ?? "No active plan"}
          </h2>
        </div>
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Dumbbell className="size-4" />
        </span>
      </div>

      {error ? (
        <p role="alert" className="mt-4 text-xs text-destructive">Plan details could not be loaded.</p>
      ) : plan ? (
        <>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">{plan.description}</p>
          <p className="mt-3 text-[10px] font-medium text-muted-foreground">
            {plan.isCustom ? "Custom plan" : "Predefined plan"} · {workoutDays.length} workout days · {exerciseCount} exercises
          </p>
          <details className="mt-4 border-t border-white/[0.06] pt-3">
            <summary className="cursor-pointer text-xs font-semibold text-primary">
              View days and exercise order
            </summary>
            <div className="mt-3 space-y-3">
              {plan.days.map((day) => (
                <div key={day.id} className="rounded-lg bg-white/[0.025] p-3">
                  <p className="text-xs font-semibold">{day.name}</p>
                  {day.dayType === "workout" ? (
                    day.exercises.length > 0 ? (
                      <ol className="mt-2 space-y-1">
                        {day.exercises.map((exercise, index) => (
                          <li key={`${day.id}-${exercise.id}`} className="text-[10px] text-muted-foreground">
                            {index + 1}. {exercise.name}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="mt-1 text-[10px] text-muted-foreground">No exercises planned.</p>
                    )
                  ) : (
                    <p className="mt-1 text-[10px] text-muted-foreground">Rest day</p>
                  )}
                </div>
              ))}
            </div>
          </details>
        </>
      ) : (
        <div className="mt-4">
          <p className="text-xs leading-5 text-muted-foreground">
            Select a predefined or custom plan to see its workout details here.
          </p>
          <Link href="/workout" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">
            Choose a plan <ArrowRight className="size-3.5" />
          </Link>
        </div>
      )}
    </section>
  );
}

function formatWorkoutDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

function LastWorkout({
  session,
  planName,
}: {
  session: WorkoutSession | null;
  planName: string | null;
}) {
  return (
    <section
      className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6"
      aria-labelledby="last-workout-title"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Training history
          </p>
          <h2 id="last-workout-title" className="mt-1 text-lg font-semibold">Last Workout</h2>
        </div>
        <Dumbbell className="size-5 text-primary" />
      </div>
      {session ? (
        <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
          <p className="text-sm font-semibold">{session.planDayName}</p>
          <p className="mt-1 text-xs text-muted-foreground">{planName ?? "Standalone workout"}</p>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Completed {formatWorkoutDate(session.completedAt ?? session.startedAt)}
          </p>
          <Link href="/progress" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">
            View workout history <ArrowRight className="size-3.5" />
          </Link>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-6 text-center">
          <CalendarDays className="mx-auto size-6 text-muted-foreground/60" />
          <p className="mt-2 text-xs font-semibold">No completed workouts yet</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Completed sessions will appear here.
          </p>
        </div>
      )}
    </section>
  );
}

export function OverviewTraining() {
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [lastWorkoutPlanName, setLastWorkoutPlanName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function refresh() {
      try {
        const [planId, completedSessions] = await Promise.all([
          getActiveWorkoutPlanId(),
          getCompletedWorkoutSessions(),
        ]);
        const latestSession = getMostRecentCompletedWorkout(completedSessions);
        const [activePlan, lastWorkoutPlan] = await Promise.all([
          planId ? getWorkoutPlanById(planId) : null,
          latestSession?.planId ? getWorkoutPlanById(latestSession.planId) : null,
        ]);
        if (cancelled) return;
        setPlan(activePlan);
        setSessions(completedSessions);
        setLastWorkoutPlanName(
          latestSession
            ? latestSession.planId
              ? lastWorkoutPlan?.name ?? "Plan no longer available"
              : "Standalone workout"
            : null,
        );
        setError(false);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const handleChange = () => void refresh();
    void refresh();
    window.addEventListener(activeWorkoutPlanChangedEvent, handleChange);
    window.addEventListener(workoutDataChangedEvent, handleChange);
    window.addEventListener("storage", handleChange);
    return () => {
      cancelled = true;
      window.removeEventListener(activeWorkoutPlanChangedEvent, handleChange);
      window.removeEventListener(workoutDataChangedEvent, handleChange);
      window.removeEventListener("storage", handleChange);
    };
  }, []);

  return (
    <div className="space-y-4">
      <WeeklyTraining plan={plan} sessions={sessions} loading={loading} error={error} />
      <LastWorkout
        session={getMostRecentCompletedWorkout(sessions)}
        planName={lastWorkoutPlanName}
      />
      <CurrentPlan plan={plan} loading={loading} error={error} />
    </div>
  );
}
