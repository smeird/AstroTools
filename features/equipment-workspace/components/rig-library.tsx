"use client";
import { EquipmentPages } from "./equipment-pages";
import { useState } from "react";
import Link from "next/link";
import type { FieldOfViewCatalogue } from "@/features/field-of-view/services/calculator-catalogue";
import { UiIcon } from "@/components/design-system/ui-icon";
import {
  changeRigs,
  decodeRig,
  namedRig,
  rigError,
  rigName,
  type SavedRig,
} from "../rig-library";
import { parseEquipmentState } from "../schemas/equipment-state";
import { publishEquipment } from "../publish-equipment";
import { useRigs } from "./use-rigs";
import styles from "./rig-library.module.css";

export function RigLibrary({ catalogue }: { catalogue: FieldOfViewCatalogue }) {
  const { rigs, setRigs, active, setActive, message, setMessage, ready } =
    useRigs();
  const [edit, setEdit] = useState<{
    item: SavedRig;
    action: "Rename" | "Duplicate" | "Delete";
  }>();
  function activate(item: SavedRig) {
    const parsed = parseEquipmentState(decodeRig(item.query), catalogue);
    if (parsed.notice)
      throw new Error("Check this bookmark in My Equipment before using it.");
    publishEquipment(parsed.state, parsed.rigName, parsed.site);
    setActive(item.query);
    setMessage(rigName(item) + " is now active across calculators.");
  }
  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <EquipmentPages current="/rigs" />
      <header>
        <div>
          <h1>My Rigs</h1>
          <p>
            Use a saved rig across all calculators. Save again in My Equipment
            to update a copy.
          </p>
        </div>
        {ready && !rigs.some((item) => item.query === active) && (
          <div className={styles.actions}>
            <Link prefetch={false} className={styles.primary} href="/equipment">
              <UiIcon name="equipment" />
              {active ? "Edit current setup" : "Set up a rig"}
            </Link>
          </div>
        )}
      </header>
      <p role="status">{message}</p>
      {active &&
        rigs.length > 0 &&
        !rigs.some((item) => item.query === active) && (
          <p className={styles.unsaved}>
            Your current setup differs from the saved copies. Save it in My
            Equipment before switching if you want to keep it.
          </p>
        )}
      {ready && !rigs.length && (
        <section className={styles.empty}>
          <UiIcon name="rigs" size={40} />
          <h2>Save your first setup</h2>
          <p>
            Open My Equipment, name the rig and choose Save rig. You can keep
            separate setups for wide fields and close-ups.
          </p>
        </section>
      )}
      <div className={styles.grid}>
        {rigs.map((item) => {
          const name = rigName(item);
          const selected = item.query === active;
          const params = decodeRig(item.query);
          return (
            <article key={item.query} aria-label={name} data-active={selected}>
              <div className={styles.head}>
                <UiIcon name="rigs" size={24} />
                <h2>{name}</h2>
                {selected && <strong>Active</strong>}
              </div>
              <p>
                {item.telescope} · {item.camera}
              </p>
              <dl>
                <div>
                  <dt>Native focal length</dt>
                  <dd>{params.get("f") ?? "—"} mm</dd>
                </div>
                <div>
                  <dt>Aperture</dt>
                  <dd>{params.get("a") ?? "—"} mm</dd>
                </div>
                <div>
                  <dt>Binning</dt>
                  <dd>{params.get("b") ?? "1"}×</dd>
                </div>
              </dl>
              <div className={styles.actions}>
                {selected ? (
                  <Link
                    className={styles.primary}
                    href="/planner"
                    prefetch={false}
                  >
                    Plan tonight <UiIcon name="arrow" size={16} />
                  </Link>
                ) : (
                  <button
                    className={styles.primary}
                    onClick={() => {
                      try {
                        activate(item);
                      } catch (err) {
                        setMessage(rigError(err));
                      }
                    }}
                  >
                    Use rig
                  </button>
                )}
                <Link href={"/equipment?" + item.query} prefetch={false}>
                  Edit equipment
                </Link>
              </div>
              {edit?.item === item ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    try {
                      const replacement =
                        edit.action === "Delete"
                          ? null
                          : namedRig(
                              item,
                              String(new FormData(e.currentTarget).get("name")),
                            );
                      const next = changeRigs(
                        edit.action === "Duplicate" ? null : item,
                        replacement,
                      );
                      setRigs(next);
                      setEdit(undefined);
                      if (edit.action === "Rename" && selected && replacement)
                        activate(replacement);
                      else
                        setMessage(
                          edit.action === "Delete"
                            ? "Removed " +
                                name +
                                ". The current equipment stays available."
                            : "Saved " + rigName(replacement!) + ".",
                        );
                    } catch (error) {
                      setMessage(rigError(error));
                    }
                  }}
                >
                  {edit.action !== "Delete" ? (
                    <label>
                      {edit.action} rig
                      <input
                        name="name"
                        required
                        maxLength={80}
                        defaultValue={
                          edit.action === "Rename"
                            ? name
                            : name.slice(0, 75) + " copy"
                        }
                      />
                    </label>
                  ) : (
                    <p>Remove {name} from this browser?</p>
                  )}
                  <div className={styles.actions}>
                    <button className={styles.primary}>
                      {edit.action === "Delete"
                        ? "Confirm deletion"
                        : "Save name"}
                    </button>
                    <button type="button" onClick={() => setEdit(undefined)}>
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className={styles.tools}>
                  {(["Rename", "Duplicate", "Delete"] as const).map(
                    (action) => (
                      <button
                        key={action}
                        onClick={() => {
                          setEdit({ item, action });
                          setMessage("");
                        }}
                      >
                        {action}
                      </button>
                    ),
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
}
