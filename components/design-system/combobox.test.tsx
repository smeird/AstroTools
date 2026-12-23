import { useState } from "react";
import userEvent from "@testing-library/user-event";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Combobox } from "./combobox";
import type { ComboboxOption } from "./combobox";

afterEach(cleanup);

const OPTIONS: readonly ComboboxOption[] = [
  {
    value: "evostar",
    label: "Sky-Watcher EVOSTAR 80EDX",
    searchText: "refractor 600mm",
  },
  {
    value: "legacy-camera",
    label: "Legacy camera",
    searchText: "inactive",
    disabled: true,
  },
  {
    value: "asi2600",
    label: "ZWO ASI2600MC Pro",
    searchText: "camera aps-c",
  },
  {
    value: "edgehd",
    label: "Celestron EdgeHD 8",
    searchText: "reflector 2032mm",
  },
];

interface HarnessProps {
  initialSelectedValue?: string | null;
  onSelectionChange: (value: string | null) => void;
  options?: readonly ComboboxOption[];
}

function Harness({
  initialSelectedValue = null,
  onSelectionChange,
  options = OPTIONS,
}: HarnessProps) {
  const [selectedValue, setSelectedValue] = useState<string | null>(
    initialSelectedValue,
  );

  return (
    <Combobox
      description="Type a manufacturer or model, then choose an option."
      error={selectedValue ? undefined : "Choose a reference option."}
      id="equipment"
      label="Equipment"
      name="equipment"
      manufacturerLabel="Camera manufacturer"
      modeLabel="Sensor mode"
      onSelectionChange={(nextValue) => {
        onSelectionChange(nextValue);
        setSelectedValue(nextValue);
      }}
      options={options}
      required
      selectedValue={selectedValue}
    />
  );
}

describe("Combobox", () => {
  it("associates its visible label, description, and error with the text input", () => {
    render(<Harness onSelectionChange={vi.fn()} />);

    const input = screen.getByRole("combobox", { name: "Equipment" });

    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).toHaveAttribute("aria-required", "true");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute(
      "aria-describedby",
      "equipment-description equipment-error",
    );
    expect(
      screen.getByText("Type a manufacturer or model, then choose an option."),
    ).toBeVisible();
    expect(screen.getByText("Choose a reference option.")).toBeVisible();
  });

  it("filters options by label and supplemental search text", async () => {
    const user = userEvent.setup();
    render(<Harness onSelectionChange={vi.fn()} />);
    const input = screen.getByRole("combobox", { name: "Equipment" });

    await user.click(input);
    await user.type(input, "aps-c");

    expect(
      screen.getByRole("option", { name: "ZWO ASI2600MC Pro" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("option", { name: "Sky-Watcher EVOSTAR 80EDX" }),
    ).not.toBeInTheDocument();
  });

  it("skips disabled options and commits the active option with Enter", async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(<Harness onSelectionChange={onSelectionChange} />);
    const input = screen.getByRole("combobox", { name: "Equipment" });

    await user.click(input);
    expect(screen.getByText("›")).toHaveAttribute("aria-hidden", "true");
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      "equipment-option-evostar",
    );

    await user.keyboard("{ArrowDown}");
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      "equipment-option-asi2600",
    );

    await user.keyboard("{Enter}");

    expect(onSelectionChange).toHaveBeenLastCalledWith("asi2600");
    expect(input).toHaveValue("ZWO ASI2600MC Pro");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes on Escape without changing the committed selection", async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(
      <Harness
        initialSelectedValue="evostar"
        onSelectionChange={onSelectionChange}
      />,
    );
    const input = screen.getByRole("combobox", { name: "Equipment" });

    await user.click(input);
    expect(input).toHaveAttribute("aria-expanded", "true");

    await user.clear(input);
    await user.type(input, "ZWO");
    expect(onSelectionChange).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");

    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).toHaveValue("Sky-Watcher EVOSTAR 80EDX");
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it("keeps the current preset on blur and supports reopening and clearing a search", async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(
      <Harness
        initialSelectedValue="evostar"
        onSelectionChange={onSelectionChange}
      />,
    );
    const input = screen.getByRole("combobox", { name: "Equipment" });
    await user.type(input, "unknown");
    await user.keyboard("{Enter}");
    expect(screen.getByText("No matching options")).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Clear search and filters" }),
    );
    expect(input).toHaveFocus();
    expect(screen.getAllByRole("option")).toHaveLength(OPTIONS.length);
    await user.type(input, "ZWO");
    await user.click(document.body);
    expect(input).toHaveValue("Sky-Watcher EVOSTAR 80EDX");
    expect(onSelectionChange).not.toHaveBeenCalled();
    await user.click(input);
    await user.keyboard("{End}{Enter}");
    expect(input).toHaveValue("Celestron EdgeHD 8");
    await user.click(input);
    await user.keyboard("{Home}{Enter}");
    expect(input).toHaveValue("Sky-Watcher EVOSTAR 80EDX");
  });

  it("combines manufacturer, mode and normalised sensor terms without committing a partial search", async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    const detail = "Sony IMX571 · 3.76 µm";
    render(
      <Harness
        onSelectionChange={onSelectionChange}
        options={[
          {
            value: "zwo",
            label: "ZWO ASI2600MC Pro",
            manufacturer: "ZWO",
            mode: "Colour",
            detail,
          },
          {
            value: "mono",
            label: "ZWO ASI2600MM Pro",
            manufacturer: "ZWO",
            mode: "Monochrome",
            detail,
          },
          {
            value: "qhy",
            label: "QHYCCD QHY268M",
            manufacturer: "QHYCCD",
            mode: "Monochrome",
            detail,
          },
        ]}
      />,
    );
    const input = screen.getByRole("combobox", { name: "Equipment" });
    await user.type(input, "3.76 imx-571");
    await user.selectOptions(
      screen.getByLabelText("Camera manufacturer"),
      "ZWO",
    );
    await user.selectOptions(
      screen.getByLabelText("Sensor mode"),
      "Monochrome",
    );
    expect(
      within(screen.getByRole("listbox")).getByRole("option"),
    ).toHaveAccessibleDescription("Monochrome · Sony IMX571 · 3.76 µm");
    expect(screen.getByRole("status")).toHaveTextContent("1 result");
    await user.keyboard("{Escape}");
    expect(input).toHaveFocus();
    expect(onSelectionChange).not.toHaveBeenCalled();
    await user.type(input, "color asi 2600");
    await user.keyboard("{Enter}");
    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith("zwo");
  });

  it("supports pointer selection but does not select a disabled option", async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(<Harness onSelectionChange={onSelectionChange} />);
    const input = screen.getByRole("combobox", { name: "Equipment" });

    await user.click(input);
    const disabledOption = screen.getByRole("option", {
      name: "Legacy camera",
    });
    expect(disabledOption).toHaveAttribute("aria-disabled", "true");

    await user.click(disabledOption);
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(input).toHaveAttribute("aria-expanded", "true");

    await user.click(
      screen.getByRole("option", { name: "Celestron EdgeHD 8" }),
    );
    expect(onSelectionChange).toHaveBeenLastCalledWith("edgehd");
    expect(input).toHaveValue("Celestron EdgeHD 8");
  });

  it("shows a non-option message when filtering has no results", async () => {
    const user = userEvent.setup();
    render(<Harness onSelectionChange={vi.fn()} />);
    const input = screen.getByRole("combobox", { name: "Equipment" });

    await user.click(input);
    await user.type(input, "not-in-the-catalogue");

    expect(screen.getByRole("listbox")).toBeVisible();
    expect(screen.getByText("No matching options")).toBeVisible();
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(input).not.toHaveAttribute("aria-activedescendant");
  });

  it("lets native Tab navigation leave an open final combobox", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Harness onSelectionChange={vi.fn()} />
        <button type="button">Next control</button>
      </>,
    );
    const input = screen.getByRole("combobox", { name: "Equipment" });

    await user.click(input);
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("listbox")).toHaveAttribute("tabindex", "-1");
    await user.tab();

    expect(screen.getByRole("button", { name: "Next control" })).toHaveFocus();
    expect(input).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps the active descendant visible while navigating a long list", async () => {
    const user = userEvent.setup();
    const scrollIntoView = vi.fn();
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    const longOptions = Array.from({ length: 12 }, (_, index) => ({
      value: `option-${index + 1}`,
      label: `Equipment option ${index + 1}`,
    }));

    Object.defineProperty(Element.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });

    try {
      render(<Harness onSelectionChange={vi.fn()} options={longOptions} />);
      const input = screen.getByRole("combobox", { name: "Equipment" });

      await user.click(input);
      scrollIntoView.mockClear();
      await user.keyboard(
        "{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}",
      );

      expect(input).toHaveAttribute(
        "aria-activedescendant",
        "equipment-option-option-8",
      );
      expect(scrollIntoView).toHaveBeenLastCalledWith({ block: "nearest" });
      expect(scrollIntoView.mock.instances.at(-1)).toHaveTextContent(
        "Equipment option 8",
      );
    } finally {
      if (originalScrollIntoView) {
        Object.defineProperty(Element.prototype, "scrollIntoView", {
          configurable: true,
          value: originalScrollIntoView,
        });
      } else {
        Reflect.deleteProperty(Element.prototype, "scrollIntoView");
      }
    }
  });
});
