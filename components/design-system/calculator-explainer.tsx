"use client";

import Link from "next/link";
import { useState } from "react";

import { useCalculatorLibrary } from "@/features/calculator-discovery/use-calculator-library";
import { calculatorBySlug } from "@/lib/calculator-registry";

import { CalculatorIcon } from "./calculator-icon";
import { FavouriteButton } from "./favourite-button";
import { UiIcon } from "./ui-icon";
import styles from "./calculator-explainer.module.css";

export function CalculatorExplainer({
  guidance,
  slug,
}: {
  guidance?: string;
  slug: string;
}) {
  const [relatedOpen, setRelatedOpen] = useState(false);
  const { favourites, toggle } = useCalculatorLibrary();
  const reference = calculatorBySlug(slug);
  if (!reference) return null;

  const diagram = ![
    "mount-payload",
    "filter-compatibility",
    "fits-analyser",
    "power-budget",
  ].includes(slug);
  return (
    <>
      <header className={styles.intro}>
        <div className={styles.heading}>
          <div className={styles.title}>
            <h1>
              <CalculatorIcon slug={slug} size={28} />
              {reference.name}
            </h1>
            <FavouriteButton
              item={reference}
              saved={favourites.includes(slug)}
              onToggle={toggle}
            />
          </div>
        </div>
        <section
          className={styles.explainer}
          aria-labelledby={`${slug}-explanation-title`}
        >
          <div>
            <h2 id={`${slug}-explanation-title`}>What this calculator does</h2>
            <p>
              <strong>{reference.question}</strong>
            </p>
          </div>
          <div>
            <p>
              <strong>In words:</strong> {reference.formulaWords}
            </p>
            {slug === "fits-analyser" && <p>{guidance}</p>}
          </div>
        </section>
        <div className={styles.resources}>
          <details className={styles.about}>
            <summary>About this calculation</summary>
            <div className={styles.reference}>
              <div>
                <p>{reference.summary}</p>
                {guidance && slug !== "fits-analyser" ? (
                  <p>{guidance}</p>
                ) : null}
                <h2>Formula</h2>
                <p className={styles.formula}>{reference.formula}</p>
                <p>{reference.confidence}</p>
              </div>
              <div>
                <h2>Where to find the inputs</h2>
                <dl>
                  {reference.inputs.map((input, index) => (
                    <div key={input}>
                      <dt>{input}</dt>
                      <dd>
                        {reference.inputSources[index] ??
                          reference.inputSources.at(-1)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </details>
          <nav className={styles.related} aria-label="Related calculators">
            <strong>Related</strong>
            <button
              type="button"
              aria-expanded={relatedOpen}
              onClick={() => setRelatedOpen(!relatedOpen)}
            >
              <UiIcon name="chevron" size={15} />
              Related
            </button>
            {reference.related.map((related) => {
              const item = calculatorBySlug(related);
              return item ? (
                <Link
                  prefetch={false}
                  href={`/calculators/${related}`}
                  key={related}
                >
                  {item.name}
                </Link>
              ) : null;
            })}
          </nav>
        </div>
      </header>
      <nav className={styles.jumps} aria-label="Calculator sections">
        <a href="#calculator-workspace" aria-label="Jump to inputs">
          <UiIcon name="sliders" size={17} />
          Inputs
        </a>
        <a href="#calculator-results" aria-label="Jump to results">
          <UiIcon name="report" size={17} />
          Results
        </a>
        {diagram && (
          <a href="#calculator-diagram" aria-label="Jump to diagram">
            <UiIcon name="diagram" size={17} />
            Diagram
          </a>
        )}
      </nav>
    </>
  );
}
