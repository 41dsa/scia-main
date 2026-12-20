"use client";
import { useMemo, useState } from "react";
import { useIndustry } from "@/lib/industry-context";
import { INDUSTRY_LABEL, type Deal } from "@/lib/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { StatTile } from "@/components/ui/StatTile";
import { AiInsight } from "@/components/ui/AiInsight";
import { DealsTable, DealParties, Evidence } from "@/components/dashboard/DealsTable";
import { PartnershipNetwork } from "./PartnershipNetwork";

const TYPE_COLORS = ["#38bdf8", "#a78bfa", "#34d399", "#f59e0b", "#f472b6", "#22d3ee", "#a3e635", "#fb923c", "#94a3b8"];
const FINANCING = "Financing";
const fmtB = (v: number) => (v >= 1e9 ? `$${(v / 1e9).toFixed(1)}B` : `$${(v / 1e6).toFixed(0)}M`);

/** Deals & partnerships from filings and deal headlines (#86); nothing curated. */
export function CompaniesDeals({ deals }: { deals: Deal[] }) {
  const industry = useIndustry();
  const [evidence, setEvidence] = useState<"all" | "filing" | "news">("all");
  const [type, setType] = useState<string>("all");

  const shown = useMemo(
    () => deals.filter((d) => (evidence === "all" || (d.evidence ?? "filing") === evidence) && (type === "all" || d.type === type)),
    [deals, evidence, type],
  );
  const types = useMemo(() => {
    const m = new Map<string, { count: number; value: number }>();
    for (const d of deals) {
      const t = m.get(d.type) ?? { count: 0, value: 0 };
      t.count += 1; t.value += d.valueUsd ?? 0;
      m.set(d.type, t);
    }
    return [...m.entries()].map(([t, v]) => ({ type: t, ...v })).sort((a, b) => b.count - a.count);
  }, [deals]);
  const colors = Object.fromEntries(types.map((t, i) => [t.type, TYPE_COLORS[i % TYPE_COLORS.length]]));

  const nonFin = deals.filter((d) => d.type !== FINANCING);
  const disclosed = nonFin.filter((d) => d.valueUsd != null);
  const dealValue = disclosed.reduce((s, d) => s + (d.valueUsd ?? 0), 0);
  const financing = deals.filter((d) => d.type === FINANCING).reduce((s, d) => s + (d.valueUsd ?? 0), 0);
  const fromFilings = deals.filter((d) => d.evidence !== "news").length;
  const biggest = [...disclosed].sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0))[0];
  const withCp = nonFin.filter((d) => d.counterparty).length;

  const summary = deals.length
    ? `${INDUSTRY_LABEL[industry]}行业近 12 个月共有 ${deals.length} 笔交易与协议：${fromFilings} 笔来自公司自身的申报文件（SEC 8-K、韩国 DART），${deals.length - fromFilings} 笔来自交易新闻。 ` +
      (biggest ? `披露金额最大的是 ${biggest.parties}（${biggest.value}，${biggest.type.toLowerCase()}，${biggest.date}）。 ` : "") +
      `${nonFin.length} 笔非融资交易中有 ${nonFin.length - disclosed.length} 笔未注明金额。 ` +
      (financing ? `债务与股权融资另计 ${fmtB(financing)}（单独列示，不属于与合作伙伴的交易）。` : "")
    : `近 12 个月在 ${INDUSTRY_LABEL[industry]} 行业的申报文件或交易新闻中未发现交易。`;

  const chip = (on: boolean) =>
    `rounded-full border px-2.5 py-0.5 text-[11px] transition-colors ${on ? "border-[var(--accent)]/60 bg-[var(--accent)]/15 text-[var(--accent)]" : "border-[var(--panel-border)] text-[var(--text-dim)] hover:text-[var(--text)]"}`;

  return (
    <div className="space-y-3">
      <PageHeader title="交易与合作" subtitle={`${INDUSTRY_LABEL[industry]} · 来自申报文件与新闻的协议、投资、收购与融资 · 近 12 个月`} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="交易与协议" value={deals.length} icon="Handshake" accent="#38bdf8" sub={`其中 ${fromFilings} 笔来自申报文件`} />
        <StatTile label="已披露交易金额" value={dealValue ? fmtB(dealValue) : "—"} icon="TrendingUp" accent="#34d399" sub={`${nonFin.length} 笔中有 ${disclosed.length} 笔注明金额`} />
        <StatTile label="融资额" value={financing ? fmtB(financing) : "—"} icon="Landmark" accent="#a78bfa" sub="票据、贷款、股权发行" />
        <StatTile label="具名交易对手" value={withCp} icon="Users" accent="#f59e0b" sub="不含融资" />
      </div>

      <AiInsight text={summary} />

      <div className="flex flex-wrap items-center gap-1.5">
        {(["all", "filing", "news"] as const).map((e) => (
          <button key={e} onClick={() => setEvidence(e)} className={chip(evidence === e)}>
            {e === "all" ? "全部证据" : e === "filing" ? "申报文件" : "新闻"}
          </button>
        ))}
        <span className="mx-1 h-4 w-px bg-[var(--panel-border)]" />
        <button onClick={() => setType("all")} className={chip(type === "all")}>全部类型</button>
        {types.map((t) => (
          <button key={t.type} onClick={() => setType(t.type)} className={chip(type === t.type)}>
            <span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ background: colors[t.type] }} />
            {t.type} <span className="text-[var(--text-faint)]">{t.count}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
        <Panel title="合作网络（具名交易对手）" className="xl:col-span-2">
          <PartnershipNetwork deals={shown.filter((d) => d.type !== FINANCING)} typeColors={colors} />
        </Panel>

        <Panel title="交易时间线" className="xl:col-span-1" bodyClassName="max-h-[420px] overflow-y-auto">
          {shown.length ? (
            <ol className="relative space-y-3 border-l border-[var(--panel-border)] pl-4">
              {shown.map((d, i) => (
                <li key={i} className="relative">
                  <span className="absolute top-1 -left-[21px] h-2.5 w-2.5 rounded-full" style={{ background: colors[d.type] ?? "#38bdf8" }} />
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <DealParties d={d} />
                    <span className="shrink-0 tabular-nums font-semibold text-[var(--accent)]">{d.value}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-dim)]">{d.type} · {d.description}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-[10px] text-[var(--text-faint)]">
                    <span className="tabular-nums">{d.date}</span>
                    <Evidence d={d} />
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-[var(--text-faint)]">没有符合这些筛选条件的交易。</p>
          )}
        </Panel>
      </div>

      <Panel title={`交易矩阵（${shown.length}）`} bodyClassName="overflow-x-auto">
        <DealsTable deals={shown} />
      </Panel>
      <p className="text-[10px] text-[var(--text-faint)]">
        申报文件：从申报文本中解析的 SEC 8-K 第 1.01 / 1.02 / 2.01 项、韩国 DART 重大事件报告，以及 SEC 申报文件中列明的协议。
        新闻：公司作为所述交易一方的新闻标题。仅当来源明确注明时才显示金额。
      </p>
    </div>
  );
}
