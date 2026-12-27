"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CalculatorIcon,
  GroupIcon,
} from "@/components/design-system/calculator-icon";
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

const quantities = calculatorRegistry
  .flatMap((item) =>
    item.outputs.map((output) => ({ ...output, calculator: item })),
  )
  .sort((a, b) => a.name.localeCompare(b.name));

const initial = { index: false, query: "", discipline: "" };

function readFilters() {
  const [view, params] = location.hash.slice(1).split("?");
  const values = new URLSearchParams(view ? params : location.search);
  return {
    index: view === "quantities",
    query: values.get("q")?.slice(0, 160) ?? "",
    discipline:
      calculatorGroups.find((group) => group === values.get("group")) ?? "",
  };
}

export function CalculatorFinder() {
  const ready = useHydrated();
  const [filters, setFilters] = useState(initial);
  const { index, query, discipline } = filters;
  const { favourites, recent, toggle } = useCalculatorLibrary();

  useEffect(() => {
    const restore = () => setFilters(readFilters());
    queueMicrotask(restore);
    window.addEventListener("hashchange", restore);
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("hashchange", restore);
      window.removeEventListener("popstate", restore);
    };
  }, []);

  function change(update: Partial<typeof initial>) {
    const next = { ...filters, ...update };
    setFilters(next);
    // Keep search terms out of requests and avoid a Back step for every character.
    const params = new URLSearchParams();
    if (next.query) params.set("q", next.query);
    if (next.discipline) params.set("group", next.discipline);
    const view = next.index ? "quantities" : "calculators";
    const url = new URL(location.href);
    url.searchParams.delete("q");
    url.hash = params.size ? view + "?" + params : next.index ? view : "";
    history.replaceState(history.state, "", url);
  }

  const matchesGroup = (item: { group: string }) =>
    !discipline || item.group === discipline;
  const results = searchCalculators(query).filter(matchesGroup);
  const terms = query.toLowerCase().trim().split(/\s+/);
  const outputs = index
    ? quantities.filter(({ calculator, name, symbol, unit }) => {
        const text = [name, symbol, unit, calculator.name]
          .join(" ")
          .toLowerCase();
        return (
          matchesGroup(calculator) && terms.every((term) => text.includes(term))
        );
      })
    : [];
  const sections = query.trim()
    ? [{ title: "Search results", entries: results }]
    : calculatorGroups.map((group) => ({
        title: group,
        entries: results.filter((item) => item.group === group),
      }));
  const count = index ? outputs.length : results.length;
  const filtered = Boolean(query || discipline);

  return (
    <div className={styles.finder} id="quantities" tabIndex={-1}>
      <div className={styles.views} role="group" aria-label="Browse by">
        <button
          type="button"
          disabled={!ready}
          aria-pressed={!index}
          onClick={() => change({ index: false })}
        >
          Calculators
        </button>
        <button
          type="button"
          disabled={!ready}
          aria-pressed={index}
          onClick={() => change({ index: true })}
        >
          Quantity index
        </button>
      </div>
      <div className={styles.controls}>
        <label className={styles.search}>
          <span>
            {index
              ? "Search outputs, symbols and units"
              : "Search calculations, quantities or questions"}
          </span>
          <input
            disabled={!ready}
            onChange={(event) => change({ query: event.target.value })}
            placeholder={
              index
                ? "Try FWHM or mm"
                : "Try ‘pixel scale’ or ‘will my target fit?’"
            }
            type="search"
            maxLength={160}
            value={query}
          />
        </label>
        <label className={styles.search}>
          <span>Discipline</span>
          <select
            disabled={!ready}
            value={discipline}
            onChange={(event) => change({ discipline: event.target.value })}
          >
            <option value="">All disciplines</option>
            {calculatorGroups.map((group) => (
              <option key={group}>{group}</option>
            ))}
          </select>
        </label>
      </div>
      <div className={styles.summary}>
        <p role="status">
          {count}{" "}
          {index
            ? count === 1
              ? "quantity"
              : "quantities"
            : count === 1
              ? "calculator"
              : "calculators"}{" "}
          found
        </p>
        {filtered && (
          <button
            type="button"
            onClick={() => change({ query: "", discipline: "" })}
          >
            Clear filters
          </button>
        )}
        {!index && (favourites.length > 0 || recent.length > 0) && (
          <nav
            className={styles.saved}
            aria-label="Saved and recent calculators"
          >
            <details>
              <summary>
                Favourites ({favourites.length}) &amp; recent ({recent.length})
              </summary>
              {Object.entries({ Favourites: favourites, Recent: recent }).map(
                ([label, slugs]) =>
                  slugs.length > 0 && (
                    <div key={label}>
                      <strong>{label}</strong>
                      {slugs.map((slug) => (
                        <Link
                          prefetch={false}
                          href={"/calculators/" + slug}
                          key={slug}
                        >
                          {calculatorBySlug(slug)?.name}
                        </Link>
                      ))}
                    </div>
                  ),
              )}
            </details>
          </nav>
        )}
      </div>
      {!count ? (
        <div className={styles.empty}>
          <h2>No matches</h2>
          <p>
            {index
              ? "Try an output name or unit, or switch to Calculators to search questions."
              : "Try a shorter question or choose another discipline."}
          </p>
        </div>
      ) : index ? (
        <ul aria-label="Quantity index" className={styles.quantities}>
          {outputs.map((entry) => (
            <li key={entry.calculator.slug + "-" + entry.name}>
              <Link
                prefetch={false}
                href={"/calculators/" + entry.calculator.slug}
              >
                <span>
                  {entry.name}
                  {entry.symbol ? " (" + entry.symbol + ")" : ""}
                  {entry.unit ? " · " + entry.unit : ""}
                </span>
                <small>{entry.calculator.name}</small>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        sections.map(({ title, entries }) => {
          const first = entries[0];
          if (!first) return null;
          return (
            <section
              className={styles.group}
              data-group={query.trim() ? undefined : first.group}
              key={title}
            >
              <h2>
                {!query.trim() && <GroupIcon group={first.group} />}
                {title}
              </h2>
              <div className={styles.grid}>
                {entries.map((item) => (
                  <article
                    className={styles.card}
                    data-group={item.group}
                    key={item.slug}
                  >
                    <CalculatorIcon slug={item.slug} size={21} />
                    <div>
                      <h3>
                        <Link
                          prefetch={false}
                          href={"/calculators/" + item.slug}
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
                  </article>
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
