"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { searchWorkspace } from "@/features/calculator-discovery/workspace-search";
import { suggestedCalculators } from "@/features/calculator-discovery/use-calculator-library";
import { CalculatorIcon } from "./calculator-icon";
import { UiIcon } from "./ui-icon";
import styles from "./site-header.module.css";

export function QuickSearch() {
  const modal = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  const pathname = usePathname();
  const [saved, setSaved] = useState<string[]>([]);
  const matches = searchWorkspace(query, saved);
  function openSearch() {
    // A previous native close event can arrive after the next search begins.
    setQuery("");
    setSaved(suggestedCalculators());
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
        aria-label="Search calculators, targets and pages"
        aria-keyshortcuts="Control+k Meta+k"
      >
        <UiIcon name="search" />
        <span>Search calculators, targets and pages…</span>
        <kbd>⌘ K</kbd>
      </button>
      <dialog
        ref={modal}
        className={styles.searchPanel}
        aria-label="Search calculators, targets and pages"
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
            aria-label="Calculator, quantity, target or page"
            placeholder="Try pixel scale, M31 or compare rigs"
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
            {!query.trim()
              ? saved.length
                ? "Saved, recent and suggested"
                : "Quick links"
              : matches.length
                ? matches.length +
                  (matches.length === 1 ? " result" : " results")
                : "No matches. Try pixel scale, M31 or compare rigs."}
          </p>
          {matches.map((result) => {
            const { name, description } = result;
            const href =
              pathname === "/find" && result.href === pathname
                ? "/find#calculators"
                : result.href;
            const content = (
              <>
                {"slug" in result ? (
                  <CalculatorIcon slug={result.slug} />
                ) : (
                  <UiIcon name={result.icon} />
                )}
                <span>
                  {name}
                  <small>{description}</small>
                </span>
                <UiIcon name="arrow" size={17} />
              </>
            );
            // Native fragment navigation preserves in-progress work and fires hashchange.
            return href.startsWith(pathname + "#") ? (
              <a key={href} href={href.slice(pathname.length)} onClick={close}>
                {content}
              </a>
            ) : (
              <Link key={href} href={href} prefetch={false} onNavigate={close}>
                {content}
              </Link>
            );
          })}
        </div>
        {pathname === "/find" ? (
          <a href="#quantities" onClick={close}>
            Browse the quantity index <UiIcon name="arrow" size={16} />
          </a>
        ) : (
          <Link href="/find#quantities" prefetch={false} onNavigate={close}>
            Browse the quantity index <UiIcon name="arrow" size={16} />
          </Link>
        )}
      </dialog>
    </>
  );
}
