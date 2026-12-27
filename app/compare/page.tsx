import type { Metadata } from "next";
import { RigCompare } from "@/features/calculator-discovery/components/rig-compare";
export const metadata: Metadata = {
  title: "Compare Equipment Rigs",
  description:
    "Compare the equipment and observing-site details in two Astrotools bookmark URLs.",
};
export default function ComparePage() {
  return (
    <main id="main-content" tabIndex={-1} style={{ maxWidth: "84rem" }}>
      <h1>Compare rigs</h1>
      <p className="lede">
        Select saved rigs or paste two links from My Equipment to compare the
        optics, camera and observing site side by side.
      </p>
      <RigCompare />
    </main>
  );
}
