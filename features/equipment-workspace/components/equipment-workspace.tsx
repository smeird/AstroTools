"use client";

import { EquipmentPages } from "./equipment-pages";
import Link from "next/link";
import { publishEquipment } from "../publish-equipment";
import {
  changeRigs,
  namedRig,
  readRigs,
  rigName as savedName,
  rigError,
  type SavedRig,
} from "../rig-library";
import { imagingTrainFromConfiguration } from "@/features/shared-equipment/telescope-selection";
import library from "./rig-library.module.css";
import {
  startTransition,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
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
import type { FieldOfViewShareNotice } from "@/features/field-of-view/schemas/shareable-state";
import type { FieldOfViewCatalogue } from "@/features/field-of-view/services/calculator-catalogue";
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
  const nameInput = useRef<HTMLInputElement>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [replacement, setReplacement] = useState<SavedRig>();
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
    let stored = null;
    try {
      if (restorePersistedState)
        stored = window.location.search.startsWith("?v=1&")
          ? window.location.search
          : localStorage.getItem(EQUIPMENT_PERSISTENCE_KEY);
    } catch {}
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
    try {
      publishEquipment(state, rigName, site);
    } catch {
      /* The bookmark address still works without storage. */
    }
  }, [persistedStateLoaded, rigName, site, state]);

  function saveRig() {
    if (!rigName.trim()) {
      nameInput.current?.focus();
      setCopyStatus("Enter a name to save this setup in My Rigs.");
      return;
    }
    const equipment = serializeEquipmentState(state, rigName, site);
    const train = imagingTrainFromConfiguration(state, rigName, site);
    if (!equipment || !train) {
      setCopyStatus("Complete the equipment fields before saving.");
      return;
    }
    try {
      const item = namedRig(
        {
          query: equipment.toString(),
          telescope: train.telescopeLabel,
          camera: train.cameraLabel,
        },
        rigName,
      );
      const same = readRigs().find(
        (rig) => savedName(rig).toLowerCase() === savedName(item).toLowerCase(),
      );
      if (
        same &&
        same.query !== item.query &&
        replacement?.query !== same.query
      ) {
        setReplacement(same);
        setCopyStatus(
          "This name is in use. Replace the saved setup or choose a different rig name.",
        );
        return;
      }
      changeRigs(same ?? null, item);
      setReplacement(undefined);
      setCopyStatus(
        "Saved " + savedName(item) + " to My Rigs in this browser.",
      );
    } catch (err) {
      setCopyStatus(rigError(err));
    }
  }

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
      <EquipmentPages current="/equipment" />
      <header className={styles.intro}>
        <div className={styles.heading}>
          <div>
            <h1>My Equipment</h1>
            <p>
              Changes apply across calculators. Save a named copy in My Rigs.
            </p>
          </div>
          <div className={library.actions}>
            <button
              className={library.primary}
              disabled={!persistedStateLoaded}
              type="button"
              onClick={saveRig}
            >
              {replacement ? "Replace saved rig" : "Save rig"}
            </button>
            {replacement && (
              <button
                type="button"
                onClick={() => {
                  setReplacement(undefined);
                  setCopyStatus("");
                }}
              >
                Cancel
              </button>
            )}
            <button
              className={styles.copyButton}
              disabled={!persistedStateLoaded}
              onClick={copyBookmark}
              type="button"
            >
              Copy equipment URL
            </button>
          </div>
        </div>
        <p className={styles.copyStatus} aria-live="polite">
          {copyStatus}
        </p>
        <div className={styles.jumps}>
          <a href="#equipment-inputs">Jump to inputs ↓</a>
          <a href="#setup-check">Setup check ↓</a>
        </div>
        <div className={styles.profile}>
          <label>
            <span>Rig name</span>
            <input
              disabled={!persistedStateLoaded}
              ref={nameInput}
              maxLength={80}
              onChange={(event) => {
                setRigName(event.target.value);
                setReplacement(undefined);
                setCopyStatus("");
              }}
              placeholder="e.g. Garden wide-field rig"
              type="text"
              value={rigName}
            />
            <small>
              The name appears in the equipment link and bookmark title.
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
                <option value="">Not set</option>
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
              Optional sky readings.{" "}
              <Link href="/planner#sites" prefetch={false}>
                Manage observing sites →
              </Link>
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
        {/* The jump target stays focusable while saved values load. */}
        <div
          role="group"
          id="equipment-inputs"
          tabIndex={-1}
          className={styles.configuration}
          aria-label="Equipment configuration"
        >
          <fieldset
            className={styles.configuration}
            disabled={!persistedStateLoaded}
          >
            <EquipmentConfigurationPanel
              catalogue={catalogue}
              dispatch={dispatch}
              scope="equipment"
              state={state}
            />
          </fieldset>
        </div>
        <aside
          id="setup-check"
          tabIndex={-1}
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
          {persistedStateLoaded && result && (
            <div className={styles.next}>
              <Link href="/compatibility" prefetch={false}>
                Check compatibility →
              </Link>
              <Link href="/targets" prefetch={false}>
                Choose a target →
              </Link>
              <Link href="/calculations" prefetch={false}>
                View all calculations →
              </Link>
            </div>
          )}
          <ImagingTrainDiagram state={state} />
        </aside>
      </div>
      <div className={styles.jumps}>
        <a href="#equipment-inputs">Back to inputs ↑</a>
        <a href="#main-content">Back to top ↑</a>
      </div>
    </main>
  );
}
