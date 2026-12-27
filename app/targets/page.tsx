import { TargetLibrary } from "@/features/targets/target-library";

export const metadata = {
  title: "Target Catalogue",
  description:
    "Search deep-sky objects, preview their angular extent with your rig and plan an imaging session.",
};

export default function TargetsPage() {
  return <TargetLibrary />;
}
