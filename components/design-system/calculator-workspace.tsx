import type { ReactNode } from "react";

export function CalculatorWorkspace({
  ready,
  className,
  children,
}: {
  ready: boolean;
  className: string | undefined;
  children: ReactNode;
}) {
  // Keep the server-rendered results readable while saved values are restored.
  return (
    <fieldset
      id="calculator-workspace"
      aria-label="Calculator controls and results"
      disabled={!ready}
      className={className}
      tabIndex={-1}
    >
      {children}
    </fieldset>
  );
}
