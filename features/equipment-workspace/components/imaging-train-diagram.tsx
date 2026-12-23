import { handleHorizontalScroll } from "@/components/design-system/handle-horizontal-scroll";
import {
  resolveCameraSensor,
  resolveModifierMultipliers,
  resolveTelescopeInputs,
  type EquipmentConfigurationState,
} from "@/features/field-of-view/model/equipment-configuration";
import {
  cameraSelectionFromConfiguration,
  telescopeSelectionFromConfiguration,
} from "@/features/shared-equipment/telescope-selection";
import { calculateImagingSystem } from "@/lib/calculations";

import {
  FrontFocusDiagram,
  FrontFocusCutaway,
  frontFocusDescription,
  frontFocusDesign,
  type FrontFocusDesign,
} from "./front-focus-diagram";
import styles from "./imaging-train-diagram.module.css";

export type OpticalDesignFamily =
  FrontFocusDesign | "refractor" | "catadioptric" | "reflector" | "generic";

export function classifyOpticalDesign(
  opticalDesign: string | null | undefined,
): OpticalDesignFamily {
  const design = opticalDesign?.toLowerCase() ?? "";
  if (/rowe.ackermann schmidt astrograph|\brasa\b/.test(design)) return "rasa";
  if (/schmidt.cassegrain|maksutov.cassegrain|edgehd/.test(design))
    return "catadioptric";
  if (/newton/.test(design)) return "reflector";
  if (/refractor|doublet|triplet|petzval|apochromat/.test(design))
    return "refractor";
  return "generic";
}

const format = (value: number, digits = 2) =>
  value.toLocaleString("en-GB", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });

function TelescopeOptics({
  family,
  sensorX,
  sensorY,
}: {
  family: Exclude<OpticalDesignFamily, FrontFocusDesign>;
  sensorX: number;
  sensorY: number;
}) {
  switch (family) {
    case "refractor":
      return (
        <g data-light-path="refractor">
          <path
            className={styles.beam}
            d={`M148 76 H253 L${sensorX} 100 L253 124 H148 Z`}
          />
          <path
            className={styles.tube}
            d="M308 64v-6h14v6 M308 136v7h14v-7 M436 64v-6h14v6 M436 136v7h14v-7 M305 143h148l4 5H301Z"
          />
          <path
            className={styles.detail}
            d="M310 70v7 M310 130v-7 M370 70v11 M370 130v-11 M440 70v15 M440 130v-15 M253 138v11"
          />
          <path className={styles.tube} d="M517 77v-6h10v6 M517 123v6h10v-6" />
          <circle className={styles.tube} cx="513" cy="134" r="10" />
          <circle className={styles.detail} cx="513" cy="134" r="4" />
          <path
            className={styles.tube}
            d="M210 58 H263 L278 64 H481 L510 78 H575 V83 H507 L478 70 H274 L260 65 H210 Z M210 142 H263 L278 136 H481 L510 122 H575 V117 H507 L478 130 H274 L260 135 H210 Z"
          />
          <path
            className={styles.optic}
            d="M253 65 Q234 100 253 135 Q272 100 253 65 Z"
          />
          <path className={styles.ray} d={`M148 76 H253 L${sensorX} 100`} />
          <path
            className={styles.ray}
            transform="translate(196 76)"
            d="M-5 -3 L0 0 L-5 3"
          />
          <path className={styles.ray} d={`M148 124 H253 L${sensorX} 100`} />
          <path
            className={styles.ray}
            transform="translate(196 124)"
            d="M-5 -3 L0 0 L-5 3"
          />
          <text x="253" y="166" textAnchor="middle">
            objective lens
          </text>
        </g>
      );
    case "reflector":
      return (
        <g data-light-path="reflector">
          <path
            className={styles.beam}
            d={`M148 76 H524 L526 124 H148 Z M524 76 L328 94 L334 ${sensorY} L340 106 L526 124 Z`}
          />
          <path
            className={styles.tube}
            d="M532 64h14l8 11v54l-8 11h-14v-7h9l6-7V78l-6-7h-9Z M311 61v-6h-4v-5h10v11Z M351 61v-11h10v5h-4v6Z"
          />
          <path
            className={styles.detail}
            d="M220 62v6 M220 136v6 M480 62v6 M480 136v6 M334 115v34 M523 132v17"
          />
          <circle className={styles.tube} cx="373" cy="53" r="8" />
          <circle className={styles.detail} cx="373" cy="53" r="3" />
          <path
            className={styles.tube}
            d="M210 62 H317 V68 H210 Z M350 62 H532 V68 H350 Z M210 136 H532 V142 H210 Z"
          />
          <path
            className={styles.optic}
            d="M518 68 Q546 100 518 136 L525 136 Q554 100 525 68 Z"
          />
          <path className={styles.optic} d="M318 84 L348 114" />
          <path
            className={styles.ray}
            d={`M148 76 H524 L328 94 L334 ${sensorY}`}
          />
          <path
            className={styles.ray}
            d={`M148 124 H526 L340 106 L334 ${sensorY}`}
          />
          <path
            className={styles.ray}
            transform="translate(196 76)"
            d="M-5 -3 L0 0 L-5 3"
          />
          <path
            className={styles.ray}
            transform="translate(196 124)"
            d="M-5 -3 L0 0 L-5 3"
          />
          <path
            className={styles.ray}
            transform="translate(425 85) rotate(180)"
            d="M-5 -3 L0 0 L-5 3"
          />
          <text x="334" y="166" textAnchor="middle">
            diagonal mirror
          </text>
          <text x="522" y="166" textAnchor="middle">
            primary mirror
          </text>
        </g>
      );
    case "catadioptric":
      return (
        <g data-light-path="catadioptric">
          <path
            className={styles.beam}
            d={`M148 76H523L249 91H148Z M148 124H524L249 109H148Z M249 91 L${sensorX} 100 L249 109Z`}
          />
          <path
            className={styles.tube}
            d="M529 58h9l12 16v14h25v5h-32V76l-9-12h-5Z M529 142h9l12-16v-14h25v-5h-32v17l-9 12h-5Z M528 90H405v3h124Z M528 110H405v-3h124Z"
          />
          <path
            className={styles.detail}
            d="M240 86h-17v28h17 M245 116v33 M515 140v9 M213 58v6 M213 136v6 M293 58v6 M293 136v6 M486 58v6 M486 136v6"
          />
          <path
            className={styles.tube}
            d="M210 58 H529 V64 H210 Z M210 136 H529 V142 H210 Z"
          />
          <path
            className={styles.optic}
            d="M223 64 Q217 80 223 94 V106 Q217 120 223 136"
          />
          <path
            className={styles.optic}
            d="M245 86 Q255 100 245 114 L240 114 V86 Z"
          />
          <path
            className={styles.optic}
            d="M515 65 Q528 76 530 93 L536 93 Q534 76 522 65 Z M530 107 Q528 124 515 136 L522 136 Q534 124 536 107 Z"
          />
          <path
            className={styles.ray}
            d={`M148 76 H523 L249 91 L${sensorX} 100`}
          />
          <path
            className={styles.ray}
            d={`M148 124 H524 L249 109 L${sensorX} 100`}
          />
          <path
            className={styles.ray}
            transform="translate(196 76)"
            d="M-5 -3 L0 0 L-5 3"
          />
          <path
            className={styles.ray}
            transform="translate(196 124)"
            d="M-5 -3 L0 0 L-5 3"
          />
          <path
            className={styles.ray}
            transform="translate(418 82) rotate(180)"
            d="M-5 -3 L0 0 L-5 3"
          />
          <text x="245" y="166" textAnchor="middle">
            corrector + secondary
          </text>
          <text x="515" y="166" textAnchor="middle">
            primary mirror
          </text>
        </g>
      );
    case "generic":
      return (
        <g data-light-path="generic">
          <path
            className={styles.tube}
            d="M512 76h27l18 10h21v28h-21l-18 10h-27Z"
          />
          <rect
            x="207"
            y="62"
            width="308"
            height="76"
            rx="8"
            className={styles.tube}
          />
          <path
            className={styles.detail}
            d="M217 63v74 M226 63v74 M282 63v74 M297 63v74 M432 63v74 M447 63v74 M499 63v74 M533 78v44 M563 86v28"
          />
          <text x="361" y="105" textAnchor="middle">
            Telescope
          </text>
          <path className={styles.link} d={`M578 100 H${sensorX}`} />
        </g>
      );
  }
}

export const opticalDescriptions = {
  ...frontFocusDescription,
  refractor: "The objective lens brings incoming light to rear focus.",
  reflector:
    "The primary reflects light to the diagonal mirror, which directs it to the side-mounted sensor.",
  catadioptric:
    "Light crosses the corrector and reflects from the primary to the secondary, then passes through the primary opening to the rear sensor.",
  generic:
    "The diagram shows the equipment order. An optical cutaway is unavailable for this design.",
};

export function configurationFamily(
  state: EquipmentConfigurationState,
): OpticalDesignFamily {
  const preset =
    state.telescope.mode === "preset" ? state.telescope.lastPreset : null;
  return (
    frontFocusDesign(
      preset?.slug ?? null,
      state.modifiers.map((m) => (m.source === "preset" ? m.presetSlug : null)),
    ) ?? classifyOpticalDesign(preset?.opticalDesign)
  );
}

export function apertureLabel(diameter: number | null) {
  return diameter === null ? "Aperture ?" : `Ø ${format(diameter, 1)} mm`;
}

export function TelescopeCutaway({
  family,
  multipliers,
  aperture,
  compact = false,
}: {
  family: OpticalDesignFamily;
  multipliers: readonly string[];
  aperture: string;
  compact?: boolean;
}) {
  if (family === "hyperstar" || family === "rasa")
    return <FrontFocusCutaway design={family} aperture={aperture} />;
  const sideFocus = family === "reflector";
  const extension = multipliers.length * 52;
  const sensorX = sideFocus ? 334 : 617 + extension;
  const sensorY = sideFocus ? 44 - extension : 100;
  const top = sideFocus ? -extension : 28;
  const width = sideFocus ? 500 : 574 + extension;
  return (
    <svg
      className={styles.cutaway}
      viewBox={`112 ${top} ${width} ${188 - top}`}
      aria-hidden="true"
      style={compact ? undefined : { minWidth: width * 0.9 }}
    >
      {family !== "generic" && (
        <path className={styles.link} d="M151 100H525" />
      )}
      <g
        data-camera-position={sideFocus ? "side" : "rear"}
        transform={`translate(${sensorX} ${sensorY}) rotate(${sideFocus ? -90 : 0})`}
      >
        <path
          className={styles.tube}
          d="M-17 -12 H-6 V-23 H29 L35 -17 V17 L29 23 H-6 V12 H-17 Z"
        />
        <path
          className={styles.detail}
          d="M10 -22v44 M16 -13h11 M16 -7h11 M16 -1h11 M16 5h11 M16 11h11"
        />
        <path className={styles.optic} d="M0 -13h4v26H0Z" />
      </g>
      {!sideFocus && (
        <path
          className={styles.detail}
          d={`M575 90 H${sensorX - 17} M575 110 H${sensorX - 17} M${sensorX} 126 V150`}
        />
      )}
      {multipliers.map((multiplier, i) => {
        const x = sideFocus ? 334 : 596 + i * 52;
        const y = sideFocus ? 44 - i * 52 : 100;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g transform={sideFocus ? "rotate(-90)" : undefined}>
              <rect
                className={styles.accessory}
                x="-14"
                y="-17"
                width="28"
                height="34"
                rx="3"
              />
              <path
                className={styles.optic}
                d={
                  Number(multiplier) > 1
                    ? "M-5 -13Q0 0 -5 13H5Q0 0 5 -13Z"
                    : Number(multiplier) < 1
                      ? "M0 -13 Q-6 0 0 13 Q6 0 0 -13Z"
                      : "M-2 -13h4v26h-4Z"
                }
              />
            </g>
            <text
              x={sideFocus ? 26 : 0}
              y={sideFocus ? 5 : 40}
              textAnchor={sideFocus ? "start" : "middle"}
            >
              {multiplier}×
            </text>
          </g>
        );
      })}
      <TelescopeOptics family={family} sensorX={sensorX} sensorY={sensorY} />
      <text
        className={styles.focusLabel}
        x={sideFocus ? sensorX + 38 : sensorX}
        y={sideFocus ? sensorY - 8 : 166}
        textAnchor={sideFocus ? "start" : "middle"}
      >
        Sensor
      </text>
      <text
        x="170"
        y="108"
        textAnchor="middle"
        transform="rotate(-90 170 108) translate(0 -33)"
      >
        {aperture}
      </text>
    </svg>
  );
}

export function ImagingTrainDiagram({
  state,
}: {
  state: EquipmentConfigurationState;
}) {
  const telescope = telescopeSelectionFromConfiguration(state.telescope);
  const camera = cameraSelectionFromConfiguration(state.camera);
  const resolvedTelescope = resolveTelescopeInputs(state.telescope);
  const resolvedCamera = resolveCameraSensor(state.camera);
  const multipliers = resolveModifierMultipliers(state.modifiers);
  const opticalDesign =
    state.telescope.mode === "preset"
      ? (state.telescope.lastPreset?.opticalDesign ?? null)
      : null;
  const family = configurationFamily(state);
  const aperture = apertureLabel(resolvedTelescope.apertureMm);
  const result =
    resolvedTelescope.nativeFocalLengthMm !== null &&
    resolvedTelescope.apertureMm !== null &&
    resolvedCamera &&
    multipliers
      ? calculateImagingSystem({
          nativeFocalLengthMm: resolvedTelescope.nativeFocalLengthMm,
          apertureMm: resolvedTelescope.apertureMm,
          opticalMultipliers: multipliers,
          sensor: resolvedCamera,
          binningFactor: Number(state.binning),
          seeingFwhmArcsec: state.seeingFwhmArcsec,
        })
      : null;
  const designLabel = opticalDesign ?? "Optical design unspecified";
  const parts = [
    `${telescope?.label ?? "Incomplete telescope"} (${designLabel})`,
    ...state.modifiers.map(
      (modifier) =>
        `${modifier.label}, ${modifier.modifierType}, ${modifier.multiplier}×`,
    ),
    camera?.label ?? "Incomplete camera",
  ];
  const front = family === "hyperstar" || family === "rasa";
  const note =
    family === "hyperstar" &&
    state.modifiers.some(
      (m) => m.presetSlug === "reducer-lens-0-7x-edgehd-1100",
    )
      ? " Remove the rear 0.7× reducer before using HyperStar."
      : front && state.modifiers.length > (family === "hyperstar" ? 1 : 0)
        ? " The drawing shows the front optics only. Check compatibility before adding other modifiers."
        : "";
  const description = front
    ? `${parts.join(" · ")} · ${state.binning}× binning. ${opticalDescriptions[family]}${note}`
    : `${parts.join(" then ")}; ${state.binning}× binning. Two-dimensional ${family} line diagram shows the ${family === "generic" ? "equipment order" : "representative light path"}. ${opticalDescriptions[family]}`;
  const facts = [
    ["Optical design", designLabel],
    resolvedTelescope.apertureMm !== null
      ? ["Clear aperture", `Ø ${format(resolvedTelescope.apertureMm, 1)} mm`]
      : null,
    resolvedTelescope.nativeFocalLengthMm !== null
      ? [
          "Native focal length",
          `${format(resolvedTelescope.nativeFocalLengthMm, 0)} mm`,
        ]
      : null,
    result
      ? [
          "Native focal ratio",
          `f/${format(
            Number(resolvedTelescope.nativeFocalLengthMm) /
              Number(resolvedTelescope.apertureMm),
            1,
          )}`,
        ]
      : null,
    result
      ? [
          "Effective focal length",
          `${format(result.effectiveFocalLengthMm, 0)} mm`,
        ]
      : null,
    result
      ? ["Effective focal ratio", `f/${format(result.effectiveFocalRatio, 1)}`]
      : null,
    result
      ? [
          "Sensor",
          `${format(result.sensorDimensionsMm.widthMm)} × ${format(result.sensorDimensionsMm.heightMm)} mm`,
        ]
      : null,
    state.camera.resolutionWidthPx && state.camera.resolutionHeightPx
      ? [
          "Resolution",
          `${Number(state.camera.resolutionWidthPx).toLocaleString("en-GB")} × ${Number(state.camera.resolutionHeightPx).toLocaleString("en-GB")} px`,
        ]
      : null,
    camera ? ["Pixel pitch", `${camera.pixelSizeUm} µm native`] : null,
    [
      "Binning",
      `${state.binning}× (${result ? `${format(result.effectivePixelSizeUm, 2)} µm effective` : "effective grouping"})`,
    ],
    result
      ? [
          "Field",
          `${format(result.fieldOfViewDeg.horizontalDeg, 3)}° × ${format(result.fieldOfViewDeg.verticalDeg, 3)}°`,
        ]
      : null,
    result
      ? ["Image scale", `${format(result.imageScaleArcsecPerPixel, 3)}″/px`]
      : null,
  ].filter((fact): fact is string[] => fact !== null);

  return (
    <figure className={styles.figure} aria-labelledby="train-diagram-title">
      <figcaption>
        <p className="eyebrow">Visual train check</p>
        <h3 id="train-diagram-title">Selected equipment path</h3>
        <p className={styles.description}>{description}</p>
      </figcaption>
      {front ? (
        <FrontFocusDiagram
          design={family}
          description={description}
          aperture={aperture}
        />
      ) : (
        <div
          className={styles.viewport}
          onKeyDown={handleHorizontalScroll}
          data-optical-family={family}
          role="img"
          aria-label={description}
          tabIndex={0}
        >
          <TelescopeCutaway
            family={family}
            multipliers={state.modifiers.map((m) => m.multiplier)}
            aperture={aperture}
          />
        </div>
      )}
      <dl className={styles.facts}>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
