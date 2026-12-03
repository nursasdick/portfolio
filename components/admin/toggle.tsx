"use client";

import { LoaderCircle } from "lucide-react";

// An On/Off switch (used in Admin > Blog settings and elsewhere).
export function Toggle({
  label,
  checked,
  saving,
  onChange,
  strong = false,
}: {
  label: string;
  checked: boolean;
  saving: boolean;
  onChange: () => void;
  strong?: boolean;
}) {
  return (
    <label className="inline-flex shrink-0 cursor-pointer items-center gap-2.5 text-sm">
      {strong && <span className="font-semibold">{label}</span>}
      {saving && <LoaderCircle className="size-4 animate-spin text-muted" aria-hidden />}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={strong ? undefined : label}
        disabled={saving}
        onClick={onChange}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-60 ${
          checked ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
        }`}
      >
        <span
          className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5.5" : "translate-x-0.5"
          }`}
        />
      </button>
      <span className="w-6 text-xs font-semibold text-muted">{checked ? "On" : "Off"}</span>
    </label>
  );
}
