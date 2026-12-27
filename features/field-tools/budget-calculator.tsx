"use client";

import Link from "next/link";
import { startTransition, useEffect, useState } from "react";
import type { ZodNumber } from "zod";

import { CalculatorExplainer } from "@/components/design-system/calculator-explainer";
import { CalculatorWorkspace } from "@/components/design-system/calculator-workspace";
import { EquipmentInheritanceNotice } from "@/components/design-system/equipment-inheritance-notice";
import { NumericInput } from "@/components/design-system/numeric-input";
import { MathExpression } from "@/components/equations";
import type { SharedImagingTrain } from "@/features/shared-equipment/telescope-selection";

import {
  type Draft,
  type FieldTool,
  tools,
  example,
  geometry,
  restore,
  save,
  currentTrain,
  evaluate,
  fmt,
  type Row,
} from "./model";
import styles from "./tools.module.css";

function Equation({ kind }: { kind: FieldTool }) {
  if (kind === "power-budget")
    return (
      <MathExpression label="Runtime in hours from capacity, voltage, reserve fraction, efficiency and load">
        <mrow>
          <mi>t</mi>
          <mo>=</mo>
          <mfrac>
            <mrow>
              <mi>C</mi>
              <mo>×</mo>
              <mi>V</mi>
              <mo>×</mo>
              <mo>(</mo>
              <mn>1</mn>
              <mo>−</mo>
              <mi>r</mi>
              <mo>)</mo>
              <mo>×</mo>
              <mi>η</mi>
            </mrow>
            <mrow>
              <mo>∑</mo>
              <mi>P</mi>
            </mrow>
          </mfrac>
        </mrow>
      </MathExpression>
    );
  if (kind === "mount-payload")
    return (
      <MathExpression label="Remaining capacity in kilograms">
        <mrow>
          <msub>
            <mi>m</mi>
            <mtext>remaining</mtext>
          </msub>
          <mo>=</mo>
          <msub>
            <mi>m</mi>
            <mtext>rated</mtext>
          </msub>
          <mo>−</mo>
          <mo>∑</mo>
          <msub>
            <mi>m</mi>
            <mi>i</mi>
          </msub>
        </mrow>
      </MathExpression>
    );
  return (
    <MathExpression label="Minimum clear diameter from width, height, spacing and focal ratio">
      <mrow>
        <msub>
          <mi>D</mi>
          <mtext>min</mtext>
        </msub>
        <mo>≈</mo>
        <msqrt>
          <msup>
            <mi>w</mi>
            <mn>2</mn>
          </msup>
          <mo>+</mo>
          <msup>
            <mi>h</mi>
            <mn>2</mn>
          </msup>
        </msqrt>
        <mo>+</mo>
        <mfrac>
          <mi>d</mi>
          <mi>N</mi>
        </mfrac>
      </mrow>
    </MathExpression>
  );
}

function Summary({
  kind,
  result,
}: {
  kind: FieldTool;
  result: NonNullable<ReturnType<typeof evaluate>>;
}) {
  const range = Math.max(result.demand, result.available);
  const labels =
    kind === "filter-compatibility"
      ? ["Beam diameter", "Clear aperture"]
      : kind === "mount-payload"
        ? ["Mounted mass", "Rated limit"]
        : ["Session energy", "Usable energy"];
  return (
    <section className={styles.panel} aria-labelledby="summary">
      <p className="eyebrow">Calculated now</p>
      <h2 id="summary">{result.rows[0]?.label}</h2>
      <div className={styles.hero}>
        {result.rows[0]?.value} <span>{result.rows[0]?.unit}</span>
      </div>
      <p
        className={result.warning ? styles.warning : styles.success}
        role="status"
      >
        {result.message}
      </p>
      <div className={styles.meter}>
        {[result.demand, result.available].map((value, index) => (
          <div key={labels[index]}>
            <div className={styles.trackHeader}>
              <span>{labels[index]}</span>
              <b>
                {fmt(value)} {result.unit}
              </b>
            </div>
            <div className={styles.track}>
              <span
                className={
                  index
                    ? styles.available
                    : result.warning
                      ? styles.excess
                      : undefined
                }
                style={{ width: String((100 * value) / range) + "%" }}
              />
            </div>
          </div>
        ))}
      </div>
      <dl className={styles.list}>
        {result.rows.slice(1).map(({ label, value, unit }: Row) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {value} {unit}
            </dd>
          </div>
        ))}
      </dl>
      {kind === "filter-compatibility" && result.rows.at(-1)?.value === "—" && (
        <p>
          The filter opening is smaller than the sensor diagonal even at zero
          spacing.
        </p>
      )}
      <Equation kind={kind} />
      <p className={styles.caption}>{tools[kind].note}</p>
    </section>
  );
}

export function BudgetCalculator({ kind }: { kind: FieldTool }) {
  const [train, setTrain] = useState<SharedImagingTrain | null>(null);
  const [draft, setDraft] = useState<Draft>(() => example(kind, null));
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const spec = tools[kind];

  useEffect(() => {
    const current = currentTrain();
    const previous = restore(kind, current);
    startTransition(() => {
      setTrain(current);
      setDraft(previous ?? example(kind, current));
      setSaved(previous);
      setReady(true);
    });
  }, [kind]);

  const result = evaluate(kind, draft);
  const inherited =
    train && kind === "filter-compatibility" ? geometry(train) : null;
  const savedNow =
    saved !== null && spec.fields.every(([key]) => saved[key] === draft[key]);
  const applied = spec.fields
    .filter(([key]) => inherited && key in inherited)
    .map(([, label]) => label.toLowerCase());
  const persist = (value: Draft | null) => {
    if (!save(kind, train, value)) {
      setError(
        "This browser cannot save measurements. Calculations still work here.",
      );
      return;
    }
    setError("");
    setSaved(value);
    if (!value) setDraft(example(kind, train));
  };

  return (
    <main className={styles.page} id="main-content" tabIndex={-1}>
      <CalculatorExplainer slug={kind} guidance={spec.guidance} />
      <EquipmentInheritanceNotice
        appliedFields={applied}
        equipmentLabel={train?.rigName || train?.telescopeLabel || null}
      />
      <CalculatorWorkspace ready={ready} className={styles.grid}>
        <section className={styles.panel} aria-labelledby="inputs">
          <p className="eyebrow">Inputs</p>
          <h2 id="inputs">{spec.title}</h2>
          {inherited && (
            <p className={styles.caption}>
              Sensor dimensions and focal ratio follow{" "}
              <Link prefetch={false} href="/equipment">
                My Equipment
              </Link>
              .
            </p>
          )}
          <div className={styles.fields}>
            {spec.fields.map(([key, label, unit]) => {
              const field = (spec.schema.shape as Record<string, ZodNumber>)[
                key
              ]!;
              const value = draft[key] ?? "";
              const invalid =
                value.trim() === "" || !field.safeParse(Number(value)).success;
              const locked = Boolean(inherited && key in inherited);
              return (
                <NumericInput
                  key={key}
                  id={kind + "-" + key}
                  name={key}
                  label={label}
                  unit={unit}
                  value={
                    locked
                      ? String(Number(Number(value).toPrecision(8)))
                      : value
                  }
                  readOnly={locked}
                  min={field.minValue ?? 0}
                  max={field.maxValue ?? 10000}
                  step="any"
                  required
                  error={
                    invalid
                      ? "Enter a value from " +
                        field.minValue +
                        " to " +
                        field.maxValue +
                        "."
                      : undefined
                  }
                  onValueChange={(next) => {
                    setError("");
                    setDraft((old) => ({ ...old, [key]: next }));
                  }}
                />
              );
            })}
          </div>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.primary}
              onClick={() => persist(draft)}
              disabled={!result || savedNow}
            >
              {savedNow
                ? "Saved locally"
                : train
                  ? "Save for this rig"
                  : "Save measurements"}
            </button>
            {saved && !savedNow && (
              <button
                type="button"
                onClick={() => {
                  setDraft(saved);
                  setError("");
                }}
              >
                Revert
              </button>
            )}
            {saved && (
              <button type="button" onClick={() => persist(null)}>
                Clear saved values
              </button>
            )}
          </div>
          <p className={styles.caption} aria-live="polite">
            {error ||
              (savedNow
                ? "Saved in this browser for " +
                  (train?.rigName ||
                    train?.telescopeLabel ||
                    "manual planning") +
                  "."
                : saved
                  ? "Changes are unsaved."
                  : "Check the example inputs before saving. " +
                    (!train
                      ? "Set up My Equipment first to associate them with a rig."
                      : ""))}
          </p>
          <Link className={styles.link} href="/compatibility" prefetch={false}>
            Check equipment compatibility →
          </Link>
        </section>
        {result ? (
          <Summary kind={kind} result={result} />
        ) : (
          <section className={styles.panel}>
            <h2>Check the inputs</h2>
            <p role="status">
              Complete each highlighted field to see the result.
            </p>
          </section>
        )}
      </CalculatorWorkspace>
    </main>
  );
}
