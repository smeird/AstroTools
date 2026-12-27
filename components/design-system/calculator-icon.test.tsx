import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import {
  calculatorGroups,
  calculatorRegistry,
} from "@/lib/calculator-registry";

import { CalculatorIcon, GroupIcon } from "./calculator-icon";

it("provides a distinct decorative icon for every calculator and group", () => {
  const { container, unmount } = render(
    <>
      {calculatorRegistry.map(({ slug }) => (
        <CalculatorIcon slug={slug} key={slug} />
      ))}
      {calculatorGroups.map((group) => (
        <GroupIcon group={group} key={group} size={24} />
      ))}
    </>,
  );
  const icons = Array.from(container.querySelectorAll("svg"));
  expect(icons).toHaveLength(
    calculatorRegistry.length + calculatorGroups.length,
  );
  expect(new Set(icons.map((icon) => icon.innerHTML)).size).toBe(icons.length);
  for (const [index, icon] of icons.entries()) {
    const size = index < calculatorRegistry.length ? "20" : "24";
    expect(icon).toHaveAttribute("width", size);
    expect(icon).toHaveAttribute("height", size);
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveAttribute("stroke", "currentColor");
    expect(icon).not.toBeEmptyDOMElement();
  }
  unmount();
});
