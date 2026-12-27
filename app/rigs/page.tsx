import { loadInitialCatalogue } from "@/app/calculators/field-of-view/page";
import { RigLibrary } from "@/features/equipment-workspace/components/rig-library";
import { connection } from "next/server";
export const metadata = { title: "My Rigs" };
export default async function RigsPage() {
  await connection();
  return <RigLibrary catalogue={await loadInitialCatalogue()} />;
}
