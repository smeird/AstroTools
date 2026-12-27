import type { Metadata } from "next";
import { BudgetCalculator } from "@/features/field-tools/budget-calculator";

export const metadata: Metadata = { title: "Mount Payload Calculator" };
export default function Page() {
  return <BudgetCalculator kind="mount-payload" />;
}
