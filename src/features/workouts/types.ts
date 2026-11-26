export type Exercise = {
  id: string;
  isCustom?: boolean;
  name: string;
  description: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  instructions: string[];
  category: "Strength" | "Hypertrophy" | "Conditioning" | "Mobility";
};

export type PlannedExercise = Exercise & {
  targetSets: number;
  repRange: string;
  restSeconds: number;
  notes?: string;
};

export type WorkoutDay = {
  id: string;
  name: string;
  description?: string;
  dayType: "workout" | "rest";
  durationMinutes: number;
  exercises: PlannedExercise[];
};

export type WorkoutPlan = {
  id: string;
  name: string;
  description: string;
  goal?: string;
  isCustom?: boolean;
  weekNumber: number;
  completedSessions: number;
  plannedSessions: number;
  days: WorkoutDay[];
};

export type WorkoutWorkspace = {
  plan: WorkoutPlan;
  exerciseLibrary: Exercise[];
};

export type WorkoutSetLog = {
  id: string;
  setNumber: number;
  weightValue: number | null;
  weightUnit: "kg" | "lb";
  reps: number | null;
  isCompleted: boolean;
};

export type SessionExercise = {
  id: string;
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: string;
  equipment: string;
  targetSets: number;
  repRange: string;
  restSeconds: number;
  sets: WorkoutSetLog[];
};

export type WorkoutSessionStatus = "in_progress" | "completed";

export type WorkoutSession = {
  id: string;
  planId?: string;
  planDayId?: string;
  planDayName: string;
  status: WorkoutSessionStatus;
  startedAt: string;
  completedAt?: string;
  durationSeconds?: number;
  exercises: SessionExercise[];
};

export type WorkoutHistoryItem = {
  id: string;
  planDayName: string;
  completedAt: string;
  durationSeconds: number;
  totalExercises: number;
  completedSets: number;
  totalVolume: number;
  weightUnit: "kg" | "lb";
};

export type ExerciseProgressPoint = {
  sessionId: string;
  completedAt: string;
  maxWeight: number;
  totalVolume: number;
};

export type ExerciseProgress = {
  exerciseId: string;
  exerciseName: string;
  sessionCount: number;
  maxWeight: number;
  maxWeightAchievedAt: string;
  maxVolume: number;
  maxVolumeAchievedAt: string;
  points: ExerciseProgressPoint[];
  weightRecordIsNew: boolean;
  volumeRecordIsNew: boolean;
};

export type ExerciseFrequency = {
  exerciseId: string;
  exerciseName: string;
  sessions: number;
};

export type ProgressDashboardData = {
  completedWorkouts: number;
  totalVolume: number;
  totalCompletedSets: number;
  exerciseFrequency: ExerciseFrequency[];
  exerciseProgress: ExerciseProgress[];
  personalRecords: ExerciseProgress[];
  recentSessions: WorkoutHistoryItem[];
};

export type ExerciseHistorySet = {
  weightValue: number;
  weightUnit: "kg" | "lb";
  reps: number;
};

export type ExerciseHistoryEntry = {
  sessionId: string;
  completedAt: string;
  planDayName: string;
  sets: ExerciseHistorySet[];
  completedSets: number;
  sessionVolume: number;
  isPersonalRecord: boolean;
};
