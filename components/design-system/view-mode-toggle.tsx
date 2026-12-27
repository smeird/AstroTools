"use client";

import { startTransition, useEffect, useState } from "react";

import { UiIcon } from "./ui-icon";

const VIEW_MODE_KEY = "astrotools.view-mode.v1";
type ViewMode = "presentation" | "academic" | "night";

function applyMode(mode: ViewMode) {
  document.documentElement.dataset.viewMode = mode;
  document.documentElement.style.colorScheme =
    mode === "academic" ? "light" : "dark";
  let theme = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"][data-astrotools-view-mode]',
  );
  if (!theme) {
    theme = document.createElement("meta");
    theme.name = "theme-color";
    theme.dataset.astrotoolsViewMode = "true";
    document.head.append(theme);
  }
  theme.content =
    mode === "academic" ? "#ffffff" : mode === "night" ? "#060000" : "#0c0e16";
  for (const meta of document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  ))
    meta.content = theme.content;
}

export function ViewModeToggle() {
  const [mode, setMode] = useState<ViewMode>("presentation");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let stored = null;
    try {
      stored = window.localStorage.getItem(VIEW_MODE_KEY);
    } catch {}
    const restored: ViewMode =
      stored === "night" || stored === "academic" ? stored : "presentation";
    applyMode(restored);
    startTransition(() => {
      setMode(restored);
      setLoaded(true);
    });
  }, []);

  function changeMode(next: ViewMode) {
    setMode(next);
    applyMode(next);
    try {
      window.localStorage.setItem(VIEW_MODE_KEY, next);
    } catch {}
  }

  return (
    <>
      <button
        aria-label={`Switch to ${mode === "academic" ? "presentation" : "academic"} view`}
        aria-pressed={mode === "academic"}
        title={
          mode === "academic"
            ? "Switch to presentation view"
            : "Switch to academic view"
        }
        className="view-mode-toggle"
        data-loaded={loaded ? "true" : "false"}
        disabled={!loaded}
        onClick={() =>
          changeMode(mode === "academic" ? "presentation" : "academic")
        }
        type="button"
      >
        <UiIcon name={mode === "academic" ? "sun" : "moon"} />
        <span>
          {mode === "academic"
            ? "Academic"
            : mode === "night"
              ? "Night vision"
              : "Presentation"}
        </span>
      </button>
      <button
        aria-pressed={mode === "night"}
        aria-label="Night vision"
        title={
          mode === "night" ? "Return to dark presentation" : "Night vision"
        }
        disabled={!loaded}
        onClick={() => changeMode(mode === "night" ? "presentation" : "night")}
        type="button"
      >
        <UiIcon name="red" />
      </button>
    </>
  );
}
