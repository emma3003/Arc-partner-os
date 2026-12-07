"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { importMembershipCSV } from "@/app/actions/analytics";
import { parseCSV } from "@/lib/csv";

export function MembershipCsvImport() {
  const ref = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [replace, setReplace] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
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
            const r = await importMembershipCSV(rows, replace);
            setMsg(`Imported ${r.created} rows (${r.linked} linked to a partner)${r.skipped ? `, skipped ${r.skipped} with a bad date or number` : ""}.`);
            router.refresh();
          });
          e.target.value = "";
        }}
      />
      <button className="btn-secondary" disabled={pending} onClick={() => ref.current?.click()}>
        {pending ? "Importing…" : "Upload membership CSV"}
      </button>
      <label className="flex items-center gap-1.5 text-xs text-body">
        <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} /> Replace existing CSV data
      </label>
      <a className="text-xs text-accent underline" href="/membership-template.csv" download>
        Template
      </a>
      {msg && <span className="text-xs text-muted">{msg}</span>}
    </div>
  );
}
