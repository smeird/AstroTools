import { handleHorizontalScroll } from "@/components/design-system/handle-horizontal-scroll";
import styles from "./equations.module.css";
import type { MathExpressionProps } from "./types";

export function MathExpression({ label, children }: MathExpressionProps) {
  return (
    <figure className={styles.expression}>
      <figcaption className={styles.expressionLabel}>{label}</figcaption>
      <div
        aria-label={`${label}; scroll horizontally if needed`}
        className={styles.expressionViewport}
        onKeyDown={handleHorizontalScroll}
        role="group"
        tabIndex={0}
      >
        <math className={styles.math} display="block">
          {children}
        </math>
      </div>
    </figure>
  );
}
