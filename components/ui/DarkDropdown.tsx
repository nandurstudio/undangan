"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type DarkDropdownOption = {
  value: string;
  label: string;
  sublabel?: string;
  group?: string;
};

export function DarkSelect({
  value,
  options,
  onChange,
  placeholder = "Pilih...",
  ariaLabel,
  className = "",
  buttonClassName = "",
  menuClassName = "",
  direction = "down",
  searchable = false,
  searchPlaceholder = "Cari...",
}: {
  value: string;
  options: DarkDropdownOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  direction?: "down" | "up";
  searchable?: boolean;
  searchPlaceholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    if (open && searchable) {
      const t = window.setTimeout(() => searchInputRef.current?.focus(), 30);
      return () => window.clearTimeout(t);
    }
  }, [open, searchable]);

  const selected = options.find((o) => o.value === value);
  const q = search.trim().toLowerCase();
  const filteredOptions =
    searchable && q
      ? options.filter(
          (o) =>
            o.label.toLowerCase().includes(q) ||
            (o.sublabel ?? "").toLowerCase().includes(q) ||
            o.value === "__OTHER__",
        )
      : options;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => {
          if (open) setSearch("");
          setOpen((prev) => !prev);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition cursor-pointer ${
          open
            ? "border-[#c69a2f] bg-black/70 text-white ring-1 ring-[#c69a2f]/30"
            : "border-white/15 bg-black/50 text-white hover:border-[#c69a2f]/45"
        } ${buttonClassName}`}
      >
        <span className="truncate font-medium">
          {selected ? selected.label : <span className="text-white/45">{placeholder}</span>}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#edd58c]/80 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 right-0 z-50 min-w-[180px] overflow-hidden rounded-2xl border border-[#c69a2f]/45 bg-[#0d0f12] p-1.5 shadow-[0_18px_42px_rgba(0,0,0,0.82)] ${
            direction === "up" ? "bottom-full mb-1.5" : "top-full mt-1.5"
          } ${menuClassName}`}
        >
          {searchable && (
            <div className="relative mb-1.5 px-0.5">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border border-white/15 bg-black/60 pl-8 pr-2.5 py-1.5 text-xs text-white placeholder:text-white/35 focus:border-[#c69a2f] focus:outline-none"
              />
            </div>
          )}
          <div className="max-h-60 space-y-0.5 overflow-y-auto scrollbar-thin">
            {filteredOptions.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition cursor-pointer ${
                    isSelected
                      ? "border border-[#c69a2f]/40 bg-[#c69a2f]/15 text-[#edd58c]"
                      : "text-white/90 hover:bg-white/[0.06]"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold leading-tight">{opt.label}</p>
                    {opt.sublabel && (
                      <p className="mt-0.5 truncate text-[10.5px] text-white/50">{opt.sublabel}</p>
                    )}
                  </div>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#edd58c]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function DarkMultiSelect({
  selectedValues,
  options,
  onToggle,
  onClear,
  placeholder,
  ariaLabel,
  className = "",
  menuClassName = "",
  align = "left",
}: {
  selectedValues: string[];
  options: DarkDropdownOption[];
  onToggle: (value: string) => void;
  onClear?: () => void;
  placeholder: string;
  ariaLabel?: string;
  className?: string;
  menuClassName?: string;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const selectedLabels = options
    .filter((o) => selectedValues.includes(o.value))
    .map((o) => o.label);

  const buttonText =
    selectedLabels.length === 0
      ? placeholder
      : selectedLabels.length <= 2
        ? selectedLabels.join(" + ")
        : `${selectedLabels.length} filter aktif`;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition cursor-pointer ${
          selectedValues.length > 0
            ? "border-[#c69a2f]/60 bg-[#c69a2f]/10 text-[#edd58c]"
            : open
              ? "border-[#c69a2f] bg-black/70 text-white"
              : "border-white/15 bg-black/50 text-white hover:border-[#c69a2f]/45"
        }`}
      >
        <span className="truncate font-medium">{buttonText}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#edd58c]/80 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute z-50 mt-1.5 min-w-[230px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#c69a2f]/45 bg-[#0d0f12] p-1.5 shadow-[0_18px_42px_rgba(0,0,0,0.85)] ${
            align === "right" ? "right-0 left-auto" : "left-0 right-0"
          } ${menuClassName}`}
        >
          <div className="max-h-72 space-y-0.5 overflow-y-auto scrollbar-thin">
            {onClear && (
              <button
                type="button"
                onClick={() => {
                  onClear();
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                  selectedValues.length === 0
                    ? "bg-[#c69a2f]/15 text-[#edd58c]"
                    : "text-white/75 hover:bg-white/[0.06]"
                }`}
              >
                <span>{placeholder}</span>
                {selectedValues.length === 0 && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#edd58c]" />
                )}
              </button>
            )}

            {options.map((opt, idx) => {
              const isSelected = selectedValues.includes(opt.value);
              const showGroup = Boolean(
                opt.group && (idx === 0 || options[idx - 1]?.group !== opt.group),
              );
              return (
                <div key={opt.value}>
                  {showGroup && (
                    <p className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#c69a2f]/80">
                      {opt.group}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggle(opt.value)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition cursor-pointer ${
                      isSelected
                        ? "border border-[#c69a2f]/40 bg-[#c69a2f]/15 text-[#edd58c]"
                        : "text-white/90 hover:bg-white/[0.06]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold leading-tight">{opt.label}</p>
                      {opt.sublabel && (
                        <p className="mt-0.5 truncate text-[10.5px] text-white/50">
                          {opt.sublabel}
                        </p>
                      )}
                    </div>
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        isSelected
                          ? "border-[#edd58c] bg-[#edd58c] text-black"
                          : "border-white/25 bg-black/40"
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
