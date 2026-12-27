"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  FrontFocusDiagram,
  frontFocusDescription,
  frontFocusDesign,
  type FrontFocusDesign,
} from "@/features/equipment-workspace/components/front-focus-diagram";
import { CalculatorIcon } from "@/components/design-system/calculator-icon";
import { FavouriteButton } from "@/components/design-system/favourite-button";
import { UiIcon } from "@/components/design-system/ui-icon";
import { useCalculatorLibrary } from "@/features/calculator-discovery/use-calculator-library";
import {
  calculatorBySlug,
  calculatorRegistry,
} from "@/lib/calculator-registry";
import {
  calculateEffectiveFocalLength,
  calculateEffectivePixelSize,
  calculateImageScale,
} from "@/lib/calculations";
import {
  parseSharedTelescopeSelection,
  parseSharedCameraSelection,
  SHARED_TELESCOPE_SELECTION_KEY,
  SHARED_CAMERA_SELECTION_KEY,
} from "@/features/shared-equipment/telescope-selection";
import {
  EQUIPMENT_PERSISTENCE_KEY,
  normaliseEquipmentPageSearchParams,
} from "@/features/equipment-workspace/schemas/equipment-state";
import styles from "./home-instrument-panel.module.css";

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
  const stored = localStorage.getItem(EQUIPMENT_PERSISTENCE_KEY);
  if (!stored) return null;
  const saved = new URLSearchParams(stored);
  const p = normaliseEquipmentPageSearchParams({
    ...Object.fromEntries(saved),
    m: saved.getAll("m"),
  });
  if (p.get("v") !== "1") return null;
  const telescope = parseSharedTelescopeSelection(
    localStorage.getItem(SHARED_TELESCOPE_SELECTION_KEY) ?? "",
  );
  const camera = parseSharedCameraSelection(
    localStorage.getItem(SHARED_CAMERA_SELECTION_KEY) ?? "",
  );
  const focal = Number(p.get("f"));
  const pixel = Number(p.get("px"));
  const modifiers = p.getAll("m");
  const multipliers = modifiers.map((item) => Number(item.split(":").at(-1)));
  const effective = calculateEffectiveFocalLength({
    nativeFocalLengthMm: focal,
    opticalMultipliers: multipliers,
  });
  const pixelScale = calculateImageScale({
    effectiveFocalLengthMm: effective,
    effectivePixelSizeUm: calculateEffectivePixelSize({
      nativePixelSizeUm: pixel,
      binningFactor: Number(p.get("b") ?? 1),
    }),
  });
  return {
    href: `/equipment?${p}`,
    name: p.get("n") || "Saved imaging rig",
    telescope:
      telescope?.slug && telescope.slug === p.get("t")
        ? telescope.label
        : humanise(p.get("t"), "Manual telescope"),
    camera:
      camera?.slug && camera.slug === p.get("c")
        ? camera.label
        : humanise(p.get("c"), "Manual camera"),
    frontFocus: frontFocusDesign(
      p.get("tm") === "preset" ? p.get("t") : null,
      modifiers.map((item) => {
        const [source, slug] = item.split(":");
        return source === "preset" ? (slug ?? null) : null;
      }),
    ),
    modifierFactor: multipliers.length ? effective / focal : null,
    focal: `${effective.toLocaleString("en-GB", { maximumFractionDigits: 1 })} mm`,
    aperture: p.get("a") ? `${p.get("a")} mm` : "—",
    pixelScale: `${pixelScale.toFixed(2)}″/px`,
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

const essentials = [
  "field-of-view",
  "resolution-and-sampling",
  "exposure-snr",
  "guiding-ratio",
  "imaging-window",
  "storage-volume",
];

const views = [
  ["Essentials", "dashboard"],
  ["Favourites", "star"],
  ["Recent", "history"],
] as const;
type View = (typeof views)[number][0];

function UtcClock() {
  const [clock, setClock] = useState<Date>();
  useEffect(() => {
    const tick = () => setClock(new Date());
    queueMicrotask(tick);
    const interval = setInterval(tick, 10000);
    return () => clearInterval(interval);
  }, []);
  if (!clock) return null;
  return (
    <time dateTime={clock.toISOString()}>
      <UiIcon name="clock" size={16} />
      {clock.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })}
      <span>{clock.toISOString().slice(11, 16)} UTC</span>
    </time>
  );
}

function Shortcuts() {
  const { favourites, recent, toggle } = useCalculatorLibrary();
  const [selected, setSelected] = useState<View>();
  const current =
    selected ??
    (favourites.length
      ? "Favourites"
      : recent.length
        ? "Recent"
        : "Essentials");
  const items = {
    Essentials: essentials,
    Favourites: favourites,
    Recent: recent,
  }[current];
  return (
    <section aria-label="Calculator shortcuts">
      <div className={styles.filters}>
        <h2>Calculators</h2>
        <div role="group" aria-label="Show calculators">
          {views.map(([view, icon]) => (
            <button
              key={view}
              type="button"
              aria-pressed={view === current}
              onClick={() => setSelected(view)}
            >
              <UiIcon name={icon} size={17} />
              {view}
            </button>
          ))}
        </div>
        <Link prefetch={false} href="/find">
          View all {calculatorRegistry.length} calculators{" "}
          <UiIcon name="arrow" size={16} />
        </Link>
      </div>
      {items.length ? (
        <ul className={styles.grid} key={current}>
          {items.map((slug) => {
            const item = calculatorBySlug(slug);
            if (!item) return null;
            return (
              <li key={slug} data-group={item.group}>
                <div className={styles.symbol}>
                  <CalculatorIcon slug={item.slug} size={23} />
                </div>
                <FavouriteButton
                  item={item}
                  saved={favourites.includes(slug)}
                  onToggle={() => {
                    setSelected(current);
                    toggle(slug);
                  }}
                />
                <h3>
                  <Link prefetch={false} href={`/calculators/${item.slug}`}>
                    {item.name}
                  </Link>
                </h3>
                <p>{item.question}</p>
                <div className={styles.category}>
                  {item.group}
                  <UiIcon name="arrow" size={17} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className={styles.empty}>
          <UiIcon
            name={current === "Favourites" ? "star" : "history"}
            size={30}
          />
          <h3>
            {current === "Favourites"
              ? "No favourites yet"
              : "No recent calculators"}
          </h3>
          <p>
            {current === "Favourites"
              ? "Select the star on a calculator to keep it here."
              : "Your last six calculators will appear here."}
          </p>
          <Link prefetch={false} href="/find">
            Explore calculators <UiIcon name="arrow" size={16} />
          </Link>
        </div>
      )}
    </section>
  );
}

export function HomeInstrumentPanel() {
  const [rig, setRig] = useState<RigSummary | null>(null);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        setRig(readRig());
      } catch {}
    });
  }, []);

  const equipment = rig ? `${rig.telescope} · ${rig.camera}` : undefined;
  return (
    <div className={styles.panel}>
      <div className={styles.title}>
        <h1>Dashboard</h1>
        <UtcClock />
      </div>
      <section className={styles.banner} aria-labelledby="instrument-title">
        <div>
          <h2 id="instrument-title" title={rig?.name}>
            {rig?.name ?? "Set up your imaging rig"}
          </h2>
          <p title={equipment}>
            {equipment ??
              "Add your equipment once and reuse it across calculators."}
          </p>
          <div className={styles.actions}>
            <Link prefetch={false} href={rig?.href ?? "/equipment"}>
              <UiIcon name={rig ? "equipment" : "plus"} size={18} />
              {rig ? "Edit equipment" : "Set up equipment"}
            </Link>
            <Link prefetch={false} href={rig ? "/calculations" : "/compare"}>
              {rig ? "View report" : "Compare rigs"}{" "}
              <UiIcon name="arrow" size={16} />
            </Link>
          </div>
        </div>
      </section>
      <dl
        className={styles.metrics}
        aria-label={rig ? "Current setup" : "What each setting affects"}
      >
        <div>
          <dt>Effective focal length</dt>
          <dd>{rig?.focal ?? "Framing"}</dd>
        </div>
        <div>
          <dt>Aperture</dt>
          <dd>{rig?.aperture ?? "Light gathering"}</dd>
        </div>
        <div>
          <dt>Pixel scale</dt>
          <dd>{rig?.pixelScale ?? "Sampling"}</dd>
        </div>
        <div>
          <dt>Sky brightness</dt>
          <dd>{rig?.site ?? "Sky noise"}</dd>
        </div>
      </dl>
      <nav className={styles.plan} aria-label="Plan your session">
        <Link href="/compatibility" prefetch={false}>
          <UiIcon name="check" size={18} />
          Check rig
        </Link>
        <Link href="/targets" prefetch={false}>
          <UiIcon name="targets" size={18} />
          Browse targets
        </Link>
        <Link href="/planner" prefetch={false}>
          <UiIcon name="planner" size={18} />
          Plan tonight
        </Link>
        <Link href="/planner#sessions" prefetch={false}>
          <UiIcon name="history" size={18} />
          Saved sessions
        </Link>
      </nav>
      <Shortcuts />
      <section className={styles.train} aria-labelledby="train-title">
        <div>
          <h2 id="train-title">
            {rig ? "Imaging train" : "How your equipment fits together"}
          </h2>
          <p>
            {rig
              ? rig.frontFocus
                ? frontFocusDescription[rig.frontFocus]
                : "This example shows how light travels through a refractor. See My Equipment for your exact setup."
              : "The telescope gathers light. A reducer or Barlow changes the focal length before the light reaches your camera."}
          </p>
          <Link
            href={rig ? "/compare" : "/calculators/modifier-effects"}
            prefetch={false}
          >
            {rig ? "Compare rigs" : "Explore optical modifiers"}
            <UiIcon name="arrow" size={16} />
          </Link>
        </div>
        <RigDiagram rig={rig} />
      </section>
    </div>
  );
}
