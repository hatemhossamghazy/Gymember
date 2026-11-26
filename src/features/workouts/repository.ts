import { exerciseCatalog, getCatalogExercise } from "./catalog";
import { demoWorkoutWorkspace } from "./mock-data";
import type {
  Exercise,
  ExerciseHistoryEntry,
  SessionExercise,
  WorkoutHistoryItem,
  ProgressDashboardData,
  WorkoutPlan,
  WorkoutSession,
  WorkoutWorkspace,
} from "./types";
import { calculateProgress, getExerciseHistory } from "./progress-metrics";

const activeSessionStorageKey = "gymverse.active-workout-session";
export const activeWorkoutSessionChangedEvent = "gymverse:active-workout-session-changed";
const activeWorkoutPlanStorageKey = "gymverse.active-workout-plan-id";
export const activeWorkoutPlanChangedEvent = "gymverse:active-workout-plan-changed";
export const workoutDataChangedEvent = "gymverse:workout-data-changed";
const completedSessionsStorageKey = "gymverse.completed-workout-sessions";
const customPlansStorageKey = "gymverse.custom-workout-plans";
const customExercisesStorageKey = "gymverse.custom-exercises";
const localWorkoutStorageKeys = [
  activeSessionStorageKey,
  activeWorkoutPlanStorageKey,
  completedSessionsStorageKey,
  customPlansStorageKey,
  customExercisesStorageKey,
] as const;

export type WorkoutDataBackup = {
  app: "Gymverse";
  version: 1;
  exportedAt: string;
  activeSession: WorkoutSession | null;
  completedSessions: WorkoutSession[];
  customPlans: WorkoutPlan[];
  customExercises: Exercise[];
};

export async function getWorkoutWorkspace(): Promise<WorkoutWorkspace> {
  return {
    ...structuredClone(demoWorkoutWorkspace),
    exerciseLibrary: await getExerciseCatalog(),
  };
}

function createLocalId(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function getExerciseCatalog(): Promise<Exercise[]> {
  return [...structuredClone(exerciseCatalog), ...structuredClone(readStoredCustomExercises())];
}

export async function getExerciseById(exerciseId: string): Promise<Exercise | null> {
  const exercise = getCatalogExercise(exerciseId) ??
    readStoredCustomExercises().find((item) => item.id === exerciseId);
  return exercise ? structuredClone(exercise) : null;
}

export async function createCustomExercise(
  exercise: Omit<Exercise, "id" | "isCustom">,
): Promise<Exercise | null> {
  const customExercise: Exercise = {
    ...structuredClone(exercise),
    id: createLocalId("custom-exercise"),
    isCustom: true,
  };
  if (!canUseStorage() || !isValidCustomExercise(customExercise)) return null;
  const exercises = readStoredCustomExercises();
  if (exercises.some((item) => item.id === customExercise.id)) return null;
  const saved = writeStoredCustomExercises([...exercises, customExercise]);
  return saved ? structuredClone(customExercise) : null;
}

export async function getExerciseHistoryById(exerciseId: string): Promise<ExerciseHistoryEntry[]> {
  return getExerciseHistory(await getCompletedWorkoutSessions(), exerciseId);
}

function getLatestCompletedSets(exerciseId: string): WorkoutSession["exercises"][number]["sets"] {
  const performances = readStoredSessions()
    .filter((session) => session.status === "completed")
    .map((session) => ({
      completedAt: Date.parse(session.completedAt ?? session.startedAt),
      exercise: session.exercises.find((item) => item.exerciseId === exerciseId),
    }))
    .filter((item) => item.exercise && Number.isFinite(item.completedAt))
    .map((item) => ({
      completedAt: item.completedAt,
      sets: item.exercise!.sets
        .filter((set) =>
          set.isCompleted &&
          isValidNumber(set.setNumber, 1) &&
          Number.isInteger(set.setNumber) &&
          isValidNumber(set.weightValue) &&
          isValidNumber(set.reps, 1) &&
          Number.isInteger(set.reps),
        )
        .sort((left, right) => left.setNumber - right.setNumber),
    }))
    .filter((item) => item.sets.length > 0)
    .sort((left, right) => right.completedAt - left.completedAt);
  return performances[0]?.sets ?? [];
}

export function createSessionExercise(
  exercise: Exercise,
  targetSets = 3,
  repRange = "8–12 reps",
  restSeconds = 90,
): SessionExercise {
  const previousSets = getLatestCompletedSets(exercise.id);
  return {
    id: createLocalId(`session-exercise-${exercise.id}`),
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    primaryMuscle: exercise.primaryMuscle,
    equipment: exercise.equipment,
    targetSets,
    repRange,
    restSeconds,
    sets: Array.from({ length: targetSets }, (_, index) => {
      const previous = previousSets.find((set) => set.setNumber === index + 1);
      return {
        id: createLocalId(`set-${exercise.id}`),
        setNumber: index + 1,
        weightValue: previous?.weightValue ?? null,
        weightUnit: previous?.weightUnit ?? "kg",
        reps: previous?.reps ?? null,
        isCompleted: false,
      };
    }),
  };
}

function createSessionFromDay(
  plan: WorkoutWorkspace["plan"],
  day: WorkoutWorkspace["plan"]["days"][number],
): WorkoutSession {
  return {
    id: `mock-session-${day.id}-${Date.now()}`,
    planId: plan.id,
    planDayId: day.id,
    planDayName: day.name,
    status: "in_progress",
    startedAt: new Date().toISOString(),
    exercises: day.exercises.map((exercise) =>
      createSessionExercise(exercise, exercise.targetSets, exercise.repRange, exercise.restSeconds),
    ),
  };
}

export async function createMockWorkoutSession(
  dayId: string,
  focusExerciseId?: string,
): Promise<{ session: WorkoutSession; exerciseLibrary: Exercise[] } | null> {
  const workspace = await getWorkoutWorkspace();
  const day = workspace.plan.days.find((item) => item.id === dayId && item.dayType === "workout");
  if (!day) return null;

  const plannedExercises = [...day.exercises];
  if (
    focusExerciseId &&
    getCatalogExercise(focusExerciseId) &&
    !plannedExercises.some((exercise) => exercise.id === focusExerciseId)
  ) {
    const exercise = getCatalogExercise(focusExerciseId);
    if (exercise) {
      plannedExercises.push({
        ...exercise,
        targetSets: 3,
        repRange: "8–12 reps",
        restSeconds: 90,
      });
    }
  }

  return {
    exerciseLibrary: await getExerciseCatalog(),
    session: {
      ...createSessionFromDay(workspace.plan, { ...day, exercises: plannedExercises }),
    },
  };
}

export async function createStandaloneWorkoutSession(
  exerciseId: string,
): Promise<{ session: WorkoutSession; exerciseLibrary: Exercise[] } | null> {
  const exercise = await getExerciseById(exerciseId);
  if (!exercise) return null;

  const sessionExercise = createSessionExercise(exercise);

  return {
    exerciseLibrary: await getExerciseCatalog(),
    session: {
      id: createLocalId("standalone-session"),
      planDayName: exercise.name,
      status: "in_progress",
      startedAt: new Date().toISOString(),
      exercises: [sessionExercise],
    },
  };
}

function canUseStorage() {
  if (typeof window === "undefined") return false;
  try {
    return typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
}

function isValidCustomExercise(value: unknown): value is Exercise {
  if (!value || typeof value !== "object") return false;
  const exercise = value as Record<string, unknown>;
  return (
    typeof exercise.id === "string" &&
    exercise.id.startsWith("custom-exercise-") &&
    exercise.isCustom === true &&
    typeof exercise.name === "string" &&
    exercise.name.trim().length > 0 &&
    typeof exercise.description === "string" &&
    typeof exercise.primaryMuscle === "string" &&
    exercise.primaryMuscle.trim().length > 0 &&
    Array.isArray(exercise.secondaryMuscles) &&
    exercise.secondaryMuscles.every((muscle) => typeof muscle === "string") &&
    typeof exercise.equipment === "string" &&
    exercise.equipment.trim().length > 0 &&
    (exercise.difficulty === "Beginner" ||
      exercise.difficulty === "Intermediate" ||
      exercise.difficulty === "Advanced") &&
    Array.isArray(exercise.instructions) &&
    exercise.instructions.every((instruction) => typeof instruction === "string") &&
    (exercise.category === "Strength" ||
      exercise.category === "Hypertrophy" ||
      exercise.category === "Conditioning" ||
      exercise.category === "Mobility")
  );
}

function readStoredCustomExercises(): Exercise[] {
  if (!canUseStorage()) return [];
  try {
    const stored = window.localStorage.getItem(customExercisesStorageKey);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    const seenIds = new Set<string>();
    return parsed.filter((item): item is Exercise => {
      if (!isValidCustomExercise(item) || seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    });
  } catch {
    return [];
  }
}

function writeStoredCustomExercises(exercises: Exercise[]) {
  if (!canUseStorage()) return false;
  try {
    window.localStorage.setItem(customExercisesStorageKey, JSON.stringify(exercises));
    return true;
  } catch {
    return false;
  }
}

function readStoredCustomPlans(): WorkoutPlan[] {
  if (!canUseStorage()) return [];
  try {
    const stored = window.localStorage.getItem(customPlansStorageKey);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidCustomPlan);
  } catch {
    return [];
  }
}

function isValidCustomPlan(value: unknown): value is WorkoutPlan {
  if (!value || typeof value !== "object") return false;
  const plan = value as Record<string, unknown>;
  if (
    typeof plan.id !== "string" ||
    typeof plan.name !== "string" ||
    typeof plan.description !== "string" ||
    plan.isCustom !== true ||
    !Array.isArray(plan.days)
  ) return false;

  return plan.days.every((value) => {
    if (!value || typeof value !== "object") return false;
    const day = value as Record<string, unknown>;
    return (
      typeof day.id === "string" &&
      typeof day.name === "string" &&
      (day.description === undefined || typeof day.description === "string") &&
      (day.dayType === "workout" || day.dayType === "rest") &&
      typeof day.durationMinutes === "number" &&
      Number.isFinite(day.durationMinutes) &&
      Array.isArray(day.exercises) &&
      (day.dayType !== "rest" || day.exercises.length === 0) &&
      day.exercises.every((exercise) => {
        if (!exercise || typeof exercise !== "object") return false;
        const item = exercise as Record<string, unknown>;
        return (
          typeof item.id === "string" &&
          typeof item.name === "string" &&
          typeof item.targetSets === "number" &&
          Number.isInteger(item.targetSets) &&
          item.targetSets >= 1 &&
          typeof item.repRange === "string" &&
          typeof item.restSeconds === "number" &&
          Number.isFinite(item.restSeconds) &&
          item.restSeconds >= 0 &&
          typeof item.exerciseId === "undefined"
        );
      })
    );
  });
}

function writeStoredCustomPlans(plans: WorkoutPlan[]) {
  if (!canUseStorage()) return false;
  try {
    window.localStorage.setItem(customPlansStorageKey, JSON.stringify(plans));
    return true;
  } catch {
    return false;
  }
}

export async function getWorkoutPlans(): Promise<WorkoutPlan[]> {
  return [structuredClone(demoWorkoutWorkspace.plan), ...structuredClone(readStoredCustomPlans())];
}

export async function getCustomWorkoutPlans(): Promise<WorkoutPlan[]> {
  return structuredClone(readStoredCustomPlans());
}

export async function getWorkoutPlanById(planId: string): Promise<WorkoutPlan | null> {
  if (planId === demoWorkoutWorkspace.plan.id) return structuredClone(demoWorkoutWorkspace.plan);
  return structuredClone(readStoredCustomPlans().find((plan) => plan.id === planId) ?? null);
}

export async function getActiveWorkoutPlanId(): Promise<string | null> {
  if (!canUseStorage()) return null;
  try {
    const planId = window.localStorage.getItem(activeWorkoutPlanStorageKey);
    return planId && await getWorkoutPlanById(planId) ? planId : null;
  } catch {
    return null;
  }
}

export async function setActiveWorkoutPlanId(planId: string): Promise<boolean> {
  if (!canUseStorage() || !(await getWorkoutPlanById(planId))) return false;
  try {
    window.localStorage.setItem(activeWorkoutPlanStorageKey, planId);
    window.dispatchEvent(new Event(activeWorkoutPlanChangedEvent));
    window.dispatchEvent(new Event(workoutDataChangedEvent));
    return true;
  } catch {
    return false;
  }
}

export async function clearActiveWorkoutPlanId(): Promise<boolean> {
  if (!canUseStorage()) return false;
  try {
    window.localStorage.removeItem(activeWorkoutPlanStorageKey);
    window.dispatchEvent(new Event(activeWorkoutPlanChangedEvent));
    window.dispatchEvent(new Event(workoutDataChangedEvent));
    return true;
  } catch {
    return false;
  }
}

export async function saveCustomWorkoutPlan(plan: WorkoutPlan): Promise<boolean> {
  if (!canUseStorage() || !isValidCustomPlan(plan)) return false;
  const plans = readStoredCustomPlans().filter((item) => item.id !== plan.id);
  const saved = writeStoredCustomPlans([...plans, { ...plan, isCustom: true }]);
  if (saved) window.dispatchEvent(new Event(workoutDataChangedEvent));
  return saved;
}

export async function deleteCustomWorkoutPlan(planId: string): Promise<boolean> {
  if (!canUseStorage()) return false;
  const saved = writeStoredCustomPlans(readStoredCustomPlans().filter((plan) => plan.id !== planId));
  if (saved) window.dispatchEvent(new Event(workoutDataChangedEvent));
  return saved;
}

export async function createWorkoutSessionFromPlan(
  planId: string,
  dayId: string,
): Promise<{ session: WorkoutSession; exerciseLibrary: Exercise[] } | null> {
  const plan = await getWorkoutPlanById(planId);
  const day = plan?.days.find((item) => item.id === dayId && item.dayType === "workout");
  if (!plan || !day) return null;
  return { session: createSessionFromDay(plan, day), exerciseLibrary: await getExerciseCatalog() };
}

function isValidNumber(value: unknown, minimum = 0): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= minimum;
}

function isValidSet(value: unknown): value is WorkoutSession["exercises"][number]["sets"][number] {
  if (!value || typeof value !== "object") return false;
  const set = value as Record<string, unknown>;
  return (
    typeof set.id === "string" &&
    isValidNumber(set.setNumber, 1) &&
    Number.isInteger(set.setNumber) &&
    (set.weightValue === null || isValidNumber(set.weightValue)) &&
    (set.reps === null || isValidNumber(set.reps, 1)) &&
    (set.reps === null || Number.isInteger(set.reps)) &&
    (set.weightUnit === "kg" || set.weightUnit === "lb") &&
    typeof set.isCompleted === "boolean"
  );
}

function isValidSession(value: unknown): value is WorkoutSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Record<string, unknown>;
  if (
    typeof session.id !== "string" ||
    (session.planId !== undefined && typeof session.planId !== "string") ||
    (session.planDayId !== undefined && typeof session.planDayId !== "string") ||
    typeof session.planDayName !== "string" ||
    (session.status !== "in_progress" && session.status !== "completed") ||
    typeof session.startedAt !== "string" ||
    !Array.isArray(session.exercises)
  ) {
    return false;
  }
  if (
    (session.completedAt !== undefined && typeof session.completedAt !== "string") ||
    (session.durationSeconds !== undefined && !isValidNumber(session.durationSeconds))
  ) {
    return false;
  }

  return session.exercises.every((value) => {
    if (!value || typeof value !== "object") return false;
    const exercise = value as Record<string, unknown>;
    return (
      typeof exercise.id === "string" &&
      typeof exercise.exerciseId === "string" &&
      typeof exercise.exerciseName === "string" &&
      typeof exercise.primaryMuscle === "string" &&
      typeof exercise.equipment === "string" &&
      isValidNumber(exercise.targetSets, 1) &&
      typeof exercise.repRange === "string" &&
      isValidNumber(exercise.restSeconds) &&
      Array.isArray(exercise.sets) &&
      exercise.sets.every(isValidSet)
    );
  });
}

function readStoredSessions(): WorkoutSession[] {
  if (!canUseStorage()) return [];

  try {
    const stored = window.localStorage.getItem(completedSessionsStorageKey);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter(isValidSession) : [];
  } catch {
    return [];
  }
}

export async function saveActiveWorkoutSession(session: WorkoutSession): Promise<boolean> {
  if (!canUseStorage()) return false;
  try {
    window.localStorage.setItem(activeSessionStorageKey, JSON.stringify(session));
    window.dispatchEvent(new Event(activeWorkoutSessionChangedEvent));
    return true;
  } catch {
    return false;
  }
}

export async function loadActiveWorkoutSession(): Promise<WorkoutSession | null> {
  if (!canUseStorage()) return null;
  try {
    const stored = window.localStorage.getItem(activeSessionStorageKey);
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    return isValidSession(parsed) && parsed.status === "in_progress" ? parsed : null;
  } catch {
    return null;
  }
}

export async function clearActiveWorkoutSession(): Promise<boolean> {
  if (!canUseStorage()) return false;
  try {
    window.localStorage.removeItem(activeSessionStorageKey);
    window.dispatchEvent(new Event(activeWorkoutSessionChangedEvent));
    return true;
  } catch {
    return false;
  }
}

export async function saveCompletedWorkoutSession(session: WorkoutSession): Promise<boolean> {
  if (!canUseStorage() || session.status !== "completed") return false;
  try {
    const sessions = [session, ...readStoredSessions().filter((item) => item.id !== session.id)].slice(0, 50);
    window.localStorage.setItem(completedSessionsStorageKey, JSON.stringify(sessions));
    window.localStorage.removeItem(activeSessionStorageKey);
    window.dispatchEvent(new Event(activeWorkoutSessionChangedEvent));
    window.dispatchEvent(new Event(workoutDataChangedEvent));
    return true;
  } catch {
    return false;
  }
}

export async function getStoredWorkoutSession(sessionId: string): Promise<WorkoutSession | null> {
  return (
    readStoredSessions().find(
      (session) => session.id === sessionId && session.status === "completed",
    ) ?? null
  );
}

export async function getCompletedWorkoutSessions(): Promise<WorkoutSession[]> {
  return readStoredSessions().filter((session) => session.status === "completed");
}

function toHistoryItem(session: WorkoutSession): WorkoutHistoryItem {
  const completedSets = session.exercises.reduce(
    (total, exercise) => total + exercise.sets.filter((set) => set.isCompleted).length,
    0,
  );
  const totalVolume = session.exercises.reduce(
    (total, exercise) =>
      total +
      exercise.sets.reduce(
        (setTotal, set) =>
          setTotal +
          (set.isCompleted &&
          isValidNumber(set.weightValue) &&
          isValidNumber(set.reps, 1)
            ? set.weightValue * set.reps
            : 0),
        0,
      ),
    0,
  );

  return {
    id: session.id,
    planDayName: session.planDayName,
    completedAt: session.completedAt ?? session.startedAt,
    durationSeconds: isValidNumber(session.durationSeconds) ? session.durationSeconds : 0,
    totalExercises: session.exercises.length,
    completedSets,
    totalVolume,
    weightUnit: "kg",
  };
}

export async function getWorkoutHistory(): Promise<WorkoutHistoryItem[]> {
  return readStoredSessions()
    .filter((session) => session.status === "completed")
    .map(toHistoryItem);
}

export async function getProgressDashboard(): Promise<ProgressDashboardData> {
  return calculateProgress(await getCompletedWorkoutSessions());
}

export function exportWorkoutData(): WorkoutDataBackup | null {
  if (!canUseStorage()) return null;
  return {
    app: "Gymverse",
    version: 1,
    exportedAt: new Date().toISOString(),
    activeSession: loadStoredActiveSession(),
    completedSessions: readStoredSessions(),
    customPlans: readStoredCustomPlans(),
    customExercises: readStoredCustomExercises(),
  };
}

function loadStoredActiveSession(): WorkoutSession | null {
  try {
    const stored = window.localStorage.getItem(activeSessionStorageKey);
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    return isValidSession(parsed) && parsed.status === "in_progress" ? parsed : null;
  } catch {
    return null;
  }
}

export function importWorkoutData(value: unknown): { success: boolean; message: string } {
  if (!canUseStorage()) return { success: false, message: "Local storage is unavailable in this browser." };
  if (!value || typeof value !== "object") return { success: false, message: "This file is not a valid Gymverse backup." };

  const backup = value as Record<string, unknown>;
  if (
    backup.app !== "Gymverse" ||
    backup.version !== 1 ||
    (backup.activeSession !== null &&
      (!isValidSession(backup.activeSession) || backup.activeSession.status !== "in_progress")) ||
    !Array.isArray(backup.completedSessions) ||
    !backup.completedSessions.every((session) => isValidSession(session) && session.status === "completed") ||
    !Array.isArray(backup.customPlans) ||
    !backup.customPlans.every(isValidCustomPlan) ||
    (backup.customExercises !== undefined &&
      (!Array.isArray(backup.customExercises) || !backup.customExercises.every(isValidCustomExercise)))
  ) {
    return { success: false, message: "The backup is incomplete or contains invalid workout data." };
  }

  const plans = backup.customPlans as WorkoutPlan[];
  const sessions = backup.completedSessions as WorkoutSession[];
  const customExercises = backup.customExercises === undefined
    ? null
    : backup.customExercises as Exercise[];
  if (new Set(plans.map((plan) => plan.id)).size !== plans.length ||
      new Set(sessions.map((session) => session.id)).size !== sessions.length ||
      (customExercises &&
        new Set(customExercises.map((exercise) => exercise.id)).size !== customExercises.length)) {
    return { success: false, message: "The backup contains duplicate plan, session, or exercise IDs." };
  }

  const nextValues = new Map<string, string | null>([
    [activeSessionStorageKey, backup.activeSession ? JSON.stringify(backup.activeSession) : null],
    [completedSessionsStorageKey, JSON.stringify(sessions.slice(0, 50))],
    [customPlansStorageKey, JSON.stringify(plans)],
  ]);
  if (customExercises) nextValues.set(customExercisesStorageKey, JSON.stringify(customExercises));
  let previousValues: Map<string, string | null>;
  try {
    previousValues = new Map(
      localWorkoutStorageKeys.map((key) => [key, window.localStorage.getItem(key)]),
    );
  } catch {
    return { success: false, message: "Local storage could not be read; existing workout data was not changed." };
  }

  try {
    for (const [key, next] of nextValues) {
      if (next === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, next);
    }
    window.dispatchEvent(new Event(activeWorkoutSessionChangedEvent));
    window.dispatchEvent(new Event(activeWorkoutPlanChangedEvent));
    window.dispatchEvent(new Event(workoutDataChangedEvent));
    return { success: true, message: "Workout data restored in this browser." };
  } catch {
    for (const [key, previous] of previousValues) {
      try {
        if (previous === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, previous);
      } catch {
        // Best-effort rollback keeps untouched keys intact when browser storage is full.
      }
    }
    return { success: false, message: "The backup could not be restored; existing local data was kept where possible." };
  }
}
