const paths = {
  sliders:
    "M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  diagram: "M3 4h18v16H3zM6 15l4-5 4 4 4-6",
  rigs: "M3 8l10-5 3 6-10 5zM7 15l-4 2m9-6 4 2m-4-2 1 10m-1-10-5 10m9-8 4 8M16 4l4-2 2 4-4 2",
  targets:
    "M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 12h.1",
  planner:
    "M4 5h16q1 0 1 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 1-2ZM8 3v4m8-4v4M3 10h18M8 15l3 3 5-5",
  check: "m4 12 5 5 11-11M20 12a9 9 0 1 1-6-8",
  offline:
    "M3 16h-1a4 4 0 0 1 2-7 8 8 0 0 1 15 1 4 4 0 0 1 1 7M12 10v12m-4-4 4 4 4-4",
  red: "M2 12q10-15 20 0Q12 27 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  equipment:
    "M5 12a7 7 0 1 1 14 0 7 7 0 0 1-14 0Zm7-3a3 3 0 1 1 0 6 3 3 0 1 1 0-6ZM12 2v3m0 14v3M2 12h3m14 0h3",
  compare: "M9 5H3v14h6M15 5h6v14h-6M12 3v18",
  report:
    "M5 3a1 1 0 0 1 1-1h8l5 5v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM14 2v6h5M9 17v-3m3 3v-6m3 6v-2",
  calculator:
    "M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2ZM8 6h8v3H8zM8 13h.1m4 0h.1m4 0h.1M8 17h.1m4 0h.1m4 0h.1",
  sidebar: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM9 3v18",
  chevron: "m9 6 6 6-6 6",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5",
  star: "m12 2 3.03 6.48 7.06.91-5.22 4.94L18.2 21 12 17.63 5.8 21l1.33-6.67-5.22-4.94 7.06-.91Z",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2",
  history: "M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "m6 6 12 12M6 18 18 6",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5",
  moon: "M21 14a9.2 9.2 0 0 1-11-11 9.2 9.2 0 1 0 11 11Z",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9.3 9a2.7 2.7 0 1 1 4.35 2.14Q12 12 12 14M12 17h.01",
  plus: "M5 12h14M12 5v14",
  sparkle: "M10 3q1 9 9 10-8 1-9 9-1-8-8-9 7-1 8-10ZM19 2v6m-3-3h6",
} as const;

export function UiIcon({
  name,
  size = 20,
  filled = false,
}: {
  name: keyof typeof paths;
  size?: number;
  filled?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
