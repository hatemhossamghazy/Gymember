import { getProgressDashboard } from "@/features/workouts/repository";
import { ProgressDashboard } from "@/features/workouts/progress-dashboard";

export default async function ProgressPage() {
  const progress = await getProgressDashboard();
  return <ProgressDashboard initialData={progress} />;
}
