"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type Step = { title: string; body: string; href?: string; cta?: string };

/** A short guided path for first-time visitors. Dismissal is remembered on this device. */
export function StartHere({ steps }: { steps: Step[] }) {
  const [hidden, setHidden] = useState<boolean | null>(null);
  useEffect(() => setHidden(localStorage.getItem("arc-tour-hidden") === "1"), []);
  if (hidden === null) return null;
  if (hidden)
    return (
      <button className="kicker hover:text-ink" onClick={() => (localStorage.removeItem("arc-tour-hidden"), setHidden(false))}>
        Show the two-minute tour
      </button>
    );
  return (
    <section className="card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="kicker">Start here · two-minute tour</div>
          <h2 className="mt-2 text-2xl font-normal tracking-[-0.02em]">
            <span className="text-taupe">How I&apos;d run</span> Arc&apos;s partnerships
          </h2>
        </div>
        <button className="btn-ghost text-xs" onClick={() => (localStorage.setItem("arc-tour-hidden", "1"), setHidden(true))}>
          Hide tour
        </button>
      </div>
      <ol className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {steps.map((s, i) => (
          <li key={s.title} className="flex flex-col rounded-[20px] bg-bg p-4">
            <div className="font-mono text-xs text-taupe">{String(i + 1).padStart(2, "0")}</div>
            <div className="mt-2 font-medium text-ink">{s.title}</div>
            <p className="mt-1 flex-1 text-sm">{s.body}</p>
            {s.href && (
              <Link href={s.href} className="btn-secondary mt-3 self-start py-1.5 text-xs">
                {s.cta ?? "Open"} →
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
