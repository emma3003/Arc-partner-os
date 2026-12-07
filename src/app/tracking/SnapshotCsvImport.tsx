"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { importSnapshotsCSV } from "@/app/actions/deals";
import { parseCSV } from "@/lib/csv";

export function SnapshotCsvImport() {
  const ref = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-2">
      <input
        ref={ref}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const rows = parseCSV(await f.text());
          start(async () => {
            const r = await importSnapshotsCSV(rows);
            setMsg(`Imported ${r.created} snapshots${r.skipped.length ? `, skipped ${r.skipped.length} (partner not found or bad date)` : ""}.`);
            router.refresh();
          });
          e.target.value = "";
        }}
      />
      <button className="btn-secondary" disabled={pending} onClick={() => ref.current?.click()}>
        {pending ? "Importing…" : "Import snapshots CSV"}
      </button>
      <a className="text-xs text-accent underline" href="/snapshots-template.csv" download>
        Template
      </a>
      {msg && <span className="text-xs text-muted">{msg}</span>}
    </div>
  );
}
