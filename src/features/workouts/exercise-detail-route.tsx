"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

import { getExerciseById } from "./repository";
import { ExerciseDetails } from "./exercise-details";
import type { Exercise } from "./types";

export function ExerciseDetailRoute() {
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const exerciseId = new URLSearchParams(window.location.search).get("exercise");
    Promise.resolve(exerciseId ? getExerciseById(exerciseId) : null)
      .then((result) => {
        if (!cancelled) setExercise(result);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <main className="min-h-screen bg-background px-4 pt-16 sm:px-7 lg:px-10"><div className="mx-auto max-w-[1100px] animate-pulse space-y-5"><div className="h-4 w-36 rounded bg-white/[0.08]" /><div className="h-40 rounded-2xl bg-card" /><div className="h-56 rounded-2xl bg-card" /></div></main>;
  }

  if (!exercise) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md rounded-2xl border border-white/[0.08] bg-card p-7 text-center">
          <Search className="mx-auto size-8 text-muted-foreground/60" />
          <h1 className="mt-4 text-xl font-semibold">{loadError ? "Exercise could not be loaded" : "Exercise not found"}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{loadError ? "Local exercise data could not be read. Refresh and try again." : "This locally saved exercise is not available in this browser."}</p>
          <Link href="/exercises" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"><ArrowLeft className="size-3.5" /> Browse exercises</Link>
        </div>
      </main>
    );
  }

  return <ExerciseDetails exercise={exercise} initialHistory={[]} />;
}
