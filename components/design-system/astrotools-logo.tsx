import { useId } from "react";

export function AstrotoolsLogo() {
  const gradient = useId();
  return (
    <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x2="1" y2="1">
          <stop stopColor="#c5bdff" />
          <stop offset="1" stopColor="#7051f1" />
        </linearGradient>
      </defs>
      <g transform="rotate(-32 20 20)">
        <circle cx="20" cy="20" r="13.2" fill={`url(#${gradient})`} />
        <path
          d="M7 16C-3 19-3 24 20 24S43 19 33 16"
          stroke="var(--sidebar)"
          strokeWidth="5"
          fill="none"
        />
        <path
          d="M9 14C-5 16-3 23 20 23S45 16 31 14"
          stroke="var(--color-accent)"
          strokeWidth="2.6"
          fill="none"
        />
      </g>
      <path
        d="M33 0q.5 5 5 5-4.5.5-5 5-.5-4.5-5-5 4.5-.5 5-5"
        fill="var(--color-accent)"
      />
    </svg>
  );
}
