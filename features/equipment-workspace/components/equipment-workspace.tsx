"use client";

import Link from "next/link";
import {
  startTransition,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useState,
} from "react";

import { EquipmentConfigurationPanel } from "@/features/field-of-view/components/equipment-configuration-panel";
import {
  equipmentConfigurationReducer,
  resolveCameraSensor,
  resolveModifierMultipliers,
  resolveTelescopeInputs,
  type EquipmentConfigurationState,
} from "@/features/field-of-view/model/equipment-configuration";
import {
  FIELD_OF_VIEW_PERSISTENCE_KEY,
  serializePersistedFieldOfViewState,
} from "@/features/field-of-view/model/persistence";
import type { FieldOfViewShareNotice } from "@/features/field-of-view/schemas/shareable-state";
import type { FieldOfViewCatalogue } from "@/features/field-of-view/services/calculator-catalogue";
import {
  cameraSelectionFromConfiguration,
  imagingTrainFromConfiguration,
  serializeSharedCameraSelection,
  serializeSharedTelescopeSelection,
  serializeSharedImagingTrain,
  SHARED_CAMERA_SELECTION_KEY,
  SHARED_TELESCOPE_SELECTION_KEY,
  SHARED_IMAGING_TRAIN_KEY,
  telescopeSelectionFromConfiguration,
} from "@/features/shared-equipment/telescope-selection";
import { calculateImagingSystem } from "@/lib/calculations";

import {
  EQUIPMENT_PERSISTENCE_KEY,
  equipmentUrl,
  parseEquipmentState,
  serializeEquipmentState,
  type ObservingSiteConditions,
} from "../schemas/equipment-state";
import styles from "./equipment-workspace.module.css";
import { ImagingTrainDiagram } from "./imaging-train-diagram";

const format = (value: number, digits = 2) =>
  value.toLocaleString("en-GB", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

function noticeText(notice: FieldOfViewShareNotice | null): string | null {
  if (!notice) return null;
  if (notice.kind === "unsupported-version")
    return "This bookmark uses an unsupported equipment version, so safe defaults were restored.";
  return `Some saved equipment values were invalid and safely replaced: ${notice.settings.join(", ")}.`;
}

export function EquipmentWorkspace({
  catalogue,
  initialConfiguration,
  shareNotice,
  restorePersistedState,
  initialRigName = "",
  initialSite = { bortleClass: "", skyQualityMagArcsec2: "" },
}: {
  catalogue: FieldOfViewCatalogue;
  initialConfiguration: EquipmentConfigurationState;
  shareNotice: FieldOfViewShareNotice | null;
  restorePersistedState: boolean;
  initialRigName?: string;
  initialSite?: ObservingSiteConditions;
}) {
  const [state, dispatch] = useReducer(
    equipmentConfigurationReducer,
    initialConfiguration,
  );
  const [copyStatus, setCopyStatus] = useState("");
  const [rigName, setRigName] = useState(initialRigName);
  const [site, setSite] = useState(initialSite);
  const [persistedStateLoaded, setPersistedStateLoaded] = useState(false);
  const telescope = resolveTelescopeInputs(state.telescope);
  const camera = resolveCameraSensor(state.camera);
  const modifiers = resolveModifierMultipliers(state.modifiers);
  const result = useMemo(() => {
    if (
      telescope.nativeFocalLengthMm === null ||
      telescope.apertureMm === null ||
      !camera ||
      !modifiers
    )
      return null;
    return calculateImagingSystem({
      nativeFocalLengthMm: telescope.nativeFocalLengthMm,
      apertureMm: telescope.apertureMm,
      opticalMultipliers: modifiers,
      sensor: camera,
      binningFactor: Number(state.binning),
      seeingFwhmArcsec: state.seeingFwhmArcsec,
    });
  }, [camera, modifiers, state.binning, state.seeingFwhmArcsec, telescope]);

  useEffect(() => {
    const stored = restorePersistedState
      ? window.localStorage.getItem(EQUIPMENT_PERSISTENCE_KEY)
      : null;
    const parsedStored = stored
      ? parseEquipmentState(new URLSearchParams(stored), catalogue)
      : null;
    startTransition(() => {
      if (parsedStored) {
        dispatch({ type: "hydrate", state: parsedStored.state });
        setRigName(parsedStored.rigName);
        setSite(parsedStored.site);
      }
      setPersistedStateLoaded(true);
    });
  }, [catalogue, restorePersistedState]);

  useLayoutEffect(() => {
    if (!persistedStateLoaded) return;
    const url = equipmentUrl(window.location.origin, state, rigName, site);
    if (url) window.history.replaceState(null, "", url);
    document.title = rigName
      ? `${rigName} · Equipment · Astrotools`
      : "Your Equipment Workspace · Astrotools";
    const equipment = serializeEquipmentState(state, rigName, site);
    if (equipment)
      window.localStorage.setItem(
        EQUIPMENT_PERSISTENCE_KEY,
        equipment.toString(),
      );
    const persisted = serializePersistedFieldOfViewState(state);
    if (persisted)
      window.localStorage.setItem(FIELD_OF_VIEW_PERSISTENCE_KEY, persisted);
    const selectedTelescope = telescopeSelectionFromConfiguration(
      state.telescope,
    );
    if (selectedTelescope)
      window.localStorage.setItem(
        SHARED_TELESCOPE_SELECTION_KEY,
        serializeSharedTelescopeSelection(selectedTelescope),
      );
    const selectedCamera = cameraSelectionFromConfiguration(state.camera);
    if (selectedCamera)
      window.localStorage.setItem(
        SHARED_CAMERA_SELECTION_KEY,
        serializeSharedCameraSelection(selectedCamera),
      );
    const imagingTrain = imagingTrainFromConfiguration(state, rigName, site);
    if (imagingTrain)
      window.localStorage.setItem(
        SHARED_IMAGING_TRAIN_KEY,
        serializeSharedImagingTrain(imagingTrain),
      );
  }, [persistedStateLoaded, rigName, site, state]);

  async function copyBookmark() {
    const url = equipmentUrl(window.location.origin, state, rigName, site);
    if (!url) {
      setCopyStatus("Complete the labelled equipment fields before copying.");
      return;
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopyStatus("Equipment URL copied. Bookmark it to reopen this setup.");
    } catch {
      setCopyStatus(
        `Copy unavailable. Bookmark this address: ${url.toString()}`,
      );
    }
  }

  const sharedNotice = noticeText(shareNotice);
  return (
    <main id="main-content" className={styles.page} tabIndex={-1}>
      <header className={styles.intro}>
        <div className={styles.heading}>
          <div>
            <h1>My Equipment</h1>
            <p>Set up your imaging rig once and reuse it across calculators.</p>
          </div>
          <button
            className={styles.copyButton}
            disabled={!persistedStateLoaded}
            onClick={copyBookmark}
            type="button"
          >
            Copy equipment URL
          </button>
        </div>
        <p className={styles.copyStatus} aria-live="polite">
          {copyStatus}
        </p>
        <div className={styles.profile}>
          <label>
            <span>Rig name</span>
            <input
              disabled={!persistedStateLoaded}
              maxLength={80}
              onChange={(event) => setRigName(event.target.value)}
              placeholder="e.g. Garden wide-field rig"
              type="text"
              value={rigName}
            />
            <small>
              The name is included in the shared URL and bookmark title.
            </small>
          </label>
          <fieldset
            className={styles.siteFields}
            disabled={!persistedStateLoaded}
          >
            <legend>Observing site (optional)</legend>
            <label>
              <span>Bortle class</span>
              <select
                value={site.bortleClass}
                onChange={(event) =>
                  setSite((current) => ({
                    ...current,
                    bortleClass: event.target.value,
                  }))
                }
              >
                <option value="">Not specified</option>
                {Array.from({ length: 9 }, (_, index) => index + 1).map(
                  (bortle) => (
                    <option value={bortle} key={bortle}>
                      Bortle {bortle}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label>
              <span>Sky quality (SQM)</span>
              <span className={styles.inputWithUnit}>
                <input
                  inputMode="decimal"
                  min="10"
                  max="25"
                  step="0.01"
                  type="number"
                  value={site.skyQualityMagArcsec2}
                  onChange={(event) =>
                    setSite((current) => ({
                      ...current,
                      skyQualityMagArcsec2: event.target.value,
                    }))
                  }
                />
                <span>mag/arcsec²</span>
              </span>
            </label>
            <small>
              Site measurements are optional. Enter either or both if known.
            </small>
          </fieldset>
        </div>
        {sharedNotice ? (
          <p className={styles.notice} role="note">
            {sharedNotice}
          </p>
        ) : null}
      </header>

      <div className={styles.workspace}>
        <fieldset
          className={styles.configuration}
          disabled={!persistedStateLoaded}
          aria-label="Equipment configuration"
        >
          <EquipmentConfigurationPanel
            catalogue={catalogue}
            dispatch={dispatch}
            scope="equipment"
            state={state}
          />
        </fieldset>
        <aside
          className={styles.trainSummary}
          aria-labelledby="train-summary-title"
        >
          <h2 id="train-summary-title">Setup check</h2>
          {result ? (
            <dl>
              <div>
                <dt>Effective focal length</dt>
                <dd>{format(result.effectiveFocalLengthMm, 0)} mm</dd>
              </div>
              <div>
                <dt>Effective focal ratio</dt>
                <dd>f/{format(result.effectiveFocalRatio, 1)}</dd>
              </div>
              <div>
                <dt>Sensor</dt>
                <dd>
                  {format(result.sensorDimensionsMm.widthMm)} ×{" "}
                  {format(result.sensorDimensionsMm.heightMm)} mm
                </dd>
              </div>
              <div>
                <dt>Image scale</dt>
                <dd>{format(result.imageScaleArcsecPerPixel, 3)}″ / px</dd>
              </div>
            </dl>
          ) : (
            <p>Complete the equipment fields to verify the effective train.</p>
          )}
          <ImagingTrainDiagram state={state} />
          {persistedStateLoaded && (
            <Link className={styles.calculationsLink} href="/calculations">
              View all calculations →
            </Link>
          )}
        </aside>
      </div>
    </main>
  );
}
