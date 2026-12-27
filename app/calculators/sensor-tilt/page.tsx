import type { Metadata } from "next";

import { SensorTiltCalculator } from "@/features/sensor-tilt/components/sensor-tilt-calculator";

export const metadata: Metadata = { title: "Sensor Tilt Calculator" };

export default function SensorTiltPage() {
  return <SensorTiltCalculator />;
}
