"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  FrontFocusDiagram,
  frontFocusDescription,
  frontFocusDesign,
  type FrontFocusDesign,
} from "@/features/equipment-workspace/components/front-focus-diagram";
import { AstroIcon } from "@/components/design-system/astro-icon";
import { calculatorBySlug } from "@/lib/calculator-registry";
import styles from "./home-instrument-panel.module.css";

const EQUIPMENT_KEY = "astrotools.equipment-workspace.v1";
const FAVOURITES_KEY = "astrotools.favourite-calculators.v1";
const RECENT_KEY = "astrotools.recent-calculators.v1";

type RigSummary = {
  href: string;
  name: string;
  telescope: string;
  camera: string;
  modifierFactor: number | null;
  frontFocus: FrontFocusDesign | null;
  focal: string;
  aperture: string;
  pixelScale: string;
  site: string;
};
const humanise = (value: string | null, fallback: string) =>
  value && !value.toLowerCase().includes("manual")
    ? value
        .replaceAll("-", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : fallback;
function readRig(): RigSummary | null {
  const stored = localStorage.getItem(EQUIPMENT_KEY);
  if (!stored) return null;
  const p = new URLSearchParams(stored);
  const focal = Number(p.get("f"));
  const pixel = Number(p.get("px"));
  const modifiers = p.getAll("m");
  const multipliers = modifiers
    .map((item) => Number(item.split(":").at(-1)))
    .filter(Number.isFinite);
  const modifierFactor = multipliers.reduce((total, value) => total * value, 1);
  const effective = focal * modifierFactor;
  const pixelScale =
    effective > 0 && pixel > 0
      ? ((206.265 * pixel) / effective).toFixed(2)
      : "";
  return {
    href: `/equipment?${p}`,
    name: p.get("n") || "Saved imaging rig",
    telescope: humanise(p.get("t"), "Manual telescope"),
    camera: humanise(p.get("c"), "Manual camera"),
    frontFocus: frontFocusDesign(
      p.get("tm") === "preset" ? p.get("t") : null,
      modifiers.map((item) => {
        const [source, slug] = item.split(":");
        return source === "preset" ? (slug ?? null) : null;
      }),
    ),
    modifierFactor: multipliers.length ? modifierFactor : null,
    focal: focal
      ? `${effective.toLocaleString("en-GB", { maximumFractionDigits: 1 })} mm`
      : "—",
    aperture: p.get("a") ? `${p.get("a")} mm` : "—",
    pixelScale: pixelScale ? `${pixelScale}″/px` : "—",
    site: p.get("sqm")
      ? `${p.get("sqm")} mag/arcsec²`
      : p.get("bo")
        ? `Bortle ${p.get("bo")}`
        : "Not specified",
  };
}

function RigDiagram({ rig }: { rig: RigSummary | null }) {
  if (rig?.frontFocus) {
    return (
      <figure className={styles.rigDiagram}>
        <FrontFocusDiagram
          design={rig.frontFocus}
          description={frontFocusDescription[rig.frontFocus]}
        />
      </figure>
    );
  }
  // The cutaway illustrates the combined effect, not the dimensions of a rig.
  const factor = rig ? rig.modifierFactor : 0.8;
  const modifier = factor === null ? "Focuser" : "Optical modifiers";
  const cone =
    factor === null || factor === 1
      ? "M16 34 H126 L516 64 L126 94 H16"
      : factor < 1
        ? "M16 34 H126 L342 48 L516 64 L342 80 L126 94 H16"
        : "M16 34 H126 L342 56 L516 64 L342 72 L126 94 H16";

  return (
    <figure className={styles.rigDiagram}>
      <svg viewBox="0 0 600 132" role="img" aria-label="Imaging train diagram">
        <desc>
          Example refractor cutaway. Light enters the objective on the left and
          {factor === null
            ? " passes directly"
            : " passes through the modifier optics"}{" "}
          to the camera sensor on the right.
        </desc>
        <g className={styles.housing}>
          <path
            d="M56 17 H144 L162 24 H268 L299 35 H324 V42 H297 L267 32 H160 L142 25 H56 Z
            M56 111 H144 L162 104 H268 L299 93 H324 V86 H297 L267 96 H160 L142 103 H56 Z"
          />
          <path
            d="M56 17 V111 M68 17 V25 M68 103 V111 M143 17 V25 M143 103 V111
            M189 32 V35 M189 93 V96 M238 32 V38 M238 90 V96"
          />
          <path
            d="M178 24 V17 H192 V24 M178 104 V111 H192 V104
            M235 24 V17 H249 V24 M235 104 V111 H249 V104 M173 111 H254 L258 117 H169 Z"
          />
          <path
            d="M324 37 H474 V44 H324 Z M324 91 H474 V84 H324 Z
            M313 35 V30 H329 V42 H313 Z M313 93 V98 H329 V86 H313 Z"
          />
          <path d="M389 37 V44 M396 37 V44 M403 37 V44 M389 91 V84 M396 91 V84 M403 91 V84" />
          <circle cx="307" cy="100" r="12" />
          <circle cx="307" cy="100" r="5" />
          <path d="M456 44 V31 H475 V23 H557 L576 38 V90 L557 105 H475 V97 H456 V84 H482 V92 H549 L563 81 V47 L549 36 H482 V44 Z" />
          <path
            d="M475 23 V36 M475 92 V105 M526 36 H549 L563 47 V81 L549 92 H526 Z
            M535 48 H554 M535 56 H554 M535 64 H554 M535 72 H554 M535 80 H554"
          />
        </g>
        <path
          className={styles.guide}
          d="M16 64 H516 M126 104 V127 M342 96 V127 M516 106 V127"
        />
        <g className={styles.optics}>
          <path d="M122 25 Q100 64 122 103 H130 Q152 64 130 25 Z" />
          <path d="M122 25 Q139 64 122 103" fill="none" strokeWidth="1.2" />
          {factor !== null && (
            <path
              d={
                factor === 1
                  ? "M339 44 H345 V84 H339 Z"
                  : factor < 1
                    ? "M342 44 Q325 64 342 84 Q359 64 342 44 Z"
                    : "M333 44 Q345 64 333 84 H351 Q339 64 351 44 Z"
              }
            />
          )}
          <path d="M484 44 V84 M516 43 H522 V85 H516 Z" />
        </g>
        <path className={styles.rays} d={cone} />
        <path
          className={styles.rays}
          d="M32 30 L39 34 L32 38 M32 90 L39 94 L32 98"
        />
      </svg>
      <figcaption>
        <span>Telescope</span>
        <span>{modifier}</span>
        <span>Camera sensor</span>
      </figcaption>
    </figure>
  );
}

export function HomeInstrumentPanel() {
  const [rig, setRig] = useState<RigSummary | null>(null);
  const [favourites, setFavourites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        setRig(readRig());
        setFavourites(
          JSON.parse(localStorage.getItem(FAVOURITES_KEY) ?? "[]") as string[],
        );
        setRecent(
          JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as string[],
        );
      } catch {}
    });
  }, []);
  const shortcuts = [...favourites, ...recent]
    .filter((slug, index, all) => all.indexOf(slug) === index)
    .slice(0, 6)
    .map(calculatorBySlug)
    .filter(Boolean);
  return (
    <section className={styles.panel} aria-labelledby="instrument-title">
      <div className={styles.heading}>
        <div>
          <p className="eyebrow">Planning instrument</p>
          <h1 id="instrument-title">
            One equipment profile.
            <br />
            Every calculation.
          </h1>
          <p>
            Open your saved imaging train, inspect the complete calculation
            dossier, or find one result directly.
          </p>
        </div>
        <div className={styles.actions}>
          <Link className="primary-action" href={rig?.href ?? "/equipment"}>
            {rig ? "Open my saved rig" : "Create my equipment profile"} →
          </Link>
          <Link className="secondary-action" href="/find">
            Find a calculation →
          </Link>
        </div>
      </div>
      <div className={styles.console}>
        <article className={styles.rig}>
          <div className={styles.title}>
            <span>{rig ? "Saved locally" : "No saved rig yet"}</span>
            <strong>{rig?.name ?? "Build your first imaging train"}</strong>
          </div>
          <RigDiagram rig={rig} />
          {rig ? (
            <>
              <div className={styles.train}>
                <span>{rig.telescope}</span>
                <i>→</i>
                <span>{rig.camera}</span>
              </div>
              <dl>
                <div>
                  <dt>Effective focal length</dt>
                  <dd>{rig.focal}</dd>
                </div>
                <div>
                  <dt>Aperture</dt>
                  <dd>{rig.aperture}</dd>
                </div>
                <div>
                  <dt>Pixel scale</dt>
                  <dd>{rig.pixelScale}</dd>
                </div>
                <div>
                  <dt>Site</dt>
                  <dd>{rig.site}</dd>
                </div>
              </dl>
              <div className={styles.rigActions}>
                <Link href={rig.href}>Edit equipment</Link>
                <Link href="/calculations">Open all calculations</Link>
                <Link href="/compare">Compare rigs</Link>
              </div>
            </>
          ) : (
            <>
              <p>
                Name the telescope, modifiers, camera and observing site once.
                Astrotools keeps them locally and places the complete profile in
                a bookmarkable URL.
              </p>
              <Link href="/equipment">Specify equipment →</Link>
            </>
          )}
        </article>
        <aside className={styles.shortcuts}>
          <div>
            <span>Your workspace</span>
            <strong>
              {shortcuts.length ? "Continue planning" : "Ready when you are"}
            </strong>
          </div>
          {shortcuts.length ? (
            <ul>
              {shortcuts.map((item) => (
                <li key={item!.slug}>
                  <Link href={`/calculators/${item!.slug}`}>
                    <AstroIcon kind={item!.icon} />
                    <span>
                      <strong>{item!.name}</strong>
                      <small>
                        {favourites.includes(item!.slug)
                          ? "Favourite"
                          : "Recent"}
                      </small>
                    </span>
                    <i>→</i>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Favourite calculators and recently opened tools will appear here
              for one-click return.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
