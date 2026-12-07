/** Arc wordmark: the asterisk and lowercase "arc", drawn as SVG so it stays crisp. */
export function Asterisk({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" className={className} aria-hidden>
      <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1" />
    </svg>
  );
}

export function Logo({ sub = true, light = false }: { sub?: boolean; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${light ? "text-white" : "text-ink"}`}>
      <Asterisk size={18} />
      <span className="text-[22px] font-medium leading-none tracking-[-0.04em]">arc</span>
      {sub && <span className={`ml-1 font-mono text-[10px] uppercase tracking-[0.12em] ${light ? "text-white/70" : "text-muted"}`}>Partner OS</span>}
    </span>
  );
}
