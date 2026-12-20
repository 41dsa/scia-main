"use client";
import { useIndustry } from "@/lib/industry-context";
import { INDUSTRY_LABEL, type Policy, type RegNotice } from "@/lib/types";
import { safeHref } from "@/lib/safe-href";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { RISK_LABEL, zhCountry, zhLane } from "@/lib/zh";

// Draft technical regulations other WTO members notified for our products (ePing, #106).
function RegNoticesPanel({ notices }: { notices: RegNotice[] }) {
  if (!notices.length) return null;
  const today = new Date().toISOString().slice(0, 10);
  const open = notices.filter((n) => n.commentDeadline && n.commentDeadline >= today).length;
  return (
    <Panel title="向 WTO 通报的产品法规" bodyClassName="overflow-x-auto" action={`WTO ePing · 近 12 个月 ${notices.length} 条 · ${open} 条征求意见中`}>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[11px] text-[var(--text-dim)]">
            <th className="pb-2 font-medium">法规</th>
            <th className="pb-2 font-medium">成员</th>
            <th className="pb-2 font-medium">HS</th>
            <th className="pb-2 font-medium">通报日期</th>
            <th className="pb-2 font-medium">意见截止</th>
          </tr>
        </thead>
        <tbody>
          {notices.map((n) => {
            const href = n.url ? safeHref(n.url) : null;
            const isOpen = !!n.commentDeadline && n.commentDeadline >= today;
            return (
              <tr key={n.id} className="border-t border-[var(--panel-border)] align-top">
                <td className="max-w-md py-2.5">
                  <div className="font-medium">{href ? <a href={href} target="_blank" rel="noopener noreferrer" className="hover:underline">{n.title || n.symbol}</a> : (n.title || n.symbol)}</div>
                  <div className="mt-0.5 text-xs text-[var(--text-dim)]">{n.products || n.summary}</div>
                  <div className="mt-0.5 text-[10px] text-[var(--text-faint)]">{n.symbol}{n.type ? ` · ${n.type}` : ""}</div>
                </td>
                <td className="py-2.5 whitespace-nowrap text-[var(--text-dim)]">{zhCountry(n.member)}</td>
                <td className="py-2.5 text-[11px] tabular-nums text-[var(--text-dim)]">{n.hsCodes.slice(0, 3).join(", ")}</td>
                <td className="py-2.5 whitespace-nowrap tabular-nums text-[var(--text-faint)]">{n.date ?? "—"}</td>
                <td className="py-2.5 whitespace-nowrap tabular-nums" style={{ color: isOpen ? "var(--pos)" : "var(--text-faint)" }}>
                  {n.commentDeadline ?? "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-[10px] text-[var(--text-faint)]">
        由 WTO 成员通报的、涵盖本行业所追踪产品与材料的草案技术法规（TBT）。未进行严重程度评分。
      </p>
    </Panel>
  );
}

export function PoliciesView({ policies: allPolicies, notices = [] }: { policies: Policy[]; notices?: RegNotice[] }) {
  const industry = useIndustry();
  const policies = [...allPolicies].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-3">
      <PageHeader title="政策与法规" subtitle={`${INDUSTRY_LABEL[industry]} · 影响追踪公司及材料的监管措施`} />
      <Panel title="监管追踪" bodyClassName="overflow-x-auto" action="美国联邦公报">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] text-[var(--text-dim)]">
              <th className="pb-2 font-medium">措施</th>
              <th className="pb-2 font-medium">发布机构</th>
              <th className="pb-2 font-medium">地区</th>
              <th className="pb-2 font-medium">日期</th>
              <th className="pb-2 font-medium">涉及对象</th>
              <th className="pb-2 text-right font-medium">严重程度</th>
            </tr>
          </thead>
          <tbody>
            {policies.map((p) => (
              <tr key={p.id} className="border-t border-[var(--panel-border)] align-top">
                <td className="max-w-md py-2.5">
                  <div className="font-medium">{p.title}</div>
                  <div className="mt-0.5 text-xs text-[var(--text-dim)]">{p.summary}</div>
                </td>
                <td className="py-2.5 whitespace-nowrap text-[var(--text-dim)]">{p.authority}</td>
                <td className="py-2.5 whitespace-nowrap text-[var(--text-dim)]">{zhLane(p.region)}</td>
                <td className="py-2.5 whitespace-nowrap tabular-nums text-[var(--text-faint)]">{p.date}</td>
                <td className="py-2.5">
                  <div className="flex max-w-48 flex-wrap gap-1">
                    {p.targets.map((t) => (
                      <span key={t} className="rounded-full border border-[var(--panel-border)] bg-[var(--panel-2)] px-2 py-0.5 text-[10px] text-[var(--text-dim)]">{t}</span>
                    ))}
                  </div>
                </td>
                <td className="py-2.5 text-right"><RiskBadge level={p.severity} label={RISK_LABEL[p.severity]} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <RegNoticesPanel notices={notices} />
    </div>
  );
}
