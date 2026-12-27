import { describe, expect, it, afterEach } from "vitest";
import {
  customTarget,
  findTarget,
  readSavedTargets,
  savedTargetsKey,
  targets,
} from "./catalogue";
import { withLocalTargets } from "./framing-targets";
import { createEquipmentConfiguration } from "@/features/field-of-view/model/equipment-configuration";
import {
  parseFieldOfViewShareState,
  serializeFieldOfViewShareState,
} from "@/features/field-of-view/schemas/shareable-state";
import { fieldOfViewCatalogueFixture as catalogue } from "@/tests/fixtures/field-of-view-catalogue";

afterEach(() => localStorage.removeItem(savedTargetsKey));

describe("the planning catalogue", () => {
  it("uses distinct shareable IDs, coordinates, extents and pinned row provenance", () => {
    expect(targets.length).toBeGreaterThan(150);
    expect(new Set(targets.map((target) => target.id)).size).toBe(
      targets.length,
    );
    for (const target of targets) {
      expect(target.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(target.source).toMatch(
        /github.com\/mattiaverga\/OpenNGC\/blob\/[a-f0-9]{40}\/database_files\/(NGC|addendum)\.csv#L\d+/,
      );
      expect(target.widthDeg).toBeGreaterThan(0);
      expect(target.heightDeg).toBeGreaterThan(0);
      expect(target.raDeg).toBeGreaterThanOrEqual(0);
      expect(target.raDeg).toBeLessThan(360);
      expect(Math.abs(target.decDeg)).toBeLessThanOrEqual(90);
      expect(target.positionAngleDeg).toBeGreaterThanOrEqual(0);
      expect(target.positionAngleDeg).toBeLessThan(180);
    }
  });
  it("converts J2000 hours and signed negative-zero declination correctly", () => {
    const m2 = findTarget("m2")!;
    expect(m2.raDeg).toBeCloseTo((21 + 33 / 60 + 27.01 / 3600) * 15, 12);
    expect(m2.decDeg).toBeCloseTo(-49 / 60 - 23.9 / 3600, 12);
    expect(m2.widthDeg).toBeCloseTo(8.4 / 60, 10);
    expect(m2.heightDeg).toBe(m2.widthDeg);
    expect(m2.note).toContain("single catalogue diameter");
    expect(findTarget("ngc7000")?.note).toContain("Position angle unavailable");
    expect(findTarget("ic5070")?.name).toContain("Pelican");
  });
  it("preserves illustrated records and appends local records without changing the original DTOs", () => {
    const combined = withLocalTargets(catalogue.targets, "m51");
    expect(
      combined.filter((t) => t.slug === "m31-andromeda-galaxy"),
    ).toHaveLength(1);
    expect(combined.find((t) => t.slug === "m31-andromeda-galaxy")).toBe(
      catalogue.targets[0],
    );
    expect(combined.find((t) => t.slug === "m51")?.assetPath).toBeNull();
    expect(catalogue.targets).toHaveLength(2);
  });
  it("recovers custom numeric fields from share URLs without serialising arbitrary text", () => {
    const target = customTarget({
      raDeg: 1e-7,
      decDeg: -42.217,
      widthDeg: 2.123456789,
      heightDeg: 0.06,
      positionAngleDeg: 105.3,
      name: "discard me",
    })!;
    const state = {
      ...createEquipmentConfiguration(catalogue),
      targetSlug: target.id,
    };
    expect(findTarget(target.id)).toEqual(target);
    const query = serializeFieldOfViewShareState(state)!;
    expect(query.toString()).not.toContain("discard");
    const parsed = parseFieldOfViewShareState(query, catalogue);
    expect(parsed.notice).toBeNull();
    expect(parsed.state.targetSlug).toBe(target.id);
    query.set("target", target.id + "-unknown");
    expect(parseFieldOfViewShareState(query, catalogue).notice?.kind).toBe(
      "invalid-settings",
    );
  });
  it("rejects invalid targets and damaged saved data", () => {
    for (const value of [
      "field-360-0-1-1-90",
      "field-0-m91-1-1-90",
      "field-10-0-0-2-1",
      "field-1-1-1-1-180",
      "field-1-1-1-1-1-2",
      "field-1-m-2-1-1",
      "x".repeat(200),
    ])
      expect(findTarget(value)).toBeUndefined();
    localStorage.setItem(savedTargetsKey, "{broken");
    expect(readSavedTargets()).toEqual([]);
    localStorage.setItem(
      savedTargetsKey,
      JSON.stringify(["m51", "m51", "unknown", "ngc7000"]),
    );
    expect(readSavedTargets()).toEqual(["m51", "ngc7000"]);
  });
});
