"use client";
import { useMemo, useState } from "react";
import { useIndustry } from "@/lib/industry-context";
import { INDUSTRY_LABEL, type GeoRisk, type Chokepoint, type TradeShipment, type RawMaterial, type SupplierEdge } from "@/lib/types";
import { chokepointsForLane } from "@/lib/maritime";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { StatTile } from "@/components/ui/StatTile";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { ChokepointMap } from "@/components/risk/ChokepointMap";
import { PoliticalImpact } from "@/components/risk/PoliticalImpact";
import { RISK_LABEL, SOURCE_STATUS_ZH, zhChokepoint, zhCountry, zhLane, zhMaterial } from "@/lib/zh";

function tensionColor(t: number) {
  return t >= 70 ? "var(--risk-high)" : t >= 45 ? "var(--risk-med)" : "var(--risk-low)";
}

interface CpExposure {
  name: string;
  share: string;
  risk: Chokepoint["risk"];
  value: number;             // $B of tracked sea trade transiting
  lanes: { lane: string; commodity: string; value: number }[];
  materials: string[];
}

export function GeoRiskView({ geo: allGeo, chokepoints, shipments, materials, edges }: { geo: GeoRisk[]; chokepoints: Chokepoint[]; shipments: TradeShipment[]; materials: RawMaterial[]; edges: SupplierEdge[] }) {
  const industry = useIndustry();
  const geo = [...allGeo].sort((a, b) => (b.tension ?? -1) - (a.tension ?? -1));
  const wgiYear = allGeo.find((g) => g.year)?.year;
  const [openCp, setOpenCp] = useState<string | null>(null);
  const [tab, setTab] = useState<"maritime" | "political">("maritime");

  const seaLanes = useMemo(() => shipments.filter((s) => s.mode === "sea"), [shipments]);

  // Join each sea lane to the chokepoints it transits, then aggregate exposure.
  const exposure = useMemo<CpExposure[]>(() => {
    const map = new Map<string, CpExposure>();
    for (const c of chokepoints) map.set(c.name, { name: c.name, share: c.share, risk: c.risk, value: 0, lanes: [], materials: [] });
    for (const s of seaLanes) {
      const v = 1; // one material route; lanes carry producer share, not a trade value (#96)
      for (const cpName of chokepointsForLane(s.origin, s.destination)) {
        const cp = map.get(cpName);
        if (!cp) continue;
        cp.value += v;
        cp.lanes.push({ lane: s.lane, commodity: s.commodity, value: v });
        if (!cp.materials.includes(s.commodity)) cp.materials.push(s.commodity);
      }
    }
    return [...map.values()].sort((a, b) => b.value - a.value || (b.risk === "high" ? 1 : 0) - (a.risk === "high" ? 1 : 0));
  }, [chokepoints, seaLanes]);

  const totalSeaValue = seaLanes.length;
  const exposedCount = exposure.filter((c) => c.value > 0).length;
  const topCp = exposure.find((c) => c.value > 0);
  const fmt = (v: number) => `${v} 条航线`;

  return (
    <div className="space-y-3">
      <PageHeader title="地缘政治风险" subtitle={`${INDUSTRY_LABEL[industry]} · 政治不稳定性（世界银行 WGI）、海上咽喉要道及追踪公司的运营地点`} />

      {/* ── Maritime Chokepoints + Political Instability (tabbed) ── */}
      <Panel title={tab === "maritime" ? "海上咽喉要道风险敞口" : "政治不稳定性 → 供应影响"}>
        <div className="mb-4 inline-flex rounded-lg border border-[var(--panel-border)] p-1 text-[15px] font-semibold">
          <button
            onClick={() => setTab("maritime")}
            className={`rounded-md px-6 py-3 transition-colors ${tab === "maritime" ? "bg-[var(--accent)]/15 text-[var(--accent)]" : "text-[var(--text-dim)] hover:text-[var(--text)]"}`}
          >
            海上咽喉要道
          </button>
          <button
            onClick={() => setTab("political")}
            className={`rounded-md px-6 py-3 transition-colors ${tab === "political" ? "bg-[var(--accent)]/15 text-[var(--accent)]" : "text-[var(--text-dim)] hover:text-[var(--text)]"}`}
          >
            政治不稳定性
          </button>
        </div>

        {tab === "political" ? (
          <PoliticalImpact geo={allGeo} materials={materials} edges={edges} />
        ) : (
          <>
            <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatTile label="追踪海运航线" value={seaLanes.length} icon="Ship" accent="#38bdf8" />
              <StatTile label="海运材料" value={new Set(seaLanes.map((l) => l.commodity)).size} icon="TrendingUp" accent="#34d399" />
              <StatTile label="受影响的咽喉要道" value={`${exposedCount}/${chokepoints.length}`} icon="TriangleAlert" accent="#f59e0b" />
              <StatTile label="首要咽喉要道" value={topCp ? fmt(topCp.value) : "—"} sub={topCp ? zhChokepoint(topCp.name) : undefined} icon="Crosshair" accent="#ef4444" />
            </div>
            {seaLanes.length === 0 ? (
          <div className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel-2)] p-4 text-sm text-[var(--text-dim)]">
            未追踪到 {INDUSTRY_LABEL[industry]} 的海运航线——该行业贸易主要经空运，因此海运咽喉要道的直接风险敞口有限。
          </div>
        ) : (
          <>
            <div className="mb-3 text-[11px] text-[var(--text-dim)]">
              船舶沿每条已追踪的海运航线穿过其途经的咽喉要道。点击地图或下方条形图中的咽喉要道，可筛选其航线并查看受影响的货运、材料和接收国家。航线从各材料的主要生产国通往追踪设施最多的国家；路径为依据地理位置的估算结果。咽喉要道名称与说明为人工整理。
            </div>
            <div className="mb-3">
              <ChokepointMap lanes={seaLanes} chokepoints={chokepoints} />
            </div>
            <div className="space-y-2">
              {exposure.map((c) => {
                const pct = totalSeaValue > 0 ? (c.value / totalSeaValue) * 100 : 0;
                const open = openCp === c.name;
                const barColor = c.risk === "high" ? "var(--risk-high)" : c.risk === "medium" ? "var(--risk-med)" : "var(--risk-low)";
                return (
                  <div key={c.name} className="rounded-lg border border-[var(--panel-border)] bg-[var(--panel-2)]">
                    <button
                      onClick={() => setOpenCp(open ? null : c.name)}
                      disabled={c.value === 0}
                      className={`flex w-full items-center gap-3 px-3 py-2.5 text-left ${c.value > 0 ? "cursor-pointer" : "cursor-default opacity-70"}`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{zhChokepoint(c.name)}</span>
                          <RiskBadge level={c.risk} label={RISK_LABEL[c.risk]} />
                          {c.value > 0 && <span className="text-[10px] text-[var(--text-faint)]">{c.lanes.length} 条航线</span>}
                        </div>
                        <div className="mt-0.5 text-[10px] text-[var(--text-faint)]">{c.share}</div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--panel)]">
                          <div className="h-full rounded-full" style={{ width: `${Math.max(c.value > 0 ? 3 : 0, pct)}%`, background: barColor }} />
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="tabular-nums text-sm font-semibold" style={{ color: c.value > 0 ? barColor : "var(--text-faint)" }}>{fmt(c.value)}</div>
                        <div className="text-[10px] text-[var(--text-faint)]">{c.value > 0 ? `${Math.round(pct)}% 的材料航线` : "不在追踪航线上"}</div>
                      </div>
                    </button>
                    {open && c.value > 0 && (
                      <div className="border-t border-[var(--panel-border)] px-3 py-2">
                        <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">受影响的航线</div>
                        <div className="space-y-1">
                          {c.lanes.sort((a, b) => b.value - a.value).map((l, i) => (
                            <div key={i} className="flex items-center justify-between text-[11px]">
                              <span className="text-[var(--text-dim)]">{zhLane(l.lane)} · <span className="text-[var(--text-faint)]">{zhMaterial(l.commodity)}</span></span>
                              <span className="tabular-nums text-[var(--text-dim)]">{fmt(l.value)}/年</span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-1.5 text-[10px] text-[var(--text-faint)]">受风险影响的材料：{c.materials.map((m) => zhMaterial(m)).join("、")}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
            )}
          </>
        )}
      </Panel>

      {/* ── Country exposure ── */}
      <Panel title="国家风险敞口" bodyClassName="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] text-[var(--text-dim)]">
              <th className="pb-2 font-medium">国家</th>
              <th className="pb-2 font-medium">战略角色</th>
              <th className="pb-2 font-medium" title="100 − 世界银行 WGI 政治稳定度评分">政治不稳定性</th>
              <th className="pb-2 font-medium">咽喉要道</th>
            </tr>
          </thead>
          <tbody>
            {geo.map((g) => (
              <tr key={g.country} className="border-t border-[var(--panel-border)] align-top">
                <td className="py-2.5 whitespace-nowrap font-medium">{g.flag} {zhCountry(g.country)}</td>
                <td className="max-w-xs py-2.5 text-[var(--text-dim)]">
                  {g.role}
                  {g.roleSource === "curated" && <span className="ml-1 text-[9px] uppercase text-[var(--text-faint)]">{SOURCE_STATUS_ZH.curated}</span>}
                </td>
                <td className="py-2.5">
                  {g.tension != null ? (
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--panel-2)]">
                      <div className="h-full rounded-full" style={{ width: `${g.tension}%`, background: tensionColor(g.tension) }} />
                    </div>
                    <span className="text-xs tabular-nums" style={{ color: tensionColor(g.tension) }}>{g.tension}</span>
                  </div>
                  ) : <span className="text-xs text-[var(--text-faint)]">暂无数据</span>}
                </td>
                <td className="py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {g.chokepoints.length ? g.chokepoints.map((c) => (
                      <span key={c} className="rounded-full border border-[var(--panel-border)] bg-[var(--panel-2)] px-2 py-0.5 text-[10px] text-[var(--text-dim)]">{zhChokepoint(c)}</span>
                    )) : <span className="text-[10px] text-[var(--text-faint)]">—</span>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-[10px] text-[var(--text-faint)]">
          政治不稳定性 = 100 − 世界银行全球治理指标（Worldwide Governance Indicators）“政治稳定与无暴力程度”评分{wgiYear ? `（${wgiYear}）` : ""}。它衡量的是国内不稳定或政治暴力的可能性，而非跨境紧张局势。标注为“{SOURCE_STATUS_ZH.curated}”的角色为手工撰写的说明；其余来自已测绘站点和材料生产国。
        </p>
      </Panel>
    </div>
  );
}
