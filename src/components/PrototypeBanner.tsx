import { demoLabelsOn } from "@/lib/demo";

/** Shown on every page while the demo data is in use: the brands are real, the history is not. */
export async function PrototypeBanner() {
  if (!(await demoLabelsOn())) return null;
  return (
    <div className="bg-ink px-4 py-2 text-center text-[12px] leading-snug text-[#E9E5DC]">
      <span className="mr-2 inline-flex rounded-md bg-lime px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-olive">Prototype</span>
      Real brands as partnership targets. All deals, results, conversations and outcomes shown are illustrative, not real.
    </div>
  );
}
