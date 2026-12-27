import type { Metadata } from "next";

import { ModifierEffectsCalculator } from "@/features/modifier-effects/components/modifier-effects-calculator";

export const metadata: Metadata = { title: "Focal Reducer and Barlow Effects" };

export default function ModifierEffectsPage() {
  return <ModifierEffectsCalculator />;
}
