import type { Metadata } from "next";
import { Planner } from "@/features/observing-plan/planner";

export const metadata: Metadata = {
  title: "Tonight’s Planner",
  description:
    "Find the dark hours for your target, estimate moonlight and plan an imaging session with your equipment.",
};

export default function PlannerPage() {
  return <Planner />;
}
