import type { Metadata } from "next";

import { ResolutionAndSamplingCalculator } from "@/features/resolution-and-sampling/components/resolution-and-sampling-calculator";

export const metadata: Metadata = {
  title: "Resolution and Sampling",
};

export default function ResolutionAndSamplingPage() {
  return <ResolutionAndSamplingCalculator />;
}
