"use client";

import {
  startTransition,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from "react";

import { findTarget } from "@/features/targets/catalogue";
import { withLocalTargets } from "@/features/targets/framing-targets";
import { currentOptics } from "@/components/diagrams/selected-optics";
import { ResultCard, ResultGrid } from "@/components/design-system";
import { calculateImagingSystem } from "@/lib/calculations";
import type { ImagingSystemResult } from "@/lib/calculations";
import {
  createEquipmentConfiguration,
  equipmentConfigurationReducer,
  resolveCameraSensor,
  resolveModifierMultipliers,
  resolveTelescopeInputs,
} from "../model/equipment-configuration";
import {
  formatArcminutes,
  formatDecimal,
  formatDegrees,
  presentPhysicalLength,
  SAMPLING_ASSESSMENT_LABELS,
} from "../model/calculation-presentation";
import {
  calculateTargetFramingGeometry,
  positionAngleToDisplayRotationDegrees,
  type TargetFramingGeometry,
} from "../model/target-framing";
import type { FieldOfViewCatalogue } from "../services/calculator-catalogue";
import type { EquipmentConfigurationState } from "../model/equipment-configuration";
import {
  parseFieldOfViewShareState,
  type FieldOfViewShareNotice,
} from "../schemas/shareable-state";
import {
  cameraSelectionFromConfiguration,
  imagingTrainFromConfiguration,
  parseSharedImagingTrain,
  serializeSharedCameraSelection,
  serializeSharedTelescopeSelection,
  serializeSharedImagingTrain,
  SHARED_CAMERA_SELECTION_KEY,
  SHARED_TELESCOPE_SELECTION_KEY,
  SHARED_IMAGING_TRAIN_KEY,
  telescopeSelectionFromConfiguration,
} from "@/features/shared-equipment/telescope-selection";
import {
  FIELD_OF_VIEW_PERSISTENCE_KEY,
  parsePersistedFieldOfViewState,
  serializePersistedFieldOfViewState,
} from "../model/persistence";

import {
  AccessibleAngularPair,
  AccessibleArcminutePair,
  CalculationEquations,
} from "./calculation-equations";
import { EquipmentConfigurationPanel } from "./equipment-configuration-panel";
import layout from "@/components/design-system/calculator-workspace.module.css";
import shell from "./field-of-view-shell.module.css";
import styles from "./field-of-view-lab.module.css";
import { FieldOfViewShell } from "./field-of-view-shell";
import { ShareConfiguration } from "./share-configuration";
import { TargetFramingSimulator } from "./target-framing-simulator";

export function FieldOfViewLab({
  catalogue,
  initialConfiguration,
  shareNotice,
  restorePersistedState = false,
}: {
  catalogue: FieldOfViewCatalogue;
  initialConfiguration?: EquipmentConfigurationState | undefined;
  shareNotice?: FieldOfViewShareNotice | null | undefined;
  restorePersistedState?: boolean;
}) {
  const [offlineNotice, setOfflineNotice] =
    useState<FieldOfViewShareNotice | null>(null);
  const [persistedStateLoaded, setPersistedStateLoaded] = useState(false);
  const [state, dispatch] = useReducer(
    equipmentConfigurationReducer,
    initialConfiguration ?? createEquipmentConfiguration(catalogue),
  );
  useEffect(() => {
    // Offline navigation can return the cached bare page for a share URL.
    // Apply exactly the same v1 validation as server rendering before restoring a rig.
    const shared =
      restorePersistedState && window.location.search
        ? parseFieldOfViewShareState(
            new URLSearchParams(window.location.search),
            catalogue,
          )
        : null;
    const stored =
      restorePersistedState && !shared
        ? window.localStorage.getItem(FIELD_OF_VIEW_PERSISTENCE_KEY)
        : null;
    const restored = stored
      ? parsePersistedFieldOfViewState(stored, catalogue)
      : null;
    const target =
      restorePersistedState && !shared
        ? findTarget(
            new URLSearchParams(window.location.hash.slice(1)).get("target"),
          )
        : null;
    startTransition(() => {
      setOfflineNotice(shared?.notice ?? null);
      if (shared) dispatch({ type: "hydrate", state: shared.state });
      else if (restored) {
        dispatch({ type: "hydrate", state: restored });
      }
      if (target) dispatch({ type: "target", slug: target.id });
      setPersistedStateLoaded(true);
    });
  }, [catalogue, restorePersistedState]);
  useEffect(() => {
    if (!persistedStateLoaded) return;
    const serialized = serializePersistedFieldOfViewState(state);
    if (serialized) {
      window.localStorage.setItem(FIELD_OF_VIEW_PERSISTENCE_KEY, serialized);
    }
  }, [persistedStateLoaded, state]);
  useEffect(() => {
    if (!persistedStateLoaded) return;
    const selection = telescopeSelectionFromConfiguration(state.telescope);
    if (selection) {
      window.localStorage.setItem(
        SHARED_TELESCOPE_SELECTION_KEY,
        serializeSharedTelescopeSelection(selection),
      );
    }
  }, [persistedStateLoaded, state.telescope]);
  useEffect(() => {
    if (!persistedStateLoaded) return;
    const selection = cameraSelectionFromConfiguration(state.camera);
    if (selection)
      window.localStorage.setItem(
        SHARED_CAMERA_SELECTION_KEY,
        serializeSharedCameraSelection(selection),
      );
  }, [persistedStateLoaded, state.camera]);
  useEffect(() => {
    if (!persistedStateLoaded) return;
    const train = imagingTrainFromConfiguration(state);
    if (!train) return;
    // A different target, angle or seeing is still the same named rig.
    const previous = parseSharedImagingTrain(
      window.localStorage.getItem(SHARED_IMAGING_TRAIN_KEY) ?? "",
    );
    if (
      previous &&
      previous.cameraLabel === train.cameraLabel &&
      previous.telescopeLabel === train.telescopeLabel &&
      (
        [
          "nativeFocalLengthMm",
          "effectiveFocalLengthMm",
          "apertureMm",
          "pixelSizeUm",
          "sensorWidthMm",
          "sensorHeightMm",
          "binningFactor",
          "resolutionWidthPx",
          "resolutionHeightPx",
        ] as const
      ).every(
        (key) =>
          previous[key] === train[key] ||
          Number(previous[key]) === Number(train[key]),
      )
    )
      return;
    window.localStorage.setItem(
      SHARED_IMAGING_TRAIN_KEY,
      serializeSharedImagingTrain(train),
    );
  }, [persistedStateLoaded, state]);
  const telescopeInputs = resolveTelescopeInputs(state.telescope);
  const cameraSensor = resolveCameraSensor(state.camera);
  const opticalMultipliers = resolveModifierMultipliers(state.modifiers);
  const localCatalogue = useMemo(
    () => ({
      ...catalogue,
      targets: withLocalTargets(catalogue.targets, state.targetSlug),
    }),
    [catalogue, state.targetSlug],
  );
  const selectedTarget = localCatalogue.targets.find(
    ({ slug }) => slug === state.targetSlug,
  );
  const result = useMemo<ImagingSystemResult | null>(() => {
    if (
      telescopeInputs.nativeFocalLengthMm === null ||
      telescopeInputs.apertureMm === null ||
      !cameraSensor ||
      !opticalMultipliers
    ) {
      return null;
    }

    return calculateImagingSystem({
      nativeFocalLengthMm: telescopeInputs.nativeFocalLengthMm,
      apertureMm: telescopeInputs.apertureMm,
      opticalMultipliers,
      sensor: cameraSensor,
      binningFactor: Number(state.binning),
      seeingFwhmArcsec: state.seeingFwhmArcsec,
    });
  }, [
    cameraSensor,
    opticalMultipliers,
    state.binning,
    state.seeingFwhmArcsec,
    telescopeInputs.apertureMm,
    telescopeInputs.nativeFocalLengthMm,
  ]);
  const framingGeometry = useMemo<TargetFramingGeometry | null>(() => {
    if (!result || !selectedTarget) {
      return null;
    }

    try {
      return calculateTargetFramingGeometry({
        fieldOfViewDeg: result.fieldOfViewDeg,
        targetAngularWidthDeg: Number(selectedTarget.angularWidthDeg),
        targetAngularHeightDeg: Number(selectedTarget.angularHeightDeg),
        targetRotationDeg: positionAngleToDisplayRotationDegrees(
          Number(selectedTarget.defaultRotationDeg),
        ),
        frameRotationDeg: state.framing.frameRotationDeg,
        sensorOrientation: state.framing.sensorOrientation,
        displayZoom: state.framing.displayZoom,
      });
    } catch {
      return null;
    }
  }, [result, selectedTarget, state.framing]);
  const selectedTargetLabel = selectedTarget
    ? selectedTarget.catalogueName === selectedTarget.commonName
      ? selectedTarget.commonName
      : selectedTarget.commonName + " (" + selectedTarget.catalogueName + ")"
    : null;

  const controls = (
    <EquipmentConfigurationPanel
      catalogue={localCatalogue}
      dispatch={dispatch}
      state={state}
    />
  );

  const correction =
    telescopeInputs.apertureMm === null
      ? { href: "#aperture", label: "Aperture" }
      : telescopeInputs.nativeFocalLengthMm === null
        ? state.telescope.focalLengthMode === "direct"
          ? { href: "#focal-length", label: "Native focal length" }
          : { href: "#focal-ratio", label: "Native focal ratio" }
        : !opticalMultipliers
          ? { href: "#modifiers-title", label: "Optical modifiers" }
          : { href: "#camera-title", label: "Camera" };

  const summary = (
    <section
      id="calculator-results"
      tabIndex={-1}
      className={layout.panel}
      aria-labelledby="current-field-title"
    >
      <div className={layout.panelHeader}>
        <p className="eyebrow">Results</p>
        <h2 id="current-field-title">Current field</h2>
      </div>
      <div
        aria-atomic="true"
        aria-live="polite"
        data-testid="primary-result"
        role="status"
        className={result ? styles.summary : layout.invalid}
        aria-labelledby="current-field-title"
      >
        {result ? (
          <p className={styles.summaryValue}>
            <AccessibleAngularPair
              horizontalDeg={result.fieldOfViewDeg.horizontalDeg}
              verticalDeg={result.fieldOfViewDeg.verticalDeg}
            />
            <span className={styles.summarySecondary}>
              <AccessibleArcminutePair
                horizontalDeg={result.fieldOfViewDeg.horizontalDeg}
                verticalDeg={result.fieldOfViewDeg.verticalDeg}
              />
            </span>
          </p>
        ) : (
          <div>
            Complete the labelled setup to restore results.
            <br />
            <a href={correction.href}>Check {correction.label}</a>
          </div>
        )}
        {selectedTargetLabel && framingGeometry ? (
          <span className={styles.targetFit} data-testid="framing-live-status">
            <strong>{selectedTargetLabel}</strong>{" "}
            {framingGeometry.centeredTargetFit.fits
              ? "fits within the centred sensor frame"
              : "extends beyond the centred sensor frame"}
            .
          </span>
        ) : null}
      </div>
      {result ? (
        <dl className={styles.summaryMetrics}>
          <ResultCard
            label="Diagonal field"
            secondary={
              <>
                <span aria-hidden="true">
                  {formatArcminutes(result.fieldOfViewDeg.diagonalDeg)}
                </span>
                <span className={styles.visuallyHidden}>
                  {formatDecimal(result.fieldOfViewDeg.diagonalDeg * 60, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{" "}
                  arcminutes
                </span>
              </>
            }
            value={
              <>
                <span aria-hidden="true">
                  {formatDegrees(result.fieldOfViewDeg.diagonalDeg)}
                </span>
                <span className={styles.visuallyHidden}>
                  {formatDecimal(result.fieldOfViewDeg.diagonalDeg, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  degrees
                </span>
              </>
            }
          />
          <ResultCard
            label="Image scale"
            secondary={
              <>
                <span aria-hidden="true">
                  Equivalent output pitch{" "}
                  {formatDecimal(result.effectivePixelSizeUm, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  µm
                </span>
                <span className={styles.visuallyHidden}>
                  Equivalent output pitch{" "}
                  {formatDecimal(result.effectivePixelSizeUm, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  micrometres
                </span>
              </>
            }
            value={
              <>
                <span aria-hidden="true">
                  {formatDecimal(result.imageScaleArcsecPerPixel, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  ″ / output px
                </span>
                <span className={styles.visuallyHidden}>
                  {formatDecimal(result.imageScaleArcsecPerPixel, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  arcseconds per output pixel
                </span>
              </>
            }
          />
        </dl>
      ) : null}
      <nav className={shell.links} aria-label="Field of View results">
        <a href="#framing-title">Simulator</a>
        <a href="#results-title">Imaging results</a>
        {result && <a href="#equations-title">Equations</a>}
      </nav>
      <ShareConfiguration state={state} />
    </section>
  );

  const visualisation = (
    <TargetFramingSimulator
      dispatch={dispatch}
      framing={state.framing}
      geometry={framingGeometry}
      result={result}
      target={selectedTarget}
    />
  );

  const results = (
    <section
      aria-labelledby="results-title"
      className={styles.resultsPanel}
      data-testid="imaging-results"
    >
      <div className={styles.sectionHeader}>
        <h2 id="results-title" tabIndex={-1}>
          Imaging results
        </h2>
        <p>Values are rounded for display only.</p>
      </div>
      {result ? (
        <ResultGrid>
          <ResultCard
            label="Sensor size"
            secondary={`${
              presentPhysicalLength(
                result.sensorDimensionsMm.diagonalMm,
                state.physicalDisplayUnit,
              ).text
            } diagonal`}
            value={`${
              presentPhysicalLength(
                result.sensorDimensionsMm.widthMm,
                state.physicalDisplayUnit,
              ).numberText
            } × ${
              presentPhysicalLength(
                result.sensorDimensionsMm.heightMm,
                state.physicalDisplayUnit,
              ).text
            }`}
          />
          <ResultCard
            label="Effective optics"
            secondary={`${
              presentPhysicalLength(
                result.effectiveFocalLengthMm,
                state.physicalDisplayUnit,
              ).text
            } focal length`}
            value={`f/${formatDecimal(result.effectiveFocalRatio, {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            })}`}
          />
          <ResultCard
            interpretation="Tracking, focus, optics, processing, and target type also affect the useful sampling."
            label="Sampling"
            secondary={
              <>
                <span aria-hidden="true">
                  {formatDecimal(state.seeingFwhmArcsec, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}
                  ″ stated seeing
                </span>
                <span className={styles.visuallyHidden}>
                  {formatDecimal(state.seeingFwhmArcsec, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{" "}
                  arcseconds stated seeing
                </span>
              </>
            }
            statusText={SAMPLING_ASSESSMENT_LABELS[result.samplingAssessment]}
            value={
              <>
                <span aria-hidden="true">
                  {formatDecimal(result.pixelsPerSeeingFwhm, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  output px / FWHM
                </span>
                <span className={styles.visuallyHidden}>
                  {formatDecimal(result.pixelsPerSeeingFwhm, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  output pixels per full width at half maximum
                </span>
              </>
            }
          />
        </ResultGrid>
      ) : (
        <p className={styles.unavailable}>
          Results are unavailable while a required value or optical multiplier
          is invalid. Correct the labelled field to continue.
        </p>
      )}
    </section>
  );

  const equations =
    result &&
    cameraSensor &&
    telescopeInputs.nativeFocalLengthMm !== null &&
    telescopeInputs.apertureMm !== null &&
    telescopeInputs.focalRatio !== null &&
    opticalMultipliers ? (
      <CalculationEquations
        apertureMm={telescopeInputs.apertureMm}
        binningFactor={Number(state.binning)}
        dispatch={dispatch}
        focalLengthMode={state.telescope.focalLengthMode}
        nativeFocalLengthMm={telescopeInputs.nativeFocalLengthMm}
        nativeFocalRatio={telescopeInputs.focalRatio}
        opticalMultipliers={opticalMultipliers}
        physicalDisplayUnit={state.physicalDisplayUnit}
        result={result}
        seeingFwhmArcsec={state.seeingFwhmArcsec}
        sensor={cameraSensor}
      />
    ) : null;

  return (
    <FieldOfViewShell
      ready={persistedStateLoaded}
      optics={currentOptics(state, result)}
      controls={controls}
      equations={equations}
      notice={offlineNotice ?? shareNotice}
      results={results}
      summary={summary}
      visualisation={visualisation}
    />
  );
}
