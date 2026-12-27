import type { Metadata } from "next";
import { StorageVolumeCalculator } from "@/features/remaining-calculators/components/storage-volume-calculator";
export const metadata: Metadata = {
  title: "Storage and Data Volume Calculator",
};
export default function Page() {
  return <StorageVolumeCalculator />;
}
