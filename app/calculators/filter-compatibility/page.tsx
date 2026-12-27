import type { Metadata } from "next";
import { BudgetCalculator } from "@/features/field-tools/budget-calculator";

export const metadata: Metadata = { title: "Filter Compatibility Calculator" };
export default function Page() {
  return <BudgetCalculator kind="filter-compatibility" />;
}
