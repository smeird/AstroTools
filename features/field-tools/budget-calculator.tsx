"use client";

import Link from "next/link";
import { startTransition, useEffect, useState } from "react";
import type { ZodNumber } from "zod";

import { CalculatorExplainer } from "@/components/design-system/calculator-explainer";
import { CalculatorWorkspace } from "@/components/design-system/calculator-workspace";
import layout from "@/components/design-system/calculator-workspace.module.css";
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
  measurement,
  restore,
  save,
  currentTrain,
  evaluate,
  fmt,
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
        ? ["Mounted mass", "Rated payload"]
        : ["Required energy", "Usable energy"];
  // Keep the readings shown in the meter out of the secondary values.
  const readings = result.rows.filter((row) => !labels.includes(row.label));
  return (
    <>
      <dl className={layout.results}>
        {readings.slice(0, 2).map(({ label, value, unit }) => (
          <div className={layout.resultCard} key={label}>
            <dt>{label}</dt>
            <dd>
              {value} {unit}
            </dd>
          </div>
        ))}
      </dl>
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
      {readings.length > 2 && (
        <dl className={styles.list}>
          {readings.slice(2).map(({ label, value, unit }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {value} {unit}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {kind === "filter-compatibility" && result.rows.at(-1)?.value === "—" && (
        <p>
          The filter opening is smaller than the sensor diagonal even at zero
          spacing.
        </p>
      )}
      <div className={layout.formula}>
        <h3>Equation</h3>
        <Equation kind={kind} />
        <p className={layout.note}>{tools[kind].note}</p>
      </div>
    </>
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
  const fields = spec.fields.map(([key, label, unit]) => {
    const field = (spec.schema.shape as Record<string, ZodNumber>)[key]!;
    const value = draft[key] ?? "";
    const invalid =
      !measurement.safeParse(value).success ||
      !field.safeParse(Number(value)).success;
    const locked = Boolean(inherited && key in inherited);
    return { key, label, unit, field, value, invalid, locked };
  });
  const split = fields.findIndex(({ key }) => key === spec.groupStart);
  const invalidFields = fields.filter(({ invalid }) => invalid);
  function renderInput({
    key,
    label,
    unit,
    value,
    field,
    locked,
    invalid,
  }: (typeof fields)[number]) {
    return (
      <NumericInput
        key={key}
        id={kind + "-" + key}
        name={key}
        label={label}
        unit={unit}
        value={locked ? String(Number(Number(value).toPrecision(8))) : value}
        readOnly={locked}
        min={field.minValue ?? 0}
        max={field.maxValue ?? 10000}
        step="any"
        required
        error={
          invalid
            ? locked
              ? "Check this value in My Equipment."
              : value.length > 64
                ? "Use 64 characters or fewer."
                : "Enter a value from " +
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
  }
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
    <main className={layout.page} id="main-content" tabIndex={-1}>
      <CalculatorExplainer slug={kind} guidance={spec.guidance} />
      <EquipmentInheritanceNotice
        appliedFields={applied}
        equipmentLabel={train?.rigName || train?.telescopeLabel || null}
      />
      <CalculatorWorkspace ready={ready}>
        <section className={layout.panel} aria-labelledby="inputs">
          <header className={layout.panelHeader}>
            <p className="eyebrow">Inputs</p>
            <h2 id="inputs">{spec.title}</h2>
          </header>
          {inherited && (
            <Link className={styles.link} prefetch={false} href="/equipment">
              Edit these values in My Equipment →
            </Link>
          )}
          <div className={layout.inputGrid + " " + styles.fields}>
            {fields.slice(0, split).map(renderInput)}
          </div>
          <div
            className={styles.details}
            role="group"
            aria-labelledby="measurements"
          >
            <h3 id="measurements">{spec.groupTitle}</h3>
            <div className={layout.inputGrid + " " + styles.fields}>
              {fields.slice(split).map(renderInput)}
            </div>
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
        <section
          className={layout.panel}
          id="calculator-results"
          tabIndex={-1}
          aria-labelledby="summary"
        >
          <header className={layout.panelHeader}>
            <p className="eyebrow">Results</p>
            <h2 id="summary">{spec.resultTitle}</h2>
          </header>
          {result ? (
            <Summary kind={kind} result={result} />
          ) : (
            <div className={layout.invalid} role="alert">
              Check the highlighted fields to see your results.
              <div className={styles.repair}>
                {invalidFields.map(({ key, label, locked }) =>
                  locked ? (
                    <Link
                      className={styles.link}
                      key={key}
                      href="/equipment"
                      prefetch={false}
                    >
                      Edit {label.toLowerCase()} in My Equipment →
                    </Link>
                  ) : (
                    <button
                      type="button"
                      key={key}
                      className={styles.link}
                      onClick={() => {
                        // WebKit fragment jumps can move focus without setting a text caret.
                        const input = document.getElementById(kind + "-" + key);
                        input?.focus({ preventScroll: true });
                        input?.scrollIntoView({ block: "center" });
                      }}
                    >
                      Edit {label.toLowerCase()} ↑
                    </button>
                  ),
                )}
              </div>
            </div>
          )}
        </section>
      </CalculatorWorkspace>
    </main>
  );
}
