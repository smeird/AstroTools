"use client";

import Link from "next/link";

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
  const { favourites, toggle } = useCalculatorLibrary();
  const reference = calculatorBySlug(slug);
  if (!reference) return null;

  return (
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
        <a href="#calculator-workspace">
          Jump to inputs
          <UiIcon name="arrow" size={16} />
        </a>
      </div>
      <section
        className={styles.explainer}
        aria-labelledby={`${slug}-explanation-title`}
      >
        <div>
          <h2 id={`${slug}-explanation-title`}>What this calculator does</h2>
          <p>
            <strong>{reference.question}</strong> {reference.summary}
          </p>
        </div>
        <div>
          <p>
            <strong>In words:</strong> {reference.formulaWords}
          </p>
          {guidance ? <p>{guidance}</p> : null}
        </div>
      </section>
      <div className={styles.resources}>
        <details className={styles.about}>
          <summary>About this calculation</summary>
          <div className={styles.reference}>
            <div>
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
  );
}
