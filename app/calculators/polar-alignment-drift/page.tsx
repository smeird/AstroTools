import type { Metadata } from "next";
import { PolarAlignmentDriftCalculator } from "@/features/polar-alignment-drift/components/polar-alignment-drift-calculator";
export const metadata: Metadata = {
  title: "Drift and Polar Alignment Calculator",
};
export default function Page() {
  return <PolarAlignmentDriftCalculator />;
}
