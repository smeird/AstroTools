import type { Metadata } from "next";
import { ExposureSnrCalculator } from "@/features/exposure-snr/components/exposure-snr-calculator";
export const metadata: Metadata = {
  title: "Exposure and Signal-to-Noise Calculator",
};
export default function Page() {
  return <ExposureSnrCalculator />;
}
