"use client";
import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { CalculatorWorkspace } from "@/components/design-system/calculator-workspace";
import { CalculatorExplainer } from "@/components/design-system/calculator-explainer";
import {
  EquipmentInheritanceNotice,
  InputSourceNotice,
} from "@/components/design-system/equipment-inheritance-notice";
import { CalculatorLineDiagram } from "@/components/diagrams/calculator-line-diagram";
import {
  NumericInput,
  numericIssue,
} from "@/components/design-system/numeric-input";
import { MathExpression } from "@/components/equations";
import {
  applySharedImagingTrainWhenChanged,
  parseSharedImagingTrain,
  SHARED_IMAGING_TRAIN_KEY,
} from "@/features/shared-equipment/telescope-selection";
import { calculateMosaicPlanning } from "@/lib/calculations";
import {
  MOSAIC_PERSISTENCE_KEY,
  MOSAIC_TRAIN_APPLIED_KEY,
  parseMosaic,
  serializeMosaic,
  type MosaicValues,
} from "../model/persistence";
import { parseFramingTransfer } from "../model/framing-transfer";
import layout from "@/components/design-system/calculator-workspace.module.css";
import styles from "./mosaic-planning-calculator.module.css";

const defaults: MosaicValues = {
  effectiveFocalLengthMm: "700",
  sensorWidthMm: "23.5",
  sensorHeightMm: "15.7",
  targetWidthDeg: "5",
  targetHeightDeg: "3",
  overlapPercent: "15",
  hoursPerPanel: "2",
};
const fields = [
  {
    id: "mosaic-focal",
    name: "effectiveFocalLengthMm",
    label: "Effective focal length",
    unit: "mm",
  },
  {
    id: "mosaic-width",
    name: "sensorWidthMm",
    label: "Sensor width",
    unit: "mm",
  },
  {
    id: "mosaic-height",
    name: "sensorHeightMm",
    label: "Sensor height",
    unit: "mm",
  },
  {
    id: "target-width",
    name: "targetWidthDeg",
    label: "Target width",
    unit: "°",
  },
  {
    id: "target-height",
    name: "targetHeightDeg",
    label: "Target height",
    unit: "°",
  },
  {
    id: "mosaic-overlap",
    name: "overlapPercent",
    label: "Panel overlap",
    unit: "%",
  },
  {
    id: "panel-hours",
    name: "hoursPerPanel",
    label: "Integration per panel",
    unit: "h",
  },
] as const;

// The optical model accepts any positive dimension, including tiny transferred
// targets. Zero is a valid overlap but a blank entry is never a measurement.
function inputError(name: keyof MosaicValues, value: string) {
  const issue = numericIssue({ value });
  if (issue) return issue;
  const amount = Number(value);
  if (name === "overlapPercent")
    return amount < 0 || amount >= 100
      ? "Enter an overlap from 0% to less than 100%."
      : undefined;
  return amount <= 0 ? "Enter a value greater than zero." : undefined;
}

const format = (n: number, d = 2) =>
  n.toLocaleString("en-GB", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

function arcminutes(horizontalDeg: number, verticalDeg: number) {
  return (
    <>
      <bdi
        className={styles.horizontal}
      >{`${format(horizontalDeg * 60, 1)}′`}</bdi>
      {` × ${format(verticalDeg * 60, 1)}′`}
    </>
  );
}

export function MosaicPlanningCalculator() {
  const [values, setValues] = useState(defaults);
  const [framing, setFraming] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [equipmentLabel, setEquipmentLabel] = useState<string | null>(null);
  const trainMarker = useRef<string | null>(null);
  useEffect(() => {
    const raw = localStorage.getItem(MOSAIC_PERSISTENCE_KEY);
    const trainRaw = localStorage.getItem(SHARED_IMAGING_TRAIN_KEY);
    const train = trainRaw ? parseSharedImagingTrain(trainRaw) : null;
    const applied = applySharedImagingTrainWhenChanged(
      raw ? (parseMosaic(raw) ?? defaults) : defaults,
      train,
      localStorage.getItem(MOSAIC_TRAIN_APPLIED_KEY),
      (current, train) => ({
        ...current,
        effectiveFocalLengthMm: train.effectiveFocalLengthMm,
        sensorWidthMm: train.sensorWidthMm,
        sensorHeightMm: train.sensorHeightMm,
      }),
    );
    const transfer = parseFramingTransfer(window.location.hash);
    startTransition(() => {
      setValues({ ...applied.values, ...transfer?.values });
      setFraming(transfer?.rotationDeg ?? null);
      setEquipmentLabel(train?.rigName || train?.telescopeLabel || null);
      setLoaded(true);
    });
    trainMarker.current = applied.changed ? applied.appliedSelection : null;
  }, []);
  useEffect(() => {
    if (loaded)
      localStorage.setItem(MOSAIC_PERSISTENCE_KEY, serializeMosaic(values));
    if (loaded && trainMarker.current)
      localStorage.setItem(MOSAIC_TRAIN_APPLIED_KEY, trainMarker.current);
  }, [loaded, values]);
  const invalidField = fields.find(({ name }) =>
    inputError(name, values[name]),
  );
  const result = useMemo(() => {
    if (invalidField) return null;
    try {
      return calculateMosaicPlanning({
        effectiveFocalLengthMm: Number(values.effectiveFocalLengthMm),
        sensorWidthMm: Number(values.sensorWidthMm),
        sensorHeightMm: Number(values.sensorHeightMm),
        targetWidthDeg: Number(values.targetWidthDeg),
        targetHeightDeg: Number(values.targetHeightDeg),
        overlapPercent: Number(values.overlapPercent),
        hoursPerPanel: Number(values.hoursPerPanel),
      });
    } catch {
      return null;
    }
  }, [values, invalidField]);
  const update = (field: keyof MosaicValues) => (value: string) => {
    // Once edited, a reload should restore the user's changes, not replay the old handoff.
    if (framing !== null && window.location.hash.startsWith("#framing=")) {
      try {
        window.history.replaceState(
          window.history.state,
          "",
          window.location.pathname + window.location.search,
        );
      } catch {
        /* The calculator remains usable without history access. */
      }
    }
    setValues((current) => ({ ...current, [field]: value }));
  };
  return (
    <main id="main-content" className={layout.page} tabIndex={-1}>
      <CalculatorExplainer
        slug="mosaic-planning"
        guidance="Set the target size, overlap and integration time per panel for this mosaic."
      />
      {framing === null ? (
        <EquipmentInheritanceNotice
          appliedFields={[
            "effective focal length",
            "sensor width",
            "sensor height",
          ]}
          equipmentLabel={equipmentLabel}
        />
      ) : (
        <InputSourceNotice label={`Field of View · ${framing}°`}>
          The starting dimensions follow the sensor axes at {framing}° frame
          rotation. Set the overlap and time per panel below.
        </InputSourceNotice>
      )}
      <CalculatorWorkspace ready={loaded}>
        <section className={layout.panel} aria-labelledby="mosaic-inputs">
          <div className={layout.panelHeader}>
            <p className="eyebrow">Inputs</p>
            <h2 id="mosaic-inputs">Frame and target</h2>
          </div>
          <div className={`${layout.inputGrid} ${styles.inputs}`}>
            {fields.map((field) => (
              <NumericInput
                key={field.id}
                {...field}
                required
                min={0}
                step="any"
                value={values[field.name]}
                error={inputError(field.name, values[field.name])}
                onValueChange={update(field.name)}
              />
            ))}
          </div>
        </section>
        <section
          id="calculator-results"
          tabIndex={-1}
          className={layout.panel}
          aria-labelledby="mosaic-results"
        >
          <div className={layout.panelHeader}>
            <p className="eyebrow">Results</p>
            <h2 id="mosaic-results">Panel plan</h2>
          </div>
          {result ? (
            <>
              <dl className={layout.results}>
                <div className={layout.resultCard}>
                  <dt>Grid (columns × rows)</dt>
                  <dd>
                    {result.columns} × {result.rows}
                    <span>
                      {result.panelCount}{" "}
                      {result.panelCount === 1 ? "panel" : "panels"}
                    </span>
                  </dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Total integration</dt>
                  <dd>{format(result.totalIntegrationHours, 1)} h</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Single panel</dt>
                  <dd>
                    {format(result.panelWidthDeg)}° ×{" "}
                    {format(result.panelHeightDeg)}°
                  </dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Achieved coverage</dt>
                  <dd>
                    {format(result.achievedWidthDeg)}° ×{" "}
                    {format(result.achievedHeightDeg)}°
                  </dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Adjacent overlap</dt>
                  <dd>
                    {arcminutes(
                      result.horizontalOverlapDeg,
                      result.verticalOverlapDeg,
                    )}
                  </dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Edge margin</dt>
                  <dd>
                    {arcminutes(
                      result.horizontalMarginDeg,
                      result.verticalMarginDeg,
                    )}
                  </dd>
                </div>
              </dl>
              <div className={layout.formula}>
                <h3>Equations</h3>
                <MathExpression label="Panel count along one axis">
                  <mrow>
                    <mi>n</mi>
                    <mo>=</mo>
                    <mo>⌈</mo>
                    <mn>1</mn>
                    <mo>+</mo>
                    <mfrac>
                      <mrow>
                        <mi>T</mi>
                        <mo>−</mo>
                        <mi>F</mi>
                      </mrow>
                      <mrow>
                        <mi>F</mi>
                        <mo>⁢</mo>
                        <mo>(</mo>
                        <mn>1</mn>
                        <mo>−</mo>
                        <mi>o</mi>
                        <mo>)</mo>
                      </mrow>
                    </mfrac>
                    <mo>⌉</mo>
                  </mrow>
                </MathExpression>
                <p>
                  T is target extent, F is one panel’s exact field and o is
                  fractional overlap. Counts never fall below one.
                </p>
              </div>
              <p className={layout.note}>
                This rectangular plan assumes target and sensor axes are
                aligned. Allow extra margin for rotation, plate-solving error,
                dithering, distortion, stacking crops and imperfect camera-angle
                repeatability.
              </p>
            </>
          ) : (
            <p className={layout.invalid} role="alert">
              {invalidField ? (
                <a href={"#" + invalidField.id}>Check {invalidField.label}</a>
              ) : (
                "Check the input values to calculate the panel plan."
              )}
            </p>
          )}
        </section>
      </CalculatorWorkspace>
      <CalculatorLineDiagram kind="mosaic-planning" />
    </main>
  );
}
