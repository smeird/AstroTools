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
  applySharedTelescopeWhenChanged,
  applySharedCameraWhenChanged,
  applySharedImagingTrainWhenChanged,
  parseSharedCameraSelection,
  parseSharedImagingTrain,
  parseSharedTelescopeSelection,
  SHARED_CAMERA_SELECTION_KEY,
  SHARED_IMAGING_TRAIN_KEY,
  SHARED_TELESCOPE_SELECTION_KEY,
} from "@/features/shared-equipment/telescope-selection";
import { calculateModifierEffects } from "@/lib/calculations";

import {
  MODIFIER_EFFECTS_PERSISTENCE_KEY,
  MODIFIER_CAMERA_APPLIED_KEY,
  MODIFIER_TELESCOPE_APPLIED_KEY,
  MODIFIER_TRAIN_APPLIED_KEY,
  parseModifierEffects,
  serializeModifierEffects,
  type ModifierEffectsValues,
} from "../model/persistence";

const defaults: ModifierEffectsValues = {
  nativeFocalLengthMm: "1000",
  apertureMm: "200",
  modifierFactor: "0.7",
  sensorWidthMm: "23.5",
  sensorHeightMm: "15.7",
  pixelSizeUm: "3.76",
  binningFactor: "1",
};

const format = (value: number, digits = 2) =>
  value.toLocaleString("en-GB", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });

const fields = [
  {
    id: "modifier-focal-length",
    label: "Native focal length",
    name: "nativeFocalLengthMm",
    unit: "mm",
    min: 1,
    max: 100000,
    step: "any",
  },
  {
    id: "modifier-aperture",
    label: "Aperture",
    name: "apertureMm",
    unit: "mm",
    min: 1,
    max: 10000,
    step: "any",
  },
  {
    id: "modifier-factor",
    label: "Modifier factor",
    name: "modifierFactor",
    unit: "×",
    min: 0.1,
    max: 10,
    step: "any",
    description: "Below 1× reduces focal length; above 1× increases it.",
  },
  {
    id: "modifier-pixel-size",
    label: "Pixel pitch",
    name: "pixelSizeUm",
    unit: "µm",
    min: 0.1,
    max: 100,
    step: "any",
  },
  {
    id: "modifier-sensor-width",
    label: "Sensor width",
    name: "sensorWidthMm",
    unit: "mm",
    min: 0.1,
    max: 1000,
    step: "any",
  },
  {
    id: "modifier-sensor-height",
    label: "Sensor height",
    name: "sensorHeightMm",
    unit: "mm",
    min: 0.1,
    max: 1000,
    step: "any",
  },
  {
    id: "modifier-binning",
    label: "Binning",
    name: "binningFactor",
    unit: "×",
    min: 1,
    max: 4,
    step: 1,
  },
] as const;

export function ModifierEffectsCalculator() {
  const [values, setValues] = useState(defaults);
  const [loaded, setLoaded] = useState(false);
  const [equipmentLabel, setEquipmentLabel] = useState<string | null>(null);
  const [equipmentFields, setEquipmentFields] = useState<readonly string[]>([]);
  const telescopeMarker = useRef<string | null>(null);
  const cameraMarker = useRef<string | null>(null);
  const trainMarker = useRef<string | null>(null);
  useEffect(() => {
    const stored = window.localStorage.getItem(
      MODIFIER_EFFECTS_PERSISTENCE_KEY,
    );
    const restored = stored ? parseModifierEffects(stored) : null;
    const sharedRaw = window.localStorage.getItem(
      SHARED_TELESCOPE_SELECTION_KEY,
    );
    const shared = sharedRaw ? parseSharedTelescopeSelection(sharedRaw) : null;
    const sharedCameraRaw = window.localStorage.getItem(
      SHARED_CAMERA_SELECTION_KEY,
    );
    const sharedCamera = sharedCameraRaw
      ? parseSharedCameraSelection(sharedCameraRaw)
      : null;
    const applied = applySharedTelescopeWhenChanged(
      restored ?? defaults,
      shared,
      window.localStorage.getItem(MODIFIER_TELESCOPE_APPLIED_KEY),
      (current, telescope) => ({
        ...current,
        nativeFocalLengthMm: telescope.nativeFocalLengthMm,
        apertureMm: telescope.apertureMm,
      }),
    );
    const cameraApplied = applySharedCameraWhenChanged(
      applied.values,
      sharedCamera,
      window.localStorage.getItem(MODIFIER_CAMERA_APPLIED_KEY),
      (current, camera) => ({
        ...current,
        sensorWidthMm: camera.sensorWidthMm,
        sensorHeightMm: camera.sensorHeightMm,
        pixelSizeUm: camera.pixelSizeUm,
      }),
    );
    const trainRaw = window.localStorage.getItem(SHARED_IMAGING_TRAIN_KEY);
    const train = trainRaw ? parseSharedImagingTrain(trainRaw) : null;
    const trainApplied = applySharedImagingTrainWhenChanged(
      cameraApplied.values,
      train,
      window.localStorage.getItem(MODIFIER_TRAIN_APPLIED_KEY),
      (current, train) => ({
        ...current,
        nativeFocalLengthMm: train.nativeFocalLengthMm,
        apertureMm: train.apertureMm,
        modifierFactor: train.opticalMultiplier,
        sensorWidthMm: train.sensorWidthMm,
        sensorHeightMm: train.sensorHeightMm,
        pixelSizeUm: train.pixelSizeUm,
        binningFactor: train.binningFactor,
      }),
    );
    startTransition(() => {
      setValues(trainApplied.values);
      setEquipmentLabel(
        train?.rigName || train?.telescopeLabel || shared?.label || null,
      );
      setEquipmentFields(
        train
          ? [
              "native focal length",
              "aperture",
              "optical multiplier",
              "sensor size",
              "pixel pitch",
              "binning",
            ]
          : [
              ...(shared ? ["native focal length", "aperture"] : []),
              ...(sharedCamera ? ["sensor size", "pixel pitch"] : []),
            ],
      );
      setLoaded(true);
    });
    telescopeMarker.current = applied.changed ? applied.appliedSelection : null;
    cameraMarker.current = cameraApplied.changed
      ? cameraApplied.appliedSelection
      : null;
    trainMarker.current = trainApplied.changed
      ? trainApplied.appliedSelection
      : null;
  }, []);
  useEffect(() => {
    if (loaded)
      window.localStorage.setItem(
        MODIFIER_EFFECTS_PERSISTENCE_KEY,
        serializeModifierEffects(values),
      );
    if (loaded && telescopeMarker.current)
      window.localStorage.setItem(
        MODIFIER_TELESCOPE_APPLIED_KEY,
        telescopeMarker.current,
      );
    if (loaded && cameraMarker.current)
      window.localStorage.setItem(
        MODIFIER_CAMERA_APPLIED_KEY,
        cameraMarker.current,
      );
    if (loaded && trainMarker.current)
      window.localStorage.setItem(
        MODIFIER_TRAIN_APPLIED_KEY,
        trainMarker.current,
      );
  }, [loaded, values]);
  const { input, error } = useMemo(() => readFields(fields, values), [values]);
  const result = useMemo(() => {
    if (!input) return null;
    return calculateModifierEffects(input);
  }, [input]);
  const update = (field: keyof ModifierEffectsValues) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));
  return (
    <main id="main-content" className={layout.page} tabIndex={-1}>
      <CalculatorExplainer
        slug="modifier-effects"
        guidance="Change the multiplier to compare a reducer or Barlow. Your saved equipment stays unchanged."
      />

      <EquipmentInheritanceNotice
        appliedFields={equipmentFields}
        equipmentLabel={equipmentLabel}
      />
      <CalculatorWorkspace ready={loaded}>
        <section
          className={layout.panel}
          aria-labelledby="modifier-inputs-title"
        >
          <div className={layout.panelHeader}>
            <p className="eyebrow">Inputs</p>
            <h2 id="modifier-inputs-title">Optical path</h2>
            <p>Enter the telescope and camera settings before the modifier.</p>
          </div>
          <CalculatorFields fields={fields} values={values} update={update} />
        </section>
        <section
          id="calculator-results"
          tabIndex={-1}
          className={layout.panel}
          aria-labelledby="modifier-results-title"
        >
          <div className={layout.panelHeader}>
            <p className="eyebrow">Results</p>
            <h2 id="modifier-results-title">Native versus modified</h2>
            <p>
              The aperture stays fixed. The modifier changes effective focal
              length and everything derived from it.
            </p>
          </div>
          {result ? (
            <>
              <div className={layout.results} data-compare>
                <dl className={layout.resultCard}>
                  <dt>Native focal length</dt>
                  <dd>
                    {format(result.native.focalLengthMm, 0)} mm
                    <span className={layout.secondary}>
                      f/{format(result.native.focalRatio, 1)}
                    </span>
                  </dd>
                </dl>
                <dl className={layout.resultCard}>
                  <dt>Modified focal length</dt>
                  <dd>
                    {format(result.modified.focalLengthMm, 0)} mm
                    <span className={layout.secondary}>
                      f/{format(result.modified.focalRatio, 1)}
                    </span>
                  </dd>
                </dl>
                <dl className={layout.resultCard}>
                  <dt>Native field</dt>
                  <dd>
                    {format(result.native.fieldOfViewDeg.horizontalDeg, 2)}° ×{" "}
                    {format(result.native.fieldOfViewDeg.verticalDeg, 2)}°
                    <span className={layout.secondary}>
                      {format(result.native.imageScaleArcsecPerPixel, 3)}″ / px
                    </span>
                  </dd>
                </dl>
                <dl className={layout.resultCard}>
                  <dt>Modified field</dt>
                  <dd>
                    {format(result.modified.fieldOfViewDeg.horizontalDeg, 2)}° ×{" "}
                    {format(result.modified.fieldOfViewDeg.verticalDeg, 2)}°
                    <span className={layout.secondary}>
                      {format(result.modified.imageScaleArcsecPerPixel, 3)}″ /
                      px
                    </span>
                  </dd>
                </dl>
              </div>
              <div className={layout.formula}>
                <h3>What changed</h3>
                <p>
                  Focal length changed by{" "}
                  {format(result.focalLengthChangePercent, 1)}%; image scale
                  changed by {format(result.imageScaleChangePercent, 1)}%. A
                  reducer widens the field and increases arcseconds per pixel; a
                  Barlow does the opposite.
                </p>
                <MathExpression label="Modified focal length">
                  <mrow>
                    <msub>
                      <mi>f</mi>
                      <mi>modified</mi>
                    </msub>
                    <mo>=</mo>
                    <msub>
                      <mi>f</mi>
                      <mi>native</mi>
                    </msub>
                    <mo>⁢</mo>
                    <mi>m</mi>
                  </mrow>
                </MathExpression>
                <MathExpression label="Exact angular field">
                  <mrow>
                    <mi>θ</mi>
                    <mo>=</mo>
                    <mn>2</mn>
                    <mo>⁢</mo>
                    <mi>atan</mi>
                    <mo>(</mo>
                    <mfrac>
                      <mi>d</mi>
                      <mrow>
                        <mn>2</mn>
                        <mo>⁢</mo>
                        <mi>f</mi>
                      </mrow>
                    </mfrac>
                    <mo>)</mo>
                  </mrow>
                </MathExpression>
              </div>
              <p className={layout.note}>
                The calculator models the stated multiplier as ideal. Real
                reducers and Barlows can introduce aberration, vignetting,
                spacing sensitivity, and illumination changes.
              </p>
            </>
          ) : (
            <InvalidResult error={error}>
              Enter positive values in every field to calculate the comparison.
            </InvalidResult>
          )}
        </section>
      </CalculatorWorkspace>
      <CalculatorLineDiagram kind="modifier-effects" />
    </main>
  );
}
