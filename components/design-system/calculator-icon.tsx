import type { ReactElement } from "react";
import type { CalculatorGroup } from "@/lib/calculator-registry";

const groupDrawings: Record<CalculatorGroup, ReactElement> = {
  "Optics & framing": (
    <path d="m6 9 12-6 3 6-12 6zM7 11l-4 2 1 2 4-2m4 1-4 7m4-7 4 7m-4-7v4" />
  ),
  "Image quality": (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m4 19 5-5 3 3m-2-2 6-6 5 5" />
    </>
  ),
  Acquisition: (
    <>
      <path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
      <circle cx="12" cy="13" r="4" />
    </>
  ),
  "Mount & guiding": (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 2v5m0 10v5M2 12h5m10 0h5" />
    </>
  ),
  "Sky & environment": (
    <path d="M10 3a9 9 0 1 0 11 11A8 8 0 0 1 10 3ZM18 3v6m-3-3h6" />
  ),
  "Session planning": (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2.5" />
      <path d="M7 3v4m10-4v4M3 10h18M7 14h.1m4.9 0h.1m4.9 0h.1M7 17.5h.1m4.9 0h.1" />
    </>
  ),
};

const calculatorDrawings: Record<string, ReactElement> = {
  "mount-payload": <path d="M12 2v4m-6 0h12l3 14H3L6 6ZM9 13h6m-3-3v6" />,
  "power-budget": <path d="M8 5H4v14h15V5h-4m7 5v4M13 2l-5 10h6l-3 9" />,
  "filter-compatibility": (
    <>
      <circle cx="12" cy="12" r="10" />
      <rect x="5" y="7" width="14" height="10" rx="1" />
    </>
  ),
  "fits-analyser": (
    <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M7 12l4-1 1-5 1 5 4 1-4 1-1 5-1-5Z" />
  ),
  "field-of-view": (
    <>
      <path d="M3 9V6a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v3m0 6v3a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-3" />
      <circle cx="12" cy="12" r="4" />
    </>
  ),
  "modifier-effects": (
    <>
      <ellipse cx="10" cy="12" rx="3" ry="9" />
      <path d="M2 6h5.75L22 12 7.75 18H2" />
    </>
  ),
  "backfocus-spacing": (
    <path d="M3 5v14M21 5v14M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3" />
  ),
  "plate-solving-scale": (
    <>
      <circle cx="5" cy="15" r="2" />
      <circle cx="10" cy="5" r="2" />
      <circle cx="19" cy="10" r="2" />
      <circle cx="16" cy="19" r="2" />
      <path d="m6 13 3-6m3-1 5 3m1.3 3-1.6 5M14 18.3l-7-2.6" />
    </>
  ),
  "mosaic-planning": (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  "resolution-and-sampling": (
    <>
      <rect x="3" y="3" width="13" height="13" rx="2" />
      <path d="M9.5 3v13M3 9.5h13M3 21h13m-13-1.5v1.5m13-1.5v1.5M21 3v13M19.5 3H21m-1.5 13H21" />
    </>
  ),
  "sensor-tilt": <path d="m3 9 14-6 4 9-14 6zM3 21h18M5 13.5l14-6" />,
  "drizzle-planner": (
    <path d="M3 14h7v7H3zM3 7h4v4H3zM13 17h4v4h-4zM12 12l9-9m-6 0h6v6" />
  ),
  "autofocus-planning": (
    <>
      <circle cx="10.5" cy="10.5" r="7.5" />
      <path d="M16 16l5 5M8 10.5h5m-2.5-2.5v5" />
    </>
  ),
  "exposure-snr": (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M8 12l5.4-9.4M10 8.5h10.8M14 8.5l5.4 9.4M16 12l-5.4 9.4M14 15.5H3.2M10 15.5 4.6 6.1" />
    </>
  ),
  "optimal-sub-exposure": (
    <>
      <circle cx="12" cy="13.5" r="8" />
      <path d="M10 2h4M12 2v3.5M18 8l2-2m-8 7.5 3-3" />
    </>
  ),
  "integration-planner": (
    <path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5" />
  ),
  "filter-exposure-planner": (
    <>
      <circle cx="12" cy="8" r="5.5" />
      <circle cx="8" cy="15.5" r="5.5" />
      <circle cx="16" cy="15.5" r="5.5" />
    </>
  ),
  "star-saturation": (
    <path d="M10 5c1 6 2 7 8 8-6 1-7 2-8 8-1-6-2-7-8-8 6-1 7-2 8-8ZM18 2v6m-3-3h6m-2 12v4m-2-2h4" />
  ),
  "guiding-ratio": (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  "polar-alignment-drift": (
    <>
      <circle cx="12" cy="12" r="9.5" />
      <path d="m17 7-3 7-7 3 3-7Z" />
    </>
  ),
  "guiding-exposure": <path d="M2 12h4l3.5-9 5 18 3.5-9h4" />,
  "field-rotation": <path d="M3 10a9 9 0 1 1 1 6M3 6v4h4m2 0 6-2 2 6-6 2Z" />,
  "imaging-window": (
    <path d="M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 3v4M3 8l2.5 2.5M21 8l-2.5 2.5" />
  ),
  "atmospheric-extinction": (
    <path d="M2 13q10-5 20 0M2 17q10-5 20 0M2 21q10-5 20 0M12 2v5M9.5 4.5h5" />
  ),
  "dew-heater": (
    <path d="M12 2c-2 4-7 8-7 12a7 7 0 0 0 14 0c0-4-5-8-7-12ZM9 14a3 3 0 0 0 3 3" />
  ),
  "calibration-frames": (
    <>
      <rect x="7" y="3" width="14" height="14" rx="2" />
      <path d="M3 8v11a2 2 0 0 0 2 2h11M11 10l2 2 4-4" />
    </>
  ),
  "storage-volume": (
    <>
      <ellipse cx="12" cy="6" rx="8" ry="3.5" />
      <path d="M4 6v12a8 3.5 0 0 0 16 0V6M4 12a8 3.5 0 0 0 16 0" />
    </>
  ),
};

function Icon({ drawing, size }: { drawing: ReactElement; size: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.7}
    >
      {drawing}
    </svg>
  );
}

export function CalculatorIcon({
  slug,
  size = 20,
}: {
  slug: string;
  size?: number;
}) {
  const drawing = Object.hasOwn(calculatorDrawings, slug)
    ? calculatorDrawings[slug]
    : null;
  return drawing ? <Icon drawing={drawing} size={size} /> : null;
}

export function GroupIcon({
  group,
  size = 20,
}: {
  group: CalculatorGroup;
  size?: number;
}) {
  return <Icon drawing={groupDrawings[group]} size={size} />;
}
