"use client";

import { startTransition, useEffect, useMemo, useState } from "react";
import { z } from "zod";

import { CalculatorWorkspace } from "@/components/design-system/calculator-workspace";
import { CalculatorExplainer } from "@/components/design-system/calculator-explainer";
import { EquipmentInheritanceNotice } from "@/components/design-system/equipment-inheritance-notice";
import {
  NumericInput,
  numericIssue,
} from "@/components/design-system/numeric-input";
import { CalculatorLineDiagram } from "@/components/diagrams/calculator-line-diagram";
import { MathExpression } from "@/components/equations";
import {
  parseSharedImagingTrain,
  SHARED_IMAGING_TRAIN_KEY,
  type SharedImagingTrain,
} from "@/features/shared-equipment/telescope-selection";

import {
  advancedCalculatorDefinitions,
  type AdvancedCalculatorKind,
  type AdvancedField,
} from "../advanced-calculator-definitions";
import layout from "@/components/design-system/calculator-workspace.module.css";
import { AdvancedFormula } from "./advanced-formula";

const savedSettings = z.object({
  version: z.literal(1),
  values: z.record(z.string(), z.string()),
  train: z.string().optional(),
});

function sharedValue(
  field: AdvancedField,
  train: SharedImagingTrain,
): string | null {
  const binning = Number(train.binningFactor);
  switch (field.shared) {
    case "focalLengthMm":
      return train.effectiveFocalLengthMm;
    case "pixelSizeUm":
      return String(Number(train.pixelSizeUm) * binning);
    case "widthPx":
      return train.resolutionWidthPx
        ? String(
            Math.max(1, Math.floor(Number(train.resolutionWidthPx) / binning)),
          )
        : null;
    case "heightPx":
      return train.resolutionHeightPx
        ? String(
            Math.max(1, Math.floor(Number(train.resolutionHeightPx) / binning)),
          )
        : null;
    case "focalRatio":
      return String(
        Number(train.effectiveFocalLengthMm) / Number(train.apertureMm),
      );
    default:
      return null;
  }
}

function formatValue(value: number | boolean | string, digits = 2) {
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return value.toLocaleString("en-GB", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function AdvancedCalculator({ kind }: { kind: AdvancedCalculatorKind }) {
  const definition = advancedCalculatorDefinitions[kind];
  const defaults = useMemo(
    () =>
      Object.fromEntries(
        definition.fields.map((field) => [field.key, field.defaultValue]),
      ),
    [definition],
  );
  const [values, setValues] = useState<Record<string, string>>(defaults);
  const [loaded, setLoaded] = useState(false);
  const [rigLabel, setRigLabel] = useState<string | null>(null);
  const persistenceKey = `astrotools.${kind}.settings.v1`;
  const equipmentFields = definition.fields
    .filter((field) => field.shared)
    .map((field) => field.label.toLowerCase());

  useEffect(() => {
    let restored = defaults;
    let previousTrain = "";
    let rawTrain = "";
    try {
      rawTrain = localStorage.getItem(SHARED_IMAGING_TRAIN_KEY) ?? "";
      const raw = localStorage.getItem(persistenceKey);
      if (raw) {
        const stored = savedSettings.parse(JSON.parse(raw));
        restored = { ...defaults, ...stored.values };
        previousTrain = stored.train ?? "";
      }
    } catch {
      // Unavailable or invalid settings must not block editing.
    }

    const train = rawTrain ? parseSharedImagingTrain(rawTrain) : null;
    let restoredRigLabel: string | null = null;
    if (train) {
      restoredRigLabel = train.rigName || train.telescopeLabel;
      if (rawTrain !== previousTrain) {
        restored = Object.fromEntries(
          definition.fields.map((field) => [
            field.key,
            sharedValue(field, train) ??
              restored[field.key] ??
              field.defaultValue,
          ]),
        );
      }
    }
    startTransition(() => {
      setValues(restored);
      setRigLabel(restoredRigLabel);
      setLoaded(true);
    });
  }, [defaults, definition, persistenceKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(
        persistenceKey,
        JSON.stringify({
          version: 1,
          values,
          train: localStorage.getItem(SHARED_IMAGING_TRAIN_KEY) ?? "",
        }),
      );
    } catch {
      // The calculator still works in memory when storage is blocked or full.
    }
  }, [loaded, persistenceKey, values]);

  const invalidField = definition.fields.find((field) =>
    numericIssue({ ...field, value: values[field.key] ?? "" }),
  );
  const results = useMemo(() => {
    if (invalidField) return null;
    try {
      return definition.calculate(
        Object.fromEntries(
          Object.entries(values).map(([key, value]) => [key, Number(value)]),
        ),
      );
    } catch {
      return null;
    }
  }, [definition, invalidField, values]);

  return (
    <main id="main-content" className={layout.page} tabIndex={-1}>
      <CalculatorExplainer slug={kind} />
      <EquipmentInheritanceNotice
        appliedFields={equipmentFields}
        equipmentLabel={rigLabel}
      />
      <CalculatorWorkspace ready={loaded}>
        <section className={layout.panel} aria-labelledby={`${kind}-inputs`}>
          <div className={layout.panelHeader}>
            <p className="eyebrow">Inputs</p>
            <h2 id={`${kind}-inputs`}>{definition.inputTitle}</h2>
          </div>
          <div className={layout.inputGrid}>
            {definition.fields.map((field) => (
              <NumericInput
                key={field.key}
                id={`${kind}-${field.key}`}
                label={field.label}
                name={field.key}
                unit={field.unit}
                {...(field.min === undefined ? {} : { min: field.min })}
                {...(field.max === undefined ? {} : { max: field.max })}
                step={field.step ?? "any"}
                required
                value={values[field.key] ?? ""}
                onValueChange={(value) =>
                  setValues((current) => ({ ...current, [field.key]: value }))
                }
              />
            ))}
          </div>
        </section>
        <section
          className={layout.panel}
          id="calculator-results"
          tabIndex={-1}
          aria-labelledby={`${kind}-results`}
        >
          <div className={layout.panelHeader}>
            <p className="eyebrow">Results</p>
            <h2 id={`${kind}-results`}>{definition.resultTitle}</h2>
          </div>
          {results ? (
            <dl
              className={layout.results}
              data-equal={kind === "filter-exposure-planner" ? true : undefined}
              data-primary-wide={
                kind === "plate-solving-scale" ||
                kind === "atmospheric-extinction"
                  ? true
                  : undefined
              }
            >
              {results.map((result, index) => (
                <div
                  className={layout.resultCard}
                  key={`${result.label}-${index}`}
                >
                  <dt>{result.label}</dt>
                  <dd>
                    {formatValue(result.value, result.digits)}
                    {result.unit ? ` ${result.unit}` : ""}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className={layout.invalid} role="alert">
              {invalidField ? (
                <a href={`#${kind}-${invalidField.key}`}>
                  Check {invalidField.label}
                </a>
              ) : (
                "Check the input values to calculate results."
              )}
            </p>
          )}
          <div className={layout.formula}>
            <h3>Governing equation</h3>
            <MathExpression label={definition.formulaLabel}>
              <AdvancedFormula kind={kind} />
            </MathExpression>
            <p>
              <strong>In words:</strong> {definition.formulaWords}
            </p>
          </div>
          <p className={layout.note}>{definition.note}</p>
          {kind === "imaging-window" && (
            <div className="session-handoff">
              <a href="/planner">
                Calculate tonight’s times for a date and location →
              </a>
              <a href="/planner#sky">Check light pollution and Moon impact →</a>
            </div>
          )}
        </section>
      </CalculatorWorkspace>
      <CalculatorLineDiagram kind={kind} />
    </main>
  );
}
