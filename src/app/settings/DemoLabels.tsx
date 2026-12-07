"use client";
import { useTransition } from "react";
import { setDemoLabels } from "@/app/actions/settings";

export function DemoLabels({ on }: { on: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className={on ? "chip-optimal" : "chip"}>{on ? "Labels on" : "Labels off"}</span>
      <button className="btn-secondary" disabled={pending} onClick={() => start(() => setDemoLabels(!on))}>
        {on ? "Turn off prototype labels" : "Turn prototype labels back on"}
      </button>
    </div>
  );
}
