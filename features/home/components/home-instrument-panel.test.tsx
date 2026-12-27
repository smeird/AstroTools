import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it } from "vitest";

import { EQUIPMENT_PERSISTENCE_KEY } from "@/features/equipment-workspace/schemas/equipment-state";
import { HomeInstrumentPanel } from "./home-instrument-panel";

afterEach(() => localStorage.clear());

it("keeps four labelled metric slots ahead of the session shortcuts on first paint", async () => {
  const name =
    "Portable garden imaging setup for broadband and narrowband imaging";
  localStorage.setItem(
    EQUIPMENT_PERSISTENCE_KEY,
    `v=1&n=${encodeURIComponent(name)}&f=600&a=80&px=3.76&b=1`,
  );
  const html = new DOMParser().parseFromString(
    renderToStaticMarkup(<HomeInstrumentPanel />),
    "text/html",
  );
  const initial = html.querySelector("dl");
  expect(initial?.querySelectorAll("dd")).toHaveLength(4);
  expect(initial?.textContent).not.toContain("600 mm");
  expect(initial?.nextElementSibling?.getAttribute("aria-label")).toBe(
    "Plan your session",
  );

  render(<HomeInstrumentPanel />);
  const summary = await screen.findByLabelText("Current setup");
  expect(summary).toHaveTextContent("600 mm");
  expect(screen.getByRole("heading", { name })).toHaveAttribute("title", name);
  expect(
    Array.from(summary.querySelectorAll("dt"), (label) => label.textContent),
  ).toEqual(
    Array.from(html.querySelectorAll("dt"), (label) => label.textContent),
  );
});
