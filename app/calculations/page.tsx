import type { Metadata } from "next";
import { CalculationsOverview } from "@/features/calculations-overview/components/calculations-overview";
export const metadata: Metadata = { title: null };
export default function CalculationsPage() {
  return <CalculationsOverview />;
}
