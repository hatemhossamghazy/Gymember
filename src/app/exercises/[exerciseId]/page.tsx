import { notFound } from "next/navigation";

import { ExerciseDetails } from "@/features/workouts/exercise-details";
import { getExerciseById } from "@/features/workouts/repository";
import { exerciseCatalog } from "@/features/workouts/catalog";

export const dynamicParams = false;

export function generateStaticParams() {
  return exerciseCatalog.map((exercise) => ({ exerciseId: exercise.id }));
}

export default async function ExerciseDetailsPage({
  params,
}: {
  params: Promise<{ exerciseId: string }>;
}) {
  const { exerciseId } = await params;
  const exercise = await getExerciseById(exerciseId);
  if (!exercise) notFound();

  return <ExerciseDetails exercise={exercise} initialHistory={[]} />;
}
