import type { WorkoutDay, WorkoutPlan, WorkoutSession } from "./types";

function completedAt(session: WorkoutSession) {
  const timestamp = Date.parse(session.completedAt ?? session.startedAt);
  return Number.isFinite(timestamp) ? timestamp : Number.NEGATIVE_INFINITY;
}

export function getMostRecentCompletedWorkout(sessions: WorkoutSession[]) {
  return [...sessions]
    .filter((session) => session.status === "completed")
    .sort((left, right) => completedAt(right) - completedAt(left))[0] ?? null;
}

export function getNextWorkoutDay(
  plan: WorkoutPlan,
  sessions: WorkoutSession[],
): WorkoutDay | null {
  const workoutDays = plan.days.filter((day) => day.dayType === "workout");
  if (workoutDays.length === 0) return null;

  const dayIndexes = new Map(workoutDays.map((day, index) => [day.id, index]));
  const previousSession = [...sessions]
    .filter(
      (session) =>
        session.status === "completed" &&
        session.planId === plan.id &&
        session.planDayId !== undefined &&
        dayIndexes.has(session.planDayId),
    )
    .sort((left, right) => completedAt(right) - completedAt(left))[0];

  if (!previousSession?.planDayId) return workoutDays[0];
  const previousIndex = dayIndexes.get(previousSession.planDayId);
  if (previousIndex === undefined) return workoutDays[0];
  return workoutDays[(previousIndex + 1) % workoutDays.length];
}
