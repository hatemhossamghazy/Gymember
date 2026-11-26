import type {
  ExerciseHistoryEntry,
  ExerciseFrequency,
  ExerciseProgress,
  ExerciseProgressPoint,
  ProgressDashboardData,
  WorkoutSession,
} from "./types";

type ValidSet = {
  weightValue: number;
  weightUnit: "kg" | "lb";
  reps: number;
};

function getValidSets(session: WorkoutSession, exerciseId: string): ValidSet[] {
  const exercise = session.exercises.find((item) => item.exerciseId === exerciseId);
  if (!exercise) return [];

  return exercise.sets.flatMap((set) => {
    if (
      !set.isCompleted ||
      typeof set.weightValue !== "number" ||
      !Number.isFinite(set.weightValue) ||
      set.weightValue < 0 ||
      typeof set.reps !== "number" ||
      !Number.isInteger(set.reps) ||
      set.reps <= 0
    ) {
      return [];
    }
    return [{ weightValue: set.weightValue, weightUnit: set.weightUnit, reps: set.reps }];
  });
}

function getCompletedAt(session: WorkoutSession) {
  return session.completedAt ?? session.startedAt;
}

function getSessionVolume(session: WorkoutSession) {
  return session.exercises.reduce(
    (total, exercise) =>
      total +
      getValidSets(session, exercise.exerciseId).reduce(
        (exerciseTotal, set) => exerciseTotal + set.weightValue * set.reps,
        0,
      ),
    0,
  );
}

function getSessionCompletedSets(session: WorkoutSession) {
  return session.exercises.reduce(
    (total, exercise) => total + getValidSets(session, exercise.exerciseId).length,
    0,
  );
}

export function getExerciseHistory(
  sessions: WorkoutSession[],
  exerciseId: string,
): ExerciseHistoryEntry[] {
  const entries = sessions
    .filter((session) => session.status === "completed")
    .map((session) => {
      const sets = getValidSets(session, exerciseId);
      if (sets.length === 0) return null;

      return {
        sessionId: session.id,
        completedAt: getCompletedAt(session),
        planDayName: session.planDayName,
        sets,
        completedSets: sets.length,
        sessionVolume: sets.reduce((total, set) => total + set.weightValue * set.reps, 0),
        isPersonalRecord: false,
      };
    })
    .filter((entry): entry is ExerciseHistoryEntry => entry !== null)
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt));

  const maxWeight = Math.max(...entries.flatMap((entry) => entry.sets.map((set) => set.weightValue)), 0);
  const maxVolume = Math.max(...entries.map((entry) => entry.sessionVolume), 0);

  return entries
    .map((entry) => ({
      ...entry,
      isPersonalRecord:
        entry.sets.some((set) => set.weightValue === maxWeight) || entry.sessionVolume === maxVolume,
    }))
    .reverse();
}

function createExerciseProgress(sessions: WorkoutSession[], exerciseId: string, exerciseName: string): ExerciseProgress {
  const points: ExerciseProgressPoint[] = sessions
    .map((session) => {
      const sets = getValidSets(session, exerciseId);
      if (sets.length === 0) return null;
      return {
        sessionId: session.id,
        completedAt: getCompletedAt(session),
        maxWeight: Math.max(...sets.map((set) => set.weightValue)),
        totalVolume: sets.reduce((total, set) => total + set.weightValue * set.reps, 0),
      };
    })
    .filter((point): point is ExerciseProgressPoint => point !== null)
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt));

  const maxWeight = points.reduce(
    (record, point) => (point.maxWeight > record.value ? { value: point.maxWeight, at: point.completedAt } : record),
    { value: 0, at: points[0]?.completedAt ?? "" },
  );
  const maxVolume = points.reduce(
    (record, point) => (point.totalVolume > record.value ? { value: point.totalVolume, at: point.completedAt } : record),
    { value: 0, at: points[0]?.completedAt ?? "" },
  );

  return {
    exerciseId,
    exerciseName,
    sessionCount: points.length,
    maxWeight: maxWeight.value,
    maxWeightAchievedAt: maxWeight.at,
    maxVolume: maxVolume.value,
    maxVolumeAchievedAt: maxVolume.at,
    points,
    weightRecordIsNew: points.length > 0 && points[points.length - 1].completedAt === maxWeight.at,
    volumeRecordIsNew: points.length > 0 && points[points.length - 1].completedAt === maxVolume.at,
  };
}

export function calculateProgress(sessions: WorkoutSession[]): ProgressDashboardData {
  const completedSessions = sessions
    .filter((session) => session.status === "completed")
    .sort((a, b) => getCompletedAt(a).localeCompare(getCompletedAt(b)));
  const exerciseNames = new Map<string, string>();
  const frequency = new Map<string, Set<string>>();

  for (const session of completedSessions) {
    for (const exercise of session.exercises) {
      exerciseNames.set(exercise.exerciseId, exercise.exerciseName);
      const sessionIds = frequency.get(exercise.exerciseId) ?? new Set<string>();
      sessionIds.add(session.id);
      frequency.set(exercise.exerciseId, sessionIds);
    }
  }

  const exerciseProgress = [...exerciseNames.entries()]
    .map(([exerciseId, exerciseName]) => createExerciseProgress(completedSessions, exerciseId, exerciseName))
    .sort((a, b) => b.sessionCount - a.sessionCount || a.exerciseName.localeCompare(b.exerciseName));
  const exerciseFrequency: ExerciseFrequency[] = [...frequency.entries()]
    .map(([exerciseId, sessionIds]) => ({
      exerciseId,
      exerciseName: exerciseNames.get(exerciseId) ?? exerciseId,
      sessions: sessionIds.size,
    }))
    .sort((a, b) => b.sessions - a.sessions || a.exerciseName.localeCompare(b.exerciseName));

  return {
    completedWorkouts: completedSessions.length,
    totalVolume: completedSessions.reduce((total, session) => total + getSessionVolume(session), 0),
    totalCompletedSets: completedSessions.reduce(
      (total, session) => total + getSessionCompletedSets(session),
      0,
    ),
    exerciseFrequency,
    exerciseProgress,
    personalRecords: exerciseProgress.filter((exercise) => exercise.points.length > 0),
    recentSessions: [...completedSessions]
      .reverse()
      .slice(0, 5)
      .map((session) => ({
        id: session.id,
        planDayName: session.planDayName,
        completedAt: getCompletedAt(session),
        durationSeconds: session.durationSeconds ?? 0,
        totalExercises: session.exercises.length,
        completedSets: getSessionCompletedSets(session),
        totalVolume: getSessionVolume(session),
        weightUnit: "kg" as const,
      })),
  };
}
