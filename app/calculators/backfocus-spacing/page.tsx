import type { Metadata } from "next";
import { BackfocusSpacingCalculator } from "@/features/backfocus-spacing/components/backfocus-spacing-calculator";

export const metadata: Metadata = { title: "Back-focus Spacing Calculator" };
export default function BackfocusSpacingPage() {
  return <BackfocusSpacingCalculator />;
}
