import { describe, expect, it } from "vitest";
import { XMLParser } from "fast-xml-parser";
import { planCapture } from "@/lib/calculations/observing-plan";
import { targets } from "@/features/targets/catalogue";
import {
  cameraSetup,
  initialPlan,
  localToday,
  parseLibrary,
  planSchema,
  queueSchema,
} from "./model";
import { csv, ekos } from "./export";

const plan = { ...initialPlan(null, targets[0]!), name: "Autumn" };

describe("observing library", () => {
  it("validates the local snapshot and restores all planning fields", () => {
    const parsed = planSchema.parse(plan);
    const saved = { sites: [parsed.site], sessions: [parsed] };
    expect(parseLibrary(JSON.stringify(saved))).toEqual(saved);
    expect(() =>
      parseLibrary(
        JSON.stringify({
          sites: [],
          sessions: [{ ...parsed, date: "2027-02-29" }],
        }),
      ),
    ).toThrow();
    expect(() =>
      parseLibrary(
        JSON.stringify({
          sites: [{ ...parsed.site, timeZone: "bogus" }],
          sessions: [],
        }),
      ),
    ).toThrow();
    expect(() =>
      parseLibrary(
        JSON.stringify({
          sites: [{ ...parsed.site, latitude: 91 }],
          sessions: [],
        }),
      ),
    ).toThrow();
    expect(queueSchema.safeParse({ ...parsed.queue, bin: 0 }).success).toBe(
      false,
    );
    expect(
      queueSchema.safeParse({
        ...parsed.queue,
        rows: [{ filter: "R", seconds: 2, count: 3.5 }],
      }).success,
    ).toBe(false);
    expect(
      queueSchema.safeParse({
        ...parsed.queue,
        rows: [{ filter: "../path", seconds: 2, count: 1 }],
      }).success,
    ).toBe(false);
  });
  it("uses the local civil day at the observing site", () => {
    expect(
      localToday("America/New_York", new Date("2027-01-02T01:00:00Z")),
    ).toBe("2027-01-01");
  });
  it("derives missing resolution from the camera and preserves binning", () => {
    expect(
      cameraSetup({
        version: 1,
        telescopeLabel: "Test",
        cameraLabel: "Camera",
        rigName: "Wide",
        nativeFocalLengthMm: "500",
        effectiveFocalLengthMm: "500",
        apertureMm: "80",
        opticalMultiplier: "1",
        pixelSizeUm: "4",
        binningFactor: "2",
        sensorWidthMm: "20",
        sensorHeightMm: "12",
      }),
    ).toEqual({ width: 5000, height: 3000, bin: 2, rig: "Wide" });
  });
});

describe("portable session files", () => {
  it("exports independent Ekos Capture light jobs with escaped wheel labels and no script instructions", () => {
    const queue = {
      ...plan.queue,
      bin: 2,
      rows: [
        { filter: "None", seconds: 60, count: 2 },
        { filter: "Ha & O", seconds: 120, count: 6 },
      ],
    };
    const file = ekos({
      ...plan,
      queue,
      target: { ...plan.target, name: "<script>/../target" },
    });
    const jobs = new XMLParser().parse(file).SequenceQueue.Job;
    expect(jobs).toHaveLength(2);
    expect(jobs[0].Filter).toBeUndefined();
    expect(jobs[1]).toMatchObject({
      Type: "Light",
      Binning: { X: 2, Y: 2 },
      Encoding: "FITS",
      Filter: "Ha & O",
      Exposure: 120,
      Count: 6,
    });
    expect(file).not.toContain("<script>");
    expect(file).not.toContain("../");
    expect(file).not.toContain("Script>");
  });
  it("quotes CSV text and separates requested counts from complete scheduled frames", () => {
    const file = csv(
      { ...plan, name: '=SUM(1,2)"' },
      planCapture(plan.queue, [{ start: 0, end: 128000 }]),
    );
    expect(file).toContain('"\'=SUM(1,2)"""');
    expect(file).toContain('"None",120,60,1,7200');
    expect(file).toContain("1970-01-01T00:02:08.000Z");
  });
});
