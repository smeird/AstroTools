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

import styles from "./imaging-train-diagram.module.css";

export type OpticalDesignFamily =
  "refractor" | "catadioptric" | "reflector" | "generic";

export function classifyOpticalDesign(
  opticalDesign: string | null | undefined,
): OpticalDesignFamily {
  const design = opticalDesign?.toLowerCase() ?? "";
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
  family: OpticalDesignFamily;
  sensorX: number;
  sensorY: number;
}) {
  switch (family) {
    case "refractor":
      return (
        <g data-light-path="refractor">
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
          <text x="222" y="163">
            objective lens
          </text>
        </g>
      );
    case "reflector":
      return (
        <g data-light-path="reflector">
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
          <text x="290" y="163">
            diagonal mirror
          </text>
          <text x="522" y="163" textAnchor="middle">
            primary mirror
          </text>
        </g>
      );
    case "catadioptric":
      return (
        <g data-light-path="catadioptric">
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
          <text x="188" y="164">
            corrector + secondary
          </text>
          <text x="515" y="164" textAnchor="middle">
            primary mirror
          </text>
        </g>
      );
    case "generic":
      return (
        <g data-light-path="generic">
          <rect
            x="207"
            y="62"
            width="308"
            height="76"
            rx="8"
            className={styles.tube}
          />
          <text x="361" y="105" textAnchor="middle">
            Telescope
          </text>
          <path className={styles.link} d={`M515 100 H${sensorX}`} />
        </g>
      );
  }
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
  const family = classifyOpticalDesign(opticalDesign);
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
  const paths = {
    refractor: "The objective lens brings incoming light to rear focus.",
    reflector:
      "The primary reflects light to the diagonal mirror, which directs it to the side-mounted sensor.",
    catadioptric:
      "Light crosses the corrector and reflects from the primary to the secondary, then passes through the primary opening to the rear sensor.",
    generic:
      "The diagram shows the equipment order. An optical cutaway is unavailable for this design.",
  };
  const description = `${parts.join(" then ")}; ${state.binning}× binning. Two-dimensional ${family} line diagram shows the ${family === "generic" ? "equipment order" : "representative light path"}. ${paths[family]}`;
  const sideFocus = family === "reflector";
  const extension = state.modifiers.length * 52;
  const sensorX = sideFocus ? 334 : 617 + extension;
  const sensorY = sideFocus ? 44 - extension : 100;
  const top = sideFocus ? -extension : 28;
  const width = sideFocus ? 500 : 574 + extension;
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
      <div
        className={styles.viewport}
        data-optical-family={family}
        role="img"
        aria-label={description}
        tabIndex={0}
      >
        <svg
          viewBox={`112 ${top} ${width} ${188 - top}`}
          aria-hidden="true"
          style={{ minWidth: sideFocus ? undefined : extension * 0.8 + 264 }}
        >
          <g
            transform={`translate(${sensorX} ${sensorY}) rotate(${sideFocus ? -90 : 0})`}
          >
            <path
              className={styles.tube}
              d="M-17 -12 H-6 V-23 H29 L35 -17 V17 L29 23 H-6 V12 H-17 Z"
            />
            <path className={styles.optic} d="M0 -12 V12" />
          </g>
          {state.modifiers.map((modifier, i) => {
            const x = sideFocus ? 334 : 596 + i * 52;
            const y = sideFocus ? 44 - i * 52 : 100;
            return (
              <g key={modifier.instanceId} transform={`translate(${x} ${y})`}>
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
                    d="M0 -13 Q-5 0 0 13 Q5 0 0 -13Z"
                  />
                </g>
                <text
                  x={sideFocus ? 26 : 0}
                  y={sideFocus ? 5 : 40}
                  textAnchor={sideFocus ? "start" : "middle"}
                >
                  {modifier.multiplier}×
                </text>
              </g>
            );
          })}
          <TelescopeOptics
            family={family}
            sensorX={sensorX}
            sensorY={sensorY}
          />
          <text
            x={sideFocus ? sensorX + 38 : sensorX}
            y={sideFocus ? sensorY - 8 : 158}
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
            {resolvedTelescope.apertureMm !== null
              ? `Ø ${format(resolvedTelescope.apertureMm, 1)} mm`
              : "Aperture ?"}
          </text>
        </svg>
      </div>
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
