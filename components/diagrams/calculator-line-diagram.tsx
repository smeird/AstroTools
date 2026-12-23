"use client";
import { useState } from "react";
import { opticalDescriptions } from "@/features/equipment-workspace/components/imaging-train-diagram";
import { useSelectedOptics, type SelectedOptics } from "./selected-optics";
import { SelectedOpticsDrawing } from "./selected-optics-drawing";
import { handleHorizontalScroll } from "@/components/design-system/handle-horizontal-scroll";
import {
  FieldOfView,
  ModifierEffects,
  ResolutionSampling,
  SensorTilt,
  BackfocusSpacing,
  GuidingRatio,
  DewHeater,
} from "./optics";
import {
  PolarAlignment,
  MosaicPlanning,
  PlateSolvingScale,
  ImagingWindow,
  AtmosphericExtinction,
  DrizzlePlanner,
  FieldRotation,
} from "./sky";
import {
  ExposureSnr,
  StorageVolume,
  OptimalSubExposure,
  IntegrationPlanner,
  FilterExposurePlanner,
  StarSaturation,
  GuidingExposure,
  CalibrationFrames,
  AutofocusPlanning,
} from "./capture";
import styles from "./calculator-line-diagram.module.css";

const diagrams = {
  "field-of-view": {
    Drawing: FieldOfView,
    title: "Field geometry",
    description:
      "The objective projects a patch of sky onto the sensor. A longer focal length narrows the field for the same sensor.",
  },
  "modifier-effects": {
    Drawing: ModifierEffects,
    title: "Focal transformation",
    description:
      "A reducer brings the focus closer. A Barlow moves it farther away. Dashed rays show the original focus.",
  },
  "resolution-sampling": {
    Drawing: ResolutionSampling,
    title: "Diffraction and sampling",
    description:
      "Diffraction and atmospheric seeing spread a star’s light. Pixel size determines how finely the camera samples that spot.",
  },
  "sensor-tilt": {
    Drawing: SensorTilt,
    title: "Sensor plane tilt",
    description:
      "With a tilted sensor, one edge comes into focus before the other. Corner measurements reveal the difference.",
  },
  "backfocus-spacing": {
    Drawing: BackfocusSpacing,
    title: "Mechanical back-focus stack",
    description:
      "Measure from the reference shoulder to the sensor. The camera, adapters and spacers all contribute to this distance.",
  },
  "guiding-ratio": {
    Drawing: GuidingRatio,
    title: "Imaging and guiding scales",
    description:
      "The same shift in the sky can move a star by different numbers of pixels on the imaging and guide cameras.",
  },
  "polar-alignment": {
    Drawing: PolarAlignment,
    title: "Polar drift geometry",
    description:
      "A mismatch between the mount axis and the celestial pole makes a tracked star drift over time.",
  },
  "exposure-snr": {
    Drawing: ExposureSnr,
    title: "Signal and noise accumulation",
    description:
      "Stacking aligned exposures reinforces the same stars while random noise averages down, revealing fainter detail.",
  },
  "mosaic-planning": {
    Drawing: MosaicPlanning,
    title: "Mosaic overlap grid",
    description:
      "Neighbouring panels share a strip of sky. The common stars help align the panels when you stitch them together.",
  },
  "dew-heater": {
    Drawing: DewHeater,
    title: "Dew-control geometry",
    description:
      "A heater band warms the optic to keep its surface above the dew point as it loses heat to the night sky.",
  },
  "storage-volume": {
    Drawing: StorageVolume,
    title: "Capture data flow",
    description:
      "Pixel count and bit depth determine how much data each frame holds. Each exposure adds to the storage needed for the session.",
  },
  "optimal-sub-exposure": {
    Drawing: OptimalSubExposure,
    title: "Exposure envelope",
    description:
      "The sky background sets a minimum useful exposure. Bright stars set an upper limit if you want to preserve highlight detail.",
  },
  "integration-planner": {
    Drawing: IntegrationPlanner,
    title: "Integration accumulation",
    description:
      "Only the frames you keep add to the final integration. Allow extra capture time for frames you may reject.",
  },
  "filter-exposure-planner": {
    Drawing: FilterExposurePlanner,
    title: "Channel time allocation",
    description:
      "Split the available time between filters. At equal priority, a filter that passes less light needs a longer exposure.",
  },
  "star-saturation": {
    Drawing: StarSaturation,
    title: "Pixel-well filling",
    description:
      "The brightest pixel fills first. Reserving part of its capacity helps keep the centre of the star from clipping.",
  },
  "guiding-exposure": {
    Drawing: GuidingExposure,
    title: "Guide cadence envelope",
    description:
      "The camera needs enough light to locate the guide star, but a long exposure lets the mount drift before the next correction.",
  },
  "plate-solving-scale": {
    Drawing: PlateSolvingScale,
    title: "Solver search geometry",
    description:
      "The field of view and estimated angle per pixel narrow the range of scales the solver needs to search.",
  },
  "imaging-window": {
    Drawing: ImagingWindow,
    title: "Altitude and darkness window",
    description:
      "The target must be high enough while the sky is dark. The overlap sets the time available for imaging.",
  },
  "atmospheric-extinction": {
    Drawing: AtmosphericExtinction,
    title: "Atmospheric light path",
    description:
      "Light from a low star travels through more atmosphere and loses more intensity than light from a star overhead.",
  },
  "calibration-frames": {
    Drawing: CalibrationFrames,
    title: "Master-frame combination",
    description:
      "Combine frames of the same type to reduce random noise while retaining the pattern you need for calibration.",
  },
  "drizzle-planner": {
    Drawing: DrizzlePlanner,
    title: "Dithered sampling grid",
    description:
      "Small shifts between exposures put samples at different positions within a pixel. Drizzle maps them onto a finer grid.",
  },
  "field-rotation": {
    Drawing: FieldRotation,
    title: "Rotating field edge",
    description:
      "As the field turns, a star near the edge traces a longer arc than a star near the centre.",
  },
  "autofocus-planning": {
    Drawing: AutofocusPlanning,
    title: "Focus-curve sampling",
    description:
      "Measure star size at several focuser positions. The smallest spot lies near the bottom of the curve, inside the critical focus zone.",
  },
};

export type CalculatorDiagramKind = keyof typeof diagrams;

function opticalDetail(kind: CalculatorDiagramKind) {
  switch (kind) {
    case "field-of-view":
    case "resolution-sampling":
    case "sensor-tilt":
    case "backfocus-spacing":
    case "dew-heater":
    case "guiding-ratio":
    case "modifier-effects":
      return kind;
    default:
      return null;
  }
}

export function CalculatorLineDiagram({
  kind,
  current,
}: {
  kind: CalculatorDiagramKind;
  current?: SelectedOptics;
}) {
  const { Drawing, title, description } = diagrams[kind];
  const optics = useSelectedOptics(current);
  const [showTelescope, setShowTelescope] = useState(false);
  const detail = opticalDetail(kind);
  const selected = optics && (detail || showTelescope) ? optics : null;
  const titleId = `${kind}-diagram-title`;
  const descriptionId = `${kind}-diagram-description`;
  const caption =
    kind === "field-of-view" && selected
      ? "The sensor captures a wider patch of sky at a shorter effective focal length."
      : description;
  const diagramTitle = !detail && selected ? "Telescope light path" : title;
  return (
    <figure className={styles.figure} data-calculator-diagram={kind}>
      <figcaption>
        <h2 id={titleId}>{diagramTitle}</h2>
        <p id={descriptionId}>
          {selected && (
            <strong className={styles.model}>
              {selected.model}
              {selected.family === "hyperstar" ? " · HyperStar" : ""}
            </strong>
          )}
          {selected && !detail ? opticalDescriptions[selected.family] : caption}
          {selected && detail && (
            <span className={styles.pathInfo}>
              {" "}
              {opticalDescriptions[selected.family]}
            </span>
          )}
        </p>
        {optics && !detail && (
          <button
            type="button"
            className={styles.toggle}
            onClick={() => setShowTelescope((v) => !v)}
          >
            {showTelescope
              ? `Show ${title.toLowerCase()}`
              : "Show telescope light path"}
          </button>
        )}
      </figcaption>
      <label className={styles.fit}>
        <input
          key={selected ? "selected" : "example"}
          type="checkbox"
          defaultChecked={!!selected}
        />{" "}
        Fit diagram to screen
      </label>
      <div
        className={styles.viewport}
        onKeyDown={handleHorizontalScroll}
        tabIndex={0}
        role="group"
        aria-label={`${diagramTitle} diagram viewport`}
      >
        {selected ? (
          <SelectedOpticsDrawing
            optics={selected}
            detail={detail}
            titleId={titleId}
            descriptionId={descriptionId}
          />
        ) : (
          <svg
            className={styles.example}
            role="img"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            viewBox="0 0 640 200"
          >
            <Drawing />
          </svg>
        )}
      </div>
    </figure>
  );
}
