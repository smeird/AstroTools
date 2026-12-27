"use client";

import { type ReactNode } from "react";
import {
  NumericInput,
  numericIssue,
  type NumericInputProps,
} from "./numeric-input";
import layout from "./calculator-workspace.module.css";

type Field<Key extends string> = Pick<
  NumericInputProps,
  "label" | "unit" | "description" | "min" | "max" | "step"
> & {
  id: string;
  name: Key;
};

// The input limits and the values supplied to the model must always agree.
export function readFields<Key extends string>(
  fields: readonly Field<Key>[],
  values: Record<NoInfer<Key>, string>,
) {
  const input = {} as Record<Key, number>;
  for (const field of fields) {
    const value = values[field.name];
    const issue = numericIssue({ ...field, value });
    if (issue) return { input: null, error: { field, issue } };
    input[field.name] = Number(value);
  }
  return { input, error: null };
}

export function CalculatorFields<Key extends string>({
  fields,
  values,
  update,
}: {
  fields: readonly Field<Key>[];
  values: Record<NoInfer<Key>, string>;
  update: (key: NoInfer<Key>) => (value: string) => void;
}) {
  return (
    <div className={layout.inputGrid}>
      {fields.map((field) => (
        <NumericInput
          required
          key={field.name}
          {...field}
          value={values[field.name] ?? ""}
          onValueChange={update(field.name)}
        />
      ))}
    </div>
  );
}

export function InvalidResult({
  error,
  children,
}: {
  error: { field: Field<string>; issue: string } | null;
  children: ReactNode;
}) {
  return (
    <div className={layout.invalid} role="alert">
      {error ? (
        <>
          <strong>{error.field.label}</strong> · {error.issue}
          <button
            type="button"
            onClick={() => document.getElementById(error.field.id)?.focus()}
          >
            Edit {error.field.label}
          </button>
        </>
      ) : (
        children
      )}
    </div>
  );
}
