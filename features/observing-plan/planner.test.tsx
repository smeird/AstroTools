import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it } from "vitest";

import { targets } from "@/features/targets/catalogue";
import { initialPlan, libraryKey } from "./model";
import { Planner } from "./planner";

afterEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "/");
});

it("renders the planner header and all section links before local data is available", () => {
  const html = new DOMParser().parseFromString(
    renderToStaticMarkup(<Planner />),
    "text/html",
  );
  expect(html.querySelector("header h1")?.textContent).toBe(
    "Tonight’s planner",
  );
  expect(
    html.querySelectorAll('nav[aria-label="Night planning"] a'),
  ).toHaveLength(6);
  expect(
    html.querySelector('header a[href^="/calculators/field-of-view"]'),
  ).toBeNull();
  expect(html.querySelector('[role="status"]')?.textContent).toMatch(/Loading/);
});

it("keeps the header in place and frames the target from an opened session", async () => {
  const snapshot = { ...initialPlan(null, targets[1]!), name: "Test session" };
  localStorage.setItem(
    libraryKey,
    JSON.stringify({ sites: [], sessions: [snapshot] }),
  );
  render(<Planner />);
  const title = screen.getByRole("heading", { level: 1 });
  const frame = await screen.findByRole("link", { name: "Frame target" });
  expect(frame).toHaveAttribute(
    "href",
    "/calculators/field-of-view#target=" + encodeURIComponent(targets[0]!.id),
  );
  const name = screen.getByLabelText("Session name");
  fireEvent.change(name, { target: { value: "Draft" } });
  fireEvent.change(screen.getByLabelText("Site name"), {
    target: { value: "Hill" },
  });
  expect(name).toHaveValue("Draft");
  fireEvent.click(screen.getByRole("button", { name: "Open Test session" }));
  expect(name).toHaveValue(snapshot.name);
  expect(screen.getByLabelText("Site name")).toHaveValue(snapshot.site.name);
  expect(screen.getByRole("heading", { level: 1 })).toBe(title);
  expect(frame).toHaveAttribute(
    "href",
    "/calculators/field-of-view#target=" +
      encodeURIComponent(snapshot.target.id),
  );
});
