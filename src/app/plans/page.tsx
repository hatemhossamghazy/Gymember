import { PlansPage } from "@/features/workouts/plans-page";
import { getExerciseCatalog, getWorkoutPlans } from "@/features/workouts/repository";

export default async function PlansRoute() {
  const [plans, catalog] = await Promise.all([getWorkoutPlans(), getExerciseCatalog()]);
  return <PlansPage initialPlans={plans} initialCatalog={catalog} />;
}
