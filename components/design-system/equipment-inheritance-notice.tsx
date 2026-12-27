import Link from "next/link";
import type { ReactNode } from "react";

import styles from "./equipment-inheritance-notice.module.css";
import { UiIcon } from "./ui-icon";

export function InputSourceNotice({
  label = "Input sources",
  equipmentLabel,
  children,
  editEquipment = false,
}: {
  label?: string;
  equipmentLabel?: string | null;
  children: ReactNode;
  editEquipment?: boolean;
}) {
  return (
    <div className={styles.notice} role="note">
      <details data-testid={equipmentLabel ? "shared-equipment" : undefined}>
        <summary>
          <UiIcon name="chevron" size={16} />
          <span>
            {equipmentLabel ? `Saved rig · ${equipmentLabel}` : label}
          </span>
        </summary>
        <div className={styles.detail}>{children}</div>
      </details>
      <Link
        href="/equipment"
        prefetch={false}
        aria-label={
          editEquipment ? "Edit these values in My Equipment" : undefined
        }
      >
        My Equipment <UiIcon name="arrow" size={16} />
      </Link>
    </div>
  );
}

export function EquipmentInheritanceNotice({
  appliedFields,
  equipmentLabel,
  editEquipment,
}: {
  appliedFields: readonly string[];
  equipmentLabel: string | null;
  editEquipment?: boolean;
}) {
  return (
    <InputSourceNotice
      equipmentLabel={equipmentLabel}
      editEquipment={editEquipment ?? false}
    >
      {equipmentLabel ? (
        appliedFields.length ? (
          `Applied from equipment: ${appliedFields.join(", ")}.`
        ) : (
          "This calculator uses specialist measurements that are not stored in the equipment profile."
        )
      ) : appliedFields.length ? (
        <>
          Enter values here or use My Equipment to supply{" "}
          {appliedFields.join(", ")}.
        </>
      ) : (
        <>Enter the measurements for this calculator directly in Inputs.</>
      )}
    </InputSourceNotice>
  );
}
