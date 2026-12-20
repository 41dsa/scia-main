"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Crosshair } from "lucide-react";
import { useFocus } from "@/lib/focus";
import { useIndustry } from "@/lib/industry-context";
import { INDUSTRY_LABEL, type Company, type CompanyMeta, type RiskLevel } from "@/lib/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { CompanyLogo } from "@/components/ui/CompanyLogo";
import { StatTile } from "@/components/ui/StatTile";
import { AiInsight } from "@/components/ui/AiInsight";
import { RISK_LABEL } from "@/lib/zh";

function capNum(s: string): number {
  const n = parseFloat(s.replace(/[$,]/g, ""));
  if (Number.isNaN(n)) return 0;
  return /T/i.test(s) ? n * 1000 : n;
}

// $B total → display string
function fmtCap(b: number): string {
  return b >= 1000 ? `$${(b / 1000).toFixed(2)}T` : `$${Math.round(b)}B`;
}

const EXPOSURE_FILTERS: { label: string; value: RiskLevel | "all" }[] = [
  { label: "全部", value: "all" },
  { label: RISK_LABEL.low, value: "low" },
  { label: RISK_LABEL.medium, value: "medium" },
  { label: RISK_LABEL.high, value: "high" },
];

export function CompanyExplorer({ companies, metas }: { companies: Company[]; metas: Record<string, CompanyMeta> }) {
  const industry = useIndustry();
  const router = useRouter();
  const { focusId, toggleFocus } = useFocus();
  const [exposure, setExposure] = useState<RiskLevel | "all">("all");

  const { combinedCap, avgHealth, highExposure, leader, insight } = useMemo(() => {
    const combinedCap = companies.reduce((s, c) => s + capNum(c.marketCap), 0);
    const rated = companies.filter((c) => typeof metas[c.id]?.healthScore === "number");
    const avgHealth = rated.length ? Math.round(rated.reduce((s, c) => s + (metas[c.id].healthScore ?? 0), 0) / rated.length) : null;
    const highExposure = companies.filter((c) => metas[c.id]?.exposure === "high");
    const leader = [...companies].sort((a, b) => capNum(b.marketCap) - capNum(a.marketCap))[0];
    const weakest = [...rated].sort((a, b) => (metas[a.id].healthScore ?? 0) - (metas[b.id].healthScore ?? 0))[0];
    const insight =
      `${INDUSTRY_LABEL[industry]}共追踪 ${companies.length} 家公司，合计市值 ${fmtCap(combinedCap)}，由 ${leader?.name}（${leader?.marketCap}）领跑。 ` +
      (avgHealth !== null && weakest
        ? `在 ${rated.length} 家已评分公司中，平均财务健康评分为 ${avgHealth}/100；最低的是 ${weakest.name}，为 ${metas[weakest.id].healthScore}/100。 `
        : "") +
      (highExposure.length
        ? `${highExposure.length} 家公司具有高供应敞口（${highExposure.slice(0, 4).map((c) => c.name).join("、")}${highExposure.length > 4 ? " 等" : ""}）— 建议优先安排缓解措施与备选采购来源。`
        : `目前没有公司具有高供应敞口。`);
    return { combinedCap, avgHealth, highExposure, leader, insight };
  }, [companies, metas, industry]);

  const rows = exposure === "all" ? companies : companies.filter((c) => metas[c.id]?.exposure === exposure);

  const columns: Column<Company>[] = [
    {
      key: "name",
      header: "公司",
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <CompanyLogo id={r.id} name={r.name} size={24} />
          <div>
            <div className="font-medium text-[var(--accent)]">{r.name}</div>
            <div className="text-[10px] text-[var(--text-faint)]">{r.ticker}</div>
          </div>
        </div>
      ),
    },
    { key: "hq", header: "总部", render: (r) => metas[r.id]?.hq ?? "—", sortValue: (r) => metas[r.id]?.hq ?? "" },
    { key: "marketCap", header: "市值", align: "right", sortValue: (r) => capNum(r.marketCap), render: (r) => r.marketCap },
    {
      key: "changeYtd",
      header: "年初至今 %",
      align: "right",
      sortValue: (r) => r.changeYtd,
      render: (r) =>
        r.changeYtd === 0 ? (
          <span className="text-[var(--text-faint)]">私有</span>
        ) : (
          <span style={{ color: r.changeYtd >= 0 ? "var(--pos)" : "var(--neg)" }}>{`${r.changeYtd >= 0 ? "+" : ""}${r.changeYtd.toFixed(1)}%`}</span>
        ),
    },
    { key: "health", header: "健康度", align: "right", sortValue: (r) => metas[r.id]?.healthScore ?? -1,
      render: (r) => (typeof metas[r.id]?.healthScore === "number" ? `${metas[r.id].healthScore}/100` : <span className="text-[var(--text-faint)]">—</span>) },
    { key: "exposure", header: "风险敞口", align: "right", sortValue: (r) => metas[r.id]?.exposure ?? "",
      render: (r) => { const x = metas[r.id]?.exposure; return x ? <RiskBadge level={x} /> : <span className="text-[var(--text-faint)]">—</span>; } },
    {
      key: "focus",
      header: "",
      align: "right",
      render: (r) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFocus(r.id);
          }}
          title={r.id === focusId ? "清除聚焦" : "跨所有页面聚焦"}
          className={r.id === focusId ? "text-[var(--accent)]" : "text-[var(--text-faint)] hover:text-[var(--text-dim)]"}
        >
          <Crosshair size={14} />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <PageHeader title="公司探索器" subtitle={`${INDUSTRY_LABEL[industry]} · 全部追踪公司 — 排序与筛选`} />

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label="追踪公司" value={String(companies.length)} icon="Building2" />
        <StatTile label="合计市值" value={fmtCap(combinedCap)} icon="DollarSign" accent="#34d399" sub={leader ? `龙头：${leader.name}` : undefined} />
        <StatTile label="平均运营健康度" value={`${avgHealth}/100`} icon="Activity" accent="#22d3ee" />
        <StatTile label="高供应敞口" value={String(highExposure.length)} icon="TriangleAlert" accent="#f87171" sub={highExposure.length ? highExposure.slice(0, 2).map((c) => c.name).join(", ") + (highExposure.length > 2 ? " …" : "") : "无"} />
      </div>

      <AiInsight text={insight} title="AI 洞察 · 追踪范围" />

      <section className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel)] p-4">
        {/* exposure filter chips */}
        <div className="mb-3 flex items-center gap-1.5">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">风险敞口</span>
          {EXPOSURE_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setExposure(f.value)}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] transition-colors ${
                exposure === f.value
                  ? "border-[var(--accent)]/60 bg-[var(--accent)]/15 text-[var(--accent)]"
                  : "border-[var(--panel-border)] text-[var(--text-dim)] hover:text-[var(--text)]"
              }`}
            >
              {f.label}
              {f.value !== "all" && <span className="ml-1 text-[var(--text-faint)]">{companies.filter((c) => metas[c.id]?.exposure === f.value).length}</span>}
            </button>
          ))}
        </div>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(r) => r.id}
          searchable={(r) => `${r.name} ${r.ticker} ${metas[r.id].hq}`}
          searchPlaceholder="搜索公司…"
          initialSort={{ key: "marketCap", dir: "desc" }}
          onRowClick={(r) => router.push(`/${industry}/companies/${r.id}`)}
        />
      </section>
    </div>
  );
}
