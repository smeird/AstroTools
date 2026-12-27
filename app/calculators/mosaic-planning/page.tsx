import type { Metadata } from "next";
import { MosaicPlanningCalculator } from "@/features/mosaic-planning/components/mosaic-planning-calculator";
export const metadata: Metadata = { title: "Mosaic Planning Calculator" };
export default function Page() {
  return <MosaicPlanningCalculator />;
}
