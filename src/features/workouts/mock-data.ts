import { exerciseCatalog, getCatalogExercise } from "./catalog";
import type { WorkoutWorkspace } from "./types";

const exercises = {
  benchPress: getCatalogExercise("bench-press")!,
  inclinePress: getCatalogExercise("incline-press")!,
  cableFly: getCatalogExercise("cable-fly")!,
  latPulldown: getCatalogExercise("lat-pulldown")!,
  seatedRow: getCatalogExercise("seated-row")!,
  lateralRaise: getCatalogExercise("lateral-raise")!,
  squat: getCatalogExercise("back-squat")!,
  romanianDeadlift: getCatalogExercise("romanian-deadlift")!,
  legPress: getCatalogExercise("leg-press")!,
  calfRaise: getCatalogExercise("calf-raise")!,
};

const planned = (
  exercise: (typeof exercises)[keyof typeof exercises],
  targetSets: number,
  repRange: string,
  restSeconds: number,
  notes?: string,
) => ({
  ...exercise,
  targetSets,
  repRange,
  restSeconds,
  ...(notes ? { notes } : {}),
});

export const demoWorkoutWorkspace: WorkoutWorkspace = {
  plan: {
    id: "upper-lower-demo",
    name: "Upper / Lower",
    description: "A balanced four-day split built around steady strength progress.",
    weekNumber: 2,
    completedSessions: 4,
    plannedSessions: 5,
    days: [
      {
        id: "upper-a",
        name: "Upper body A",
        dayType: "workout",
        durationMinutes: 50,
        exercises: [
          planned(exercises.benchPress, 4, "6–8 reps", 120, "Leave 1–2 reps in reserve."),
          planned(exercises.latPulldown, 4, "8–10 reps", 90),
          planned(exercises.inclinePress, 3, "8–10 reps", 90),
          planned(exercises.seatedRow, 3, "10–12 reps", 75),
          planned(exercises.lateralRaise, 3, "12–15 reps", 60),
        ],
      },
      {
        id: "lower-a",
        name: "Lower body A",
        dayType: "workout",
        durationMinutes: 55,
        exercises: [
          planned(exercises.squat, 4, "5–8 reps", 150, "Use a controlled three-second descent."),
          planned(exercises.romanianDeadlift, 3, "8–10 reps", 120),
          planned(exercises.legPress, 3, "10–12 reps", 90),
          planned(exercises.calfRaise, 4, "12–15 reps", 60),
        ],
      },
      {
        id: "rest-a",
        name: "Rest & recover",
        dayType: "rest",
        durationMinutes: 0,
        exercises: [],
      },
      {
        id: "upper-b",
        name: "Upper body B",
        dayType: "workout",
        durationMinutes: 48,
        exercises: [
          planned(exercises.inclinePress, 4, "6–8 reps", 120),
          planned(exercises.seatedRow, 4, "8–10 reps", 90),
          planned(exercises.benchPress, 3, "8–10 reps", 90),
          planned(exercises.latPulldown, 3, "10–12 reps", 75),
        ],
      },
      {
        id: "lower-b",
        name: "Lower body B",
        dayType: "workout",
        durationMinutes: 52,
        exercises: [
          planned(exercises.romanianDeadlift, 4, "6–8 reps", 120),
          planned(exercises.legPress, 4, "8–10 reps", 90),
          planned(exercises.squat, 3, "8–10 reps", 120),
          planned(exercises.calfRaise, 4, "12–15 reps", 60),
        ],
      },
    ],
  },
  exerciseLibrary: exerciseCatalog,
};
