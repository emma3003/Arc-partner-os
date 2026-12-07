import { prisma } from "@/lib/db";
import { aiEnabled, AI_MODEL } from "@/lib/ai";
import { PageHeader } from "@/components/ui";
import { ResetData } from "./ResetData";
import { DemoLabels } from "./DemoLabels";
import { demoLabelsOn } from "@/lib/demo";
import { signOut } from "@/app/actions/settings";

export default async function SettingsPage() {
  const [partners, contacts, outreach, labels] = await Promise.all([prisma.partner.count(), prisma.contact.count(), prisma.outreach.count(), demoLabelsOn()]);
  const authOn = Boolean(process.env.APP_PASSWORD);
  const Row = ({ label, ok, detail }: { label: string; ok: boolean; detail: string }) => (
    <div className="flex items-start justify-between gap-4 border-b border-line/60 py-3 last:border-0">
      <div>
        <div className="font-medium text-ink">{label}</div>
        <div className="text-sm text-muted">{detail}</div>
      </div>
      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${ok ? "bg-lime text-ok" : "bg-[#F4EBD6] text-warn"}`}>{ok ? "On" : "Off"}</span>
    </div>
  );
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Settings" subtitle="Connections and data. Keys are set as environment variables in Vercel, never typed into the app." />
      <div className="card">
        <Row label="Database" ok detail={`Connected. ${partners} partners, ${contacts} contacts, ${outreach} outreach records.`} />
        <Row
          label="AI (Anthropic API)"
          ok={aiEnabled()}
          detail={aiEnabled() ? `Using ${AI_MODEL}.` : "Add ANTHROPIC_API_KEY in Vercel → Project → Settings → Environment Variables, then redeploy. Paid, usage-based."}
        />
        <Row label="Password login" ok={authOn} detail={authOn ? "APP_PASSWORD is set." : "Set APP_PASSWORD in Vercel to require a password. Strongly recommended once deployed."} />
        <Row label="Google Places auto-pull" ok={false} detail="Phase 4. Paid Google API; I'll ask before adding it." />
        <Row label="News feeds (RSS)" ok={false} detail="Phase 4. Sample feed is used until then." />
      </div>
      {authOn && (
        <form action={signOut}>
          <button className="btn-secondary">Sign out</button>
        </form>
      )}
      <div className="card space-y-3">
        <h2 className="text-lg">Export</h2>
        <p className="text-sm">Download your data as CSV (opens in Excel, Numbers or Google Sheets). Internal economics are left out.</p>
        <div className="flex flex-wrap gap-2">
          {[
            ["partners", "Partners"],
            ["contacts", "Contacts"],
            ["outreach", "Outreach"],
            ["snapshots", "Performance snapshots"],
          ].map(([k, l]) => (
            <a key={k} href={`/api/export/${k}`} className="btn-secondary">
              {l}
            </a>
          ))}
        </div>
      </div>
      <div className="card space-y-3">
        <h2 className="text-lg">Demo data</h2>
        <p className="text-sm">
          Wipes everything and reloads the demo partners, briefs, outreach, deals, events and news. The brands are real; all deal history, results,
          conversations and lost reasons are illustrative so the tracking and analytics screens have something to show.
        </p>
        <ResetData />
        <div className="border-t border-line pt-3">
          <div className="label">Prototype labels</div>
          <p className="mb-2 text-sm">
            While demo data is loaded, a banner on every page and a footer on partner update files say the figures are illustrative. Turn them off once
            you&apos;ve replaced the demo data with real partners. Loading demo data turns them back on.
          </p>
          <DemoLabels on={labels} />
        </div>
      </div>
      <div className="card text-sm">
        <h2 className="mb-2 text-lg">Data rules</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Store only work contact details. Delete a contact from its partner page (UK GDPR erasure).</li>
          <li>Never scrape LinkedIn. Contacts are typed in or come from compliant sources.</li>
          <li>AI output is always editable and marked unverified until you check it.</li>
          <li>Internal economics never appear on partner-facing outputs.</li>
        </ul>
      </div>
    </div>
  );
}
