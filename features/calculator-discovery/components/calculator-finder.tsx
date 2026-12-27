"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CalculatorIcon } from "@/components/design-system/calculator-icon";
import { FavouriteButton } from "@/components/design-system/favourite-button";
import { useHydrated } from "@/components/design-system/use-hydrated";
import { useCalculatorLibrary } from "../use-calculator-library";
import {
  calculatorBySlug,
  calculatorGroups,
  calculatorRegistry,
  searchCalculators,
} from "@/lib/calculator-registry";
import styles from "./calculator-finder.module.css";

const questions = [
  "What is my pixel scale?",
  "How long should each subframe be?",
  "Will my target fit?",
  "How much storage do I need?",
];

export function CalculatorFinder() {
  const ready = useHydrated();
  const [query, setQuery] = useState("");
  const { favourites, recent, toggle } = useCalculatorLibrary();
  const [discipline, setDiscipline] = useState("");
  useEffect(() => {
    const initial = new URLSearchParams(location.search).get("q");
    if (initial) queueMicrotask(() => setQuery(initial));
  }, []);
  const results = useMemo(
    () =>
      searchCalculators(query).filter(
        (item) => !discipline || item.group === discipline,
      ),
    [query, discipline],
  );
  const sections = query.trim()
    ? [{ title: "Search results", entries: results }]
    : calculatorGroups.map((group) => ({
        title: group,
        entries: results.filter((item) => item.group === group),
      }));
  return (
    <div className={styles.finder}>
      <div className={styles.controls}>
        <label className={styles.search}>
          <span>Search calculations, quantities or questions</span>
          <input
            disabled={!ready}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try ‘pixel scale’, ‘dew’, or ‘how long should my subs be?’"
            type="search"
            value={query}
          />
        </label>
        <label className={styles.search}>
          <span>Discipline</span>
          <select
            disabled={!ready}
            value={discipline}
            onChange={(e) => setDiscipline(e.target.value)}
          >
            <option value="">All disciplines</option>
            {calculatorGroups.map((group) => (
              <option key={group}>{group}</option>
            ))}
          </select>
        </label>
      </div>
      <div className={styles.questions} aria-label="Common questions">
        {questions.map((question) => (
          <button
            key={question}
            disabled={!ready}
            onClick={() => {
              setDiscipline("");
              setQuery(question);
            }}
            type="button"
          >
            {question}
          </button>
        ))}
      </div>
      {(favourites.length > 0 || recent.length > 0) && (
        <nav className={styles.saved} aria-label="Saved and recent calculators">
          {Object.entries({ Favourites: favourites, Recent: recent }).map(
            ([label, slugs]) =>
              slugs.length > 0 && (
                <div key={label}>
                  <strong>{label}</strong>
                  {slugs.map((slug) => (
                    <Link
                      prefetch={false}
                      href={`/calculators/${slug}`}
                      key={slug}
                    >
                      {calculatorBySlug(slug)?.name}
                    </Link>
                  ))}
                </div>
              ),
          )}
        </nav>
      )}
      <p className={styles.count} aria-live="polite">
        {results.length} {results.length === 1 ? "calculator" : "calculators"}{" "}
        found
        {favourites.length
          ? ` · ${favourites.length} saved favourite${favourites.length === 1 ? "" : "s"}`
          : ""}
      </p>
      {sections.map(({ title, entries }) => {
        if (!entries.length) return null;
        return (
          <section className={styles.group} key={title}>
            <h2>{title}</h2>
            <div className={styles.grid}>
              {entries.map((item) => (
                <article
                  className={styles.card}
                  data-group={item.group}
                  key={item.slug}
                >
                  <div className={styles.cardHeading}>
                    <CalculatorIcon slug={item.slug} size={22} />
                    <div>
                      <h3>
                        <Link
                          prefetch={false}
                          href={`/calculators/${item.slug}`}
                        >
                          {item.name}
                        </Link>
                      </h3>
                      <p>{item.question}</p>
                    </div>
                    <FavouriteButton
                      item={item}
                      saved={favourites.includes(item.slug)}
                      onToggle={toggle}
                    />
                  </div>
                  <p>{item.summary}</p>
                  <dl>
                    <div>
                      <dt>Key result</dt>
                      <dd>
                        {item.outputs.map((output) => output.name).join(" · ")}
                      </dd>
                    </div>
                    <div>
                      <dt>Model</dt>
                      <dd>{item.confidence}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          </section>
        );
      })}
      {!results.length && (
        <div className={styles.empty}>
          <h2>No matches</h2>
          <p>
            Try a quantity, unit, piece of equipment or the result you want to
            find.
          </p>
          <button
            type="button"
            onClick={() => {
              setDiscipline("");
              setQuery("");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      <section className={styles.quantities} id="quantities">
        <h2>Quantity index</h2>
        <p>
          Jump from the name used in a manual or imaging application to the
          calculator that produces it.
        </p>
        <ul>
          {calculatorRegistry
            .flatMap((item) =>
              item.outputs.map((output) => ({ ...output, calculator: item })),
            )
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((entry) => (
              <li key={`${entry.calculator.slug}-${entry.name}`}>
                <Link
                  prefetch={false}
                  href={`/calculators/${entry.calculator.slug}`}
                >
                  <span>
                    {entry.name}
                    {entry.symbol ? ` (${entry.symbol})` : ""}
                  </span>
                  <small>{entry.calculator.name}</small>
                </Link>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}
