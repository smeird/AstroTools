"use client";

import { startTransition, useEffect, useState } from "react";

import { UiIcon } from "./ui-icon";

const VIEW_MODE_KEY = "astrotools.view-mode.v1";
type ViewMode = "presentation" | "academic";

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
  theme.content = mode === "academic" ? "#ffffff" : "#0c0e16";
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
      stored === "academic" ? "academic" : "presentation";
    applyMode(restored);
    startTransition(() => {
      setMode(restored);
      setLoaded(true);
    });
  }, []);

  function toggle() {
    const next = mode === "academic" ? "presentation" : "academic";
    setMode(next);
    applyMode(next);
    try {
      window.localStorage.setItem(VIEW_MODE_KEY, next);
    } catch {}
  }

  return (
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
      onClick={toggle}
      type="button"
    >
      <UiIcon name={mode === "academic" ? "sun" : "moon"} />
      <span>{mode === "academic" ? "Academic" : "Presentation"}</span>
    </button>
  );
}
