"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Keep controls that require client handlers disabled in the initial HTML. */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
