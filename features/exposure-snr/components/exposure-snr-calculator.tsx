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
import { calculateExposureSnr } from "@/lib/calculations";
import {
  EXPOSURE_SNR_PERSISTENCE_KEY,
  EXPOSURE_SNR_TRAIN_APPLIED_KEY,
  parseExposureSnr,
  serializeExposureSnr,
  type ExposureSnrValues,
} from "../model/persistence";

const defaults: ExposureSnrValues = {
  effectiveFocalLengthMm: "700",
  pixelSizeUm: "3.76",
  binningFactor: "1",
  sourceRateElectronsPerSecPerArcsec2: "0.5",
  skyRateElectronsPerSecPerArcsec2: "1",
  darkCurrentElectronsPerSecPerPixel: "0.01",
  readNoiseElectrons: "2",
  subExposureSeconds: "120",
  frameCount: "30",
};
const format = (n: number, d = 2) =>
  n.toLocaleString("en-GB", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
const fields = [
  {
    name: "effectiveFocalLengthMm",
    id: "snr-effectiveFocalLengthMm",
    label: "Effective focal length",
    unit: "mm",
    min: 1,
    step: "any",
  },
  {
    name: "pixelSizeUm",
    id: "snr-pixelSizeUm",
    label: "Camera pixel pitch",
    unit: "µm",
    min: 0.1,
    step: "any",
  },
  {
    name: "binningFactor",
    id: "snr-binningFactor",
    label: "Binning",
    unit: "×",
    min: 1,
    step: 1,
    max: 4,
  },
  {
    name: "sourceRateElectronsPerSecPerArcsec2",
    id: "snr-sourceRateElectronsPerSecPerArcsec2",
    label: "Source signal rate",
    unit: "e⁻/s/arcsec²",
    min: 0,
    step: "any",
  },
  {
    name: "skyRateElectronsPerSecPerArcsec2",
    id: "snr-skyRateElectronsPerSecPerArcsec2",
    label: "Sky background rate",
    unit: "e⁻/s/arcsec²",
    min: 0,
    step: "any",
  },
  {
    name: "darkCurrentElectronsPerSecPerPixel",
    id: "snr-darkCurrentElectronsPerSecPerPixel",
    label: "Dark current",
    unit: "e⁻/s/px",
    min: 0,
    step: "any",
  },
  {
    name: "readNoiseElectrons",
    id: "snr-readNoiseElectrons",
    label: "Read noise",
    unit: "e⁻",
    min: 0,
    step: "any",
  },
  {
    name: "subExposureSeconds",
    id: "snr-subExposureSeconds",
    label: "Sub-exposure",
    unit: "s",
    min: 0.1,
    step: "any",
  },
  {
    name: "frameCount",
    id: "snr-frameCount",
    label: "Frame count",
    unit: "frames",
    min: 1,
    step: 1,
  },
] as const;

export function ExposureSnrCalculator() {
  const [values, setValues] = useState(defaults);
  const [loaded, setLoaded] = useState(false);
  const [equipmentLabel, setEquipmentLabel] = useState<string | null>(null);
  const trainMarker = useRef<string | null>(null);
  useEffect(() => {
    const raw = localStorage.getItem(EXPOSURE_SNR_PERSISTENCE_KEY);
    const trainRaw = localStorage.getItem(SHARED_IMAGING_TRAIN_KEY);
    const train = trainRaw ? parseSharedImagingTrain(trainRaw) : null;
    const applied = applySharedImagingTrainWhenChanged(
      raw ? (parseExposureSnr(raw) ?? defaults) : defaults,
      train,
      localStorage.getItem(EXPOSURE_SNR_TRAIN_APPLIED_KEY),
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
      localStorage.setItem(
        EXPOSURE_SNR_PERSISTENCE_KEY,
        serializeExposureSnr(values),
      );
    if (loaded && trainMarker.current)
      localStorage.setItem(EXPOSURE_SNR_TRAIN_APPLIED_KEY, trainMarker.current);
  }, [loaded, values]);
  const { input, error } = useMemo(() => readFields(fields, values), [values]);
  const result = useMemo(() => {
    if (!input) return null;
    try {
      return calculateExposureSnr(input);
    } catch {
      return null;
    }
  }, [input]);
  const update = (field: keyof ExposureSnrValues) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  return (
    <main id="main-content" className={layout.page} tabIndex={-1}>
      <CalculatorExplainer
        slug="exposure-snr"
        guidance="Use source and sky measurements for your target and site, and noise values for the chosen camera mode."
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
        <section className={layout.panel} aria-labelledby="snr-inputs">
          <div className={layout.panelHeader}>
            <p className="eyebrow">Inputs</p>
            <h2 id="snr-inputs">Camera and exposures</h2>
          </div>
          <CalculatorFields fields={fields} values={values} update={update} />
        </section>
        <section
          id="calculator-results"
          tabIndex={-1}
          className={layout.panel}
          aria-labelledby="snr-results"
        >
          <div className={layout.panelHeader}>
            <p className="eyebrow">Results</p>
            <h2 id="snr-results">Stack estimate</h2>
          </div>
          {result ? (
            <>
              <dl className={layout.results}>
                <div className={layout.resultCard}>
                  <dt>Stack SNR</dt>
                  <dd>{format(result.snr, 2)}</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Single-frame SNR</dt>
                  <dd>{format(result.singleFrameSnr, 2)}</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Total integration</dt>
                  <dd>{format(result.totalIntegrationSeconds / 3600, 2)} h</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Image scale</dt>
                  <dd>{format(result.imageScaleArcsecPerPixel, 3)}″ / px</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Source electrons</dt>
                  <dd>{format(result.sourceElectrons, 0)} e⁻</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Sky / read variance</dt>
                  <dd>
                    {Number.isFinite(result.skyToReadNoiseVarianceRatio)
                      ? format(result.skyToReadNoiseVarianceRatio, 1)
                      : "∞"}
                    ×
                  </dd>
                </div>
              </dl>
              <div className={layout.formula}>
                <h3>Equation</h3>
                <MathExpression label="Signal to noise ratio for a calibrated stack">
                  <mrow>
                    <mi>SNR</mi>
                    <mo>=</mo>
                    <mfrac>
                      <mrow>
                        <mi>N</mi>
                        <mo>⁢</mo>
                        <mi>S</mi>
                      </mrow>
                      <msqrt>
                        <mrow>
                          <mi>N</mi>
                          <mo>⁢</mo>
                          <mo>(</mo>
                          <mi>S</mi>
                          <mo>+</mo>
                          <mi>B</mi>
                          <mo>+</mo>
                          <mi>D</mi>
                          <mo>+</mo>
                          <msup>
                            <mi>R</mi>
                            <mn>2</mn>
                          </msup>
                          <mo>)</mo>
                        </mrow>
                      </msqrt>
                    </mfrac>
                  </mrow>
                </MathExpression>
                <p>
                  S, B and D are electrons per sub-exposure in one binned pixel;
                  R is read noise and N is frame count.
                </p>
              </div>
              <p className={layout.note}>
                Use rates measured from calibrated linear data where possible.
                This ideal model excludes flat-field error, gradients, clipping,
                registration loss, correlated noise, rejection losses and target
                structure within a pixel.
              </p>
            </>
          ) : (
            <InvalidResult error={error}>
              Enter non-negative rates and positive train, exposure and
              whole-frame values.
            </InvalidResult>
          )}
        </section>
      </CalculatorWorkspace>
      <CalculatorLineDiagram kind="exposure-snr" />
    </main>
  );
}
