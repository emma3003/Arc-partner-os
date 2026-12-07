"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { CommercialModelType, ContractStatus } from "@prisma/client";
import { deleteContract, saveContract, setContractStatus } from "@/app/actions/negotiation";
import type { ContractTerms, TemplateType } from "@/lib/contract";
import { memberPrice, type ModelParams } from "@/lib/models";
import { fmtDate, toDateInput } from "@/lib/format";

const TEMPLATES: Record<TemplateType, string> = { PILOT: "Pilot agreement", PARTNERSHIP: "Partnership agreement", AFFILIATE: "Affiliate agreement" };
const STATUS: Record<ContractStatus, string> = { DRAFT: "Draft", SENT: "Sent", SIGNED_ARC: "Signed by Arc", SIGNED_BOTH: "Signed by both" };

type Hero = { label: string; type: CommercialModelType; parameters: ModelParams; summary: string } | null;
type C = { id: string; templateType: string; status: ContractStatus; terms: ContractTerms; updatedAt: string };

function defaults(partnerName: string, hero: Hero): ContractTerms {
  const p = hero?.parameters ?? {};
  const start = new Date();
  start.setDate(start.getDate() + 14);
  return {
    partnerLegalName: partnerName,
    partnerAddress: "",
    arcLegalName: "",
    arcAddress: "",
    startDate: toDateInput(start),
    term: p.length ?? (hero?.type === "PILOT" ? "90 days" : "12 months"),
    memberPrice: hero && hero.type !== "BULK_SEATS" ? Math.round(memberPrice(hero.type, p)) : undefined,
    discountPct: p.discountPct,
    revSharePct: p.revSharePct,
    feePerMember: p.feePerMember,
    seatPrice: p.seatPrice,
    minimumVolume: p.minimumVolume,
    offerDescription: hero?.summary ?? "",
    successMeasures: "",
    paymentTerms: "30 days from the end of each calendar month, against a statement from Arc",
    noticePeriod: "30 days'",
    exclusivity: "This agreement is non-exclusive.",
    partnerSignatory: "",
    arcSignatory: "",
  };
}

const defaultTemplate = (hero: Hero): TemplateType => (hero?.type === "PILOT" ? "PILOT" : hero?.type === "AFFILIATE_FEE" ? "AFFILIATE" : "PARTNERSHIP");

export function ContractPanel({ partnerId, partnerName, hero, contracts }: { partnerId: string; partnerName: string; hero: Hero; contracts: C[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg">Contract</h2>
          <p className="text-sm text-muted">Once terms are agreed, fill in a template and download it as Word or PDF for both parties to sign.</p>
        </div>
        <button className="btn-secondary" onClick={() => setEditing("new")}>
          New contract
        </button>
      </div>
      <div className="rounded-xl border border-accent/40 bg-[#F6EDE7] p-3 text-sm text-ink">
        <b>Templates must be reviewed by a lawyer before use.</b> They are a starting point, not legal advice. Every generated file carries this warning at
        the top.
      </div>
      {editing === "new" && (
        <ContractForm
          partnerId={partnerId}
          initialType={defaultTemplate(hero)}
          initialTerms={defaults(partnerName, hero)}
          onDone={() => setEditing(null)}
        />
      )}
      {contracts.map((c) =>
        editing === c.id ? (
          <ContractForm key={c.id} partnerId={partnerId} id={c.id} initialType={c.templateType as TemplateType} initialTerms={c.terms} onDone={() => setEditing(null)} />
        ) : (
          <div key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line/70 p-3 text-sm">
            <span className="font-medium text-ink">{TEMPLATES[c.templateType as TemplateType] ?? c.templateType}</span>
            <span className="text-xs text-muted">updated {fmtDate(c.updatedAt)}</span>
            <select
              className="input w-auto py-1 text-xs"
              value={c.status}
              disabled={pending}
              onChange={(e) => start(async () => (await setContractStatus(c.id, e.target.value as ContractStatus), router.refresh()))}
            >
              {(Object.keys(STATUS) as ContractStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS[s]}
                </option>
              ))}
            </select>
            <a className="text-accent underline" href={`/api/contracts/${c.id}/docx`}>
              Word
            </a>
            <a className="text-accent underline" href={`/api/contracts/${c.id}/pdf`}>
              PDF
            </a>
            <button className="btn-ghost ml-auto py-1 text-xs" onClick={() => setEditing(c.id)}>
              Edit terms
            </button>
            <button
              className="btn-danger py-1 text-xs"
              onClick={() => {
                if (confirm("Delete this contract?")) start(async () => (await deleteContract(c.id), router.refresh()));
              }}
            >
              Delete
            </button>
          </div>
        ),
      )}
    </div>
  );
}

const FIELDS: { k: keyof ContractTerms; l: string; num?: boolean; long?: boolean; date?: boolean }[] = [
  { k: "partnerLegalName", l: "Partner legal name" },
  { k: "partnerAddress", l: "Partner registered address" },
  { k: "arcLegalName", l: "Arc legal entity" },
  { k: "arcAddress", l: "Arc registered address" },
  { k: "startDate", l: "Start date", date: true },
  { k: "term", l: "Term" },
  { k: "memberPrice", l: "Member price (£/yr)", num: true },
  { k: "discountPct", l: "Member discount (%)", num: true },
  { k: "revSharePct", l: "Revenue share to partner (%)", num: true },
  { k: "feePerMember", l: "Fee per member to partner (£)", num: true },
  { k: "seatPrice", l: "Seat price (£)", num: true },
  { k: "minimumVolume", l: "Minimum / target volume", num: true },
  { k: "noticePeriod", l: "Notice period" },
  { k: "partnerSignatory", l: "Partner signatory" },
  { k: "arcSignatory", l: "Arc signatory" },
  { k: "offerDescription", l: "Offer description", long: true },
  { k: "successMeasures", l: "Success measures", long: true },
  { k: "paymentTerms", l: "Payment terms", long: true },
  { k: "exclusivity", l: "Exclusivity", long: true },
];

function ContractForm({ partnerId, id, initialType, initialTerms, onDone }: { partnerId: string; id?: string; initialType: TemplateType; initialTerms: ContractTerms; onDone: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [type, setType] = useState<TemplateType>(initialType);
  const [t, setT] = useState<ContractTerms>(initialTerms);
  return (
    <div className="space-y-3 rounded-xl bg-bg p-4">
      <div>
        <label className="label">Template</label>
        <select className="input w-auto" value={type} onChange={(e) => setType(e.target.value as TemplateType)}>
          {(Object.keys(TEMPLATES) as TemplateType[]).map((k) => (
            <option key={k} value={k}>
              {TEMPLATES[k]}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FIELDS.map((f) => (
          <div key={f.k} className={f.long ? "sm:col-span-2 lg:col-span-3" : ""}>
            <label className="label">{f.l}</label>
            {f.long ? (
              <textarea className="input min-h-16" value={(t[f.k] as string) ?? ""} onChange={(e) => setT({ ...t, [f.k]: e.target.value })} />
            ) : (
              <input
                className="input"
                type={f.num ? "number" : f.date ? "date" : "text"}
                step="any"
                value={(t[f.k] as string | number | undefined) ?? ""}
                onChange={(e) => setT({ ...t, [f.k]: f.num ? (e.target.value === "" ? undefined : Number(e.target.value)) : e.target.value })}
              />
            )}
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">Leave money fields empty if they don't apply. Internal economics are never part of a contract.</p>
      <div className="flex gap-2">
        <button
          className="btn-primary"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await saveContract(partnerId, { id, templateType: type, terms: t });
              onDone();
              router.refresh();
            })
          }
        >
          Save contract
        </button>
        <button className="btn-ghost" onClick={onDone}>
          Cancel
        </button>
      </div>
    </div>
  );
}
