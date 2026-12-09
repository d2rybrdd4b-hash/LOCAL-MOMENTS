import Image from "next/image";

export function AuthShell({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="container-page grid gap-10 py-10 lg:grid-cols-2 lg:py-16">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-4xl font-bold">{title}</h1>
        {sub && <p className="mt-2 text-muted">{sub}</p>}
        <div className="card mt-6 p-6">{children}</div>
      </div>
      <div className="relative hidden min-h-[520px] overflow-hidden rounded-[24px] lg:block">
        <Image src="/demo/sonnenaufgang-wanderin.jpg" alt="" fill sizes="600px" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/80 to-transparent" />
        <p className="absolute right-8 bottom-8 left-8 font-display text-3xl leading-tight font-bold text-white">Weniger scrollen.<br />Mehr erleben.</p>
      </div>
    </div>
  );
}
