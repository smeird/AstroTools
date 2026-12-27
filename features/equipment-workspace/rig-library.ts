import { z } from "zod";
import {
  normaliseEquipmentPageSearchParams,
  normaliseRigName,
} from "./schemas/equipment-state";

export const RIGS_KEY = "astrotools.rigs.v1";
const entry = z.object({
  query: z.string().min(1).max(8192),
  telescope: z.string().max(512),
  camera: z.string().max(512),
});
export type SavedRig = z.infer<typeof entry>;
export function decodeRig(query: string) {
  const raw = new URLSearchParams(query);
  const p = normaliseEquipmentPageSearchParams({
    ...Object.fromEntries(raw),
    m: raw.getAll("m"),
  });
  if (
    p.get("v") !== "1" ||
    !normaliseRigName(p.get("n")) ||
    !p.has("t") ||
    !p.has("c")
  )
    throw new Error("This equipment bookmark is incomplete.");
  return p;
}
export function rigName(rig: SavedRig) {
  return decodeRig(rig.query).get("n")!;
}
export function readRigs(): SavedRig[] {
  const raw = localStorage.getItem(RIGS_KEY);
  if (raw === null) return [];
  const entries = z.array(entry).max(100).parse(JSON.parse(raw));
  return entries.map((item) => ({
    ...item,
    query: decodeRig(item.query).toString(),
  }));
}
export function namedRig(item: SavedRig, name: string): SavedRig {
  const label = normaliseRigName(name);
  if (!label) throw new Error("Enter a rig name first.");
  const params = new URLSearchParams(item.query);
  params.set("n", label);
  return entry.parse({
    ...item,
    query: decodeRig(params.toString()).toString(),
  });
}
export function changeRigs(
  original: SavedRig | null,
  replacement: SavedRig | null,
) {
  const rigs = readRigs();
  const index = original
    ? rigs.findIndex((item) => item.query === original.query)
    : -1;
  if (original && index < 0)
    throw new Error("This rig changed in another tab. Reload and try again.");
  if (replacement) {
    const name = rigName(replacement).toLowerCase();
    if (
      rigs.some(
        (item, i) => i !== index && rigName(item).toLowerCase() === name,
      )
    )
      throw new Error("That name is in use. Choose another name.");
    if (index !== -1) rigs[index] = replacement;
    else if (rigs.length < 100) rigs.unshift(replacement);
    else throw new Error("Remove an unused rig to make room for a new one.");
  } else if (index >= 0) rigs.splice(index, 1);
  localStorage.setItem(RIGS_KEY, JSON.stringify(rigs));
  return rigs;
}
export function rigError(error: unknown) {
  return error instanceof Error && error.constructor === Error
    ? error.message
    : "Rig library unavailable. Check storage in this browser or copy an equipment URL.";
}
