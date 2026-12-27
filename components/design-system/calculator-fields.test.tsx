import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import {
  CalculatorFields,
  InvalidResult,
  readFields,
} from "./calculator-fields";

const fields = [
  {
    name: "readNoise",
    label: "Read noise",
    id: "noise",
    unit: "e⁻",
    min: 0,
    step: "any",
  },
  {
    name: "frames",
    label: "Frame count",
    id: "frames",
    min: 1,
    max: 1000,
    step: 1,
  },
] as const;

afterEach(cleanup);
describe("calculator fields", () => {
  it("keeps full precision and distinguishes zero from an empty edit", () => {
    expect(readFields(fields, { readNoise: "0", frames: "1" }).input).toEqual({
      readNoise: 0,
      frames: 1,
    });
    expect(
      readFields(fields, { readNoise: "2.0654321", frames: "999" }).input
        ?.readNoise,
    ).toBe(2.0654321);
    expect(readFields(fields, { readNoise: "", frames: "1" }).input).toBeNull();
  });
  it.each(["", "-1", "0", "3.2", "1001", "Infinity"])(
    "rejects an invalid frame count (%s) and returns focus to its field",
    async (frames) => {
      const values = { readNoise: "2", frames };
      const { input, error } = readFields(fields, values);
      expect(input).toBeNull();
      expect(error?.field.name).toBe("frames");
      render(
        <>
          <CalculatorFields
            fields={fields}
            values={values}
            update={() => () => {}}
          />
          <InvalidResult error={error}>Check the settings</InvalidResult>
        </>,
      );
      const field = screen.getByRole("spinbutton", { name: "Frame count" });
      expect(field).toHaveAttribute("aria-invalid", "true");
      expect(field).toHaveAccessibleDescription(error?.issue);
      await userEvent.click(
        screen.getByRole("button", { name: "Edit Frame count" }),
      );
      expect(field).toHaveFocus();
    },
  );
});
