"use client";
import { useState, useTransition } from "react";
import { resetSampleData } from "@/app/actions/settings";

export function ResetData() {
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input className="input w-48" placeholder="Type RESET" value={text} onChange={(e) => setText(e.target.value)} />
      <button
        className="btn-danger border border-bad/30"
        disabled={text !== "RESET" || pending}
        onClick={() =>
          start(async () => {
            await resetSampleData(text);
            setDone(true);
            setText("");
          })
        }
      >
        {pending ? "Resetting…" : "Reset & load sample data"}
      </button>
      {done && <span className="text-sm text-ok">Done.</span>}
    </div>
  );
}
