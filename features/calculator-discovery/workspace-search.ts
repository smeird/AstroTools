import { targets } from "@/features/targets/catalogue";
import {
  calculatorBySlug,
  searchCalculators,
  type CalculatorReference,
} from "@/lib/calculator-registry";

// Keep descriptions specific so broad terms like “exposure” still lead to a calculator.
const pages = [
  [
    "/find",
    "All calculators",
    "Browse by discipline or question",
    "calculator",
    "directory tools",
  ],
  [
    "/equipment",
    "My Equipment",
    "Set up your telescope, camera and accessories",
    "equipment",
    "setup active rig",
  ],
  [
    "/targets",
    "Target Catalogue",
    "Check framing for Messier, NGC and IC objects",
    "targets",
    "target catalog",
  ],
  [
    "/planner",
    "Tonight’s Planner",
    "Target altitude, twilight and imaging times",
    "planner",
    "tonight plan visibility",
  ],
  [
    "/rigs",
    "My Rigs",
    "Save, restore and manage equipment setups",
    "rigs",
    "saved rigs library bookmarks",
  ],
  [
    "/compare",
    "Compare rigs",
    "See two equipment setups side by side",
    "compare",
    "comparison compare equipment",
  ],
  [
    "/compatibility",
    "Rig compatibility",
    "Check your imaging train",
    "check",
    "check rig compatibility",
  ],
  [
    "/calculations",
    "Calculation report",
    "Review results together or print a PDF",
    "report",
    "reports pdf",
  ],
  [
    "/offline",
    "Offline access",
    "Install Astrotools or download calculators",
    "offline",
    "refresh download",
  ],
  [
    "/planner#sites",
    "Observing sites",
    "Locations, coordinates and local horizon",
    "targets",
    "site location latitude longitude",
  ],
  [
    "/planner#sky",
    "Moon & light pollution",
    "Sky brightness and lunar conditions",
    "moon",
    "sqm bortle moon phase",
  ],
  [
    "/planner#session",
    "Imaging session",
    "Build an observing plan",
    "clock",
    "queue schedule",
  ],
  [
    "/planner#exports",
    "Save & export",
    "Print a plan or download session files",
    "report",
    "export",
  ],
  [
    "/planner#sessions",
    "Saved sessions",
    "Reopen an observing plan",
    "history",
    "saved plans",
  ],
  [
    "/find#quantities",
    "Quantity index",
    "Find a calculator by output, symbol or unit",
    "calculator",
    "quantities formula",
  ],
  [
    "/",
    "Dashboard",
    "Favourites and recent calculators",
    "dashboard",
    "home favorites",
  ],
] as const;

type Result = {
  href: string;
  name: string;
  description: string;
} & ({ icon: (typeof pages)[number][3] } | { slug: string });

function tool(item: CalculatorReference): Result {
  return {
    href: "/calculators/" + item.slug,
    name: item.name,
    description: item.question,
    slug: item.slug,
  };
}

function normalise(text: string) {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const objects = targets.map((target) => ({
  target,
  search: normalise(target.search).replace(
    /\b(m|ngc|ic|messier)\s+(?=\d)/g,
    "$1",
  ),
}));

export function searchWorkspace(
  query: string,
  saved: readonly string[] = [],
): Result[] {
  const term = normalise(query);
  const primary: Result[] = [];
  const secondary: Result[] = [];
  if (!query.trim()) {
    for (const slug of new Set(saved)) {
      const item = calculatorBySlug(slug);
      if (item) primary.push(tool(item));
      if (primary.length === 4) break;
    }
    for (const [href, name, description, icon] of pages.slice(0, 4))
      primary.push({ href, name, description, icon });
    return primary;
  }
  if (term) {
    for (const [href, name, description, icon, aliases] of pages) {
      const title = normalise(name);
      const keywords = normalise([title, description, aliases].join(" "));
      if (!term.split(" ").every((word) => keywords.includes(word))) continue;
      const bucket =
        title.includes(term) || aliases.split(" ").includes(term)
          ? primary
          : secondary;
      bucket.push({ href, name, description, icon });
    }
  }
  const key = term.replace(/\b(m|ngc|ic|messier)\s+(?=\d)/g, "$1");
  if (key.length >= 2) {
    for (const { target, search } of objects) {
      if (!search.includes(key)) continue;
      const exact =
        search.split(" ").includes(key) && /^(m|messier|ngc|ic)\d+$/.test(key);
      const result: Result = {
        href: "/targets#target=" + target.id,
        name: target.name,
        description: target.category + " · " + target.constellation,
        icon: "targets",
      };
      if (exact) primary.unshift(result);
      else if (normalise(target.alias).startsWith(key)) primary.push(result);
      else secondary.push(result);
    }
  }
  return [...primary, ...searchCalculators(query).map(tool), ...secondary];
}
