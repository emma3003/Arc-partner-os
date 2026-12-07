"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { importPartnersCSV } from "@/app/actions/partners";
import { parseCSV } from "@/lib/csv";

export function CsvImport() {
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
          const file = e.target.files?.[0];
          if (!file) return;
          const rows = parseCSV(await file.text());
          start(async () => {
            const r = await importPartnersCSV(rows);
            setMsg(`Imported ${r.created}${r.skipped.length ? `, skipped ${r.skipped.length} (missing name or unknown category)` : ""}.`);
            router.refresh();
          });
          e.target.value = "";
        }}
      />
      <button className="btn-secondary" disabled={pending} onClick={() => ref.current?.click()} title="Columns: name, category, subcategory, website, location, fitScore, notes, suggestedRole">
        {pending ? "Importing…" : "Import CSV"}
      </button>
      <a className="text-xs text-accent underline" href="/partners-template.csv" download>
        Template
      </a>
      {msg && <span className="text-xs text-muted">{msg}</span>}
    </div>
  );
}
