"use client";

import { startTransition, useEffect, useState } from "react";
import { Combobox } from "@/components/design-system";
import {
  findTarget,
  readSavedTargets,
  targets,
  type PlanningTarget,
} from "./catalogue";

export { targets, findTarget, type PlanningTarget } from "./catalogue";

export function TargetPicker({
  value,
  onChange,
}: {
  value: PlanningTarget | null;
  onChange: (target: PlanningTarget) => void;
}) {
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    startTransition(() => setSaved(readSavedTargets()));
  }, []);
  const options = Array.from(
    new Set([
      ...saved,
      ...(value ? [value.id] : []),
      ...targets.map((t) => t.id),
    ]),
  ).flatMap((id) => {
    const target = findTarget(id);
    if (!target) return [];
    return [
      {
        value: id,
        label: target.name,
        searchText: target.search,
        detail: [
          saved.includes(id) ? "Saved" : "",
          target.category,
          target.constellation,
        ]
          .filter(Boolean)
          .join(" · "),
      },
    ];
  });
  return (
    <Combobox
      label="Target"
      name="target"
      placeholder="Search by object name or ID"
      options={options}
      selectedValue={value?.id ?? null}
      onSelectionChange={(id) => {
        const next = findTarget(id);
        if (next) onChange(next);
      }}
    />
  );
}
