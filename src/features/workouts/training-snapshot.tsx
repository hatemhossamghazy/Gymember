"use client";

import { useEffect, useState } from "react";
import { Activity, Dumbbell, Flame, Trophy, type LucideIcon } from "lucide-react";

import { getCompletedWorkoutSessions, getProgressDashboard } from "./repository";
import type { ProgressDashboardData, WorkoutSession } from "./types";

const cards: { label: string; icon: LucideIcon }[] = [
  { label: "Workouts this week", icon: Dumbbell },
  { label: "Training streak", icon: Flame },
  { label: "Personal records", icon: Trophy },
  { label: "Training volume", icon: Activity },
];

function localDay(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getSnapshot(data: ProgressDashboardData, sessions: WorkoutSession[]) {
  const dates = new Set(sessions.map((session) => localDay(session.completedAt ?? session.startedAt)).filter((date): date is string => date !== null));
  const today = new Date();
  const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const weekStart = new Date(midnight);
  const daysSinceMonday = (weekStart.getDay() + 6) % 7;
  weekStart.setDate(weekStart.getDate() - daysSinceMonday);
  const workoutsThisWeek = sessions.filter((session) => {
    const date = localDay(session.completedAt ?? session.startedAt);
    if (!date) return false;
    const parsed = new Date(`${date}T00:00:00`);
    return parsed >= weekStart && parsed <= midnight;
  }).length;
  const dayOffset = [...Array(2).keys()].find((offset) => {
    const date = new Date(midnight);
    date.setDate(date.getDate() - offset);
    return dates.has(dateKey(date));
  });
  let streak = 0;
  if (dayOffset !== undefined) {
    const start = new Date(midnight);
    start.setDate(start.getDate() - dayOffset);
    while (dates.has(dateKey(start))) {
      streak += 1;
      start.setDate(start.getDate() - 1);
    }
  }
  return [
    { value: workoutsThisWeek.toLocaleString(), detail: "Completed this week" },
    { value: `${streak}`, detail: streak === 1 ? "Consecutive training day" : "Consecutive training days" },
    { value: data.personalRecords.length.toLocaleString(), detail: "Exercises with a recorded best" },
    { value: `${Math.round(data.totalVolume).toLocaleString()} kg`, detail: "All-time valid set volume" },
  ];
}

export function TrainingSnapshot() {
  const [data, setData] = useState<ProgressDashboardData | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.all([getProgressDashboard(), getCompletedWorkoutSessions()])
      .then(([progress, completed]) => {
        setData(progress);
        setSessions(completed);
      })
      .catch(() => setError(true));
  }, []);

  const snapshot = data ? getSnapshot(data, sessions) : null;
  return (
    <section aria-label="Personal training summary" className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
      {cards.map(({ label, icon: Icon }, index) => (
        <article key={label} className="rounded-2xl border border-white/[0.07] bg-card p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3"><span className="text-xs font-medium text-muted-foreground">{label}</span><span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></span></div>
          <p className="mt-4 text-2xl font-semibold tracking-tight">{error ? "—" : snapshot?.[index].value ?? "…"}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{error ? "Local data unavailable" : snapshot?.[index].detail ?? "Loading local training data"}</p>
        </article>
      ))}
    </section>
  );
}
