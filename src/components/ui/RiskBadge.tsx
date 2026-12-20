import type { RiskLevel } from "@/lib/types";
import { RISK_LABEL } from "@/lib/zh";

const STYLE: Record<RiskLevel, { color: string; label: string }> = {
  low: { color: "var(--risk-low)", label: RISK_LABEL.low },
  medium: { color: "var(--risk-med)", label: RISK_LABEL.medium },
  high: { color: "var(--risk-high)", label: RISK_LABEL.high },
};

export function RiskBadge({ level, label }: { level: RiskLevel; label?: string }) {
  const s = STYLE[level];
  return (
    <span
      className="inline-block rounded px-1.5 py-0.5 text-[11px] font-medium"
      style={{ color: s.color, background: `${s.color}1f` }}
    >
      {label ?? s.label}
    </span>
  );
}
