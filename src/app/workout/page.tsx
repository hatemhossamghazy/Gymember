import { WorkoutWorkspace } from "@/features/workouts/workout-workspace";
import { getWorkoutHistory, getWorkoutWorkspace } from "@/features/workouts/repository";

export default async function WorkoutPage() {
  const [workspace, history] = await Promise.all([getWorkoutWorkspace(), getWorkoutHistory()]);

  return <WorkoutWorkspace initialData={workspace} history={history} />;
}
