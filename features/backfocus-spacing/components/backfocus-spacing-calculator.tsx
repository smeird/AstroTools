"use client";

import { startTransition, useEffect, useMemo, useState } from "react";

import layout from "@/components/design-system/calculator-workspace.module.css";
import { CalculatorWorkspace } from "@/components/design-system/calculator-workspace";
import { CalculatorExplainer } from "@/components/design-system/calculator-explainer";
import { EquipmentInheritanceNotice } from "@/components/design-system/equipment-inheritance-notice";
import { CalculatorLineDiagram } from "@/components/diagrams/calculator-line-diagram";
import {
  CalculatorFields,
  readFields,
  InvalidResult,
} from "@/components/design-system/calculator-fields";
import { MathExpression } from "@/components/equations";
import {
  parseSharedImagingTrain,
  parseSharedTelescopeSelection,
  SHARED_IMAGING_TRAIN_KEY,
  SHARED_TELESCOPE_SELECTION_KEY,
} from "@/features/shared-equipment/telescope-selection";
import { calculateBackfocusSpacing } from "@/lib/calculations";

import {
  BACKFOCUS_SPACING_PERSISTENCE_KEY,
  parseBackfocusSpacing,
  serializeBackfocusSpacing,
  type BackfocusSpacingValues,
} from "../model/persistence";
import styles from "./backfocus-spacing-calculator.module.css";

const defaults: BackfocusSpacingValues = {
  nominalBackfocusMm: "55",
  cameraDepthMm: "17.5",
  filterWheelDepthMm: "20",
  guiderDepthMm: "0",
  otherAdaptersMm: "5",
  installedSpacerMm: "13",
  filterThicknessMm: "2",
  filterRefractiveIndex: "1.5",
};

const format = (value: number, digits = 2) =>
  value.toLocaleString("en-GB", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const fields = [
  {
    id: "backfocus-nominalBackfocusMm",
    name: "nominalBackfocusMm",
    label: "Nominal back focus",
    unit: "mm",
    min: 0,
    max: 1000,
    step: "any",
  },
  {
    id: "backfocus-cameraDepthMm",
    name: "cameraDepthMm",
    label: "Camera sensor depth",
    unit: "mm",
    min: 0,
    max: 1000,
    step: "any",
  },
  {
    id: "backfocus-filterWheelDepthMm",
    name: "filterWheelDepthMm",
    label: "Filter wheel or drawer",
    unit: "mm",
    min: 0,
    max: 1000,
    step: "any",
  },
  {
    id: "backfocus-guiderDepthMm",
    name: "guiderDepthMm",
    label: "Off-axis guider",
    unit: "mm",
    min: 0,
    max: 1000,
    step: "any",
  },
  {
    id: "backfocus-otherAdaptersMm",
    name: "otherAdaptersMm",
    label: "Other adapters",
    unit: "mm",
    min: 0,
    max: 1000,
    step: "any",
  },
  {
    id: "backfocus-installedSpacerMm",
    name: "installedSpacerMm",
    label: "Installed spacer stack",
    unit: "mm",
    min: 0,
    max: 1000,
    step: "any",
  },
  {
    id: "backfocus-filterThicknessMm",
    name: "filterThicknessMm",
    label: "Filter glass thickness",
    unit: "mm",
    min: 0,
    max: 1000,
    step: "any",
  },
  {
    id: "backfocus-filter-index",
    label: "Filter refractive index",
    name: "filterRefractiveIndex",
    unit: "n",
    min: 1.01,
    max: 3,
    step: "any",
    description:
      "1.5 is a useful estimate when the glass specification is unknown.",
  },
] as const;

export function BackfocusSpacingCalculator() {
  const [values, setValues] = useState(defaults);
  const [loaded, setLoaded] = useState(false);
  const [equipmentLabel, setEquipmentLabel] = useState<string | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem(
      BACKFOCUS_SPACING_PERSISTENCE_KEY,
    );
    const restored = stored ? parseBackfocusSpacing(stored) : null;
    const sharedRaw = window.localStorage.getItem(
      SHARED_TELESCOPE_SELECTION_KEY,
    );
    const sharedTelescope = sharedRaw
      ? parseSharedTelescopeSelection(sharedRaw)
      : null;
    const trainRaw = window.localStorage.getItem(SHARED_IMAGING_TRAIN_KEY);
    const train = trainRaw ? parseSharedImagingTrain(trainRaw) : null;
    startTransition(() => {
      if (restored) setValues(restored);
      setEquipmentLabel(
        train?.rigName ||
          train?.telescopeLabel ||
          sharedTelescope?.label ||
          null,
      );
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded)
      window.localStorage.setItem(
        BACKFOCUS_SPACING_PERSISTENCE_KEY,
        serializeBackfocusSpacing(values),
      );
  }, [loaded, values]);

  const { input, error } = useMemo(() => readFields(fields, values), [values]);
  const result = useMemo(() => {
    if (!input) return null;
    return calculateBackfocusSpacing(input);
  }, [input]);

  const update = (field: keyof BackfocusSpacingValues) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));
  const guidance = result
    ? result.status === "within-tolerance"
      ? "The installed train is within ±0.10 mm of this first-order target."
      : result.status === "short"
        ? `Add ${format(result.adjustmentMm)} mm of spacing.`
        : `Remove ${format(Math.abs(result.adjustmentMm))} mm of spacing.`
    : "";

  return (
    <main id="main-content" className={layout.page} tabIndex={-1}>
      <CalculatorExplainer
        slug="backfocus-spacing"
        guidance="Check the maker’s spacing diagrams for sensor depth, accessory thickness and specified back-focus."
      />

      <EquipmentInheritanceNotice
        appliedFields={[]}
        equipmentLabel={equipmentLabel}
      />

      <CalculatorWorkspace ready={loaded}>
        <section className={layout.panel} aria-labelledby="backfocus-inputs">
          <div className={layout.panelHeader}>
            <p className="eyebrow">Inputs</p>
            <h2 id="backfocus-inputs">Spacing inputs</h2>
            <p>
              Measure each item along the optical axis from shoulder to
              shoulder.
            </p>
          </div>
          <CalculatorFields fields={fields} values={values} update={update} />
        </section>

        <section
          id="calculator-results"
          tabIndex={-1}
          className={layout.panel}
          aria-labelledby="backfocus-results"
        >
          <div className={layout.panelHeader}>
            <p className="eyebrow">Results</p>
            <h2 id="backfocus-results">Required spacing</h2>
          </div>
          {result ? (
            <>
              <dl className={layout.results} data-primary-wide>
                <div className={layout.resultCard}>
                  <dt>Required spacer</dt>
                  <dd>{format(result.requiredSpacerMm)} mm</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Corrected target</dt>
                  <dd>{format(result.correctedTargetMm)} mm</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Installed train</dt>
                  <dd>{format(result.installedTrainLengthMm)} mm</dd>
                </div>

                <div className={layout.resultCard}>
                  <dt>Spacing error</dt>
                  <dd>
                    {result.spacingErrorMm > 0 ? "+" : ""}
                    {format(result.spacingErrorMm)} mm
                  </dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Filter allowance</dt>
                  <dd>{format(result.filterFocusAllowanceMm)} mm</dd>
                </div>
              </dl>
              <div className={styles.gauge} aria-hidden="true">
                <span>reference shoulder</span>
                <div
                  className={styles.train}
                  style={{
                    width: `${Math.min(100, Math.max(8, (result.installedTrainLengthMm / result.correctedTargetMm) * 100))}%`,
                  }}
                />
                <span>sensor</span>
              </div>
              <p className={styles.guidance} role="status">
                {guidance}
              </p>
              <div className={layout.formula}>
                <h3>Equations</h3>
                <MathExpression label="Filter focus allowance">
                  <mrow>
                    <mi>c</mi>
                    <mo>=</mo>
                    <mi>t</mi>
                    <mo>⁢</mo>
                    <mo>(</mo>
                    <mn>1</mn>
                    <mo>−</mo>
                    <mfrac>
                      <mn>1</mn>
                      <mi>n</mi>
                    </mfrac>
                    <mo>)</mo>
                  </mrow>
                </MathExpression>
                <MathExpression label="Required spacer length">
                  <mrow>
                    <msub>
                      <mi>L</mi>
                      <mi>spacer</mi>
                    </msub>
                    <mo>=</mo>
                    <mo>(</mo>
                    <msub>
                      <mi>B</mi>
                      <mi>nominal</mi>
                    </msub>
                    <mo>+</mo>
                    <mi>c</mi>
                    <mo>)</mo>
                    <mo>−</mo>
                    <msub>
                      <mi>L</mi>
                      <mi>fixed</mi>
                    </msub>
                  </mrow>
                </MathExpression>
              </div>
              <p className={layout.note}>
                Manufacturer back-focus values and tolerances take precedence.
                Filter shift is a first-order paraxial estimate; tilt, thread
                engagement, shoulder placement, and wavelength can change the
                practical setting. Negative required spacer means the fixed
                train is already too long.
              </p>
            </>
          ) : (
            <InvalidResult error={error}>
              Enter non-negative lengths and a refractive index greater than
              one.
            </InvalidResult>
          )}
        </section>
      </CalculatorWorkspace>
      <CalculatorLineDiagram kind="backfocus-spacing" />
    </main>
  );
}
