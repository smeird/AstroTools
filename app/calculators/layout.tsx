import type { ReactNode } from "react";
import { DiagramCatalogue } from "@/components/diagrams/selected-optics";
import { catalogueSeed } from "@/prisma/data/catalogue";

// Static calculators only need the identity and design of a saved telescope.
// Keep the full seed and its provenance on the server.
const telescopes = catalogueSeed.telescopes.map(
  ({ slug, model, opticalDesign }) => ({ slug, model, opticalDesign }),
);

export default function CalculatorLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <DiagramCatalogue telescopes={telescopes}>{children}</DiagramCatalogue>
  );
}
