"use client";
import { Crosshair } from "lucide-react";
import { useIndustry } from "@/lib/industry-context";
import { INDUSTRY_LABEL, type EsgProfile } from "@/lib/types";
import { useFocus, focusDim } from "@/lib/focus";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { CompanyLink } from "@/components/ui/CompanyLink";
import { RISK_LABEL } from "@/lib/zh";

// Emissions cell shaded relative to the column max (simple heatmap).
function heat(value: number, max: number) {
  const t = max ? value / max : 0;
  const bg = `rgba(239, 68, 68, ${0.08 + t * 0.4})`;
  return (
    <div className="rounded px-2 py-1 text-right tabular-nums" style={{ background: bg }}>
      {value.toFixed(1)}
    </div>
  );
}

const total = (e: EsgProfile) => e.scope1 + e.scope2 + e.scope3;

export function EsgView({ esg }: { esg: EsgProfile[] }) {
  const industry = useIndustry();
  const { active, matchesText, toggleFocus, nameToId } = useFocus();
  // Rank the heatmap by total footprint so the worst emitters surface first.
  const rows = [...esg].sort((a, b) => total(b) - total(a));
  const max = {
    s1: Math.max(...esg.map((e) => e.scope1), 0.1),
    s2: Math.max(...esg.map((e) => e.scope2), 0.1),
    s3: Math.max(...esg.map((e) => e.scope3), 0.1),
    tot: Math.max(...esg.map(total), 0.1),
  };

  return (
    <div className="space-y-3">
      <PageHeader title="环境与 ESG" subtitle={`${INDUSTRY_LABEL[industry]} · 排放热力图、水资源风险与采购伦理`} />
      {esg.length === 0 && (
        <Panel title="范围一至三排放">
          <p className="text-sm text-[var(--text-dim)]">暂无可溯源的排放数据。</p>
          <p className="mt-1 text-[11px] text-[var(--text-faint)]">
            此前的数据因缺乏来源已被移除。当数据来自带日期的来源（公司可持续发展报告或授权数据导出）时，对应行会显示在此，并注明报告年份与来源。
          </p>
        </Panel>
      )}
      {esg.length > 0 && <Panel title="范围一至三排放热力图（MtCO2e，近 12 个月）" bodyClassName="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] text-[var(--text-dim)]">
              <th className="pb-2 font-medium">公司</th>
              <th className="pb-2 text-right font-medium">范围一</th>
              <th className="pb-2 text-right font-medium">范围二</th>
              <th className="pb-2 text-right font-medium">范围三</th>
              <th className="pb-2 text-right font-medium">总计</th>
              <th className="pb-2 text-right font-medium">水资源风险</th>
              <th className="pb-2 text-right font-medium">道德采购</th>
              <th className="pb-2 text-right font-medium">净零目标</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const matched = matchesText(e.company);
              const id = nameToId(e.company);
              return (
              <tr key={e.company} className={`border-t border-[var(--panel-border)] transition-opacity ${focusDim(active, matched)}`}>
                <td className="py-2 font-medium">
                  <span className="inline-flex items-center gap-2">
                    {id && (
                      <button
                        onClick={() => toggleFocus(id)}
                        title={matched ? "清除聚焦" : "跨页面聚焦"}
                        className={matched ? "text-[var(--accent)]" : "text-[var(--text-faint)] hover:text-[var(--text-dim)]"}
                      >
                        <Crosshair size={13} />
                      </button>
                    )}
                    <CompanyLink name={e.company} className="font-medium" />
                  </span>
                </td>
                <td className="py-1.5">{heat(e.scope1, max.s1)}</td>
                <td className="py-1.5">{heat(e.scope2, max.s2)}</td>
                <td className="py-1.5">{heat(e.scope3, max.s3)}</td>
                <td className="py-1.5 text-right font-semibold tabular-nums">{total(e).toFixed(1)}</td>
                <td className="py-2 text-right"><RiskBadge level={e.waterRisk} label={RISK_LABEL[e.waterRisk]} /></td>
                <td className="py-2 text-right"><RiskBadge level={e.ethicalSourcing} label={RISK_LABEL[e.ethicalSourcing]} /></td>
                <td className="py-2 text-right tabular-nums text-[var(--text-dim)]">{e.netZeroTarget}</td>
              </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-3 text-[11px] text-[var(--text-faint)]">
          单元格底纹相对于该列最大值着色。水资源风险反映生产基地的水资源短缺敞口；道德采购反映矿产供应链闭环的合规风险。
        </p>
      </Panel>}
    </div>
  );
}
