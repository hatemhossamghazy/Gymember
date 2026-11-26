"use client";

import { useEffect, useState } from "react";

import {
  createWorkoutSessionFromPlan,
  getActiveWorkoutPlanId,
  getWorkoutWorkspace,
} from "./repository";
import { WorkoutSession } from "./workout-session";
import type { Exercise, WorkoutSession as WorkoutSessionData } from "./types";

type RouteState = {
  session: WorkoutSessionData | null;
  exerciseLibrary: Exercise[];
  sessionId?: string;
  startRequest?: { planId?: string; dayId?: string; exerciseId?: string };
};

export function WorkoutSessionRoute() {
  const [route, setRoute] = useState<RouteState | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const search = new URLSearchParams(window.location.search);
        const dayId = search.get("day") ?? undefined;
        const sessionId = search.get("session") ?? undefined;
        const exerciseId = search.get("exercise") ?? undefined;
        const planId = search.get("plan") ?? undefined;
        const workspace = await getWorkoutWorkspace();

        if (dayId && !sessionId) {
          const selectedPlanId = planId ?? await getActiveWorkoutPlanId();
          const created = selectedPlanId
            ? await createWorkoutSessionFromPlan(selectedPlanId, dayId)
            : null;
          if (!created) {
            if (!cancelled) setRoute({ session: null, exerciseLibrary: workspace.exerciseLibrary });
            return;
          }
          if (!cancelled) setRoute({ session: created.session, exerciseLibrary: created.exerciseLibrary });
          return;
        }

        if (!cancelled) {
          setRoute({
            session: null,
            exerciseLibrary: workspace.exerciseLibrary,
            sessionId,
            startRequest: dayId || planId || exerciseId ? { planId, dayId, exerciseId } : undefined,
          });
        }
      } catch {
        if (!cancelled) setRoute({ session: null, exerciseLibrary: [] });
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!route) {
    return <main className="min-h-screen bg-background px-4 pt-16 sm:px-7 lg:px-10"><div className="mx-auto max-w-[1100px] animate-pulse space-y-5"><div className="h-4 w-36 rounded bg-white/[0.08]" /><div className="h-10 w-64 rounded bg-white/[0.08]" /><div className="h-24 rounded-2xl bg-card" /></div></main>;
  }

  return (
    <WorkoutSession
      initialSession={route.session}
      exerciseLibrary={route.exerciseLibrary}
      sessionId={route.sessionId}
      startRequest={route.startRequest}
    />
  );
}
