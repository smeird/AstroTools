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
import { calculateDewHeater } from "@/lib/calculations";
const key = "astrotools.dew-heater.settings.v1",
  appliedKey = "astrotools.dew-heater.train-applied.v1",
  defaults = {
    ambientTemperatureC: "10",
    relativeHumidityPercent: "90",
    opticDiameterMm: "200",
    heaterBandWidthMm: "40",
    safetyMarginC: "4",
    heatTransferCoefficientWPerM2K: "25",
    efficiencyPercent: "70",
    supplyVoltage: "12",
  };
type Values = typeof defaults;
const f = (n: number, d = 2) =>
  n.toLocaleString("en-GB", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
const fields = [
  {
    name: "ambientTemperatureC",
    id: "dew-ambientTemperatureC",
    label: "Ambient temperature",
    unit: "°C",
    min: -80,
    step: "any",
    max: 80,
  },
  {
    name: "relativeHumidityPercent",
    id: "dew-relativeHumidityPercent",
    label: "Relative humidity",
    unit: "%",
    min: 1,
    step: "any",
    max: 100,
  },
  {
    name: "opticDiameterMm",
    id: "dew-opticDiameterMm",
    label: "Optic diameter",
    unit: "mm",
    min: 1,
    step: "any",
  },
  {
    name: "heaterBandWidthMm",
    id: "dew-heaterBandWidthMm",
    label: "Heater band width",
    unit: "mm",
    min: 1,
    step: "any",
  },
  {
    name: "safetyMarginC",
    id: "dew-safetyMarginC",
    label: "Margin above dew point",
    unit: "°C",
    min: 0.1,
    step: "any",
  },
  {
    name: "heatTransferCoefficientWPerM2K",
    id: "dew-heatTransferCoefficientWPerM2K",
    label: "Heat-loss coefficient",
    unit: "W/m²K",
    min: 0.1,
    step: "any",
  },
  {
    name: "efficiencyPercent",
    id: "dew-efficiencyPercent",
    label: "Heater efficiency",
    unit: "%",
    min: 1,
    step: "any",
    max: 100,
  },
  {
    name: "supplyVoltage",
    id: "dew-supplyVoltage",
    label: "Supply voltage",
    unit: "V",
    min: 1,
    step: "any",
  },
] as const;

export function DewHeaterCalculator() {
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
    const trainRaw = localStorage.getItem(SHARED_IMAGING_TRAIN_KEY);
    const train = trainRaw ? parseSharedImagingTrain(trainRaw) : null;
    const applied = applySharedImagingTrainWhenChanged(
      restored,
      train,
      localStorage.getItem(appliedKey),
      (current, selection) => ({
        ...current,
        opticDiameterMm: selection.apertureMm,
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
      return calculateDewHeater(input);
    } catch {
      return null;
    }
  }, [input]);
  const u = (field: keyof Values) => (value: string) =>
    setValues((c) => ({ ...c, [field]: value }));

  return (
    <main id="main-content" className={layout.page} tabIndex={-1}>
      <CalculatorExplainer
        slug="dew-heater"
        guidance="Match the weather, heater band width and efficiency to your observing conditions and equipment."
      />

      <EquipmentInheritanceNotice
        appliedFields={["optic diameter from telescope aperture"]}
        equipmentLabel={equipmentLabel}
      />
      <CalculatorWorkspace ready={loaded}>
        <section className={layout.panel} aria-labelledby="dew-inputs">
          <div className={layout.panelHeader}>
            <p className="eyebrow">Inputs</p>
            <h2 id="dew-inputs">Conditions and heater</h2>
          </div>
          <CalculatorFields fields={fields} values={values} update={u} />
        </section>
        <section
          id="calculator-results"
          tabIndex={-1}
          className={layout.panel}
          aria-labelledby="dew-results"
        >
          <div className={layout.panelHeader}>
            <p className="eyebrow">Results</p>
            <h2 id="dew-results">Dew control estimate</h2>
          </div>
          {result ? (
            <>
              <dl className={layout.results}>
                <div className={layout.resultCard}>
                  <dt>Estimated heater power</dt>
                  <dd>{f(result.estimatedPowerW)} W</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Dew point</dt>
                  <dd>{f(result.dewPointC)} °C</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Ambient margin</dt>
                  <dd>{f(result.ambientDewMarginC)} °C</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Target optic temperature</dt>
                  <dd>{f(result.targetTemperatureC)} °C</dd>
                </div>

                <div className={layout.resultCard}>
                  <dt>Estimated current</dt>
                  <dd>{f(result.estimatedCurrentA)} A</dd>
                </div>
                <div className={layout.resultCard}>
                  <dt>Current risk</dt>
                  <dd>{result.risk.replaceAll("-", " ")}</dd>
                </div>
              </dl>
              <div className={layout.formula}>
                <h3>Equations</h3>
                <MathExpression label="Magnus dew point">
                  <mrow>
                    <msub>
                      <mi>T</mi>
                      <mi>d</mi>
                    </msub>
                    <mo>=</mo>
                    <mfrac>
                      <mrow>
                        <mi>b</mi>
                        <mo>⁢</mo>
                        <mi>γ</mi>
                      </mrow>
                      <mrow>
                        <mi>a</mi>
                        <mo>−</mo>
                        <mi>γ</mi>
                      </mrow>
                    </mfrac>
                  </mrow>
                </MathExpression>
                <MathExpression label="First order heater power">
                  <mrow>
                    <mi>P</mi>
                    <mo>≈</mo>
                    <mfrac>
                      <mrow>
                        <mi>h</mi>
                        <mo>⁢</mo>
                        <mi>A</mi>
                        <mo>⁢</mo>
                        <mi>ΔT</mi>
                      </mrow>
                      <mi>η</mi>
                    </mfrac>
                  </mrow>
                </MathExpression>
              </div>
              <p className={layout.note}>
                Power is a planning estimate. Wind, radiative cooling to the
                sky, insulation, cell mass, controller placement and sensor
                contact can materially change demand. Use closed-loop control
                and avoid warming optics more than necessary.
              </p>
            </>
          ) : (
            <InvalidResult error={error}>
              Enter valid conditions and positive heater values.
            </InvalidResult>
          )}
        </section>
      </CalculatorWorkspace>
      <CalculatorLineDiagram kind="dew-heater" />
    </main>
  );
}
