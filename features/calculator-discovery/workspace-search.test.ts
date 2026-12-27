import { describe, expect, it } from "vitest";
import { calculatorRegistry } from "@/lib/calculator-registry";
import { targets } from "@/features/targets/catalogue";
import { searchWorkspace } from "./workspace-search";

describe("workspace shortcuts", () => {
  it("opens each named calculator and exact catalogue code first", () => {
    for (const item of calculatorRegistry)
      expect(searchWorkspace(item.name)[0]?.href, item.name).toBe(
        "/calculators/" + item.slug,
      );
    for (const target of targets)
      expect(searchWorkspace(target.code)[0]?.href, target.code).toBe(
        "/targets#target=" + target.id,
      );
  });
  it.each([
    ["pixel scale", "/calculators/resolution-and-sampling"],
    ["framing", "/calculators/field-of-view"],
    ["altitude", "/calculators/imaging-window"],
    ["visibility", "/planner"],
    ["fov", "/calculators/field-of-view"],
    ["exposure", "/calculators/exposure-snr"],
    ["M 31", "/targets#target=m31-andromeda-galaxy"],
    ["Messier 31", "/targets#target=m31-andromeda-galaxy"],
    ["ngc 224", "/targets#target=m31-andromeda-galaxy"],
    ["orion nebula", "/targets#target=m42-orion-nebula"],
    ["compare rigs", "/compare"],
    ["equipment", "/equipment"],
    ["compatibility", "/compatibility"],
    ["pdf", "/calculations"],
    ["sqm", "/planner#sky"],
    ["sites", "/planner#sites"],
    ["saved sessions", "/planner#sessions"],
    ["all calculators", "/find"],
    ["quantity index", "/find#quantities"],
  ])("ranks %s first", (query, href) =>
    expect(searchWorkspace(query)[0]?.href).toBe(href),
  );
  it("deduplicates valid local suggestions", () => {
    const items = searchWorkspace("", [
      "bad",
      "storage-volume",
      "storage-volume",
    ]);
    expect(items[0]?.name).toBe("Storage Volume");
    expect(items.filter((item) => "slug" in item)).toHaveLength(1);
  });
});
