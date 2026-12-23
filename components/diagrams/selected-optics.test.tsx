import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { savedOptics } from "./selected-optics";
import { CalculatorLineDiagram } from "./calculator-line-diagram";
import { catalogueSeed } from "@/prisma/data/catalogue";

const edge = "v=1&t=edgehd-11-optical-tube-assembly&tm=preset&a=279.4";
const hyper = edge + "&m=preset:fastar-hyperstar-f-2-edgehd-1100:reducer:0.2";
const read = (raw: string) => savedOptics(raw, catalogueSeed.telescopes);

describe("calculator telescope selection", () => {
  it.each([
    [hyper, "hyperstar", "front"],
    [edge, "catadioptric", "rear"],
    [edge + "&m=manual:manual:reducer:0.2", "catadioptric", "rear"],
    ["v=1&t=rasa-11&tm=preset&a=279", "rasa", "front"],
    ["v=1&t=quattro-150p&tm=preset&a=150", "reflector", "side"],
    ["v=1&t=redcat-51&tm=preset&a=51", "refractor", "rear"],
  ])("shows the matching telescope for %s", (raw, family, position) => {
    const current = read(raw);
    expect(current?.family).toBe(family);
    const { container } = render(
      <CalculatorLineDiagram kind="resolution-sampling" current={current!} />,
    );
    expect(container.querySelectorAll("[data-camera-position]")).toHaveLength(
      1,
    );
    expect(container.querySelector("[data-camera-position]")).toHaveAttribute(
      "data-camera-position",
      position,
    );
    expect(screen.getByRole("img")).toHaveAccessibleDescription(
      new RegExp(current!.model.split(" ")[0]!, "i"),
    );
    expect(screen.getByText("Pixel pitch")).toBeInTheDocument();
  });
  it.each([
    hyper.replace("tm=preset", "tm=manual"),
    hyper.replace("v=1", "v=2"),
    hyper.replace("0.2", "NaN"),
    hyper + "&t=rasa-8",
    edge + "&m=bad",
    "v=1&t=unknown&tm=preset&a=100",
  ])("ignores unsupported or incomplete settings %s", (raw) => {
    expect(read(raw)).toBeNull();
  });
});
