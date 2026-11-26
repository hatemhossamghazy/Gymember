"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Dumbbell, Pencil, Play } from "lucide-react";

import { getWorkoutPlanById } from "./repository";
import type { WorkoutPlan } from "./types";

export function PlanDetails({ planId: requestedPlanId, initialPlan = null }: { planId?: string; initialPlan?: WorkoutPlan | null } = {}) {
  const [plan, setPlan] = useState(initialPlan);
  const [loading, setLoading] = useState(!initialPlan);

  useEffect(() => {
    let cancelled = false;
    if (initialPlan) return;
    const planId = requestedPlanId ?? new URLSearchParams(window.location.search).get("plan") ?? "";
    Promise.resolve(planId ? getWorkoutPlanById(planId) : null)
      .then((result) => {
        if (!cancelled) setPlan(result);
      })
      .catch(() => {
        if (!cancelled) setPlan(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialPlan, requestedPlanId]);

  if (loading) {
    return <main className="min-h-screen bg-background px-4 pt-16 sm:px-7 lg:px-10"><div className="mx-auto max-w-[1000px] animate-pulse space-y-5"><div className="h-4 w-36 rounded bg-white/[0.08]" /><div className="h-32 rounded-2xl bg-card" /><div className="h-56 rounded-2xl bg-card" /></div></main>;
  }

  if (!plan) {
    return <main className="flex min-h-screen items-center justify-center bg-background px-4"><div className="rounded-2xl border border-white/[0.08] bg-card p-7 text-center"><h1 className="text-xl font-semibold">Plan not found</h1><p className="mt-2 text-sm text-muted-foreground">This plan is not available in this browser.</p><Link href="/plans" className="mt-5 inline-flex rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">Back to plans</Link></div></main>;
  }

  return (
    <main className="min-h-screen bg-background px-4 pb-12 pt-6 sm:px-7 sm:pt-9 lg:px-10">
      <div className="mx-auto max-w-[1000px]">
        <Link href="/plans" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Back to plans</Link>
        <section className="mt-7 rounded-3xl border border-white/[0.07] bg-card p-5 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div><span className={`rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] ${plan.isCustom ? "bg-primary/10 text-primary" : "bg-white/[0.06] text-muted-foreground"}`}>{plan.isCustom ? "Custom plan" : "Predefined plan"}</span><h1 className="mt-3 text-3xl font-semibold tracking-tight">{plan.name}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{plan.description || "No description yet."}</p></div>
            {plan.isCustom && <Link href="/plans" className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] px-3 py-2 text-xs font-semibold"><Pencil className="size-3.5" /> Manage plan</Link>}
          </div>
          <div className="mt-6 flex flex-wrap gap-2 text-[10px] text-muted-foreground"><span className="rounded-md bg-white/[0.05] px-2 py-1">{plan.days.filter((day) => day.dayType === "workout").length} workout days</span>{plan.goal && <span className="rounded-md bg-white/[0.05] px-2 py-1">{plan.goal}</span>}<span className="rounded-md bg-white/[0.05] px-2 py-1">Local plan data</span></div>
        </section>
        <div className="mt-5 space-y-3">
          {plan.days.map((day) => (
            <section key={day.id} className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">{day.dayType === "workout" ? "Workout day" : "Rest day"}</p><h2 className="mt-1 text-xl font-semibold">{day.name}</h2><p className="mt-1 text-xs text-muted-foreground">{day.description || `${day.durationMinutes} minutes · ${day.exercises.length} exercises`}</p></div>{day.dayType === "workout" && <a href={`/workout/session?plan=${encodeURIComponent(plan.id)}&day=${encodeURIComponent(day.id)}`} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"><Play className="size-3.5" /> Start day</a>}</div>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">{day.exercises.map((exercise, index) => <div key={exercise.id} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"><span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-[10px] font-bold text-primary">{index + 1}</span><Dumbbell className="size-4 text-primary" /><span className="min-w-0 flex-1 truncate text-xs font-semibold">{exercise.name}</span><span className="text-[10px] text-muted-foreground">{exercise.targetSets} sets · {exercise.repRange}</span></div>)}</div>
              {day.exercises.length === 0 && <p className="mt-5 rounded-xl border border-dashed border-white/10 p-5 text-center text-xs text-muted-foreground">No exercises are configured for this day yet.</p>}
            </section>
          ))}
        </div>
        <p className="mt-6 flex items-center justify-center gap-2 text-[11px] text-muted-foreground"><CalendarDays className="size-3.5" /> Start sessions from any configured workout day.</p>
      </div>
    </main>
  );
}
