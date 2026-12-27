import type { ReactNode } from "react";
import type { FieldOfViewShareNotice } from "../schemas/shareable-state";
import { CalculatorWorkspace } from "@/components/design-system/calculator-workspace";
import { CalculatorExplainer } from "@/components/design-system/calculator-explainer";
import { CalculatorLineDiagram } from "@/components/diagrams/calculator-line-diagram";

import type { SelectedOptics } from "@/components/diagrams/selected-optics";
import styles from "./field-of-view-shell.module.css";

interface FieldOfViewShellProps {
  ready: boolean;
  optics: SelectedOptics;
  controls: ReactNode;
  equations: ReactNode;
  summary: ReactNode;
  visualisation: ReactNode;
  results: ReactNode;
  notice?: FieldOfViewShareNotice | null | undefined;
}

export function FieldOfViewShell({
  ready,
  optics,
  controls,
  equations,
  summary,
  visualisation,
  results,
  notice,
}: FieldOfViewShellProps) {
  return (
    <>
      <CalculatorExplainer
        slug="field-of-view"
        guidance="Use effective focal length for framing. Aperture affects the focal ratio. Zoom changes only the drawing."
      />
      <CalculatorLineDiagram kind="field-of-view" current={optics} />

      {notice ? (
        <aside
          aria-labelledby="shared-link-notice-title"
          className={styles.shareNotice}
          role="note"
        >
          <h2 id="shared-link-notice-title">Shared-link adjustment</h2>
          <p>
            {notice.kind === "unsupported-version"
              ? "This shared link uses a missing, invalid, or unsupported version. The default configuration was restored safely."
              : `Some settings from this shared link could not be used. Safe defaults were restored for: ${notice.settings.join(", ")}. Other valid settings were applied.`}
          </p>
        </aside>
      ) : null}

      <CalculatorWorkspace className={styles.workspace} ready={ready}>
        <div className={styles.controls}>{controls}</div>
        <div className={styles.workspaceMain}>
          <div className={styles.summary}>{summary}</div>
          <div className={styles.visualisation}>{visualisation}</div>
          <div className={styles.results}>{results}</div>
          {equations ? (
            <div className={styles.equations}>{equations}</div>
          ) : null}
        </div>
      </CalculatorWorkspace>
    </>
  );
}

export function FieldOfViewPageFrame({ children }: { children: ReactNode }) {
  return (
    <main className={styles.page} id="main-content" tabIndex={-1}>
      {children}
    </main>
  );
}
