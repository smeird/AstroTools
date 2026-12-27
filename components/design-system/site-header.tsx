"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  calculatorBySlug,
  calculatorGroups,
  calculatorRegistry,
  type CalculatorGroup,
} from "@/lib/calculator-registry";
import { rememberCalculator } from "@/features/calculator-discovery/use-calculator-library";
import { AstrotoolsLogo } from "./astrotools-logo";
import { CalculatorIcon, GroupIcon } from "./calculator-icon";
import { QuickSearch } from "./quick-search";
import { UiIcon } from "./ui-icon";
import { ViewModeToggle } from "./view-mode-toggle";
import { useHydrated } from "./use-hydrated";
import styles from "./site-header.module.css";

const workspaces = [
  ["/", "Dashboard", "dashboard"],
  ["/equipment", "My Equipment", "equipment"],
  ["/rigs", "My Rigs", "rigs"],
  ["/targets", "Target Catalogue", "targets"],
  ["/planner", "Tonight’s Planner", "planner"],
] as const;

const utilities = [
  ["/calculations", "Calculation report", "Report", "report"],
  ["/offline", "Offline access", "Offline", "offline"],
] as const;

const sidebarKey = "astrotools.sidebar.compact";

function Navigation({
  pathname,
  compact,
  onGroup,
  onNavigate,
  initialGroup,
}: {
  pathname: string;
  compact: boolean;
  onGroup?: (group: CalculatorGroup) => void;
  onNavigate?: () => void;
  initialGroup?: CalculatorGroup | undefined;
}) {
  const active = calculatorBySlug(pathname.split("/calculators/")[1] ?? "");
  const [expanded, setExpanded] = useState(initialGroup ?? active?.group);
  const ready = useHydrated();
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Keep the open group reachable on short screens without scrolling the page.
    const tools = list.current;
    const nav = tools?.closest("[data-scroll]");
    if (!tools || !nav) return;
    const target = tools.querySelector('[aria-current="page"]') ?? tools;
    const overflow =
      target.getBoundingClientRect().bottom -
      nav.getBoundingClientRect().bottom;
    if (overflow > 0)
      nav.scrollTop += Math.min(
        overflow,
        tools.getBoundingClientRect().top -
          nav.getBoundingClientRect().top -
          48,
      );
  }, [expanded, compact]);
  return (
    <nav className={styles.navigation} aria-label="Workspace">
      <div data-scroll className={styles.scroll}>
        <div className={styles.section}>Workspace</div>
        {workspaces.map(([url, label, icon]) => (
          <Link
            href={url}
            key={url}
            prefetch={false}
            onNavigate={() => onNavigate?.()}
            title={label}
            aria-label={label}
            data-active={
              (pathname === "/compare" && url === "/rigs") ||
              (pathname === "/compatibility" && url === "/equipment")
            }
            aria-current={pathname === url ? "page" : undefined}
          >
            <UiIcon name={icon} />
            <span>{label}</span>
          </Link>
        ))}
        <div className={styles.section}>Calculators</div>
        <a
          href={pathname === "/find" ? "#calculators" : "/find"}
          onClick={() => onNavigate?.()}
          title="All calculators"
          aria-label="All calculators"
          aria-current={pathname === "/find" ? "page" : undefined}
        >
          <UiIcon name="calculator" />
          <span>All calculators</span>
          <span className={styles.count}>{calculatorRegistry.length}</span>
        </a>
        {calculatorGroups.map((group) => {
          const open = !compact && group === expanded;
          return (
            <div key={group} data-group={group} className={styles.group}>
              <button
                type="button"
                aria-expanded={open}
                disabled={!ready}
                title={group}
                aria-label={group}
                data-active={active?.group === group}
                onClick={() => {
                  if (compact) onGroup?.(group);
                  else setExpanded(open ? undefined : group);
                }}
              >
                <GroupIcon group={group} />
                <span>{group}</span>
                <UiIcon name="chevron" size={15} />
              </button>
              {open && (
                <div className={styles.tools} ref={list}>
                  {calculatorRegistry
                    .filter((item) => item.group === group)
                    .map((item) => {
                      const href = `/calculators/${item.slug}`;
                      return (
                        <Link
                          key={item.slug}
                          href={href}
                          prefetch={false}
                          onNavigate={() => onNavigate?.()}
                          aria-current={href === pathname ? "page" : undefined}
                        >
                          <CalculatorIcon slug={item.slug} size={17} />
                          {item.name}
                        </Link>
                      );
                    })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className={styles.utilities}>
        {utilities.map(([url, label, short, icon]) => (
          <Link
            key={url}
            href={url}
            prefetch={false}
            aria-current={pathname === url ? "page" : undefined}
            title={label}
            aria-label={label}
            onNavigate={() => onNavigate?.()}
          >
            <UiIcon name={icon} size={18} />
            <span>{short}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      className={styles.brand}
      href="/"
      prefetch={false}
      aria-label="Astrotools home"
      onNavigate={() => onNavigate?.()}
    >
      <AstrotoolsLogo />
      <span>Astrotools</span>
    </Link>
  );
}

const tabletQuery = "(max-width: 1199px)";
function subscribeToWidth(update: () => void) {
  const media = matchMedia(tabletQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

export function SiteHeader() {
  const ready = useHydrated();
  const pathname = usePathname();
  const active = calculatorBySlug(pathname?.split("/calculators/")[1] ?? "");
  // The head script applies the saved width before the first paint.
  const [collapsed, setCollapsed] = useState(
    () =>
      typeof document !== "undefined" &&
      document.documentElement.hasAttribute("data-compact-sidebar"),
  );
  const tablet = useSyncExternalStore(
    subscribeToWidth,
    () => matchMedia(tabletQuery).matches,
    () => false,
  );
  const [drawerGroup, setDrawerGroup] = useState<CalculatorGroup | null>();
  const drawer = useRef<HTMLDialogElement>(null);
  const help = useRef<HTMLDialogElement>(null);
  const compact = tablet || (ready && collapsed);

  function toggleSidebar() {
    if (tablet) return openMenu(active?.group);
    document.documentElement.toggleAttribute(
      "data-compact-sidebar",
      !collapsed,
    );
    setCollapsed(!collapsed);
    try {
      localStorage.setItem(sidebarKey, String(!collapsed));
    } catch {
      /* Keep the selection for this session. */
    }
  }

  useEffect(() => {
    if (active) rememberCalculator(active.slug);
  }, [active]);

  function openMenu(group?: CalculatorGroup) {
    setDrawerGroup(group ?? null);
    drawer.current?.showModal();
  }
  const closeMenu = () => drawer.current?.close();
  const toggleLabel = compact ? "Expand sidebar" : "Collapse sidebar";
  return (
    <header className={styles.header}>
      <div className={styles.sidebar}>
        <Brand />
        <button
          className={styles.collapse}
          disabled={!ready}
          type="button"
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={toggleSidebar}
        >
          <UiIcon name="sidebar" />
        </button>
        <Navigation
          pathname={pathname}
          key={pathname}
          compact={compact}
          initialGroup={active?.group}
          onGroup={openMenu}
        />
      </div>

      <div className={styles.toolbar}>
        <button
          className={styles.menu}
          disabled={!ready}
          type="button"
          aria-label="Open navigation"
          aria-haspopup="dialog"
          onClick={() => openMenu(active?.group)}
        >
          <UiIcon name="menu" size={23} />
        </button>
        <div className={styles.mobileBrand}>
          <Brand />
        </div>
        <QuickSearch />
        <div className={styles.actions}>
          <ViewModeToggle />
          <button
            aria-label="Help and shortcuts"
            disabled={!ready}
            aria-haspopup="dialog"
            title="Help and shortcuts"
            type="button"
            onClick={() => help.current?.showModal()}
          >
            <UiIcon name="help" />
          </button>
        </div>
      </div>

      <dialog
        ref={drawer}
        onClose={(event) => {
          if (!event.currentTarget.open) setDrawerGroup(undefined);
        }}
        className={styles.drawer}
        aria-label="Navigation"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeMenu();
        }}
      >
        <div className={styles.drawerInner}>
          <div className={styles.drawerTop}>
            <Brand onNavigate={closeMenu} />
            <button
              type="button"
              onClick={closeMenu}
              aria-label="Close navigation"
            >
              <UiIcon name="close" />
            </button>
          </div>
          {drawerGroup !== undefined && (
            <Navigation
              key={`${pathname}:${drawerGroup}`}
              pathname={pathname}
              compact={false}
              onNavigate={closeMenu}
              initialGroup={drawerGroup ?? undefined}
            />
          )}
        </div>
      </dialog>
      <dialog
        className={styles.help}
        ref={help}
        aria-labelledby="workspace-help"
      >
        <div className={styles.drawerTop}>
          <h2 id="workspace-help">Help and shortcuts</h2>
          <button
            type="button"
            onClick={() => help.current?.close()}
            aria-label="Close help"
          >
            <UiIcon name="close" />
          </button>
        </div>
        <h3>Find a calculator</h3>
        <p>
          Press <kbd>Ctrl K</kbd> or <kbd>⌘ K</kbd> and type a question,
          quantity, page or target name. Try “M31” or “compare rigs”. Use the
          arrow keys and Enter to open a result. Escape closes the panel.
        </p>
        <h3>Reuse your equipment</h3>
        <p>
          Set up a rig in My Equipment to fill in compatible calculators. Open
          Calculation report to review the results together or print a PDF.
        </p>
        <h3>Keep your tools handy</h3>
        <p>
          Select the star on a calculator card to add it to Favourites. Your
          rig, favourites and recent calculators are saved in this browser when
          local storage is available.
        </p>
        <h3>Plan an observing session</h3>
        <p>
          Save a setup under My Equipment, choose an object from Target
          Catalogue and open Tonight’s Planner. Save a site and session there.
          Use Offline access before leaving home.
        </p>
        <h3>Change the view</h3>
        <p>
          The sun and moon switch between Academic and Presentation. Select the
          eye for a dim red view at the telescope.
        </p>
      </dialog>
    </header>
  );
}
