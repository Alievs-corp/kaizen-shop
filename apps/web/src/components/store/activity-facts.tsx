import type { ReactNode } from "react";

export type Fact = { label: string; value: ReactNode };

export function ActivityFacts({ facts }: { facts: readonly Fact[] }) {
  return (
    <dl className="overflow-hidden rounded-cel border-2 border-ink">
      {facts.map(({ label, value }) => (
        <div key={label} className="grid gap-x-4 gap-y-0.5 px-4 py-3 odd:bg-mist sm:grid-cols-[9rem_1fr]">
          <dt className="font-bold text-ink-soft">{label}</dt>
          <dd className="min-w-0 font-extrabold break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ActivityText({ title, text }: { title: string; text: string }) {
  if (!text) return null;
  return (
    <section className="border-t-2 border-ink pt-6">
      <h2 className="display mb-3 text-3xl">{title}</h2>
      <p className="leading-relaxed font-medium break-words whitespace-pre-line text-ink-soft">{text}</p>
    </section>
  );
}
