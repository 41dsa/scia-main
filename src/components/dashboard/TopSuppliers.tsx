import type { Supplier, RiskLevel } from "@/lib/types";
import { RISK_LABEL } from "@/lib/zh";

const RISK_STYLE: Record<RiskLevel, { color: string; label: string }> = {
  high: { color: "var(--risk-high)", label: RISK_LABEL.high },
  medium: { color: "var(--risk-med)", label: RISK_LABEL.medium },
  low: { color: "var(--risk-low)", label: RISK_LABEL.low },
};

export function TopSuppliers({ suppliers }: { suppliers: Supplier[] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-[11px] text-[var(--text-dim)]">
          <th className="pb-2 font-medium">供应商</th>
          <th className="pb-2 font-medium">类别</th>
          <th className="pb-2 text-right font-medium">买家</th>
          <th className="pb-2 text-right font-medium">风险</th>
        </tr>
      </thead>
      <tbody>
        {suppliers.map((s) => {
          const r = s.risk ? RISK_STYLE[s.risk] : null;
          return (
            <tr key={s.name} className="border-t border-[var(--panel-border)]">
              <td className="py-2 font-medium">{s.name}</td>
              <td className="py-2 text-[var(--text-dim)]">{s.category}</td>
              <td className="py-2 text-right tabular-nums">{s.buyers ?? "—"}</td>
              <td className="py-2 text-right">
                {r ? (
                  <span className="rounded px-1.5 py-0.5 text-[11px] font-medium" style={{ color: r.color, background: `${r.color}1f` }}>
                    {r.label}{s.overallRisk !== undefined ? ` ${s.overallRisk}` : ""}
                  </span>
                ) : <span className="text-[11px] text-[var(--text-faint)]">暂无数据</span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
