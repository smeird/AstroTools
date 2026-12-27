import { beforeEach, describe, it, expect } from "vitest";
import {
  changeRigs,
  namedRig,
  readRigs,
  rigName,
  RIGS_KEY,
} from "./rig-library";
const entry = {
  query: "v=1&t=_manual&c=_manual&f=500&m=a&m=b&token=secret",
  telescope: "Manual telescope",
  camera: "Manual camera",
};
beforeEach(() => localStorage.clear());
describe("browser rig library", () => {
  it("normalises names, strips arbitrary keys and keeps modifier order", () => {
    const item = namedRig(entry, "  Garden  rig ");
    expect(rigName(item)).toBe("Garden rig");
    expect(new URLSearchParams(item.query).getAll("m")).toEqual(["a", "b"]);
    expect(item.query).not.toContain("secret");
    changeRigs(null, item);
    expect(readRigs()).toEqual([item]);
  });
  it("requires explicit replacement and detects an out-of-date selection", () => {
    const item = namedRig(entry, "Garden");
    changeRigs(null, item);
    expect(() => changeRigs(null, namedRig(entry, "garden"))).toThrow("in use");
    const copy = namedRig(entry, "Pines");
    changeRigs(item, copy);
    expect(() => changeRigs(item, null)).toThrow("another tab");
    changeRigs(copy, null);
    expect(readRigs()).toEqual([]);
  });
  it("does not overwrite malformed local entries", () => {
    localStorage.setItem(RIGS_KEY, "[5]");
    expect(() => changeRigs(null, namedRig(entry, "New"))).toThrow();
    expect(localStorage.getItem(RIGS_KEY)).toBe("[5]");
  });
});
