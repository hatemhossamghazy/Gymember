"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Dumbbell,
  Flame,
  Info,
  Trophy,
  Weight,
  type LucideIcon,
} from "lucide-react";

import { getProgressDashboard } from "./repository";
import type { ExerciseProgress, ProgressDashboardData } from "./types";
import { DataPortability } from "./data-portability";

function formatNumber(value: number) {
  return value.toLocaleString();
}

function formatDate(value: string) {
  return value ? value.slice(0, 10).replaceAll("-", "/") : "—";
}

function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)} min`;
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
}) {
  return (
    <article className="rounded-2xl border border-white/[0.07] bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-4 text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{detail}</p>
    </article>
  );
}

function ProgressBars({ exercise }: { exercise: ExerciseProgress }) {
  const maxWeight = Math.max(...exercise.points.map((point) => point.maxWeight), 1);
  const maxVolume = Math.max(...exercise.points.map((point) => point.totalVolume), 1);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xs font-semibold">Weight progression</h3>
          <span className="text-[11px] text-muted-foreground">kg · max completed set</span>
        </div>
        <div className="mt-4 flex min-h-32 items-end gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
          {exercise.points.map((point) => (
            <div key={`${point.sessionId}-weight`} className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <span className="text-[10px] font-semibold">{point.maxWeight}</span>
              <div className="flex h-20 w-full items-end">
                <div
                  className="w-full rounded-t-md bg-primary/70 transition-all"
                  style={{ height: `${Math.max((point.maxWeight / maxWeight) * 100, 8)}%` }}
                  title={`${point.maxWeight} kg on ${formatDate(point.completedAt)}`}
                />
              </div>
              <span className="text-[9px] text-muted-foreground">{formatDate(point.completedAt).slice(5)}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xs font-semibold">Volume progression</h3>
          <span className="text-[11px] text-muted-foreground">kg · valid completed sets</span>
        </div>
        <div className="mt-3 space-y-2">
          {exercise.points.map((point) => (
            <div key={`${point.sessionId}-volume`} className="flex items-center gap-3">
              <span className="w-16 shrink-0 text-[10px] text-muted-foreground">{formatDate(point.completedAt)}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                <div className="h-full rounded-full bg-sky-300/80" style={{ width: `${Math.max((point.totalVolume / maxVolume) * 100, 3)}%` }} />
              </div>
              <span className="w-16 text-right text-[10px] font-semibold">{formatNumber(point.totalVolume)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function EmptyProgress() {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center">
      <Activity className="mx-auto size-8 text-muted-foreground/60" />
      <h2 className="mt-3 text-sm font-semibold">Complete a workout to see progress</h2>
      <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-muted-foreground">
        Valid completed sets from workouts stored in this browser will appear here.
      </p>
      <Link href="/workout" className="mt-5 inline-flex rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">
        Start a workout
      </Link>
    </div>
  );
}

export function ProgressDashboard({ initialData }: { initialData: ProgressDashboardData }) {
  const [data, setData] = useState(initialData);
  const [selectedExerciseId, setSelectedExerciseId] = useState(initialData.exerciseProgress[0]?.exerciseId ?? "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getProgressDashboard()
      .then((storedData) => {
        if (cancelled) return;
        setData(storedData);
        setSelectedExerciseId((current) => current || storedData.exerciseProgress[0]?.exerciseId || "");
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedExercise = useMemo(
    () => data.exerciseProgress.find((exercise) => exercise.exerciseId === selectedExerciseId),
    [data.exerciseProgress, selectedExerciseId],
  );

  return (
    <main className="min-h-screen bg-background px-4 pb-12 pt-6 sm:px-7 sm:pt-9 lg:px-10">
      <div className="mx-auto max-w-[1280px]">
        <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Back to overview
        </Link>
        <div className="mt-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Training analytics</p>
            <h1 className="text-3xl font-semibold tracking-tight">Your progress</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Turn consistent sessions into clear signals about your strength and volume.
            </p>
          </div>
          <Link href="/workout" className="rounded-xl border border-white/[0.08] px-3 py-2 text-xs font-semibold hover:bg-white/[0.04]">
            Log another workout
          </Link>
        </div>

        {loading ? (
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            <div className="h-28 animate-pulse rounded-2xl bg-card" />
            <div className="h-28 animate-pulse rounded-2xl bg-card" />
            <div className="h-28 animate-pulse rounded-2xl bg-card" />
          </div>
        ) : error ? (
          <div className="mt-7 rounded-2xl border border-destructive/20 bg-destructive/[0.06] px-6 py-10 text-center text-sm text-muted-foreground">
            Local progress could not be loaded. Refresh and try again.
          </div>
        ) : data.completedWorkouts === 0 ? (
          <div className="mt-7">
            <EmptyProgress />
          </div>
        ) : (
          <>
            <section aria-label="Progress summary" className="mt-7 grid gap-3 sm:grid-cols-3">
              <MetricCard icon={Dumbbell} label="Completed workouts" value={formatNumber(data.completedWorkouts)} detail="Stored in this browser" />
              <MetricCard icon={Flame} label="Training volume" value={`${formatNumber(data.totalVolume)} kg`} detail="Valid completed sets only" />
              <MetricCard icon={CheckCircle2} label="Completed sets" value={formatNumber(data.totalCompletedSets)} detail="Incomplete sets excluded" />
            </section>

            <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
              <section className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6" aria-labelledby="exercise-progress-title">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Exercise progress</p>
                    <h2 id="exercise-progress-title" className="mt-1 text-xl font-semibold">Strength over time</h2>
                  </div>
                  <label className="text-xs">
                    <span className="sr-only">Select exercise</span>
                    <select
                      value={selectedExerciseId}
                      onChange={(event) => setSelectedExerciseId(event.target.value)}
                      className="max-w-52 rounded-lg border border-white/[0.1] bg-background px-3 py-2 text-xs outline-none"
                    >
                      {data.exerciseProgress.map((exercise) => (
                        <option key={exercise.exerciseId} value={exercise.exerciseId}>{exercise.exerciseName}</option>
                      ))}
                    </select>
                  </label>
                </div>
                {selectedExercise ? (
                  <div className="mt-6">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                        <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Best weight</p>
                        <p className="mt-1 text-lg font-semibold">{selectedExercise.maxWeight} kg</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">{formatDate(selectedExercise.maxWeightAchievedAt)}</p>
                      </div>
                      <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                        <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Best session volume</p>
                        <p className="mt-1 text-lg font-semibold">{formatNumber(selectedExercise.maxVolume)} kg</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">{formatDate(selectedExercise.maxVolumeAchievedAt)}</p>
                      </div>
                      <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                        <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Sessions tracked</p>
                        <p className="mt-1 text-lg font-semibold">{selectedExercise.sessionCount}</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">{selectedExercise.sessionCount < 2 ? "Need another session" : "Enough for a trend"}</p>
                      </div>
                    </div>
                    <div className="mt-6">
                      {selectedExercise.points.length === 0 ? (
                        <div className="flex gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
                          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                          <p className="text-[11px] leading-5 text-muted-foreground">
                            No valid completed sets are recorded for this exercise yet. Add weight and positive reps before marking a set complete.
                          </p>
                        </div>
                      ) : selectedExercise.points.length === 1 ? (
                        <div className="mb-5 flex gap-2 rounded-xl border border-primary/15 bg-primary/[0.055] p-3">
                          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
                          <p className="text-[11px] leading-5 text-muted-foreground">One valid session is recorded. Complete this exercise again to see progression over time.</p>
                        </div>
                      ) : null}
                      {selectedExercise.points.length > 0 && <ProgressBars exercise={selectedExercise} />}
                    </div>
                  </div>
                ) : (
                  <EmptyProgress />
                )}
              </section>

              <section className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6" aria-labelledby="frequency-title">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Consistency</p>
                <h2 id="frequency-title" className="mt-1 text-xl font-semibold">Most trained</h2>
                <div className="mt-5 space-y-3">
                  {data.exerciseFrequency.slice(0, 6).map((exercise, index) => (
                    <button
                      key={exercise.exerciseId}
                      type="button"
                      onClick={() => setSelectedExerciseId(exercise.exerciseId)}
                      className="flex w-full items-center gap-3 rounded-xl border border-white/[0.06] p-3 text-left hover:border-primary/25 hover:bg-white/[0.03]"
                    >
                      <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-[11px] font-semibold text-primary">{index + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-xs font-semibold">{exercise.exerciseName}</span>
                      <span className="text-[11px] text-muted-foreground">{exercise.sessions} sessions</span>
                    </button>
                  ))}
                </div>
              </section>
            </div>

            <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
              <section className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6" aria-labelledby="records-title">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Personal records</p>
                    <h2 id="records-title" className="mt-1 text-xl font-semibold">Your best work</h2>
                  </div>
                  <Trophy className="size-5 text-primary" />
                </div>
                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  {data.personalRecords.map((record) => (
                    <button
                      key={record.exerciseId}
                      type="button"
                      onClick={() => setSelectedExerciseId(record.exerciseId)}
                      className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 text-left hover:border-primary/25"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="truncate text-sm font-semibold">{record.exerciseName}</h3>
                        {(record.weightRecordIsNew || record.volumeRecordIsNew) && (
                          <span className="shrink-0 rounded-full bg-primary/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-primary">New record</span>
                        )}
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Max weight</p>
                          <p className="mt-1 text-sm font-semibold">{record.maxWeight} kg</p>
                          <p className="mt-1 text-[10px] text-muted-foreground">{formatDate(record.maxWeightAchievedAt)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Best volume</p>
                          <p className="mt-1 text-sm font-semibold">{formatNumber(record.maxVolume)} kg</p>
                          <p className="mt-1 text-[10px] text-muted-foreground">{formatDate(record.maxVolumeAchievedAt)}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6" aria-labelledby="recent-progress-title">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Recent summaries</p>
                    <h2 id="recent-progress-title" className="mt-1 text-xl font-semibold">Latest workouts</h2>
                  </div>
                  <CalendarDays className="size-5 text-muted-foreground" />
                </div>
                <div className="mt-5 space-y-2">
                  {data.recentSessions.map((session) => (
                    <a key={session.id} href={`/workout/session?session=${encodeURIComponent(session.id)}`} className="flex items-center gap-3 rounded-xl border border-white/[0.06] p-3 hover:border-primary/25">
                      <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><Weight className="size-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold">{session.planDayName}</span>
                        <span className="mt-1 block text-[10px] text-muted-foreground">{formatDate(session.completedAt)} · {session.completedSets} sets</span>
                      </span>
                      <span className="text-right text-[10px] text-muted-foreground">{formatDuration(session.durationSeconds)}<br />{formatNumber(session.totalVolume)} kg</span>
                    </a>
                  ))}
                </div>
              </section>
            </div>
          </>
        )}

        <div className="mt-5 flex gap-2 rounded-xl border border-primary/15 bg-primary/[0.055] p-3">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="text-[11px] leading-5 text-muted-foreground">
            Progress is calculated from completed workouts stored locally in this browser. It is not synced to an account or server.
          </p>
        </div>
        <DataPortability />
      </div>
    </main>
  );
}
