"use client";
import { useState } from "react";
import { useIndustry } from "@/lib/industry-context";
import { INDUSTRY_LABEL, type ShipMode, type SankeyData, type TradeShipment, type UsTradeCountry, type SupplierEdge } from "@/lib/types";
import { safeHref } from "@/lib/safe-href";
import { chokepointsForLane } from "@/lib/maritime";
import { sankeyRoles } from "@/lib/sankey-roles";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { StatTile } from "@/components/ui/StatTile";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { RawMaterialsSankey } from "@/components/dashboard/RawMaterialsSankey";
import { Icon } from "@/components/Icon";
import { UsTradePanel } from "@/components/supply/UsTradePanel";
import { zhChokepoint, zhCountry, zhLane, zhMaterial } from "@/lib/zh";

const MODE_ICON: Record<ShipMode, string> = { sea: "Ship", air: "Plane", rail: "Train" };
const MODE_LABEL: Record<ShipMode, string> = { sea: "海运", air: "空运", rail: "铁路" };

// Display-only Chinese rendering of stored tariff strings.
const zhTariff = (t: string) => {
  if (t === "Export-controlled") return "出口管制";
  return t.replace(/\bMFN\b/, "最惠国税率");
};

// Derive headline trade metrics from the real sankey + shipment data.
function tradeStats(sankey: SankeyData, shipments: TradeShipment[]) {
  const role = sankeyRoles(sankey);
  const isMaterial = (i: number) => role(i) === "material";
  const materialCount = sankey.nodes.filter((_, i) => isMaterial(i)).length;

  // Strongest single-country dependency across materials (its supply share).
  let topDep = { material: "—", country: "—", share: 0 };
  for (let m = 0; m < sankey.nodes.length; m++) {
    if (!isMaterial(m)) continue;
    const inbound = sankey.links.filter((l) => l.target === m);
    const inTotal = inbound.reduce((s, l) => s + l.value, 0) || 1;
    for (const l of inbound) {
      // Producer share of supply when the band is a traded amount (#112): the
      // share of recorded trade reads 100% whenever other producers have no rows.
      const share = l.share != null ? l.share / 100 : l.value / inTotal;
      if (share > topDep.share) topDep = { material: sankey.nodes[m].name.trim(), country: sankey.nodes[l.source].name.trim(), share };
    }
  }
  const highRisk = shipments.filter((s) => s.risk === "high").length;
  return { materialCount, topDep, highRisk, lanes: shipments.length };
}

const EDGE_STATUS: Record<string, { label: string; color: string }> = {
  "named in filing": { label: "申报文件中具名", color: "var(--pos)" },
  "not named in filings": { label: "申报文件中未具名", color: "var(--risk-medium, #f59e0b)" },
  "no SEC filer": { label: "无 SEC 申报方", color: "var(--text-faint)" },
  "check failed": { label: "核查失败", color: "var(--text-faint)" },
};

// Which curated company links an annual report confirms (#110).
function EdgeEvidenceList({ edges }: { edges: SupplierEdge[] }) {
  if (!edges.length) return null;
  const named = edges.filter((e) => e.verification?.status === "named in filing").length;
  return (
    <div className="mt-3">
      <div className="mb-1 text-[11px] text-[var(--text-dim)]">
        关联为人工维护。{edges.length} 条中有 {named} 条在两家公司中某一方的 10-K / 20-F 中被提及（SEC EDGAR 全文检索）；提及仅证实两家公司存在业务往来，不代表交易规模。
      </div>
      <table className="w-full text-[12px]">
        <tbody>
          {edges.map((e, i) => {
            const v = e.verification;
            const st = EDGE_STATUS[v?.status ?? ""] ?? { label: "未核查", color: "var(--text-faint)" };
            return (
              <tr key={i} className="border-t border-[var(--panel-border)]">
                <td className="py-1 pr-3">{e.supplier} <span className="text-[var(--text-faint)]">→</span> {e.buyer}</td>
                <td className="py-1 pr-3 text-[var(--text-dim)]">{zhMaterial(e.material)}</td>
                <td className="py-1 pr-3 whitespace-nowrap" style={{ color: st.color }}>{st.label}</td>
                <td className="py-1 text-[var(--text-dim)]">
                  {(v?.evidence ?? []).map((ev) => {
                    const href = safeHref(ev.url);
                    const label = `${ev.filer} ${ev.form} ${ev.date}`;
                    return <span key={ev.url} className="mr-2 whitespace-nowrap">{href ? <a href={href} target="_blank" rel="noopener noreferrer" className="hover:underline">{label}</a> : label}</span>;
                  })}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function TradeView({ sankey, shipments, companySankey, materialLanes, usTrade = [], edges = [] }: { sankey: SankeyData; shipments: TradeShipment[]; companySankey: SankeyData; materialLanes: TradeShipment[]; usTrade?: UsTradeCountry[]; edges?: SupplierEdge[] }) {
  const industry = useIndustry();
  const stats = tradeStats(sankey, shipments);
  const [flowTab, setFlowTab] = useState<"country" | "company">("country");
  const hasCompany = companySankey.links.length > 0;

  return (
    <div className="space-y-3">
      <PageHeader title="贸易与货运" subtitle={`${INDUSTRY_LABEL[industry]} · 采购流向、货运航线与关税风险`} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="追踪材料" value={stats.materialCount} icon="Boxes" accent="#34d399" />
        <StatTile label="活跃航线" value={stats.lanes} icon="Ship" accent="#38bdf8" />
        <StatTile label="高风险航线" value={stats.highRisk} icon="TriangleAlert" accent="#ef4444" />
        <StatTile label="最大依赖" value={`${Math.round(stats.topDep.share * 100)}%`} sub={`${zhCountry(stats.topDep.country)} · ${zhMaterial(stats.topDep.material)}`} icon="Crosshair" accent="#f59e0b" />
      </div>

      <Panel title={flowTab === "country" ? "采购流向（生产国 → 材料）" : "采购流向（供应商 → 投入品 → 买家）"}>
        <div className="mb-4 inline-flex rounded-lg border border-[var(--panel-border)] p-1 text-[15px] font-semibold">
          <button
            onClick={() => setFlowTab("country")}
            className={`rounded-md px-6 py-3 transition-colors ${flowTab === "country" ? "bg-[var(--accent)]/15 text-[var(--accent)]" : "text-[var(--text-dim)] hover:text-[var(--text)]"}`}
          >
            按国家
          </button>
          <button
            onClick={() => hasCompany && setFlowTab("company")}
            disabled={!hasCompany}
            title={hasCompany ? "" : "该行业暂无公司级供应数据"}
            className={`rounded-md px-6 py-3 transition-colors ${flowTab === "company" ? "bg-[var(--accent)]/15 text-[var(--accent)]" : hasCompany ? "text-[var(--text-dim)] hover:text-[var(--text)]" : "cursor-not-allowed text-[var(--text-faint)]"}`}
          >
            按公司
          </button>
        </div>
        {flowTab === "country"
          ? <RawMaterialsSankey data={sankey} variant="country" />
          : <RawMaterialsSankey data={companySankey} variant="company" />}
        {flowTab === "company" && <EdgeEvidenceList edges={edges} />}
        {flowTab === "country" && (
          <p className="mt-2 text-[10px] text-[var(--text-faint)]">
            {sankey.unit?.startsWith("$")
              ? "色带厚度 = 2024 年从各生产国进口的金额（UN Comtrade，进口方申报的原产地）。生产国份额（无贸易数据时显示的“top”标签）为人工维护，除非原材料页面上该材料的来源标注为 UN Comtrade。部分贸易编码的范围广于该材料；详见原材料页面。"
              : "色带厚度 = 生产国在供应中的份额；除非原材料页面上该材料的来源标注为 UN Comtrade，否则为人工维护。"}
          </p>
        )}
      </Panel>

      <Panel title="货运航线与关税风险" bodyClassName="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] text-[var(--text-dim)]">
              <th className="pb-2 pr-4 font-medium">航线</th>
              <th className="pb-2 pr-4 font-medium">运输方式</th>
              <th className="pb-2 pr-4 font-medium">商品</th>
              <th className="pb-2 pr-6 text-right font-medium">货运量</th>
              <th className="pb-2 pr-4 font-medium">关税</th>
              <th className="pb-2 text-right font-medium">风险</th>
            </tr>
          </thead>
          <tbody>
            {shipments.map((s, i) => (
              <tr key={i} className="border-t border-[var(--panel-border)]">
                <td className="py-2 pr-4 font-medium">{zhLane(s.lane)}</td>
                <td className="py-2 pr-4">
                  <span className="inline-flex items-center gap-1.5 capitalize text-[var(--text-dim)]">
                    <Icon name={MODE_ICON[s.mode]} size={14} /> {MODE_LABEL[s.mode]}
                  </span>
                </td>
                <td className="py-2 pr-4 text-[var(--text-dim)]">{zhMaterial(s.commodity)}</td>
                <td className="py-2 pr-6 text-right tabular-nums whitespace-nowrap">{s.volume}</td>
                <td className="py-2 pr-4">
                  <span className={s.tariff.toLowerCase().includes("control") ? "text-[var(--risk-high)]" : "text-[var(--text-dim)]"}>{zhTariff(s.tariff)}</span>
                </td>
                <td className="py-2 text-right"><RiskBadge level={s.risk} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      {materialLanes.length > 0 && (
        <Panel title="原材料运输路线" bodyClassName="overflow-x-auto">
          <div className="mb-2 text-[11px] text-[var(--text-dim)]">
            每种原材料如何从其主要生产国运往追踪设施最多的国家，以及该路线途经的海上咽喉要道 — 与风险 → 地缘政治地图中投射的航线相同。生产国份额在有映射时来自 UN Comtrade，否则为人工维护；不公布单条路线的贸易额。
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] text-[var(--text-dim)]">
                <th className="pb-2 pr-4 font-medium">材料</th>
                <th className="pb-2 pr-4 font-medium">路线</th>
                <th className="pb-2 pr-4 font-medium">运输方式</th>
                <th className="pb-2 pr-6 text-right font-medium">生产国份额</th>
                <th className="pb-2 pr-4 font-medium">咽喉要道</th>
                <th className="pb-2 text-right font-medium">风险</th>
              </tr>
            </thead>
            <tbody>
              {[...materialLanes].sort((a, b) => a.commodity.localeCompare(b.commodity)).map((s, i) => {
                const cps = s.mode === "sea" ? chokepointsForLane(s.origin, s.destination) : [];
                return (
                  <tr key={i} className="border-t border-[var(--panel-border)] align-top">
                    <td className="py-2 pr-4 font-medium">{zhMaterial(s.commodity)}</td>
                    <td className="py-2 pr-4 text-[var(--text-dim)]">{zhCountry(s.origin)} → {zhCountry(s.destination)}</td>
                    <td className="py-2 pr-4">
                      <span className="inline-flex items-center gap-1.5 capitalize text-[var(--text-dim)]">
                        <Icon name={MODE_ICON[s.mode]} size={14} /> {MODE_LABEL[s.mode]}
                      </span>
                    </td>
                    <td className="py-2 pr-6 text-right tabular-nums whitespace-nowrap">{s.volume}</td>
                    <td className="py-2 pr-4">
                      {cps.length ? (
                        <div className="flex flex-wrap gap-1">
                          {cps.map((c) => (
                            <span key={c} className="rounded-full border border-[var(--panel-border)] bg-[var(--panel-2)] px-2 py-0.5 text-[10px] text-[var(--text-dim)]">{zhChokepoint(c)}</span>
                          ))}
                        </div>
                      ) : <span className="text-[10px] text-[var(--text-faint)]">{s.mode === "air" ? "空运" : "—"}</span>}
                    </td>
                    <td className="py-2 text-right"><RiskBadge level={s.risk} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      )}
      <UsTradePanel rows={usTrade} />
    </div>
  );
}
