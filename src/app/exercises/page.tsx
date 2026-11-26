import { ExerciseLibrary } from "@/features/workouts/exercise-library";
import { getExerciseCatalog } from "@/features/workouts/repository";

export default async function ExercisesPage() {
  const exercises = await getExerciseCatalog();
  return <ExerciseLibrary initialExercises={exercises} />;
}
