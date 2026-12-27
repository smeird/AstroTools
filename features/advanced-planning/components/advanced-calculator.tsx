"use client";

import { Fragment, startTransition, useEffect, useMemo, useState } from "react";
import { z } from "zod";

import { CalculatorWorkspace } from "@/components/design-system/calculator-workspace";
import { CalculatorExplainer } from "@/components/design-system/calculator-explainer";
import { EquipmentInheritanceNotice } from "@/components/design-system/equipment-inheritance-notice";
import { NumericInput } from "@/components/design-system/numeric-input";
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
import styles from "./advanced-calculator.module.css";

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

function Formula({ kind }: { kind: AdvancedCalculatorKind }) {
  const equations: Record<AdvancedCalculatorKind, readonly string[]> = {
    "optimal-sub-exposure": ["t", "=", "kR", "²", "/", "(S", "+", "D)"],
    "integration-planner": ["SNR", "∝", "√T"],
    "filter-exposure-planner": [
      "T",
      "=",
      "T",
      "×",
      "(w",
      "/",
      "η)",
      "/",
      "Σ(w/η)",
    ],
    "star-saturation": ["t", "=", "W(1", "−", "h)", "/", "F"],
    "guiding-exposure": [
      "SNR",
      "=",
      "Ft",
      "/",
      "√((F",
      "+",
      "B)t",
      "+",
      "R",
      "²)",
    ],
    "plate-solving-scale": ["s", "=", "206.265p", "/", "f"],
    "imaging-window": [
      "cos",
      "H",
      "=",
      "(sin",
      "a",
      "−",
      "sin",
      "φ",
      "sin",
      "δ)",
      "/",
      "(cos",
      "φ",
      "cos",
      "δ)",
    ],
    "atmospheric-extinction": ["Δm", "=", "kX", ";", "T", "=", "10", "⁻⁰·⁴Δᵐ"],
    "calibration-frames": ["σ", "=", "σ", "/", "√N"],
    "drizzle-planner": ["N", "=", "N", "×", "d", "²"],
    "field-rotation": ["Δs", "=", "rθ"],
    "autofocus-planning": ["CFZ", "≈", "2.2λN", "²"],
  };
  return (
    <mrow>
      {equations[kind].map((part, index) => (
        <Fragment key={`${part}-${index}`}>
          <mi>{part}</mi>
        </Fragment>
      ))}
    </mrow>
  );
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

  const results = useMemo(() => {
    try {
      return definition.calculate(
        Object.fromEntries(
          Object.entries(values).map(([key, value]) => [key, Number(value)]),
        ),
      );
    } catch {
      return null;
    }
  }, [definition, values]);

  return (
    <main id="main-content" className={styles.page} tabIndex={-1}>
      <CalculatorExplainer slug={kind} guidance={definition.note} />
      {kind === "imaging-window" && (
        <div className="session-handoff">
          <a href="/planner">
            Calculate tonight’s times for a date and location →
          </a>
          <a href="/planner#sky">Check light pollution and Moon impact →</a>
        </div>
      )}
      <CalculatorLineDiagram kind={kind} />
      <EquipmentInheritanceNotice
        appliedFields={equipmentFields}
        equipmentLabel={rigLabel}
      />
      <CalculatorWorkspace className={styles.workspace} ready={loaded}>
        <section className={styles.panel} aria-labelledby={`${kind}-inputs`}>
          <div className={styles.panelHeader}>
            <p className="eyebrow">Inputs</p>
            <h2 id={`${kind}-inputs`}>{definition.inputTitle}</h2>
          </div>
          <div className={styles.inputGrid}>
            {definition.fields.map((field) => (
              <NumericInput
                key={field.key}
                id={`${kind}-${field.key}`}
                label={field.label}
                name={field.key}
                unit={field.unit}
                {...(field.min === undefined ? {} : { min: field.min })}
                {...(field.max === undefined ? {} : { max: field.max })}
                step="any"
                value={values[field.key] ?? ""}
                onValueChange={(value) =>
                  setValues((current) => ({ ...current, [field.key]: value }))
                }
              />
            ))}
          </div>
        </section>
        <section className={styles.panel} aria-labelledby={`${kind}-results`}>
          <div className={styles.panelHeader}>
            <p className="eyebrow">Calculated now</p>
            <h2 id={`${kind}-results`}>{definition.resultTitle}</h2>
          </div>
          {results ? (
            <dl className={styles.results}>
              {results.map((result, index) => (
                <div
                  className={styles.resultCard}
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
            <p className={styles.invalid}>
              Enter values within the labelled physical limits.
            </p>
          )}
          <div className={styles.formula}>
            <h3>Governing equation</h3>
            <MathExpression label={definition.formulaLabel}>
              <Formula kind={kind} />
            </MathExpression>
            <p>
              <strong>In words:</strong> {definition.formulaWords}
            </p>
          </div>
          {results ? (
            <div className={styles.working}>
              <h3>Show the working</h3>
              <p>
                The calculator applies the equation above to the values
                currently entered, without rounding until this display.
              </p>
              <dl>
                {results.map((result, index) => (
                  <div key={`${result.label}-${index}`}>
                    <dt>{result.label}</dt>
                    <dd>
                      {formatValue(result.value, result.digits)}
                      {result.unit ? ` ${result.unit}` : ""}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
          <p className={styles.note}>{definition.note}</p>
        </section>
      </CalculatorWorkspace>
    </main>
  );
}
