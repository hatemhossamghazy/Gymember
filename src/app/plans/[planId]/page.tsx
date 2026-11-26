import { PlanDetails } from "@/features/workouts/plan-details";
import { getWorkoutPlanById } from "@/features/workouts/repository";

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ planId: "upper-lower-demo" }];
}

export default async function PlanDetailsRoute({ params }: { params: Promise<{ planId: string }> }) {
  const { planId } = await params;
  return <PlanDetails planId={planId} initialPlan={await getWorkoutPlanById(planId)} />;
}
