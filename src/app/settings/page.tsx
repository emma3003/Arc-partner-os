import { prisma } from "@/lib/db";
import { aiEnabled, AI_MODEL } from "@/lib/ai";
import { PageHeader } from "@/components/ui";
import { ResetData } from "./ResetData";
import { signOut } from "@/app/actions/settings";

export default async function SettingsPage() {
  const [partners, contacts, outreach] = await Promise.all([prisma.partner.count(), prisma.contact.count(), prisma.outreach.count()]);
  const authOn = Boolean(process.env.APP_PASSWORD);
  const Row = ({ label, ok, detail }: { label: string; ok: boolean; detail: string }) => (
    <div className="flex items-start justify-between gap-4 border-b border-line/60 py-3 last:border-0">
      <div>
        <div className="font-medium text-ink">{label}</div>
        <div className="text-sm text-muted">{detail}</div>
      </div>
      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${ok ? "bg-[#DDE8E2] text-ok" : "bg-[#F4EBD6] text-warn"}`}>{ok ? "On" : "Off"}</span>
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
        <h2 className="text-lg">Sample data</h2>
        <p className="text-sm">
          Wipes everything and reloads the sample partners, briefs, outreach, deals, events and news. Partners marked “(sample)” are fictional history so the
          tracking and analytics screens have something to show.
        </p>
        <ResetData />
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
