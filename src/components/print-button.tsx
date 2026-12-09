"use client";
import { Printer } from "lucide-react";

export function PrintButton({ label = "Drucken", className = "btn btn-ghost btn-sm" }: { label?: string; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      <Printer className="size-4" /> {label}
    </button>
  );
}
