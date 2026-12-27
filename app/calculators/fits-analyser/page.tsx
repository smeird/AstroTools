import type { Metadata } from "next";
import { FitsAnalyser } from "@/features/field-tools/fits-analyser";

export const metadata: Metadata = { title: "FITS Analyser" };
export default function FitsPage() {
  return <FitsAnalyser />;
}
