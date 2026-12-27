import type { ReactNode } from "react";
import styles from "./calculator-workspace.module.css";

export function CalculatorWorkspace({
  ready,
  children,
}: {
  ready: boolean;
  children: ReactNode;
}) {
  // A disabled fieldset cannot receive focus while saved values are restored.
  return (
    <div id="calculator-workspace" tabIndex={-1}>
      <fieldset
        aria-label="Calculator controls and results"
        disabled={!ready}
        className={styles.workspace}
      >
        {children}
      </fieldset>
    </div>
  );
}
