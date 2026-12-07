"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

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
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1400px] items-center gap-6 px-5 py-3 md:px-8">
        <Link href="/" className="text-xl font-bold tracking-tight text-ink">
          Arc<span className="ml-2 text-xs font-medium text-muted">Partner OS</span>
        </Link>
        <nav className="hidden flex-1 flex-wrap gap-1 lg:flex">
          {ITEMS.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className={`rounded-full px-3 py-1.5 text-sm ${isActive(href) ? "bg-ink text-white" : "text-body hover:bg-panel"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <button className="btn-ghost ml-auto lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && (
        <nav className="grid grid-cols-2 gap-1 px-5 pb-4 lg:hidden">
          {ITEMS.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={`rounded-xl px-3 py-2 text-sm ${isActive(href) ? "bg-ink text-white" : "bg-card text-body"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
