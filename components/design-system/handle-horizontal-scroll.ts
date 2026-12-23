import type { KeyboardEvent } from "react";

export function handleHorizontalScroll(event: KeyboardEvent<HTMLDivElement>) {
  if (
    !["ArrowLeft", "ArrowRight"].includes(event.key) ||
    event.currentTarget.scrollWidth <= event.currentTarget.clientWidth
  ) {
    return;
  }

  const direction = event.key === "ArrowRight" ? 1 : -1;
  const step = Math.max(40, event.currentTarget.clientWidth * 0.2);
  event.currentTarget.scrollLeft += direction * step;
  event.preventDefault();
}
