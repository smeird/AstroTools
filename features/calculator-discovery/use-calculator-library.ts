"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { calculatorBySlug } from "@/lib/calculator-registry";

const favouritesKey = "astrotools.favourite-calculators.v1";
const recentKey = "astrotools.recent-calculators.v1";
const slugs = z.array(z.string());

function read(key: string) {
  try {
    const saved = slugs.parse(JSON.parse(localStorage.getItem(key) ?? "[]"));
    return [...new Set(saved)].filter((slug) => calculatorBySlug(slug));
  } catch {
    return [];
  }
}

function save(key: string, items: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Browsers with storage disabled can still use all the tools.
  }
}

export function rememberCalculator(slug: string) {
  save(
    recentKey,
    [slug, ...read(recentKey).filter((item) => item !== slug)].slice(0, 6),
  );
}

export function suggestedCalculators() {
  return [...read(favouritesKey), ...read(recentKey)];
}

export function useCalculatorLibrary() {
  const [favourites, setFavourites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    function restore() {
      setFavourites(read(favouritesKey));
      setRecent(read(recentKey));
    }
    queueMicrotask(restore);
    window.addEventListener("storage", restore);
    return () => window.removeEventListener("storage", restore);
  }, []);

  function toggle(slug: string) {
    const next = favourites.includes(slug)
      ? favourites.filter((item) => item !== slug)
      : [...favourites, slug];
    setFavourites(next);
    save(favouritesKey, next);
  }
  return { favourites, recent, toggle };
}
