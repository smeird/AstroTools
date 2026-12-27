import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";

import { RigCompare } from "@/features/calculator-discovery/components/rig-compare";
import { RIGS_KEY } from "../rig-library";
import { RigLibrary } from "./rig-library";

beforeEach(() => localStorage.clear());

describe("equipment controls during local restoration", () => {
  it("provides a consistent equipment action before and after loading an empty library", async () => {
    const library = (
      <RigLibrary
        catalogue={{
          status: "unavailable",
          telescopes: [],
          cameras: [],
          opticalModifiers: [],
          targets: [],
        }}
      />
    );
    const initial = new DOMParser().parseFromString(
      renderToStaticMarkup(library),
      "text/html",
    );
    const link = initial.querySelector("header a");
    expect(link?.getAttribute("href")).toBe("/equipment");
    expect(link?.textContent).toContain("Open My Equipment");

    render(library);
    expect(await screen.findByText("Save your first setup")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Open My Equipment" }),
    ).toHaveAttribute("href", "/equipment");
  });

  it("renders both saved-rig pickers in front of their bookmark inputs from the first paint", async () => {
    const initial = new DOMParser().parseFromString(
      renderToStaticMarkup(<RigCompare />),
      "text/html",
    );
    const controls = initial.querySelectorAll(
      "select:disabled, input:disabled",
    );
    expect(Array.from(controls, (control) => control.tagName)).toEqual([
      "SELECT",
      "INPUT",
      "SELECT",
      "INPUT",
    ]);
    render(<RigCompare />);
    expect(await screen.findAllByText("No saved rigs yet")).toHaveLength(2);
    for (const side of ["First", "Second"]) {
      expect(screen.getByLabelText(side + " saved rig")).toBeDisabled();
      expect(screen.getByLabelText(side + " equipment bookmark")).toBeEnabled();
    }
  });

  it("keeps bookmark comparisons usable when the saved library cannot be read", async () => {
    localStorage.setItem(RIGS_KEY, "[5]");
    render(<RigCompare />);
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Rig library unavailable",
    );
    const bookmark = screen.getByLabelText("First equipment bookmark");
    expect(bookmark).toBeEnabled();
    fireEvent.change(bookmark, { target: { value: "/equipment?v=1&f=500" } });
    expect(screen.getByRole("cell", { name: "500 mm" })).toBeVisible();
  });
});
