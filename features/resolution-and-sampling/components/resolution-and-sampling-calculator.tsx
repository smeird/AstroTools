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
import {
  calculateResolutionAndSampling,
  classifyResolutionSampling,
} from "@/lib/calculations";

import {
  parseResolutionAndSamplingState,
  RESOLUTION_AND_SAMPLING_PERSISTENCE_KEY,
  RESOLUTION_CAMERA_APPLIED_KEY,
  RESOLUTION_TELESCOPE_APPLIED_KEY,
  RESOLUTION_TRAIN_APPLIED_KEY,
  serializeResolutionAndSamplingState,
} from "../model/persistence";

const defaults = {
  apertureMm: "200",
  wavelengthNm: "550",
  focalLengthMm: "1000",
  pixelSizeUm: "3.76",
  binningFactor: "1",
  seeingFwhmArcsec: "2",
};

function format(value: number, digits = 2): string {
  return value.toLocaleString("en-GB", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}

const fields = [
  {
    id: "resolution-aperture",
    label: "Aperture",
    name: "apertureMm",
    unit: "mm",
    min: 1,
    max: 10_000,
    step: "any",
  },
  {
    id: "resolution-wavelength",
    label: "Wavelength",
    name: "wavelengthNm",
    unit: "nm",
    min: 100,
    max: 2_000,
    step: "any",
  },
  {
    id: "resolution-focal-length",
    label: "Focal length",
    name: "focalLengthMm",
    unit: "mm",
    min: 1,
    max: 100_000,
    step: "any",
  },
  {
    id: "resolution-pixel-size",
    label: "Pixel pitch",
    name: "pixelSizeUm",
    unit: "µm",
    min: 0.1,
    max: 100,
    step: "any",
  },
  {
    id: "resolution-binning",
    label: "Binning",
    name: "binningFactor",
    unit: "×",
    min: 1,
    max: 4,
    step: 1,
  },
  {
    id: "resolution-seeing",
    label: "Seeing FWHM",
    name: "seeingFwhmArcsec",
    unit: "arcsec",
    min: 0.1,
    max: 20,
    step: "any",
  },
] as const;

export function ResolutionAndSamplingCalculator() {
  const [values, setValues] = useState(defaults);
  const [persistedStateLoaded, setPersistedStateLoaded] = useState(false);
  const [equipmentLabel, setEquipmentLabel] = useState<string | null>(null);
  const [equipmentFields, setEquipmentFields] = useState<readonly string[]>([]);
  const telescopeMarker = useRef<string | null>(null);
  const cameraMarker = useRef<string | null>(null);
  const trainMarker = useRef<string | null>(null);
  useEffect(() => {
    const stored = window.localStorage.getItem(
      RESOLUTION_AND_SAMPLING_PERSISTENCE_KEY,
    );
    const restored = stored ? parseResolutionAndSamplingState(stored) : null;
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
      window.localStorage.getItem(RESOLUTION_TELESCOPE_APPLIED_KEY),
      (current, telescope) => ({
        ...current,
        apertureMm: telescope.apertureMm,
        focalLengthMm: telescope.nativeFocalLengthMm,
      }),
    );
    const cameraApplied = applySharedCameraWhenChanged(
      applied.values,
      sharedCamera,
      window.localStorage.getItem(RESOLUTION_CAMERA_APPLIED_KEY),
      (current, camera) => ({ ...current, pixelSizeUm: camera.pixelSizeUm }),
    );
    const trainRaw = window.localStorage.getItem(SHARED_IMAGING_TRAIN_KEY);
    const train = trainRaw ? parseSharedImagingTrain(trainRaw) : null;
    const trainApplied = applySharedImagingTrainWhenChanged(
      cameraApplied.values,
      train,
      window.localStorage.getItem(RESOLUTION_TRAIN_APPLIED_KEY),
      (current, train) => ({
        ...current,
        focalLengthMm: train.effectiveFocalLengthMm,
        apertureMm: train.apertureMm,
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
              "effective focal length",
              "aperture",
              "camera pixel pitch",
              "binning",
            ]
          : [
              ...(shared ? ["focal length", "aperture"] : []),
              ...(sharedCamera ? ["camera pixel pitch"] : []),
            ],
      );
      setPersistedStateLoaded(true);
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
    if (persistedStateLoaded) {
      window.localStorage.setItem(
        RESOLUTION_AND_SAMPLING_PERSISTENCE_KEY,
        serializeResolutionAndSamplingState(values),
      );
      if (telescopeMarker.current)
        window.localStorage.setItem(
          RESOLUTION_TELESCOPE_APPLIED_KEY,
          telescopeMarker.current,
        );
      if (cameraMarker.current)
        window.localStorage.setItem(
          RESOLUTION_CAMERA_APPLIED_KEY,
          cameraMarker.current,
        );
      if (trainMarker.current)
        window.localStorage.setItem(
          RESOLUTION_TRAIN_APPLIED_KEY,
          trainMarker.current,
        );
    }
  }, [persistedStateLoaded, values]);
  const { input, error } = useMemo(() => readFields(fields, values), [values]);
  const result = useMemo(() => {
    if (!input) return null;
    return calculateResolutionAndSampling(input);
  }, [input]);

  const update = (field: keyof typeof values) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  const assessment = result
    ? classifyResolutionSampling(result.pixelsPerRayleighLimit)
    : null;

  return (
    <main id="main-content" className={layout.page} tabIndex={-1}>
      <CalculatorExplainer
        slug="resolution-and-sampling"
        guidance="Use the focal length after any reducers or Barlows, native pixel pitch, current binning and local seeing."
      />

      <EquipmentInheritanceNotice
        appliedFields={equipmentFields}
        equipmentLabel={equipmentLabel}
      />

      <CalculatorWorkspace ready={persistedStateLoaded}>
        <section className={layout.panel} aria-labelledby="inputs-title">
          <div className={layout.panelHeader}>
            <p className="eyebrow">Inputs</p>
            <h2 id="inputs-title">Optical path</h2>
          </div>
          <CalculatorFields fields={fields} values={values} update={update} />
        </section>

        <section
          id="calculator-results"
          tabIndex={-1}
          className={layout.panel}
          aria-labelledby="results-title"
        >
          <div className={layout.panelHeader}>
            <p className="eyebrow">Results</p>
            <h2 id="results-title">Resolution and sampling</h2>
            <p>
              These are ideal optical estimates, not a guarantee of image
              detail.
            </p>
          </div>
          {result && assessment ? (
            <>
              <dl className={layout.results}>
                <div className={layout.resultCard}>
                  <dt>Image scale</dt>
                  <dd>
                    {format(result.imageScaleArcsecPerPixel, 3)}″ / px
                    <span className={layout.secondary}>
                      {format(result.effectivePixelSizeUm, 2)} µm effective
                      pitch
                    </span>
                  </dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Rayleigh limit</dt>
                  <dd>
                    {format(result.rayleighLimitArcsec, 3)}″
                    <span className={layout.secondary}>
                      at {format(Number(values.wavelengthNm), 0)} nm
                    </span>
                  </dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Dawes estimate</dt>
                  <dd>
                    {format(result.dawesLimitArcsec, 3)}″
                    <span className={layout.secondary}>
                      empirical double-star limit
                    </span>
                  </dd>
                </div>

                <div className={layout.resultCard}>
                  <dt>Pixels per Rayleigh limit</dt>
                  <dd>
                    {format(result.pixelsPerRayleighLimit, 2)}
                    <span className={layout.status}>{assessment}</span>
                  </dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Pixels per seeing FWHM</dt>
                  <dd>
                    {format(result.pixelsPerSeeingFwhm, 2)}
                    <span className={layout.secondary}>
                      for {format(Number(values.seeingFwhmArcsec), 1)}″ seeing
                    </span>
                  </dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Critical focal ratio</dt>
                  <dd>
                    f/{format(result.criticalFocalRatio, 1)}
                    <span className={layout.secondary}>
                      {format(result.criticalFocalLengthMm, 0)} mm for 2 px
                    </span>
                  </dd>
                </div>
              </dl>
              <div className={layout.formula}>
                <h3>Equations</h3>
                <MathExpression label="Rayleigh diffraction limit">
                  <mrow>
                    <msub>
                      <mi>θ</mi>
                      <mi>R</mi>
                    </msub>
                    <mo>=</mo>
                    <mn>1.22</mn>
                    <mo>⁢</mo>
                    <mfrac>
                      <mi>λ</mi>
                      <mi>D</mi>
                    </mfrac>
                  </mrow>
                </MathExpression>
                <MathExpression label="Image scale">
                  <mrow>
                    <mi>s</mi>
                    <mo>=</mo>
                    <mn>206.265</mn>
                    <mo>⁢</mo>
                    <mfrac>
                      <msub>
                        <mi>p</mi>
                        <mi>eff</mi>
                      </msub>
                      <mi>f</mi>
                    </mfrac>
                  </mrow>
                </MathExpression>
                <p>
                  The Rayleigh limit is the ideal diffraction separation. The
                  detector samples that scale with the image scale; two pixels
                  per Rayleigh limit is the minimum target used here, while
                  seeing usually becomes the practical limit from the ground.
                </p>
              </div>
              <p className={layout.note}>
                Atmospheric turbulence, focus, obstruction, tracking, contrast,
                processing, and target brightness can all reduce real-world
                resolution. Treat these outputs as planning guidance.
              </p>
            </>
          ) : (
            <InvalidResult error={error}>
              Enter positive values in every field to calculate the result.
            </InvalidResult>
          )}
        </section>
      </CalculatorWorkspace>
      <CalculatorLineDiagram kind="resolution-sampling" />
    </main>
  );
}
