"use client";

import { EquipmentPages } from "@/features/equipment-workspace/components/equipment-pages";
import Link from "next/link";
import { startTransition, useEffect, useState } from "react";
import {
  parseBackfocusSpacing,
  BACKFOCUS_SPACING_PERSISTENCE_KEY,
} from "@/features/backfocus-spacing/model/persistence";
import {
  parseResolutionAndSamplingState,
  RESOLUTION_AND_SAMPLING_PERSISTENCE_KEY,
} from "@/features/resolution-and-sampling/model/persistence";
import type { SharedImagingTrain } from "@/features/shared-equipment/telescope-selection";
import {
  assessSampling,
  calculateBackfocusSpacing,
  calculateImageScale,
  calculatePixelsPerSeeingFwhm,
} from "@/lib/calculations";
import {
  currentTrain,
  stored,
  tools,
  restore,
  evaluate,
  fmt,
  type FieldTool,
} from "./model";
import styles from "./tools.module.css";

interface Check {
  slug: string;
  title: string;
  text: string;
  detail: string;
  state: "Check" | "Within estimate" | "Needs inputs" | "Review measurements";
}

function sampling(train: SharedImagingTrain | null): Check {
  const info = { title: "Image sampling", slug: "resolution-and-sampling" };
  const saved = parseResolutionAndSamplingState(
    stored(RESOLUTION_AND_SAMPLING_PERSISTENCE_KEY) ?? "",
  );
  const seeing = Number(saved?.seeingFwhmArcsec ?? 2);
  if (train) {
    try {
      const scale = calculateImageScale({
        effectiveFocalLengthMm: Number(train.effectiveFocalLengthMm),
        effectivePixelSizeUm:
          Number(train.pixelSizeUm) * Number(train.binningFactor),
      });
      const pixels = calculatePixelsPerSeeingFwhm({
        imageScaleArcsecPerPixel: scale,
        seeingFwhmArcsec: seeing,
      });
      const judgement = assessSampling(pixels);
      const message = {
        "likely-undersampled":
          "Likely undersampled. Try smaller pixels or less binning.",
        "likely-oversampled":
          "Likely oversampled. Consider binning or a reducer.",
        "broadly-appropriate":
          "Within the guideline of 2–4 pixels per seeing disc.",
      };
      return {
        ...info,
        text: message[judgement],
        detail:
          fmt(pixels) +
          " px per FWHM at " +
          fmt(seeing) +
          "″ " +
          (saved ? "seeing from Resolution & Sampling." : "assumed seeing."),
        state:
          judgement === "broadly-appropriate" ? "Within estimate" : "Check",
      };
    } catch {
      /* Ignore unusable restored numbers. */
    }
  }
  return {
    ...info,
    text: "Select a telescope, camera and binning in My Equipment.",
    detail: "Sampling depends on the effective pixel pitch and focal length.",
    state: "Needs inputs",
  };
}

function spacing(): Check {
  const info = { title: "Back-focus spacing", slug: "backfocus-spacing" };
  const last = parseBackfocusSpacing(
    stored(BACKFOCUS_SPACING_PERSISTENCE_KEY) ?? "",
  );
  if (
    last &&
    Object.values(last).every(
      (value) => value.trim() && Number(value) <= 1000,
    ) &&
    Number(last.nominalBackfocusMm) > 0 &&
    Number(last.filterRefractiveIndex) <= 3
  ) {
    const result = calculateBackfocusSpacing({
      nominalBackfocusMm: Number(last.nominalBackfocusMm),
      cameraDepthMm: Number(last.cameraDepthMm),
      filterWheelDepthMm: Number(last.filterWheelDepthMm),
      guiderDepthMm: Number(last.guiderDepthMm),
      otherAdaptersMm: Number(last.otherAdaptersMm),
      installedSpacerMm: Number(last.installedSpacerMm),
      filterThicknessMm: Number(last.filterThicknessMm),
      filterRefractiveIndex: Number(last.filterRefractiveIndex),
    });
    return {
      ...info,
      text:
        result.status === "within-tolerance"
          ? "Within ±0.10 mm of the estimated target."
          : (result.status === "short" ? "Short by " : "Long by ") +
            fmt(Math.abs(result.spacingErrorMm)) +
            " mm.",
      detail:
        "Last calculator inputs, which may be examples or from another rig. Verify the specified spacing for this train.",
      state: "Review measurements",
    };
  }
  return {
    ...info,
    text: "Enter shoulder-to-sensor distances to check the spacing.",
    detail: "The equipment catalogue has no mechanical stack measurements.",
    state: "Needs inputs",
  };
}

function budget(kind: FieldTool, train: SharedImagingTrain | null): Check {
  const info = { title: tools[kind].name, slug: kind };
  const saved = restore(kind, train);
  const result = saved ? evaluate(kind, saved) : null;
  if (result)
    return {
      ...info,
      text: result.message,
      detail: result.rows
        .slice(0, 2)
        .map((row) => row.label + " " + row.value + " " + row.unit)
        .join(" · "),
      state: result.warning ? "Check" : "Within estimate",
    };
  const missing = {
    "filter-compatibility":
      "Add the filter’s clear aperture and its distance to the sensor.",
    "mount-payload": "Enter the imaging rating and actual mounted mass.",
    "power-budget":
      "Enter battery capacity, average device loads and session length.",
  };
  return {
    ...info,
    text: missing[kind],
    detail: train
      ? "Save measurements for this rig to include this check."
      : "Save manual measurements or configure My Equipment.",
    state: "Needs inputs",
  };
}

export function compatibilityReview() {
  const train = currentTrain();
  return {
    train,
    checks: [
      sampling(train),
      spacing(),
      budget("filter-compatibility", train),
      budget("mount-payload", train),
      budget("power-budget", train),
    ],
  };
}

export function Compatibility() {
  const [review, setReview] = useState<ReturnType<
    typeof compatibilityReview
  > | null>(null);
  useEffect(() => {
    const refresh = () => {
      const next = compatibilityReview();
      startTransition(() => setReview(next));
    };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  const train = review?.train;
  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <EquipmentPages current="/compatibility" />
      <h1>Equipment compatibility</h1>
      <p className="lede">
        Check sampling, mechanical fit and field capacity before setting up.
        Results are planning estimates based on measurements in this browser.
      </p>
      {review ? (
        <>
          <div className={styles.context}>
            <span>
              {train ? (
                <>
                  <strong>{train.rigName || train.telescopeLabel}</strong> ·{" "}
                  {train.cameraLabel} ·{" "}
                  {fmt(Number(train.effectiveFocalLengthMm))} mm
                </>
              ) : (
                "No active rig. Choose equipment to check optical sampling."
              )}
            </span>
            <Link className={styles.link} href="/equipment" prefetch={false}>
              {train ? "Review equipment" : "Set up equipment"} →
            </Link>
          </div>
          <ul className={styles.checks}>
            {review.checks.map((check) => (
              <li className={styles.check} key={check.slug}>
                <div>
                  <h2>{check.title}</h2>
                  <strong
                    className={
                      check.state === "Check"
                        ? styles.warning
                        : check.state === "Within estimate"
                          ? styles.success
                          : styles.neutral
                    }
                  >
                    {check.state}
                  </strong>
                </div>
                <div>
                  <p>{check.text}</p>
                  <p className={styles.caption}>{check.detail}</p>
                </div>
                <Link
                  className={styles.link}
                  href={
                    check.slug === "resolution-and-sampling" &&
                    check.state === "Needs inputs"
                      ? "/equipment"
                      : "/calculators/" + check.slug
                  }
                  aria-label={
                    (check.state === "Needs inputs"
                      ? "Add inputs for "
                      : "Review inputs for ") + check.title
                  }
                  prefetch={false}
                >
                  {check.state === "Needs inputs"
                    ? "Add inputs"
                    : "Review inputs"}{" "}
                  →
                </Link>
              </li>
            ))}
          </ul>
          {train && (
            <div className={styles.actions}>
              <Link
                prefetch={false}
                className={styles.link}
                href="/calculations"
              >
                View calculation report →
              </Link>
              <Link prefetch={false} className={styles.link} href="/targets">
                Choose a target →
              </Link>
              <Link prefetch={false} className={styles.link} href="/planner">
                Plan tonight →
              </Link>
            </div>
          )}
        </>
      ) : (
        <p role="status">Reading local measurements…</p>
      )}
    </main>
  );
}
