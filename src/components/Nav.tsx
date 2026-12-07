"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";

const ITEMS = [
  ["Dashboard", "/"],
  ["Archetype", "/archetype"],
  ["Sourcing", "/sourcing"],
  ["Briefs", "/briefs"],
  ["Negotiation", "/negotiation"],
  ["Tracking", "/tracking"],
  ["Maintaining", "/maintaining"],
  ["Analytics", "/analytics"],
  ["Calendar & News", "/calendar"],
  ["Launch kit", "/launch-kit"],
  ["Settings", "/settings"],
] as const;

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  if (path === "/login") return null;
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <header className="sticky top-0 z-30 px-3 pt-3 md:px-5">
      <div className="mx-auto flex max-w-[1400px] items-center gap-6 rounded-[24px] border border-line/50 bg-card/90 px-5 py-3 backdrop-blur md:px-6">
        <Link href="/" aria-label="Arc Partner OS home" className="shrink-0">
          <span className="hidden xl:inline"><Logo /></span><span className="xl:hidden"><Logo sub={false} /></span>
        </Link>
        <nav className="hidden flex-1 flex-wrap justify-end gap-0 lg:flex xl:gap-0.5">
          {ITEMS.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className={`rounded-xl px-2 py-1.5 text-[13px] transition-colors xl:px-3 xl:text-[14px] ${isActive(href) ? "bg-panel/70 text-ink" : "text-muted hover:text-ink"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <button className="btn-secondary ml-auto py-1.5 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && (
        <nav className="mx-auto mt-2 grid max-w-[1400px] grid-cols-2 gap-1 rounded-[24px] border border-line/50 bg-card p-3 sm:grid-cols-3 lg:hidden">
          {ITEMS.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={`rounded-xl px-3 py-2.5 text-sm ${isActive(href) ? "bg-panel/80 text-ink" : "text-body"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
