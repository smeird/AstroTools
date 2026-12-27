import type { Metadata } from "next";
import { DewHeaterCalculator } from "@/features/remaining-calculators/components/dew-heater-calculator";
export const metadata: Metadata = {
  title: "Dew Point and Heater Power Calculator",
};
export default function Page() {
  return <DewHeaterCalculator />;
}
