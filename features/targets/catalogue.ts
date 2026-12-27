import { z } from "zod";
import { openNgc } from "./openngc";

export interface PlanningTarget {
  id: string;
  name: string;
  raDeg: number;
  decDeg: number;
  widthDeg: number;
  heightDeg: number;
  positionAngleDeg: number;
}

export interface SkyTarget extends PlanningTarget {
  code: string;
  alias: string;
  constellation: string;
  category: string;
  source: string | null;
  note: string;
  search: string;
}

const categories: Record<string, string> = {
  PN: "Planetary nebula",
  Neb: "Nebula",
  OCl: "Open cluster",
  "*Ass": "Stellar association",
  G: "Galaxy",
  GCl: "Globular cluster",
  "Cl+N": "Cluster and nebula",
  RfN: "Reflection nebula",
  DrkN: "Dark nebula",
  HII: "Emission nebula",
  SNR: "Supernova remnant",
};

// Keep established footprints and URLs identical to the original illustrated
// targets in prisma/data/catalogue.ts. Coordinates still come from OpenNGC.
const illustrated: Record<string, [string, number, number, number]> = {
  M31: ["m31-andromeda-galaxy", 3.3255, 1.179833, 35],
  M42: ["m42-orion-nebula", 1.1, 1.1, 90],
  M45: ["m45-pleiades", 1.281, 1.281, 0],
  "NGC 2237": ["ngc-2237-rosette-nebula", 2.1, 1.916667, 90],
};

export const sourceRoot =
  "https://github.com/mattiaverga/OpenNGC/blob/d839b002484f4de9b3c3ead060df2bf12bc1e072/database_files/";
export const sourceLicence = "https://creativecommons.org/licenses/by-sa/4.0/";

function sexagesimal(value: string) {
  // The sign belongs to the entire coordinate, including a negative zero degree.
  const [a = 0, b = 0, c = 0] = value
    .replace(/^[-+]/, "")
    .split(":")
    .map(Number);
  return (value.startsWith("-") ? -1 : 1) * (a + b / 60 + c / 3600);
}

export const targets: readonly SkyTarget[] = openNgc.map(
  ([
    identifier,
    messier,
    alias,
    type,
    constellation,
    ra,
    dec,
    major,
    minor,
    pa,
    line,
  ]) => {
    const designation = identifier.replace(/^([A-Za-z]+)0*(?=\d)/, "$1 ");
    const code = messier ? "M" + messier : designation;
    const picture = illustrated[code];
    const [id, widthDeg, heightDeg, positionAngleDeg] = picture ?? [
      code.replaceAll(" ", "").toLowerCase(),
      major / 60,
      (minor ?? major) / 60,
      pa ?? 90,
    ];
    const category = categories[type] ?? "Deep sky";
    const name = alias
      ? code + " · " + alias
      : messier
        ? code + " · " + designation
        : code;
    const note = picture
      ? code === "NGC 2237"
        ? "Illustrated footprint based on a 126′ × 115′ image frame."
        : "Uses the illustrated Astrotools footprint."
      : minor === null
        ? "A single catalogue diameter sets both axes."
        : pa === null && major !== minor
          ? "Position angle unavailable. The long axis is drawn east–west."
          : "Catalogue dimensions are approximate.";
    return {
      id,
      name,
      code,
      alias,
      category,
      constellation,
      raDeg: 15 * sexagesimal(ra),
      decDeg: sexagesimal(dec),
      widthDeg,
      heightDeg,
      positionAngleDeg,
      note,
      source:
        sourceRoot +
        (line < 0 ? "addendum" : "NGC") +
        ".csv#L" +
        Math.abs(line),
      search: [
        name,
        identifier,
        designation,
        category,
        constellation,
        messier ? "Messier " + messier : "",
      ].join(" "),
    };
  },
);

const targetIndex = new Map(targets.map((target) => [target.id, target]));
const customSchema = z.object({
  raDeg: z.number().min(0).lt(360),
  decDeg: z.number().min(-90).max(90),
  widthDeg: z.number().min(0.001).max(180),
  heightDeg: z.number().min(0.001).max(180),
  positionAngleDeg: z.number().min(0).lt(180),
});

// A custom ID contains only bounded numeric values, no names or free-form text.
// Use a lossless decimal encoding compatible with v1 calculator URL slugs.
export function customTarget(values: unknown): SkyTarget | undefined {
  const parsed = customSchema.safeParse(values);
  if (!parsed.success) return;
  const { raDeg, decDeg, widthDeg, heightDeg, positionAngleDeg } = parsed.data;
  const numbers = [raDeg, decDeg, widthDeg, heightDeg, positionAngleDeg].map(
    (v) => String(v).replaceAll("-", "m").replace(".", "p"),
  );
  const code = "Custom field";
  const name = code + " · " + raDeg + "°, " + decDeg + "°";
  return {
    ...parsed.data,
    id: "field-" + numbers.join("-"),
    name,
    code,
    alias: "",
    constellation: "",
    category: "Custom",
    note: "User-entered J2000 coordinates and footprint.",
    source: null,
    search: name,
  };
}

export function findTarget(id: string | null): SkyTarget | undefined {
  if (!id || id.length > 191) return;
  if (!id.startsWith("field-")) return targetIndex.get(id);
  const [raDeg, decDeg, widthDeg, heightDeg, positionAngleDeg] = id
    .slice(6)
    .split("-")
    .map((v) => Number(v.replaceAll("m", "-").replace("p", ".")));
  const target = customTarget({
    raDeg,
    decDeg,
    widthDeg,
    heightDeg,
    positionAngleDeg,
  });
  return target?.id === id ? target : undefined;
}

export function planningUrl(target: PlanningTarget) {
  const separator = target.id.startsWith("field-") ? "#" : "?";
  return "/planner" + separator + "target=" + encodeURIComponent(target.id);
}

export const savedTargetsKey = "astrotools.saved-targets.v1";

export function readSavedTargets() {
  try {
    const raw = window.localStorage.getItem(savedTargetsKey);
    if (!raw || raw.length > 100000) return [];
    const list = z
      .array(z.string().max(191))
      .max(500)
      .safeParse(JSON.parse(raw));
    return list.success
      ? [...new Set(list.data)].filter((id) => findTarget(id))
      : [];
  } catch {
    return [];
  }
}
