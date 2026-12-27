import type { Metadata } from "next";
import { CalculatorFinder } from "@/features/calculator-discovery/components/calculator-finder";

export const metadata: Metadata = {
  title: "All calculators",
  description:
    "Search every Astrotools calculator by quantity, formula, equipment input or the question you need answered.",
};
export default function FindPage() {
  return (
    <main id="main-content" tabIndex={-1} style={{ maxWidth: "96rem" }}>
      <h1>All calculators</h1>
      <p className="lede">
        Search for a tool, filter by discipline or jump to the{" "}
        <a href="#quantities">quantity index</a>.
      </p>
      <CalculatorFinder />
    </main>
  );
}
