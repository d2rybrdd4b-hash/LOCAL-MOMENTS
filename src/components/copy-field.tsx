"use client";
import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function CopyField({ value, label }: { value: string; label: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex gap-2">
        <input readOnly value={value} className="field font-mono text-sm" onFocus={(e) => e.currentTarget.select()} aria-label={label} />
        <button
          type="button"
          className="btn btn-secondary shrink-0"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setOk(true);
              setTimeout(() => setOk(false), 2000);
            } catch {
              /* Zwischenablage nicht verfügbar */
            }
          }}
        >
          {ok ? <Check className="size-4" /> : <Copy className="size-4" />} {ok ? "Kopiert" : "Kopieren"}
        </button>
      </div>
    </div>
  );
}
