"use client";
import { useMemo, useState } from "react";
import { Crosshair } from "lucide-react";
import {
  ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, ResponsiveContainer, LabelList,
  ReferenceLine, ReferenceArea, Cell,
} from "recharts";
import { useIndustry } from "@/lib/industry-context";
import { INDUSTRY_LABEL, type FilingRelationship, type SupplierEdge, type SupplierProfile, type RiskLevel } from "@/lib/types";
import { safeHref } from "@/lib/safe-href";
import { docShort } from "@/lib/supply-network";
import { PartnerChips } from "@/components/companies/SupplierNetwork";
import { useFocus } from "@/lib/focus";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { StatTile } from "@/components/ui/StatTile";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { CompanyLink } from "@/components/ui/CompanyLink";
import { RISK_LABEL, zhCountry, zhMaterial } from "@/lib/zh";

const riskColor = (v: number) => (v >= 66 ? "#ef4444" : v >= 40 ? "#f59e0b" : "#34d399");
const BAND_COLOR: Record<RiskLevel, string> = { high: "#ef4444", medium: "#f59e0b", low: "#34d399" };
const RISK_KEYS = ["financial", "cyber", "esg", "political", "disaster"] as const;
const RISK_INPUT_LABEL: Record<(typeof RISK_KEYS)[number], string> = {
  financial: "财务",
  cyber: "网络",
  esg: "ESG",
  political: "政治",
  disaster: "灾害",
};

type SortKey = "name" | "buyers" | "risk" | "tier";

function Bar({ label, value }: { label: string; value: number | null }) {
  if (value === null)
    return (
      <div className="flex items-center justify-between text-[11px]">
        <span className="capitalize text-[var(--text-dim)]">{label}</span>
        <span className="text-[var(--text-faint)]" title="该供应商无已获取的数值">暂无数据</span>
      </div>
    );
  return (
    <div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="capitalize text-[var(--text-dim)]">{label}</span>
        <span className="font-semibold" style={{ color: riskColor(value) }}>{value}</span>
      </div>
      <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-[var(--panel-2)]">
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: riskColor(value) }} />
      </div>
    </div>
  );
}

export function SuppliersView({ edges, profiles, filings = [] }: { edges: SupplierEdge[]; profiles: SupplierProfile[]; filings?: FilingRelationship[] }) {
  const industry = useIndustry();
  const { active, matchesText, toggleFocus, nameToId } = useFocus();

  const [selName, setSelName] = useState<string | null>(profiles[0]?.name ?? null);
  const [sortKey, setSortKey] = useState<SortKey>("risk");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);

  const sorted = useMemo(() => {
    const val = (p: SupplierProfile): number | string =>
      sortKey === "name" ? p.name
      : sortKey === "buyers" ? p.buyers.length
      : sortKey === "tier" ? p.tier
      : p.overallRisk ?? -1;
    return [...profiles].sort((a, b) => {
      const av = val(a), bv = val(b);
      if (typeof av === "string") return sortDir * av.localeCompare(bv as string);
      return sortDir * ((av as number) - (bv as number));
    });
  }, [profiles, sortKey, sortDir]);

  const selected = profiles.find((p) => p.name === selName) ?? profiles[0];
  const toggleSort = (k: SortKey) => {
    if (k === sortKey) setSortDir((d) => (d === 1 ? -1 : 1));
    else { setSortKey(k); setSortDir(k === "name" ? 1 : -1); }
  };

  // headline stats
  const highRisk = profiles.filter((p) => p.overallBand === "high").length;
  const soleSource = profiles.filter((p) => p.dependency.soleSource).length;
  const mostUsed = profiles.reduce((a, b) => (b.buyers.length > a.buyers.length ? b : a), profiles[0]);
  const scored = profiles.filter((p) => p.overallRisk !== null && p.overallBand !== null);

  const maxBuyers = Math.max(2, ...profiles.map((p) => p.buyers.length));
  const buyersThresh = maxBuyers / 2;
  const scatter = scored.map((p) => ({
    name: p.name, x: p.buyers.length, y: p.overallRisk as number, inputs: p.riskInputs ?? 0,
    z: p.dependency.soleSource ? 2 : 1, color: BAND_COLOR[p.overallBand as RiskLevel], band: p.overallBand, sole: p.dependency.soleSource,
    lbl: 0,
  }));
  // Stagger labels of dots that sit on top of each other (same buyers, risk
  // within a few points), so every name stays readable.
  [...scatter].sort((a, b) => a.x - b.x || b.y - a.y).forEach((p, i, arr) => {
    const prev = arr[i - 1];
    if (prev && prev.x === p.x && prev.y - p.y < 6) p.lbl = prev.lbl + 1;
  });

  // A plain function, not a component: rendering <Arrow /> from a value
  // created during render remounts it every pass (react-hooks/static-components).
  const arrow = (k: SortKey) => (
    <span className="ml-0.5 text-[9px] text-[var(--text-faint)]">{sortKey === k ? (sortDir === 1 ? "▲" : "▼") : "↕"}</span>
  );

  // buyer → supplier network (multi-tier edges) — kept as a secondary view
  // Buyers: curated edges plus every company whose SEC filings name suppliers (#76).
  const buyers = useMemo(
    () => [...new Set([...edges.map((e) => e.buyer), ...filings.map((f) => f.company)])],
    [edges, filings],
  );
  const [picked, setPicked] = useState<string>(buyers[0] ?? "");
  const focusedBuyer = active ? buyers.find((b) => matchesText(b)) : undefined;
  const buyer = focusedBuyer ?? picked;
  const rows = edges.filter((e) => e.buyer === buyer);
  const curatedNames = new Set(rows.map((e) => e.supplier.toLowerCase()));
  const filingSuppliers = filings.filter((f) => f.company === buyer && f.side === "upstream" && !curatedNames.has(f.counterpart.toLowerCase()));
  const filingCustomers = filings.filter((f) => f.company === buyer && f.side === "downstream");
  const filingPartners = filings.filter((f) => f.company === buyer && f.side === "partner");
  const supplierCount = (b: string) =>
    new Set([...edges.filter((e) => e.buyer === b).map((e) => e.supplier.toLowerCase()),
      ...filings.filter((f) => f.company === b && f.side === "upstream").map((f) => f.counterpart.toLowerCase())]).size;

  return (
    <div className="space-y-3">
      <PageHeader title="供应商与厂商" subtitle={`${INDUSTRY_LABEL[industry]} · 供应商情报与多层级依赖关系`} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="追踪供应商" value={profiles.length} icon="Users" accent="#a78bfa" />
        <StatTile label="高风险供应商" value={highRisk} icon="TriangleAlert" accent="#ef4444" />
        <StatTile label="无追踪备选" value={soleSource} icon="Ban" accent="#f59e0b" sub="在人工维护的关联列表中" />
        <StatTile label="最受依赖" value={mostUsed?.buyers.length ?? 0} sub={mostUsed ? `${mostUsed.name} · 买家` : undefined} icon="Crosshair" accent="#38bdf8" />
      </div>

      {/* ── Supplier-risk matrix: dependent buyers × overall risk (#94) ── */}
      <Panel title="供应商风险矩阵" action={`已评分 ${scored.length} / ${profiles.length} 家供应商`}>
        <div className="text-[11px] text-[var(--text-dim)]">
          每个点代表一家供应商 · x = 依赖它的追踪买家数 · y = 综合风险（有数据子评分的均值） · 颜色 = 风险等级 · 点越大 = 人工维护的关联列表中没有备选供应商（并非单一来源的证明）。右上角 = 关键风险暴露。未显示采购额：无公开数据来源。
        </div>
        <div className="mt-2 h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 12, right: 40, bottom: 28, left: 8 }}>
              <ReferenceArea x1={buyersThresh} x2={maxBuyers} y1={66} y2={100} fill="#ef4444" fillOpacity={0.06} />
              <ReferenceLine x={buyersThresh} stroke="#334155" strokeDasharray="3 3" />
              <ReferenceLine y={66} stroke="#334155" strokeDasharray="3 3" />
              <XAxis type="number" dataKey="x" name="买家" domain={[0, maxBuyers + 0.6]} ticks={Array.from({ length: maxBuyers + 1 }, (_, i) => i)} allowDecimals={false}
                tick={{ fontSize: 11, fill: "#8b98b8" }} label={{ value: "依赖买家数 →", position: "bottom", fontSize: 11, fill: "#64748b" }} />
              <YAxis type="number" dataKey="y" name="风险" domain={[0, 100]}
                tick={{ fontSize: 11, fill: "#8b98b8" }} label={{ value: "综合风险 ↑", angle: -90, position: "insideLeft", fontSize: 11, fill: "#64748b" }} />
              <ZAxis type="number" dataKey="z" range={[90, 340]} />
              <Tooltip
                cursor={{ strokeDasharray: "3 3" }}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                content={({ payload }: any) => {
                  const p = payload?.[0]?.payload;
                  if (!p) return null;
                  return (
                    <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--bg)]/95 px-2.5 py-1.5 text-xs">
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-[11px] text-[var(--text-dim)]">{p.x} 个买家 · 风险 {p.y}（{p.inputs}/5 项输入）</div>
                      <div className="text-[11px] capitalize" style={{ color: p.color }}>{RISK_LABEL[p.band as RiskLevel]}风险{p.sole ? " · 无追踪备选" : ""}</div>
                    </div>
                  );
                }}
              />
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              <Scatter data={scatter} onClick={(d: any) => d?.name && setSelName(d.name)}>
                {scatter.map((s) => (
                  <Cell key={s.name} fill={s.color} fillOpacity={selected?.name === s.name ? 1 : 0.7}
                    stroke={selected?.name === s.name ? "#e2e8f0" : "none"} strokeWidth={2} style={{ cursor: "pointer" }} />
                ))}
                <LabelList
                  dataKey="name"
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  content={(props: any) => {
                    const lbl = scatter[props.index]?.lbl ?? 0;
                    const x = Number(props.x) + Number(props.width) + 4, y = Number(props.y) + Number(props.height) / 2 + 3 + lbl * 11;
                    return <text x={x} y={y} fontSize={10} fill="#8b98b8">{props.value}</text>;
                  }}
                />
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      {/* ── Comparison table + supplier profile ── */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-5">
        <Panel title="供应商对比" bodyClassName="overflow-x-auto" className="xl:col-span-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] text-[var(--text-dim)]">
                <th className="cursor-pointer pb-2 pr-3 font-medium" onClick={() => toggleSort("name")}>供应商{arrow("name")}</th>
                <th className="cursor-pointer pb-2 pr-3 font-medium" onClick={() => toggleSort("tier")}>层级{arrow("tier")}</th>
                <th className="cursor-pointer pb-2 pr-3 text-right font-medium" onClick={() => toggleSort("buyers")}>买家{arrow("buyers")}</th>
                <th className="cursor-pointer pb-2 pr-3 font-medium" onClick={() => toggleSort("risk")}>综合风险{arrow("risk")}</th>
                <th className="pb-2 text-right font-medium" title="有来源值的子评分（财务、网络、ESG、政治、灾害）">输入</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((p) => {
                const sel = p.name === selected?.name;
                return (
                  <tr key={p.name} onClick={() => setSelName(p.name)}
                    className={`cursor-pointer border-t border-[var(--panel-border)] transition-colors ${sel ? "bg-[var(--accent)]/10" : "hover:bg-[var(--panel-2)]"}`}>
                    <td className="py-2 pr-3">
                      <div className="flex items-center gap-1.5 font-medium">
                        {p.name}
                        {p.dependency.soleSource && <span className="rounded bg-[#f8717122] px-1 text-[9px] font-semibold text-[#f87171]" title="人工维护的关联列表中没有该投入品的其他供应商">无备选</span>}
                      </div>
                      <div className="text-[10px] text-[var(--text-faint)]">{p.country ? zhCountry(p.country) : "国家不详"} · {p.products.slice(0, 2).map(zhMaterial).join(", ")}</div>
                    </td>
                    <td className="py-2 pr-3"><span className="rounded bg-[var(--panel-2)] px-1.5 py-0.5 text-[11px] text-[var(--text-dim)]">层级 {p.tier}</span></td>
                    <td className="py-2 pr-3 text-right tabular-nums">{p.buyers.length}</td>
                    <td className="py-2 pr-3">
                      {p.overallRisk === null ? <span className="text-[11px] text-[var(--text-faint)]">暂无数据</span> : (
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[var(--panel-2)]">
                            <div className="h-full rounded-full" style={{ width: `${p.overallRisk}%`, background: riskColor(p.overallRisk) }} />
                          </div>
                          <span className="tabular-nums text-[11px]" style={{ color: riskColor(p.overallRisk) }}>{p.overallRisk}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-2 text-right tabular-nums text-[11px] text-[var(--text-dim)]">{p.riskInputs ?? 0}/5</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>

        {/* selected supplier profile */}
        {selected && (
          <Panel title="供应商档案" className="xl:col-span-2">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-lg font-bold">{selected.companyId ? <CompanyLink name={selected.name} /> : selected.name}</div>
                  <div className="text-xs text-[var(--text-dim)]">{selected.country ? zhCountry(selected.country) : "国家不详"} · 层级 {selected.tier}{selected.tracked ? " · 追踪公司" : ""}</div>
                </div>
                {selected.overallBand && selected.overallRisk !== null
                  ? <RiskBadge level={selected.overallBand} label={`综合风险：${selected.overallRisk}`} />
                  : <span className="text-xs text-[var(--text-faint)]">综合风险：暂无数据</span>}
              </div>

              <div>
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">风险构成</div>
                <div className="space-y-1.5">
                  {RISK_KEYS.map((k) => <Bar key={k} label={RISK_INPUT_LABEL[k]} value={selected.risk[k]} />)}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">依赖性</div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className={`rounded px-1.5 py-0.5 ${selected.dependency.soleSource ? "bg-[#f8717133] text-[#f87171]" : "bg-[var(--panel-2)] text-[var(--text-dim)]"}`}>
                      {selected.dependency.soleSource ? "无追踪备选" : "有追踪备选"}
                    </span>
                    <span className="rounded bg-[var(--panel-2)] px-1.5 py-0.5 text-[var(--text-dim)]">{selected.dependency.alternates} 个备选</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">供应</div>
                <div className="text-[11px] text-[var(--text-dim)]">{selected.products.map(zhMaterial).join(", ")}</div>
                <div className="mt-1 text-[11px] text-[var(--text-faint)]">供应给：{selected.buyers.map((b, i) => <span key={b}>{i > 0 && ", "}<CompanyLink name={b} /></span>)}</div>
              </div>
              <p className="text-[10px] text-[var(--text-faint)]">
                当供应商为追踪公司时，财务、网络与 ESG 评分取自其自身计算得分；政治 = 世界银行 WGI 政治不稳定性；灾害 = INFORM 自然灾害指数（EC JRC）。关联为人工维护。未显示交付、质量与采购额：无公开数据来源。
              </p>
            </div>
          </Panel>
        )}
      </div>

      {/* ── Buyer → supplier network (multi-tier edges) ── */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-4">
        <Panel title="买家" className="xl:col-span-1" bodyClassName="p-2">
          <ul className="space-y-0.5">
            {buyers.map((b) => {
              const id = nameToId(b);
              return (
                <li key={b} className="flex items-center gap-1">
                  <button
                    onClick={() => setPicked(b)}
                    className={`flex-1 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                      buyer === b ? "bg-[var(--accent)]/15 text-[var(--accent)]" : "text-[var(--text-dim)] hover:bg-white/5"
                    }`}
                  >
                    {b}
                    <span className="ml-1 text-[10px] text-[var(--text-faint)]">{supplierCount(b)} 家供应商</span>
                  </button>
                  {id && (
                    <button
                      onClick={() => toggleFocus(id)}
                      title={matchesText(b) ? "取消聚焦" : "在所有页面聚焦"}
                      className={`shrink-0 px-1.5 ${matchesText(b) ? "text-[var(--accent)]" : "text-[var(--text-faint)] hover:text-[var(--text-dim)]"}`}
                    >
                      <Crosshair size={13} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title={`${buyer} — 供应商网络`} className="xl:col-span-3" bodyClassName="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] text-[var(--text-dim)]">
                <th className="pb-2 pr-3 font-medium">供应商</th>
                <th className="pb-2 pr-3 font-medium">层级</th>
                <th className="pb-2 pr-3 font-medium">材料 / 投入品</th>
                <th className="pb-2 pr-3 text-right font-medium">年度采购额</th>
                <th className="pb-2 text-right font-medium">风险</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e, i) => (
                <tr key={i} onClick={() => setSelName(e.supplier)}
                  className={`cursor-pointer border-t border-[var(--panel-border)] transition-colors hover:bg-[var(--panel-2)]`}>
                  <td className="py-2 pr-3 font-medium"><CompanyLink name={e.supplier} /></td>
                  <td className="py-2 pr-3"><span className="rounded bg-[var(--panel-2)] px-1.5 py-0.5 text-[11px] text-[var(--text-dim)]">层级 {e.tier}</span></td>
                  <td className="py-2 pr-3 text-[var(--text-dim)]">{zhMaterial(e.material)}</td>
                  <td className="py-2 text-right">{e.risk ? <RiskBadge level={e.risk} /> : <span className="text-[11px] text-[var(--text-faint)]">暂无数据</span>}</td>
                </tr>
              ))}
              {filingSuppliers.map((f) => (
                <tr key={`f-${f.counterpart}`} className="border-t border-[var(--panel-border)]">
                  <td className="py-2 pr-3 font-medium"><CompanyLink name={f.counterpart} /></td>
                  <td className="py-2 pr-3"><span className="rounded bg-[var(--panel-2)] px-1.5 py-0.5 text-[11px] text-[var(--text-faint)]">SEC</span></td>
                  <td className="py-2 pr-3 text-[var(--text-dim)]"><FilingCite f={f} /></td>
                  <td className="py-2 pr-3 text-right text-[var(--text-faint)]">—</td>
                  <td className="py-2 text-right text-[11px] text-[var(--text-faint)]">未评估</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filingCustomers.length > 0 && (
            <div className="mt-4 border-t border-[var(--panel-border)] pt-3">
              <div className="mb-2 text-[11px] font-medium text-[var(--text-dim)]">{buyer} — 客户（{filingCustomers.length}，来自 SEC 申报文件）</div>
              <div className="flex flex-wrap gap-1.5">
                {filingCustomers.map((f) => (
                  <span key={f.counterpart} className="rounded-md border border-[var(--panel-border)] bg-[var(--panel-2)] px-2 py-1 text-xs">
                    <CompanyLink name={f.counterpart} /> <span className="text-[10px] text-[var(--text-faint)]"><FilingCite f={f} /></span>
                  </span>
                ))}
              </div>
            </div>
          )}
          {filingPartners.length > 0 && <PartnerChips partners={filingPartners} />}
          {(filingSuppliers.length > 0 || filingCustomers.length > 0 || filingPartners.length > 0) && (
            <p className="mt-2 text-[10px] text-[var(--text-faint)]">SEC 行：载于 SEC 申报文件（SEC EDGAR via GDELT Cloud）；未评估采购额与风险。</p>
          )}
        </Panel>
      </div>
    </div>
  );
}

function FilingCite({ f }: { f: FilingRelationship }) {
  const who = f.statedBy === "company" ? f.company : f.counterpart;
  const label = `${who} 的 ${docShort(f.document)}`;
  const href = safeHref(f.url);
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" title={`${who} 的 ${f.document}`} className="underline decoration-dotted hover:text-[var(--text)]">{label}</a>
  ) : (
    <span title={f.document}>{label}</span>
  );
}
