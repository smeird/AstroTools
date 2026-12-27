"use client";

import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { UiIcon } from "@/components/design-system/ui-icon";
import {
  findTarget,
  targets,
  TargetPicker,
} from "@/features/targets/target-picker";
import {
  SHARED_IMAGING_TRAIN_KEY,
  parseSharedImagingTrain,
  type SharedImagingTrain,
} from "@/features/shared-equipment/telescope-selection";
import {
  nightTrack,
  observingWindows,
  planCapture,
  totalSeconds,
} from "@/lib/calculations/observing-plan";
import {
  cameraSetup,
  elapsed,
  initialPlan,
  libraryKey,
  localToday,
  parseLibrary,
  planSchema,
  queueSchema,
  siteSchema,
  skySchema,
  trackSchema,
  zones,
  type Library,
  type Plan,
  type PlanningSite,
} from "./model";
import { NightChart, nightClock } from "./night-chart";
import {
  Brightness,
  DeleteButton,
  NumberField,
  SessionQueue,
} from "./controls";
import styles from "./planner.module.css";

type Startup = {
  plan: Plan;
  library: Library;
  train: SharedImagingTrain | null;
  warning: string;
};

function restore(): Startup {
  let warning = "";
  let library: Library = { sites: [], sessions: [] };
  let train: SharedImagingTrain | null = null;
  try {
    train = parseSharedImagingTrain(
      localStorage.getItem(SHARED_IMAGING_TRAIN_KEY) ?? "",
    );
    library = parseLibrary(localStorage.getItem(libraryKey));
  } catch {
    warning =
      "Local storage is blocked or unreadable. You can still calculate and export a plan.";
  }
  const targetId =
    new URLSearchParams(location.hash.slice(1)).get("target") ??
    new URLSearchParams(location.search).get("target");
  const target = findTarget(targetId);
  if (targetId && !target)
    warning += " The linked target was unavailable. Choose a target below.";
  const plan = initialPlan(train, target ?? targets[0]!, library.sites[0]);
  return { plan, train, library, warning };
}

// Some browsers include UTC in their supported time zone list.
const zoneOptions = Array.from(new Set(zones));

const destinations = [
  ["tonight", "Visibility", "clock"],
  ["sites", "Sites", "star"],
  ["sky", "Moon & sky", "moon"],
  ["session", "Exposures", "planner"],
  ["exports", "Save & export", "report"],
  ["sessions", "Saved sessions", "history"],
] as const;

function showSection(id: string) {
  const section = document.getElementById(id);
  section?.focus({ preventScroll: true });
  section?.scrollIntoView({ block: "start" });
}

// Handle scroll locally so section changes do not rerender the sky model.
function PlannerNavigation({ ready }: { ready: boolean }) {
  const bar = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState("tonight");
  useEffect(() => {
    if (!ready) return;
    function update() {
      // Date and target changes remount the sky panel. Read its current node.
      const sections = destinations
        .map(([id]) => document.getElementById(id))
        .filter((section) => section !== null);
      const cutoff =
        Math.max(0, bar.current?.getBoundingClientRect().bottom ?? 0) + 24;
      const visible = sections.filter((section) => {
        const rect = section.getBoundingClientRect();
        return rect.bottom > cutoff && rect.top < window.innerHeight;
      });
      // Sites and Moon share a row on wide screens. The final sections can
      // also share a viewport where scrolling is limited by the document end.
      const focused = visible.find((section) =>
        section.contains(document.activeElement),
      );
      const linked = visible.find(
        (section) => section.id === location.hash.slice(1),
      );
      const next = focused ?? linked ?? visible[0];
      if (next) setCurrent(next.id);
    }
    function follow() {
      const id = location.hash.slice(1);
      if (destinations.some(([key]) => key === id)) showSection(id);
      update();
    }
    const frame = requestAnimationFrame(follow);
    window.addEventListener("hashchange", follow);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    document.addEventListener("focusin", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", follow);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.removeEventListener("focusin", update);
    };
  }, [ready]);
  return (
    <nav ref={bar} aria-label="Night planning" className={styles.navigation}>
      {destinations.map(([id, label, icon]) => (
        <a
          key={id}
          href={"#" + id}
          aria-current={current === id ? "location" : undefined}
        >
          <UiIcon name={icon} size={17} />
          {label}
        </a>
      ))}
    </nav>
  );
}

export function Planner() {
  const [state, setState] = useState<Startup | null>(null);
  useEffect(() => {
    const restored = restore();
    startTransition(() => setState(restored));
  }, []);
  function updatePlan(patch: Partial<Plan>) {
    setState(
      (current) =>
        current && { ...current, plan: { ...current.plan, ...patch } },
    );
  }
  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <header className={styles.head}>
        <div>
          <h1>Tonight’s planner</h1>
          <p>Find dark hours, schedule exposures and export your session.</p>
        </div>
        <div className={styles.actions}>
          <Link prefetch={false} href="/targets">
            <UiIcon name="targets" size={16} />
            Target catalogue
          </Link>
          {state ? (
            <Link
              prefetch={false}
              href={
                "/calculators/field-of-view#target=" +
                encodeURIComponent(state.plan.target.id)
              }
            >
              Frame target <UiIcon name="arrow" size={16} />
            </Link>
          ) : (
            <a aria-disabled="true">
              Frame target <UiIcon name="arrow" size={16} />
            </a>
          )}
        </div>
      </header>
      <PlannerNavigation ready={state !== null} />
      {state ? (
        <Workspace state={state} updatePlan={updatePlan} />
      ) : (
        <div className={styles.workspace}>
          <p role="status" className={styles.panel}>
            Loading your observing plan…
          </p>
        </div>
      )}
    </main>
  );
}

const bearings = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
function sessionName(plan: Plan) {
  return (
    plan.name.trim() || (plan.target.name + " · " + plan.date).slice(0, 80)
  );
}

function Workspace({
  state,
  updatePlan,
}: {
  state: Startup;
  updatePlan: (patch: Partial<Plan>) => void;
}) {
  const { plan } = state;
  const [library, setLibrary] = useState(state.library);
  const [siteStatus, setSiteStatus] = useState("");
  const [sessionStatus, setSessionStatus] = useState("");
  const [libraryStatus, setLibraryStatus] = useState("");
  const { site, target } = plan;
  const { latitude, longitude, timeZone } = site;
  const { raDeg, decDeg } = target;
  const date = plan.date;
  const time = nightClock(timeZone);

  const active = state.train ? cameraSetup(state.train) : null;
  // A temporary blank site label or sky reading should not move the sky
  // chart while someone is editing a different section of the plan.
  const validSky = trackSchema.safeParse(plan).success;
  const validBrightness = skySchema.safeParse(plan).success;
  const points = useMemo(() => {
    if (!validSky) return [];
    try {
      return nightTrack(
        date,
        { latitude, longitude, timeZone },
        { raDeg, decDeg },
      );
    } catch {
      return [];
    }
  }, [date, latitude, longitude, timeZone, raDeg, decDeg, validSky]);
  const { darkness, visible, best, available } = observingWindows(
    points,
    site.horizon,
    plan.minimumAltitude,
    plan.minimumSeparation,
  );
  const samples = points.filter((p) =>
    visible.some((w) => w.start <= p.time && w.end >= p.time),
  );
  const proposed = sessionName(plan);
  const setup = queueSchema.safeParse(plan.queue);
  const capture =
    setup.success && points.length ? planCapture(setup.data, visible) : null;
  const selected = library.sites.find((s) => s.name === site.name.trim());

  function change(patch: Partial<Plan>) {
    updatePlan(patch);
    setSessionStatus("");
  }
  function editSite(patch: Partial<PlanningSite>) {
    change({ site: { ...site, ...patch } });
    setSiteStatus("");
  }
  function store(
    next: Library,
    notice: (text: string) => void,
    message: string,
  ) {
    try {
      // Refuse stale writes if another tab has saved or deleted an entry.
      const current = parseLibrary(localStorage.getItem(libraryKey));
      if (JSON.stringify(current) !== JSON.stringify(library)) {
        notice(
          "The library changed in another tab. Reload before saving to avoid replacing those changes.",
        );
        return;
      }
      if (next.sessions.length > 40 || next.sites.length > 40) {
        notice(
          "Your library holds 40 sites and 40 sessions. Delete an older entry first.",
        );
        return;
      }
      const encoded = JSON.stringify(next);
      localStorage.setItem(libraryKey, encoded);
      setLibrary(next);
      notice(message);
    } catch {
      notice(
        "Unable to save changes in this browser. Check local storage permissions and space.",
      );
    }
  }
  function saveSite() {
    const parsed = siteSchema.safeParse(site);
    if (!parsed.success) {
      setSiteStatus("Enter a valid name, position, sky reading and horizon.");
      return;
    }
    const next = [
      parsed.data,
      ...library.sites.filter((s) => s.name !== parsed.data.name),
    ];
    store(
      { ...library, sites: next },
      setSiteStatus,
      "Saved " + parsed.data.name + " in this browser.",
    );
  }
  function saveSession() {
    const parsed = planSchema.safeParse({ ...plan, name: proposed });
    if (!parsed.success) {
      setSessionStatus("Check your session name and settings.");
      return;
    }
    const next = [
      parsed.data,
      ...library.sessions.filter((s) => s.name !== proposed),
    ];
    store(
      { ...library, sessions: next },
      setSessionStatus,
      "Saved " + proposed + " in this browser.",
    );
  }

  return (
    <>
      <div className={styles.workspace}>
        {state.warning && (
          <p className={styles.error} role="status">
            {state.warning}
          </p>
        )}
        <section
          id="tonight"
          tabIndex={-1}
          className={styles.panel}
          aria-labelledby="night-heading"
        >
          <div className={styles.head}>
            <h2 id="night-heading">
              <UiIcon name="clock" />
              Night visibility
            </h2>
            <a className={styles.primary} href="#session">
              Plan exposures <UiIcon name="arrow" size={16} />
            </a>
          </div>
          <div className={styles.choices}>
            <TargetPicker
              value={target}
              onChange={(next) => change({ target: next })}
            />
            <label className={styles.field}>
              Evening date
              <input
                type="date"
                value={date}
                min="2000-01-01"
                max="2099-12-31"
                onChange={(e) => change({ date: e.target.value })}
              />
            </label>
            <button onClick={() => change({ date: localToday(timeZone) })}>
              Tonight
            </button>
            {library.sites.length ? (
              <label className={styles.field}>
                Observing site
                <select
                  value={
                    selected &&
                    JSON.stringify(site) === JSON.stringify(selected)
                      ? selected.name
                      : ""
                  }
                  onChange={(e) => {
                    const restored = library.sites.find(
                      (s) => s.name === e.target.value,
                    );
                    if (restored) editSite(restored);
                  }}
                >
                  <option value="" disabled>
                    {site.name || "Unsaved site"} · edited
                  </option>
                  {library.sites.map((s) => (
                    <option key={s.name}>{s.name}</option>
                  ))}
                </select>
              </label>
            ) : (
              <a href="#sites" className={styles.siteLink}>
                {site.name || "Unsaved site"} · Edit site{" "}
                <UiIcon name="chevron" size={16} />
              </a>
            )}
          </div>
          <div className={styles.location}>
            <span>
              J2000 · RA {target.raDeg.toFixed(3)}° · Dec{" "}
              {target.decDeg.toFixed(3)}°
            </span>
            {library.sites.length ? (
              <a href="#sites">
                Site and horizon <UiIcon name="chevron" size={14} />
              </a>
            ) : (
              <span>
                {latitude === 51.4779 && longitude === -0.0015
                  ? "Example location · "
                  : ""}
                {timeZone}
              </span>
            )}
          </div>
          {points.length ? (
            <NightChart
              key={date + timeZone + target.id}
              plan={plan}
              points={points}
              darkness={darkness}
              visible={visible}
              best={best}
            />
          ) : (
            <p className={styles.error} role="status">
              Choose a valid local evening from 2000 to 2099 and check the site,
              horizon and sky values below.
            </p>
          )}
          <div className={styles.fields}>
            <NumberField
              label="Minimum target altitude (°)"
              value={plan.minimumAltitude}
              min={0}
              max={90}
              onChange={(minimumAltitude) => change({ minimumAltitude })}
            />
            <NumberField
              label="Minimum Moon separation (°)"
              value={plan.minimumSeparation}
              min={0}
              max={180}
              onChange={(minimumSeparation) => change({ minimumSeparation })}
            />
          </div>
        </section>
        <div className={styles.columns}>
          <section
            id="sites"
            tabIndex={-1}
            aria-labelledby="sites-heading"
            className={styles.panel}
          >
            <h2 id="sites-heading">
              <UiIcon name="star" />
              Observing sites
            </h2>
            <p>
              Set the location for this plan. Your latest saved site opens
              first. Coordinates stay in this browser.
            </p>
            <div className={styles.fields}>
              <label className={styles.field}>
                Site name
                <input
                  maxLength={60}
                  required
                  value={site.name}
                  onChange={(e) => editSite({ name: e.target.value })}
                />
              </label>
              <label className={styles.field}>
                Time zone
                <select
                  value={timeZone}
                  onChange={(e) => editSite({ timeZone: e.target.value })}
                >
                  {zoneOptions.map((zone) => (
                    <option key={zone}>{zone}</option>
                  ))}
                </select>
              </label>
              <NumberField
                label="Latitude (° north)"
                min={-90}
                max={90}
                value={latitude}
                onChange={(n) => editSite({ latitude: n })}
              />
              <NumberField
                label="Longitude (° east)"
                min={-180}
                max={180}
                value={longitude}
                onChange={(n) => editSite({ longitude: n })}
              />
            </div>
            <p>
              Use negative values south of the equator and west of Greenwich.
            </p>
            <NumberField
              label="Moonless sky or SQM (mag/arcsec²)"
              min={10}
              max={25}
              value={site.sqm}
              onChange={(sqm) => editSite({ sqm })}
            />
            <p>
              Use your own moonless measurement. The starting value comes from
              the saved site, the active rig or a 20 mag/arcsec² example.
            </p>
            <details>
              <summary>Local horizon profile</summary>
              <p>
                Enter the elevation of obstructions in degrees at eight compass
                points. The limit is interpolated between bearings.
              </p>
              <div className={styles.four}>
                {bearings.map((name, i) => (
                  <NumberField
                    label={name + " (°)"}
                    key={name}
                    min={0}
                    max={90}
                    value={site.horizon[i]!}
                    onChange={(n) =>
                      editSite({
                        horizon: site.horizon.map((v, j) => (j === i ? n : v)),
                      })
                    }
                  />
                ))}
              </div>
            </details>
            <div className={styles.actions}>
              <button className={styles.primary} onClick={saveSite}>
                {selected ? "Update site" : "Save site"}
              </button>
              {selected && (
                <button onClick={() => editSite({ name: "" })}>
                  Save as new site
                </button>
              )}
              <a href="#tonight">
                View visibility <UiIcon name="arrow" size={16} />
              </a>
            </div>
            {siteStatus && <p role="status">{siteStatus}</p>}
            {library.sites.map((s) => (
              <div className={styles.record} key={s.name}>
                <div>
                  <strong>{s.name}</strong>
                  <p>{s.timeZone}</p>
                </div>
                <div className={styles.actions}>
                  <button
                    aria-label={"Use " + s.name}
                    onClick={() => {
                      editSite(s);
                      setSiteStatus("Using " + s.name + " for this plan.");
                    }}
                  >
                    Use
                  </button>
                  <DeleteButton
                    label={"site " + s.name}
                    remove={() =>
                      store(
                        {
                          ...library,
                          sites: library.sites.filter(
                            (other) => other.name !== s.name,
                          ),
                        },
                        setSiteStatus,
                        "Removed " +
                          s.name +
                          ". Saved sessions keep their copy.",
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </section>
          <Brightness
            key={date + timeZone + target.id}
            plan={plan}
            change={change}
            samples={validBrightness ? samples : []}
          />
        </div>
        <SessionQueue
          plan={plan}
          change={change}
          active={active}
          intervals={points.length ? visible : null}
          save={saveSession}
          notice={sessionStatus}
          existing={library.sessions.some((s) => s.name === proposed)}
        />
        <section
          className={styles.panel}
          id="sessions"
          tabIndex={-1}
          aria-labelledby="sessions-heading"
        >
          <h2 id="sessions-heading">
            <UiIcon name="history" />
            Saved sessions
          </h2>
          {library.sessions.length ? (
            <p>
              Open a session to edit it. Change its name to save a separate
              copy.
            </p>
          ) : (
            <div className={styles.record}>
              <p>
                No sessions saved yet. Keep the target, site, camera and filter
                queue together in this browser.
              </p>
              <a href="#exports" className={styles.primary}>
                Save this plan <UiIcon name="arrow" size={16} />
              </a>
            </div>
          )}
          {libraryStatus && <p role="status">{libraryStatus}</p>}
          {library.sessions.map((snapshot) => (
            <div key={snapshot.name} className={styles.record}>
              <div>
                <strong>{snapshot.name}</strong>
                <p>
                  {snapshot.date} · {snapshot.target.name} ·{" "}
                  {snapshot.site.name} · {snapshot.queue.rig}
                </p>
              </div>
              <div className={styles.actions}>
                <button
                  aria-label={"Open " + snapshot.name}
                  onClick={() => {
                    updatePlan(snapshot);
                    setSiteStatus("");
                    setSessionStatus("");
                    if (window.location.hash === "#tonight")
                      showSection("tonight");
                    else window.location.hash = "tonight";
                  }}
                >
                  Open
                </button>
                <DeleteButton
                  label={"session " + snapshot.name}
                  remove={() =>
                    store(
                      {
                        ...library,
                        sessions: library.sessions.filter(
                          (other) => other.name !== snapshot.name,
                        ),
                      },
                      setLibraryStatus,
                      "Removed " + snapshot.name + " from saved sessions.",
                    )
                  }
                />
              </div>
            </div>
          ))}
        </section>
      </div>
      {capture && (
        <section className={styles.print}>
          <h2>{proposed}</h2>
          <p>
            {date} · {site.name} · {timeZone}
          </p>
          <p>
            {target.name} · RA {raDeg.toFixed(4)}° · Dec {decDeg.toFixed(4)}°
            (J2000)
          </p>
          <p>
            {plan.queue.rig} · {plan.queue.width} × {plan.queue.height} px ·{" "}
            {plan.queue.bin}× binning
          </p>
          <h3>Night visibility</h3>
          <p>
            {elapsed(totalSeconds(darkness))} dark · {elapsed(available)} usable
            · minimum altitude {plan.minimumAltitude}° · Moon clearance{" "}
            {plan.minimumSeparation}°
          </p>
          {visible.map((w) => (
            <p key={w.start}>
              {time(w.start, true)} – {time(w.end, true)}
            </p>
          ))}
          <h3>Requested queue</h3>
          {plan.queue.rows.map((row, i) => (
            <p key={i}>
              {row.filter} · {row.count} × {row.seconds} s ·{" "}
              {elapsed(row.count * row.seconds)}
            </p>
          ))}
          <p>
            {elapsed(capture.integration)} integration ·{" "}
            {elapsed(capture.requiredSeconds)} with overhead ·{" "}
            {capture.storageGiB.toFixed(2)} GiB
          </p>
          <h3>
            Scheduled frames · {capture.fitted} of {capture.frames}
          </h3>
          {capture.blocks.map((b) => (
            <p key={b.start}>
              {time(b.start, true)} – {time(b.end, true)} ·{" "}
              {plan.queue.rows[b.row]!.filter} · {b.count} ×{" "}
              {plan.queue.rows[b.row]!.seconds} s
            </p>
          ))}
          <p>
            Five-minute visibility estimates exclude weather and meridian flips.
          </p>
        </section>
      )}
    </>
  );
}
