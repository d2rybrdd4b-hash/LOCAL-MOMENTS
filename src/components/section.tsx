import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function SectionHead({ title, sub, href, linkLabel, icon }: { title: string; sub?: string; href?: string; linkLabel?: string; icon?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon}
        <div>
          <h2 className="text-[28px] leading-tight font-bold sm:text-[34px]">{title}</h2>
          {sub && <p className="mt-1 text-[16px] text-muted">{sub}</p>}
        </div>
      </div>
      {href && linkLabel && (
        <Link href={href} className="inline-flex items-center gap-1.5 font-semibold text-forest hover:underline">
          {linkLabel} <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

export function EmptyState({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-sage-dark bg-paper/60 px-6 py-10 text-center">
      <svg viewBox="0 0 64 28" className="mx-auto h-7 w-auto text-olive-light" fill="none" aria-hidden>
        <path d="M2 26 L20 6 L28 15 L36 4 L62 26" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <p className="mt-3 font-display text-xl font-bold">{title}</p>
      {sub && <p className="mx-auto mt-1 max-w-md text-muted">{sub}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
