"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

import styles from "./field.module.css";
import { fieldDescriptionIds } from "./field-message";
import type { FieldProps } from "./field-types";

export interface ComboboxOption {
  value: string;
  label: string;
  searchText?: string;
  detail?: string;
  manufacturer?: string;
  mode?: string | readonly string[];
  disabled?: boolean;
}

export interface ComboboxProps extends FieldProps {
  name: string;
  placeholder?: string;
  manufacturerLabel?: string;
  modeLabel?: string;
  allModesLabel?: string;
  selectedValue: string | null;
  options: readonly ComboboxOption[];
  noResultsText?: string;
  onSelectionChange(value: string | null): void;
}

function optionModes(option: ComboboxOption): readonly string[] {
  return typeof option.mode === "string" ? [option.mode] : (option.mode ?? []);
}

function choices(
  options: readonly ComboboxOption[],
  key: "manufacturer" | "mode",
) {
  return [
    ...new Set(
      options.flatMap((option) =>
        key === "mode" ? optionModes(option) : (option.manufacturer ?? []),
      ),
    ),
  ].sort();
}

function normalise(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replaceAll("×", "x")
    .replaceAll("μ", "µ")
    .replace(/\bcolor\b/g, "colour")
    .replace(/[-‐‑–\s]+/g, " ");
}

export function Combobox({
  id,
  label,
  description,
  error,
  disabled,
  required,
  name,
  placeholder = "Search options",
  manufacturerLabel,
  modeLabel,
  allModesLabel = "All modes",
  selectedValue,
  options,
  noResultsText = "No matching options",
  onSelectionChange,
}: ComboboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listboxId = `${inputId}-listbox`;
  const descriptionId = `${inputId}-description`;
  const errorId = `${inputId}-error`;
  const [open, setOpen] = useState(false);
  const [activeValue, setActiveValue] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [mode, setMode] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef(new Map<string, HTMLLIElement>());
  const selected = options.find((option) => option.value === selectedValue);
  const index = useMemo(
    () =>
      options.map((option) => {
        const label = normalise(option.label);
        const text = normalise(
          [
            label,
            option.detail,
            option.searchText,
            ...optionModes(option),
            option.mode === "Colour" ? "osc" : "",
          ].join(" "),
        );
        return { option, label, text, compact: text.replaceAll(" ", "") };
      }),
    [options],
  );
  const manufacturers = useMemo(
    () => choices(options, "manufacturer"),
    [options],
  );
  const modes = useMemo(() => choices(options, "mode"), [options]);
  const filteredOptions = useMemo(() => {
    const needle = normalise(query);
    const terms = needle.split(" ");
    const matches = index.filter(
      ({ option, text, compact }) =>
        (!manufacturer || option.manufacturer === manufacturer) &&
        (!mode || optionModes(option).includes(mode)) &&
        terms.every((term) =>
          /^\d$/.test(term)
            ? text.split(/\D+/).includes(term)
            : text.includes(term) || compact.includes(term),
        ),
    );
    // Keep catalogue order for equally good matches, with model names first.
    if (needle)
      matches.sort(
        (a, b) =>
          Number(b.label.includes(needle)) - Number(a.label.includes(needle)),
      );
    return matches.map(({ option }) => option);
  }, [index, manufacturer, mode, query]);
  const enabledOptions = filteredOptions.filter((option) => !option.disabled);
  const activeOption =
    enabledOptions.find((option) => option.value === activeValue) ??
    enabledOptions[0];
  const activeOptionId = activeOption
    ? `${inputId}-option-${activeOption.value}`
    : undefined;
  const describedBy = fieldDescriptionIds(
    description,
    error,
    descriptionId,
    errorId,
  );

  useEffect(() => {
    if (open) popupRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [open]);

  const activeKey = activeOption?.value;
  useEffect(() => {
    if (open && activeKey)
      optionRefs.current.get(activeKey)?.scrollIntoView?.({ block: "nearest" });
  }, [open, activeKey, query, manufacturer, mode]);

  function beginSearch() {
    if (!open) {
      setActiveValue(selectedValue);
      setOpen(true);
    }
  }

  function resetSearch() {
    setQuery("");
    setManufacturer("");
    setMode("");
    setActiveValue(selectedValue);
  }

  function close() {
    resetSearch();
    setOpen(false);
  }

  function moveActive(direction: 1 | -1) {
    if (!open) {
      beginSearch();
      return;
    }
    if (!activeOption) return;
    const index = enabledOptions.indexOf(activeOption);
    const next =
      (index + direction + enabledOptions.length) % enabledOptions.length;
    setActiveValue(enabledOptions[next]?.value ?? null);
  }

  function selectOption(option: ComboboxOption) {
    if (option.disabled) return;
    onSelectionChange(option.value);
    inputRef.current?.focus({ preventScroll: true });
    close();
  }

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={inputId}>
        {label}
      </label>
      <div
        className={styles.combobox}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) close();
        }}
        onKeyDown={(event) => {
          if (
            open &&
            event.key === "Escape" &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            inputRef.current?.focus({ preventScroll: true });
            close();
          }
        }}
      >
        <input
          aria-activedescendant={open ? activeOptionId : undefined}
          aria-autocomplete="list"
          aria-controls={open ? listboxId : undefined}
          aria-describedby={describedBy}
          aria-expanded={open}
          aria-invalid={Boolean(error)}
          aria-required={required}
          autoComplete="off"
          className={styles.comboboxInput}
          disabled={disabled}
          id={inputId}
          name={name}
          ref={inputRef}
          placeholder={placeholder}
          spellCheck={false}
          onFocus={beginSearch}
          onClick={beginSearch}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setActiveValue(null);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (
              !open &&
              event.key.length === 1 &&
              !event.metaKey &&
              !event.ctrlKey
            ) {
              // A keyboard user can begin a new search immediately after Enter or Escape.
              event.currentTarget.select();
            }
            switch (event.key) {
              case "ArrowDown":
              case "ArrowUp":
                event.preventDefault();
                moveActive(event.key === "ArrowDown" ? 1 : -1);
                break;
              case "Home":
              case "End":
                if (open && !query) {
                  event.preventDefault();
                  setActiveValue(
                    enabledOptions.at(event.key === "Home" ? 0 : -1)?.value ??
                      null,
                  );
                }
                break;
              case "Enter":
                event.preventDefault();
                if (!open) beginSearch();
                else if (activeOption) selectOption(activeOption);
                break;
            }
          }}
          role="combobox"
          type="text"
          value={open ? query : (selected?.label ?? "")}
        />
        <span aria-hidden="true" className={styles.comboboxChevron}>
          {open ? "↑" : "↓"}
        </span>
        {open ? (
          <div className={styles.popup} ref={popupRef}>
            {((manufacturerLabel && manufacturers.length > 1) ||
              (modeLabel && modes.length > 1)) && (
              <div className={styles.filters}>
                {manufacturerLabel && manufacturers.length > 1 && (
                  <select
                    aria-label={manufacturerLabel}
                    value={manufacturer}
                    onChange={(event) => {
                      setManufacturer(event.currentTarget.value);
                      setActiveValue(null);
                    }}
                  >
                    <option value="">All brands</option>
                    {manufacturers.map((brand) => (
                      <option key={brand}>{brand}</option>
                    ))}
                  </select>
                )}
                {modeLabel && modes.length > 1 && (
                  <select
                    aria-label={modeLabel}
                    value={mode}
                    onChange={(event) => {
                      setMode(event.currentTarget.value);
                      setActiveValue(null);
                    }}
                  >
                    <option value="">{allModesLabel}</option>
                    {modes.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                )}
              </div>
            )}
            <div className={styles.searchSummary}>
              <span role="status">
                {filteredOptions.length === 0
                  ? noResultsText
                  : `${filteredOptions.length} ${filteredOptions.length === 1 ? "result" : "results"}`}
              </span>
              {(query || manufacturer || mode) && (
                <button
                  type="button"
                  aria-label="Clear search and filters"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    resetSearch();
                    inputRef.current?.focus({ preventScroll: true });
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            <ul
              className={styles.listbox}
              id={listboxId}
              role="listbox"
              tabIndex={-1}
            >
              {filteredOptions.map((option) => {
                const active = option.value === activeOption?.value;
                const selected = option.value === selectedValue;
                const classNames = [
                  styles.option,
                  active ? styles.optionActive : "",
                  option.disabled ? styles.optionDisabled : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <li
                    aria-label={option.label}
                    aria-describedby={
                      option.detail || option.mode
                        ? `${inputId}-spec-${option.value}`
                        : undefined
                    }
                    aria-disabled={option.disabled || undefined}
                    aria-selected={selected}
                    className={classNames}
                    id={`${inputId}-option-${option.value}`}
                    key={option.value}
                    onClick={() => selectOption(option)}
                    onMouseDown={(event) => event.preventDefault()}
                    ref={(element) => {
                      if (element) {
                        optionRefs.current.set(option.value, element);
                      } else {
                        optionRefs.current.delete(option.value);
                      }
                    }}
                    role="option"
                  >
                    <span aria-hidden="true" className={styles.optionMarker}>
                      {active ? "›" : ""}
                    </span>
                    <span className={styles.optionBody}>
                      <span>{option.label}</span>
                      {(option.detail || option.mode) && (
                        <span
                          className={styles.optionDetail}
                          id={`${inputId}-spec-${option.value}`}
                        >
                          {option.mode && (
                            <>
                              <strong>{optionModes(option).join(" / ")}</strong>
                              {" · "}
                            </>
                          )}
                          {option.detail}
                        </span>
                      )}
                    </span>
                    {selected ? (
                      <span
                        aria-hidden="true"
                        className={styles.optionSelected}
                      >
                        ✓
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>
      {description ? (
        <p className={styles.description} id={descriptionId}>
          {description}
        </p>
      ) : null}
      {error ? (
        <p className={styles.error} id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
