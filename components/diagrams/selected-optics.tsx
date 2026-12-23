"use client";
import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  configurationFamily,
  classifyOpticalDesign,
  type OpticalDesignFamily,
} from "@/features/equipment-workspace/components/imaging-train-diagram";
import { frontFocusDesign } from "@/features/equipment-workspace/components/front-focus-diagram";
import { FIELD_OF_VIEW_PERSISTENCE_KEY } from "@/features/field-of-view/model/persistence";
import {
  resolveTelescopeInputs,
  type EquipmentConfigurationState,
} from "@/features/field-of-view/model/equipment-configuration";
import { readDiagramSettings } from "@/features/field-of-view/schemas/shareable-state";
import type { ImagingSystemResult } from "@/lib/calculations";

type Telescope = { slug: string; model: string; opticalDesign: string };
const Catalogue = createContext<readonly Telescope[]>([]);

export function DiagramCatalogue({
  telescopes,
  children,
}: {
  telescopes: readonly Telescope[];
  children: ReactNode;
}) {
  return <Catalogue.Provider value={telescopes}>{children}</Catalogue.Provider>;
}

export interface SelectedOptics {
  family: OpticalDesignFamily;
  model: string;
  aperture: number | null;
  multipliers: readonly string[];
  field?:
    | Pick<
        ImagingSystemResult,
        "fieldOfViewDeg" | "sensorDimensionsMm" | "effectiveFocalLengthMm"
      >
    | undefined;
}

// On Field of View the live reducer state (including an opened link) wins,
// even during an incomplete edit that cannot yet be saved.
export function currentOptics(
  state: EquipmentConfigurationState,
  result: ImagingSystemResult | null,
): SelectedOptics {
  const preset =
    state.telescope.mode === "preset" ? state.telescope.lastPreset : null;
  return {
    family: configurationFamily(state),
    model: preset?.label ?? "Manual telescope",
    aperture: resolveTelescopeInputs(state.telescope).apertureMm,
    multipliers: state.modifiers.map((m) => m.multiplier),
    field: result ?? undefined,
  };
}

export function savedOptics(
  stored: string | null,
  catalogue: readonly Telescope[],
): SelectedOptics | null {
  if (!stored) return null;
  const settings = readDiagramSettings(stored);
  if (!settings) return null;
  const telescope = catalogue.find((t) => t.slug === settings.slug);
  if (!telescope) return null;
  return {
    family:
      frontFocusDesign(telescope.slug, settings.modifierSlugs) ??
      classifyOpticalDesign(telescope.opticalDesign),
    model: telescope.model,
    aperture: settings.aperture,
    multipliers: settings.multipliers,
  };
}

function subscribe(update: () => void) {
  const refresh = (event: StorageEvent) => {
    if (event.key === FIELD_OF_VIEW_PERSISTENCE_KEY || event.key === null)
      update();
  };
  window.addEventListener("storage", refresh);
  return () => window.removeEventListener("storage", refresh);
}

function readSelection() {
  try {
    return window.localStorage.getItem(FIELD_OF_VIEW_PERSISTENCE_KEY);
  } catch {
    return null;
  }
}

const empty = () => null;

export function useSelectedOptics(current?: SelectedOptics) {
  const catalogue = useContext(Catalogue);
  const saved = useSyncExternalStore(
    subscribe,
    current ? empty : readSelection,
    empty,
  );
  return current ?? savedOptics(saved, catalogue);
}
