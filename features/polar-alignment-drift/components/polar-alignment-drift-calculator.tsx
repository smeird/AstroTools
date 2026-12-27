"use client";

import { startTransition, useEffect, useMemo, useRef, useState } from "react";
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
  applySharedImagingTrainWhenChanged,
  parseSharedImagingTrain,
  SHARED_IMAGING_TRAIN_KEY,
} from "@/features/shared-equipment/telescope-selection";
import { calculatePolarAlignmentDrift } from "@/lib/calculations";
import {
  parsePolarDrift,
  POLAR_DRIFT_PERSISTENCE_KEY,
  POLAR_DRIFT_TRAIN_APPLIED_KEY,
  serializePolarDrift,
  type PolarDriftValues,
} from "../model/persistence";

const defaults: PolarDriftValues = {
  driftPixels: "10",
  durationMinutes: "5",
  effectiveFocalLengthMm: "1000",
  pixelSizeUm: "3.76",
  binningFactor: "1",
  latitudeDeg: "52",
  hourAngleDeg: "0",
};

const format = (value: number, digits = 2) =>
  value.toLocaleString("en-GB", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const fields = [
  {
    id: "drift-pixels",
    label: "Signed declination drift",
    name: "driftPixels",
    unit: "px",
    step: "any",
  },
  {
    id: "drift-duration",
    label: "Measurement duration",
    name: "durationMinutes",
    unit: "min",
    min: 0.1,
    step: "any",
  },
  {
    id: "drift-focal",
    label: "Effective focal length",
    name: "effectiveFocalLengthMm",
    unit: "mm",
    min: 1,
    step: "any",
  },
  {
    id: "drift-pixel-size",
    label: "Camera pixel pitch",
    name: "pixelSizeUm",
    unit: "µm",
    min: 0.1,
    step: "any",
  },
  {
    id: "drift-binning",
    label: "Binning",
    name: "binningFactor",
    unit: "×",
    min: 1,
    max: 4,
    step: 1,
  },
  {
    id: "drift-latitude",
    label: "Observer latitude",
    name: "latitudeDeg",
    unit: "°",
    min: -90,
    max: 90,
    step: "any",
  },
  {
    id: "drift-hour-angle",
    label: "Star hour angle",
    name: "hourAngleDeg",
    unit: "°",
    min: -180,
    max: 180,
    step: "any",
  },
] as const;

export function PolarAlignmentDriftCalculator() {
  const [values, setValues] = useState(defaults);
  const [loaded, setLoaded] = useState(false);
  const [equipmentLabel, setEquipmentLabel] = useState<string | null>(null);
  const trainMarker = useRef<string | null>(null);
  useEffect(() => {
    const raw = window.localStorage.getItem(POLAR_DRIFT_PERSISTENCE_KEY);
    const trainRaw = window.localStorage.getItem(SHARED_IMAGING_TRAIN_KEY);
    const train = trainRaw ? parseSharedImagingTrain(trainRaw) : null;
    const applied = applySharedImagingTrainWhenChanged(
      raw ? (parsePolarDrift(raw) ?? defaults) : defaults,
      train,
      window.localStorage.getItem(POLAR_DRIFT_TRAIN_APPLIED_KEY),
      (current, train) => ({
        ...current,
        effectiveFocalLengthMm: train.effectiveFocalLengthMm,
        pixelSizeUm: train.pixelSizeUm,
        binningFactor: train.binningFactor,
      }),
    );
    startTransition(() => {
      setValues(applied.values);
      setEquipmentLabel(train?.rigName || train?.telescopeLabel || null);
      setLoaded(true);
    });
    trainMarker.current = applied.changed ? applied.appliedSelection : null;
  }, []);
  useEffect(() => {
    if (loaded)
      window.localStorage.setItem(
        POLAR_DRIFT_PERSISTENCE_KEY,
        serializePolarDrift(values),
      );
    if (loaded && trainMarker.current)
      window.localStorage.setItem(
        POLAR_DRIFT_TRAIN_APPLIED_KEY,
        trainMarker.current,
      );
  }, [loaded, values]);
  const { input, error } = useMemo(() => readFields(fields, values), [values]);
  const result = useMemo(() => {
    if (!input) return null;
    try {
      return calculatePolarAlignmentDrift(input);
    } catch {
      return null;
    }
  }, [input]);
  const update = (field: keyof PolarDriftValues) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));
  const formatAxisError = (value: number | null) =>
    value === null
      ? "Low sensitivity at this hour angle"
      : `${format(Math.abs(value), 2)}′ (${value < 0 ? "negative" : "positive"} signed error)`;

  return (
    <main id="main-content" className={layout.page} tabIndex={-1}>
      <CalculatorExplainer
        slug="polar-alignment-drift"
        guidance="Enter the signed pixel movement, observation duration, latitude and star hour angle for this drift test."
      />

      <EquipmentInheritanceNotice
        appliedFields={[
          "effective focal length",
          "camera pixel pitch",
          "binning",
        ]}
        equipmentLabel={equipmentLabel}
      />
      <CalculatorWorkspace ready={loaded}>
        <section className={layout.panel} aria-labelledby="drift-inputs">
          <div className={layout.panelHeader}>
            <p className="eyebrow">Inputs</p>
            <h2 id="drift-inputs">Measured drift and geometry</h2>
          </div>
          <CalculatorFields fields={fields} values={values} update={update} />
        </section>
        <section
          id="calculator-results"
          tabIndex={-1}
          className={layout.panel}
          aria-labelledby="drift-results"
        >
          <div className={layout.panelHeader}>
            <p className="eyebrow">Results</p>
            <h2 id="drift-results">Alignment estimate</h2>
          </div>
          {result ? (
            <>
              <dl className={layout.results}>
                <div className={layout.resultCard}>
                  <dt>Sky drift rate</dt>
                  <dd>{format(result.driftRateArcsecPerMinute, 3)}″ / min</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Image scale</dt>
                  <dd>{format(result.imageScaleArcsecPerPixel, 3)}″ / px</dd>
                </div>

                <div className={layout.resultCard}>
                  <dt>Azimuth-axis error</dt>
                  <dd>{formatAxisError(result.azimuthErrorArcmin)}</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Altitude-axis error</dt>
                  <dd>{formatAxisError(result.altitudeErrorArcmin)}</dd>
                </div>
              </dl>
              <div className={layout.formula}>
                <h3>Equations</h3>
                <MathExpression label="Measured sky drift rate">
                  <mrow>
                    <msub>
                      <mi>d</mi>
                      <mi>sky</mi>
                    </msub>
                    <mo>=</mo>
                    <mfrac>
                      <mrow>
                        <msub>
                          <mi>d</mi>
                          <mi>px</mi>
                        </msub>
                        <mo>⁢</mo>
                        <mi>s</mi>
                      </mrow>
                      <mi>t</mi>
                    </mfrac>
                  </mrow>
                </MathExpression>
                <MathExpression label="Small-angle polar error">
                  <mrow>
                    <mi>ε</mi>
                    <mo>≈</mo>
                    <mfrac>
                      <msub>
                        <mi>d</mi>
                        <mi>sky</mi>
                      </msub>
                      <mrow>
                        <mi>ω</mi>
                        <mo>⁢</mo>
                        <mi>S</mi>
                      </mrow>
                    </mfrac>
                  </mrow>
                </MathExpression>
                <p>
                  For azimuth error, sensitivity S = cos(latitude) cos(hour
                  angle). For altitude error, S = sin(hour angle).
                </p>
              </div>
              <p className={layout.note}>
                Treat one axis at a time: near the meridian mainly tests
                azimuth; near six hours east or west mainly tests altitude.
                Camera orientation determines how a detector direction maps to
                north or south, so verify the sign before adjusting the mount.
              </p>
            </>
          ) : (
            <InvalidResult error={error}>
              Enter valid geometry and a positive duration, focal length, pixel
              pitch and binning.
            </InvalidResult>
          )}
        </section>
      </CalculatorWorkspace>
      <CalculatorLineDiagram kind="polar-alignment" />
    </main>
  );
}
