"use client";
import { useState, useEffect } from "react";
import { readRigs, rigError, RIGS_KEY, type SavedRig } from "../rig-library";
import {
  EQUIPMENT_PERSISTENCE_KEY,
  normaliseEquipmentPageSearchParams,
} from "../schemas/equipment-state";
export function useRigs() {
  const [rigs, setRigs] = useState<SavedRig[]>([]);
  const [active, setActive] = useState("");
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    function load() {
      try {
        setRigs(readRigs());
        // The current setup can be unnamed even though saved copies require a name.
        const stored = new URLSearchParams(
          localStorage.getItem(EQUIPMENT_PERSISTENCE_KEY) ?? "",
        );
        const params = normaliseEquipmentPageSearchParams({
          ...Object.fromEntries(stored),
          m: stored.getAll("m"),
        });
        setActive(
          params.get("v") === "1" && params.has("t") && params.has("c")
            ? params.toString()
            : "",
        );
        setReady(true);
      } catch (error) {
        setMessage(rigError(error));
      }
    }
    function update(event: StorageEvent) {
      if (
        !event.key ||
        event.key === RIGS_KEY ||
        event.key === EQUIPMENT_PERSISTENCE_KEY
      )
        load();
    }
    queueMicrotask(load);
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);
  return { rigs, setRigs, active, setActive, message, setMessage, ready };
}
