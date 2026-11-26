"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, CheckCircle2, Dumbbell, History, Play, Trophy } from "lucide-react";

import { getExerciseHistoryById } from "./repository";
import type { Exercise, ExerciseHistoryEntry } from "./types";

function formatDate(value: string) {
  return value.slice(0, 10).replaceAll("-", "/");
}

function formatNumber(value: number) {
  return value.toLocaleString();
}

export function ExerciseDetails({ exercise, initialHistory }: { exercise: Exercise; initialHistory: ExerciseHistoryEntry[] }) {
  const [history, setHistory] = useState(initialHistory);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getExerciseHistoryById(exercise.id)
      .then((storedHistory) => {
        if (!cancelled) setHistory(storedHistory);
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
  }, [exercise.id]);

  const maxWeight = history.reduce(
    (record, entry) => Math.max(record, ...entry.sets.map((set) => set.weightValue)),
    0,
  );

  return (
    <main className="min-h-screen bg-background px-4 pb-12 pt-6 sm:px-7 sm:pt-9 lg:px-10">
      <div className="mx-auto max-w-[1100px]">
        <Link href="/exercises" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Back to exercise library
        </Link>

        <section className="mt-7 rounded-3xl border border-white/[0.07] bg-card p-5 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex min-w-0 items-start gap-4">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Dumbbell className="size-7" /></span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">{exercise.category}</p>
                <h1 className="mt-1 text-3xl font-semibold tracking-tight">{exercise.name}</h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{exercise.description}</p>
              </div>
            </div>
            <a href={`/workout/session?exercise=${encodeURIComponent(exercise.id)}`} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground">
              <Play className="size-3.5" /> Start with this exercise
            </a>
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Primary muscle</p>
              <p className="mt-1 text-sm font-semibold">{exercise.primaryMuscle}</p>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Equipment</p>
              <p className="mt-1 text-sm font-semibold">{exercise.equipment}</p>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Difficulty</p>
              <p className="mt-1 text-sm font-semibold">{exercise.difficulty}</p>
            </div>
          </div>
        </section>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <section className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6" aria-labelledby="instructions-title">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">How to perform it</p>
            <h2 id="instructions-title" className="mt-1 text-xl font-semibold">Technique notes</h2>
            <ol className="mt-5 space-y-4">
              {exercise.instructions.map((instruction, index) => (
                <li key={instruction} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[10px] font-bold text-primary">{index + 1}</span>
                  <p className="text-xs leading-5 text-muted-foreground">{instruction}</p>
                </li>
              ))}
            </ol>
            <div className="mt-6 border-t border-white/[0.06] pt-5">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Secondary muscles</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {exercise.secondaryMuscles.map((muscle) => <span key={muscle} className="rounded-md bg-white/[0.05] px-2 py-1 text-[10px] text-muted-foreground">{muscle}</span>)}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6" aria-labelledby="history-title">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Your training</p>
                <h2 id="history-title" className="mt-1 text-xl font-semibold">Exercise history</h2>
              </div>
              <History className="size-5 text-primary" />
            </div>
            {loading ? (
              <div className="mt-5 space-y-2"><div className="h-20 animate-pulse rounded-xl bg-white/[0.04]" /><div className="h-20 animate-pulse rounded-xl bg-white/[0.04]" /></div>
            ) : error ? (
              <p className="mt-5 rounded-xl border border-destructive/20 bg-destructive/[0.06] p-4 text-xs leading-5 text-muted-foreground">Local exercise history could not be loaded. Refresh and try again.</p>
            ) : history.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-white/10 px-5 py-10 text-center">
                <CalendarDays className="mx-auto size-7 text-muted-foreground/60" />
                <p className="mt-3 text-sm font-semibold">No history yet</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Complete a valid set for this exercise to see dates, volume, and records here.</p>
              </div>
            ) : (
              <>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Personal record</p>
                    <p className="mt-1 text-lg font-semibold">{maxWeight} kg</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Sessions</p>
                    <p className="mt-1 text-lg font-semibold">{history.length}</p>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  {history.map((entry) => (
                    <div key={entry.sessionId} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="size-4 text-primary" />
                          <span className="text-xs font-semibold">{formatDate(entry.completedAt)}</span>
                          <span className="text-[10px] text-muted-foreground">{entry.planDayName}</span>
                        </div>
                        {entry.isPersonalRecord && <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-primary"><Trophy className="size-3" /> Record</span>}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
                        <span>{entry.completedSets} completed sets</span>
                        <span>{formatNumber(entry.sessionVolume)} kg volume</span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {entry.sets.map((set, index) => <span key={`${entry.sessionId}-${index}`} className="rounded-md bg-white/[0.06] px-2 py-1 text-[10px] text-muted-foreground">{set.weightValue} {set.weightUnit} × {set.reps}</span>)}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>

        <p className="mt-5 text-center text-[11px] text-muted-foreground">History is calculated from completed workouts stored locally in this browser and is not synced to an account or server.</p>
      </div>
    </main>
  );
}
