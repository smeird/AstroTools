"use client";
import { useEffect, useState } from "react";
import { z } from "zod";
import { calculatorRegistry } from "@/lib/calculator-registry";
import { UiIcon } from "@/components/design-system/ui-icon";
import styles from "./offline.module.css";

const prefix = "astrotools-field-";
const pointer = "/offline-snapshot";
const paths = [
  "/",
  "/equipment",
  "/compare",
  "/rigs",
  "/targets",
  "/compatibility",
  "/planner",
  "/calculations",
  "/find",
  "/offline",
  ...calculatorRegistry.map((c) => "/calculators/" + c.slug),
];
const index = z.object({
  name: z.string().regex(/^astrotools-field-[a-f0-9-]{36}$/),
  updated: z.number().finite(),
});
const assets = z
  .array(
    z
      .string()
      .startsWith("/")
      .refine(
        (path) =>
          !/[?#\\]/.test(path) &&
          new URL(path, location.origin).origin === location.origin &&
          /^\/(?:_next\/static\/|targets\/|astrotools-|observatory\.|manifest\.|icon\.)/.test(
            new URL(path, location.origin).pathname,
          ),
      ),
  )
  .max(2000);

async function current() {
  const cache = await caches.open("astrotools-index");
  const response = await cache.match(pointer);
  if (!response) return null;
  const result = index.parse(await response.json());
  return (await caches.has(result.name)) ? result : null;
}
async function download(progress: (percent: number) => void) {
  await navigator.serviceWorker.register("/offline-worker.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  const response = await fetch("/offline-assets.json", { cache: "no-store" });
  if (!response.ok) throw new Error();
  const files = assets.parse(await response.json());
  const urls = [...paths, ...files];
  const old = await current();
  const name = prefix + crypto.randomUUID();
  const cache = await caches.open(name);
  let completed = 0;
  try {
    for (let i = 0; i < urls.length; i += 5) {
      await Promise.all(
        urls.slice(i, i + 5).map(async (url) => {
          const response = await fetch(url, {
            cache: "no-store",
            credentials: "omit",
            redirect: "error",
            referrerPolicy: "no-referrer",
          });
          if (
            !response.ok ||
            (paths.includes(url) &&
              !response.headers.get("content-type")?.includes("text/html"))
          )
            throw new Error();
          await cache.put(url, response);
          progress(Math.floor((++completed * 100) / urls.length));
        }),
      );
    }
    const snapshot = { name, updated: Date.now() };
    const meta = await caches.open("astrotools-index");
    await meta.put(pointer, Response.json(snapshot));
    if (old) await caches.delete(old.name).catch(() => false);
    return snapshot.updated;
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
}

export function OfflineDownload() {
  const [state, setState] = useState<
    "checking" | "unsupported" | "idle" | "saving"
  >("checking");
  const [updated, setUpdated] = useState<number>();
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  useEffect(() => {
    async function restore() {
      try {
        if (
          !navigator.serviceWorker ||
          !window.caches ||
          !window.isSecureContext
        )
          throw new Error();
        const saved = await current();
        if (saved && (await navigator.serviceWorker.getRegistration("/")))
          setUpdated(saved.updated);
        setState("idle");
      } catch {
        setState("unsupported");
      }
    }
    void restore();
  }, []);
  async function save() {
    setState("saving");
    setProgress(0);
    setMessage("");
    try {
      setUpdated(await download(setProgress));
    } catch {
      setMessage(
        "The download could not finish. Check your connection and available space, then try again.",
      );
    } finally {
      setState("idle");
    }
  }
  async function remove() {
    setState("saving");
    try {
      const saved = await current();
      if (saved) await caches.delete(saved.name);
      await caches.delete("astrotools-index");
      const registration = await navigator.serviceWorker.getRegistration("/");
      if (
        registration?.active?.scriptURL ===
        location.origin + "/offline-worker.js"
      )
        await registration.unregister();
      setUpdated(undefined);
      setMessage("Offline download removed.");
    } catch {
      setMessage("Unable to remove the download. Check browser permissions.");
    } finally {
      setState("idle");
    }
  }
  return (
    <section className={styles.panel} aria-label="Offline workspace">
      <UiIcon name="offline" size={32} />
      <div role="status">
        <h2>
          {state === "unsupported"
            ? "Offline storage unavailable"
            : state === "checking"
              ? "Checking device…"
              : state === "saving"
                ? "Updating offline copy…"
                : updated
                  ? "Ready offline"
                  : "Offline download"}
        </h2>
        {state === "unsupported" ? (
          <p>
            Use a secure connection in a browser that allows local storage and
            service workers.
          </p>
        ) : (
          <p>
            {updated
              ? "Last downloaded " + new Date(updated).toLocaleString("en-GB")
              : calculatorRegistry.length +
                " calculators, planning tools and reference data"}
          </p>
        )}
        {message && <p>{message}</p>}
      </div>
      {state === "saving" && (
        <progress value={progress} max={100} aria-label="Download progress" />
      )}
      {(state === "idle" || state === "checking") && (
        <div className={styles.actions}>
          <button
            type="button"
            disabled={state === "checking"}
            aria-label={
              updated ? "Refresh download" : "Download for offline use"
            }
            onClick={save}
          >
            {updated ? (
              <>
                Refresh<span> download</span>
              </>
            ) : (
              <>
                Download<span> for offline use</span>
              </>
            )}
          </button>
          {updated && (
            <button type="button" aria-label="Remove download" onClick={remove}>
              Remove<span> download</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
