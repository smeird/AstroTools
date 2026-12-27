import { EquipmentPages } from "@/features/equipment-workspace/components/equipment-pages";
import type { Metadata } from "next";
import { RigCompare } from "@/features/calculator-discovery/components/rig-compare";
export const metadata: Metadata = {
  title: "Compare Equipment Rigs",
  description:
    "Compare the equipment and observing-site details in two Astrotools bookmark URLs.",
};
export default function ComparePage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <EquipmentPages current="/compare" />
      <h1>Compare rigs</h1>
      <p className="lede">
        Choose a saved rig or paste an equipment link on each side. Comparing
        setups leaves your current rig unchanged.
      </p>
      <RigCompare />
    </main>
  );
}
