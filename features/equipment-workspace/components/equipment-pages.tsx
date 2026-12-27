import Link from "next/link";
import { UiIcon } from "@/components/design-system/ui-icon";
import styles from "./equipment-pages.module.css";

const pages = [
  ["/equipment", "Current setup", "equipment"],
  ["/rigs", "Saved rigs", "rigs"],
  ["/compare", "Compare", "compare"],
  ["/compatibility", "Compatibility", "check"],
] as const;

export function EquipmentPages({
  current,
}: {
  current: (typeof pages)[number][0];
}) {
  return (
    <nav className={styles.pages} aria-label="Equipment pages">
      {pages.map(([href, label, icon]) => (
        <Link
          key={href}
          href={href}
          aria-current={current === href ? "page" : undefined}
          prefetch={false}
        >
          <UiIcon name={icon} size={17} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
