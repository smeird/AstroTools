import type { Metadata } from "next";
import { Compatibility } from "@/features/field-tools/compatibility";

export const metadata: Metadata = { title: "Equipment Compatibility" };
export default function CompatibilityPage() {
  return <Compatibility />;
}
