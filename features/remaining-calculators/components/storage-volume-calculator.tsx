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
import { calculateStorageVolume } from "@/lib/calculations";
const key = "astrotools.storage-volume.settings.v1",
  appliedKey = "astrotools.storage-volume.train-applied.v1",
  defaults = {
    resolutionWidthPx: "6248",
    resolutionHeightPx: "4176",
    bitDepth: "16",
    channelCount: "1",
    exposureSeconds: "120",
    sessionHours: "4",
    calibrationFrames: "60",
    fileOverheadPercent: "5",
  };
type Values = typeof defaults;
const f = (n: number, d = 2) =>
  n.toLocaleString("en-GB", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
const fields = [
  {
    name: "resolutionWidthPx",
    id: "storage-resolutionWidthPx",
    label: "Resolution width",
    unit: "px",
    min: 1,
    step: 1,
  },
  {
    name: "resolutionHeightPx",
    id: "storage-resolutionHeightPx",
    label: "Resolution height",
    unit: "px",
    min: 1,
    step: 1,
  },
  {
    name: "bitDepth",
    id: "storage-bitDepth",
    label: "Bit depth",
    unit: "bit",
    min: 1,
    step: 1,
  },
  {
    name: "channelCount",
    id: "storage-channelCount",
    label: "Stored channels",
    unit: "channels",
    min: 1,
    step: 1,
  },
  {
    name: "exposureSeconds",
    id: "storage-exposureSeconds",
    label: "Exposure length",
    unit: "s",
    min: 0.01,
    step: "any",
  },
  {
    name: "sessionHours",
    id: "storage-sessionHours",
    label: "Session duration",
    unit: "h",
    min: 0.01,
    step: "any",
  },
  {
    name: "calibrationFrames",
    id: "storage-calibrationFrames",
    label: "Calibration frames",
    unit: "frames",
    min: 0,
    step: 1,
  },
  {
    name: "fileOverheadPercent",
    id: "storage-fileOverheadPercent",
    label: "File overhead",
    unit: "%",
    min: 0,
    step: "any",
  },
] as const;

export function StorageVolumeCalculator() {
  const [values, setValues] = useState(defaults);
  const [loaded, setLoaded] = useState(false);
  const [equipmentLabel, setEquipmentLabel] = useState<string | null>(null);
  const trainMarker = useRef<string | null>(null);
  useEffect(() => {
    let restored = defaults;
    try {
      const p = JSON.parse(localStorage.getItem(key) ?? "") as {
        version?: number;
        values?: Values;
      };
      if (p.version === 1 && p.values) restored = p.values;
    } catch {}
    const raw = localStorage.getItem(SHARED_IMAGING_TRAIN_KEY),
      train = raw ? parseSharedImagingTrain(raw) : null,
      applied = applySharedImagingTrainWhenChanged(
        restored,
        train,
        localStorage.getItem(appliedKey),
        (c, t) => ({
          ...c,
          ...(t.resolutionWidthPx && t.resolutionHeightPx
            ? {
                resolutionWidthPx: t.resolutionWidthPx,
                resolutionHeightPx: t.resolutionHeightPx,
              }
            : {}),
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
      localStorage.setItem(key, JSON.stringify({ version: 1, values }));
    if (loaded && trainMarker.current)
      localStorage.setItem(appliedKey, trainMarker.current);
  }, [loaded, values]);
  const { input, error } = useMemo(() => readFields(fields, values), [values]);
  const result = useMemo(() => {
    if (!input) return null;
    try {
      return calculateStorageVolume(input);
    } catch {
      return null;
    }
  }, [input]);
  const u = (field: keyof Values) => (value: string) =>
    setValues((c) => ({ ...c, [field]: value }));

  return (
    <main id="main-content" className={layout.page} tabIndex={-1}>
      <CalculatorExplainer
        slug="storage-volume"
        guidance="Check camera resolution, file format, channel count, cadence and session duration."
      />

      <EquipmentInheritanceNotice
        appliedFields={["camera resolution width", "camera resolution height"]}
        equipmentLabel={equipmentLabel}
      />
      <CalculatorWorkspace ready={loaded}>
        <section className={layout.panel} aria-labelledby="storage-inputs">
          <div className={layout.panelHeader}>
            <p className="eyebrow">Inputs</p>
            <h2 id="storage-inputs">Capture plan</h2>
          </div>
          <CalculatorFields fields={fields} values={values} update={u} />
        </section>
        <section
          id="calculator-results"
          tabIndex={-1}
          className={layout.panel}
          aria-labelledby="storage-results"
        >
          <div className={layout.panelHeader}>
            <p className="eyebrow">Results</p>
            <h2 id="storage-results">Data budget</h2>
          </div>
          {result ? (
            <>
              <dl className={layout.results}>
                <div className={layout.resultCard}>
                  <dt>Total storage</dt>
                  <dd>{f(result.totalDataGiB)} GiB</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Per frame</dt>
                  <dd>{f(result.bytesPerFrame / 2 ** 20)} MiB</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Light frames</dt>
                  <dd>{result.lightFrameCount}</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Total frames</dt>
                  <dd>{result.totalFrameCount}</dd>
                </div>

                <div className={layout.resultCard}>
                  <dt>Light data</dt>
                  <dd>{f(result.lightDataBytes / 2 ** 30)} GiB</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Average write rate</dt>
                  <dd>{f(result.sustainedWriteMiBPerSecond, 3)} MiB/s</dd>
                </div>
              </dl>
              <div className={layout.formula}>
                <h3>Equation</h3>
                <MathExpression label="Frame byte size">
                  <mrow>
                    <msub>
                      <mi>V</mi>
                      <mi>frame</mi>
                    </msub>
                    <mo>=</mo>
                    <mi>W</mi>
                    <mo>⁢</mo>
                    <mi>H</mi>
                    <mo>⁢</mo>
                    <mfrac>
                      <mi>b</mi>
                      <mn>8</mn>
                    </mfrac>
                    <mo>⁢</mo>
                    <mi>C</mi>
                    <mo>⁢</mo>
                    <mo>(</mo>
                    <mn>1</mn>
                    <mo>+</mo>
                    <mi>o</mi>
                    <mo>)</mo>
                  </mrow>
                </MathExpression>
              </div>
              <p className={layout.note}>
                Actual FITS/XISF compression, metadata, previews, temporary
                files, rejected subs, live stacking, drizzle and backups can
                change the requirement. Keep working space and a separate backup
                allowance beyond this capture estimate.
              </p>
            </>
          ) : (
            <InvalidResult error={error}>
              Enter positive resolution, format, exposure and session values.
            </InvalidResult>
          )}
        </section>
      </CalculatorWorkspace>
      <CalculatorLineDiagram kind="storage-volume" />
    </main>
  );
}
