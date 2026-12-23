import type { ReactNode } from "react";
import {
  apertureLabel,
  TelescopeCutaway,
} from "@/features/equipment-workspace/components/imaging-train-diagram";
import train from "@/features/equipment-workspace/components/imaging-train-diagram.module.css";
import { OpticalDetail, type OpticalDetailKind } from "./optics";
import type { SelectedOptics } from "./selected-optics";
import styles from "./calculator-line-diagram.module.css";

type Detail = OpticalDetailKind | "field-of-view";

// Illustrative offsets in degrees, held constant as the field changes.
const sampleStars = [
  [-0.078, -0.027],
  [0.132, 0.041],
  [-0.124, 0.066],
  [0.037, 0.081],
  [0.091, -0.063],
  [-0.48, -0.38],
  [0.48, 0.38],
  [-0.68, 0.27],
  [0.21, -0.52],
  [0.85, 0.16],
  [-0.99, -0.59],
  [-0.32, 0.14],
  [-0.22, -0.33],
  [0.3, -0.21],
  [0.42, -0.32],
  [-0.87, 0.56],
  [-1.54, 0.94],
  [1.26, -0.58],
  [-1.34, -0.12],
  [0.07, 1.22],
  [0.91, -1.53],
  [-2.27, 1.2],
] as const;

const format = (value: number) =>
  value.toLocaleString("en-GB", { maximumFractionDigits: 3 });

// Fit the actual sensor aspect ratio inside the inset. The wider cutaway
// illustrates the optical path and does not set the field dimensions.
function SensorField({ field }: Pick<SelectedOptics, "field">) {
  const ratio = field
    ? field.sensorDimensionsMm.widthMm / field.sensorDimensionsMm.heightMm
    : 1.5;
  const width = Math.min(200, 124 * ratio);
  const height = width / ratio;

  return (
    <g>
      <text x="150" y="27" className={styles.label}>
        Sensor field
      </text>
      <g transform="translate(150 111)">
        <rect
          className={styles.structure}
          x={-width / 2 - 14}
          y={-height / 2 - 10}
          width={width + 28}
          height={height + 20}
          rx="7"
        />
        <rect
          className={styles.optic}
          x={-width / 2}
          y={-height / 2}
          width={width}
          height={height}
          rx="1"
        />
        <path
          className={styles.guide}
          d={`M${-width / 2} 0H${width / 2} M0 ${-height / 2}V${height / 2}`}
        />
        {field &&
          sampleStars.map(([x, y], i) => {
            const dx = (x * width) / field.fieldOfViewDeg.horizontalDeg;
            const dy = (y * height) / field.fieldOfViewDeg.verticalDeg;
            const r = Math.min(
              i % 3 === 0 ? 3.1 : 1.8,
              width * 0.06,
              height * 0.06,
            );
            if (Math.abs(dx) + r > width / 2 || Math.abs(dy) + r > height / 2)
              return null;
            return (
              <circle key={i} className={styles.star} cx={dx} cy={dy} r={r} />
            );
          })}
        <path
          className={styles.trace}
          d={`M${-width / 2} ${height / 2}L${width / 2} ${-height / 2}`}
        />
      </g>
      <text x="150" y="214" className={styles.accent}>
        {field
          ? `${format(field.fieldOfViewDeg.horizontalDeg)}° × ${format(field.fieldOfViewDeg.verticalDeg)}°`
          : "Width × height"}
      </text>
      <text x="150" y="242">
        {field
          ? `${format(field.effectiveFocalLengthMm)} mm focal length`
          : "Enter valid equipment"}
      </text>
    </g>
  );
}

export function SelectedOpticsDrawing({
  optics,
  detail,
  chart,
  titleId,
  descriptionId,
}: {
  optics: SelectedOptics;
  detail: Detail | null;
  chart: ReactNode;
  titleId: string;
  descriptionId: string;
}) {
  const field = optics.field;
  const fieldId = descriptionId + "-field";
  const front = optics.family === "hyperstar" || optics.family === "rasa";
  return (
    <div
      className={styles.composition}
      role="img"
      aria-labelledby={titleId}
      aria-describedby={field ? `${descriptionId} ${fieldId}` : descriptionId}
    >
      {field && (
        <span id={fieldId} hidden>
          Field of view {format(field.fieldOfViewDeg.horizontalDeg)}° by{" "}
          {format(field.fieldOfViewDeg.verticalDeg)}° at{" "}
          {format(field.effectiveFocalLengthMm)} mm.
        </span>
      )}
      <div
        className={front ? train.frontFocus : styles.telescope}
        data-optical-family={optics.family}
      >
        <TelescopeCutaway
          family={optics.family}
          multipliers={optics.multipliers}
          aperture={apertureLabel(optics.aperture)}
          compact
        />
      </div>
      {detail ? (
        <svg
          aria-hidden="true"
          className={styles.inset}
          viewBox="0 0 300 260"
          data-optical-detail={detail}
        >
          {detail === "field-of-view" ? (
            <SensorField field={optics.field} />
          ) : (
            <OpticalDetail kind={detail} front={front} />
          )}
        </svg>
      ) : (
        <svg
          aria-hidden="true"
          className={styles.example}
          viewBox="0 0 640 200"
        >
          {chart}
        </svg>
      )}
    </div>
  );
}
