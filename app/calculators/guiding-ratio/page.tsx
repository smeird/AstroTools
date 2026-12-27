import type { Metadata } from "next";

import { GuidingRatioCalculator } from "@/features/guiding-ratio/components/guiding-ratio-calculator";

export const metadata: Metadata = { title: "Guiding Ratio Calculator" };

export default function GuidingRatioPage() {
  return <GuidingRatioCalculator />;
}
