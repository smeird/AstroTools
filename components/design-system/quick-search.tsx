"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { searchCalculators } from "@/lib/calculator-registry";
import { CalculatorIcon } from "./calculator-icon";
import { UiIcon } from "./ui-icon";
import styles from "./site-header.module.css";

const shortcuts = [
  [
    "/planner",
    "Tonight’s Planner",
    "Visibility, lunar conditions, twilight and imaging times",
  ],
  [
    "/planner#sky",
    "Moon & light pollution",
    "Sky brightness and exposure estimates",
  ],
  [
    "/planner#sites",
    "Observing sites",
    "Locations, coordinates and local horizon",
  ],
  [
    "/planner#sessions",
    "Saved sessions",
    "Reopen, print or export an imaging plan",
  ],
  [
    "/targets",
    "Target Catalogue",
    "Search Messier, NGC and IC objects and check framing",
  ],
  ["/rigs", "My Rigs", "Saved equipment setups"],
  ["/compatibility", "Rig compatibility", "Check the imaging train"],
  ["/offline", "Offline access", "Install Astrotools or download calculators"],
] as const;

export function QuickSearch() {
  const modal = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  const matches = searchCalculators(query);

  const pages = shortcuts.filter(
    ([, name, description]) =>
      query.trim() &&
      (name + " " + description)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function openSearch() {
    // A previous native close event can arrive after the next search begins.
    setQuery("");
    modal.current?.showModal();
    results.current?.scrollTo(0, 0);
    input.current?.focus();
  }
  const close = () => modal.current?.close();

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k" &&
        !event.altKey &&
        !event.shiftKey &&
        !document.querySelector("dialog[open]")
      ) {
        event.preventDefault();
        openSearch();
      }
    }
    document.addEventListener("keydown", shortcut);
    startTransition(() => setReady(true));
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <>
      <button
        className={styles.search}
        type="button"
        disabled={!ready}
        onClick={openSearch}
        aria-haspopup="dialog"
        aria-label="Search calculators"
        aria-keyshortcuts="Control+k Meta+k"
      >
        <UiIcon name="search" />
        <span>Search calculators…</span>
        <kbd>⌘ K</kbd>
      </button>
      <dialog
        ref={modal}
        className={styles.searchPanel}
        aria-label="Search calculators"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            close();
            return;
          }
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          const links = Array.from(
            results.current?.querySelectorAll("a") ?? [],
          );
          const index = links.findIndex(
            (link) => link === document.activeElement,
          );
          if (index < 0 && event.target !== input.current) return;
          event.preventDefault();
          const next =
            event.key === "ArrowDown"
              ? index + 1
              : index === -1
                ? links.length - 1
                : index - 1;
          (links[next] ?? input.current)?.focus();
        }}
      >
        <div className={styles.searchInput}>
          <UiIcon name="search" />
          <input
            ref={input}
            type="search"
            value={query}
            aria-label="Calculator or quantity"
            placeholder="Search by name, result or question"
            onChange={(e) => {
              setQuery(e.target.value);
              results.current?.scrollTo(0, 0);
            }}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
              // Closing the dialog restores focus to the opener. Consume Enter
              // so its default click cannot immediately reopen the dialog.
              e.preventDefault();
              results.current?.querySelector("a")?.click();
            }}
          />
          <button type="button" onClick={close} aria-label="Close search">
            <UiIcon name="close" />
          </button>
        </div>
        <div className={styles.matches} ref={results}>
          <p role="status">
            {pages.length
              ? matches.length + pages.length + " results"
              : matches.length
                ? `${matches.length} ${matches.length === 1 ? "calculator" : "calculators"}`
                : "No matches. Try a term like pixel scale or exposure."}
          </p>
          {pages.map(([href, name, description]) => (
            <Link key={href} href={href} prefetch={false} onNavigate={close}>
              <UiIcon name="dashboard" />
              <span>
                {name}
                <small>{description}</small>
              </span>
              <UiIcon name="arrow" size={17} />
            </Link>
          ))}
          {matches.map((item) => (
            <Link
              key={item.slug}
              href={`/calculators/${item.slug}`}
              prefetch={false}
              onNavigate={close}
            >
              <CalculatorIcon slug={item.slug} />
              <span>
                {item.name}
                <small>{item.question}</small>
              </span>
              <UiIcon name="arrow" size={17} />
            </Link>
          ))}
        </div>
        <Link href="/find#quantities" prefetch={false} onNavigate={close}>
          Browse the quantity index <UiIcon name="arrow" size={16} />
        </Link>
      </dialog>
    </>
  );
}
