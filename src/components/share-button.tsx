"use client";
import { Share2 } from "lucide-react";
import { useState } from "react";

export function ShareButton({ url, title, label, copied }: { url: string; title: string; label: string; copied: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 font-semibold text-forest"
      onClick={async () => {
        try {
          if (navigator.share) await navigator.share({ title, url });
          else {
            await navigator.clipboard.writeText(url);
            setDone(true);
            setTimeout(() => setDone(false), 2500);
          }
        } catch {
          /* abgebrochen */
        }
      }}
    >
      <Share2 className="size-4" /> {done ? copied : label}
    </button>
  );
}
