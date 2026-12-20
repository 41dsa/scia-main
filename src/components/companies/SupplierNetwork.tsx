"use client";
import { useState } from "react";
import type { Company, FilingRelationship, RiskLevel, SupplierEdge } from "@/lib/types";
import { docShort, groupBy, mergeCounterparts, type Counterpart } from "@/lib/supply-network";
import { CompanyLink } from "@/components/ui/CompanyLink";
import { CompanyLogo } from "@/components/ui/CompanyLogo";
import { safeHref } from "@/lib/safe-href";
import { zhMaterial } from "@/lib/zh";

const RISK_COLOR: Record<RiskLevel, string> = {
  low: "var(--risk-low)",
  medium: "var(--risk-med)",
  high: "var(--risk-high)",
};
// Filing-only links carry no assessed risk: drawn neutral, never as "low".
const FILING_COLOR = "var(--text-faint)";
const TOP = 8;

const ROW_H = 52;
const colorOf = (c: Counterpart) => (c.risk ? RISK_COLOR[c.risk] : FILING_COLOR);

function FilingRef({ f }: { f: FilingRelationship }) {
  const who = f.statedBy === "company" ? `${f.company} 的` : `${f.counterpart} 的`;
  const label = `${who} ${docShort(f.document)}`;
  const href = safeHref(f.url);
  const title = `${who} ${f.document}${f.lastSeen ? `，${f.lastSeen}` : ""} · ${f.source} · 置信度 ${f.confidence}`;
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" title={title} className="underline decoration-dotted hover:text-[var(--text-dim)]">
      {label}
    </a>
  ) : (
    <span title={title}>{label}</span>
  );
}

function NodeCard({ c, align }: { c: Counterpart; align: "left" | "right" }) {
  const color = colorOf(c);
  return (
    <div
      className="flex items-center rounded-lg border border-[var(--panel-border)] bg-[var(--panel-2)] px-2.5 py-1.5"
      style={{ height: ROW_H - 10, borderLeftWidth: align === "left" ? 3 : 1, borderRightWidth: align === "right" ? 3 : 1, borderLeftColor: align === "left" ? color : undefined, borderRightColor: align === "right" ? color : undefined }}
    >
      <div className="min-w-0">
        <div className="truncate text-xs font-medium"><CompanyLink name={c.name} /></div>
        <div className="truncate text-[10px] text-[var(--text-faint)]">
          {c.materials.length > 0 && (
            <>
              {c.materials.slice(0, 2).map(zhMaterial).join(", ")}{c.materials.length > 2 ? ` +${c.materials.length - 2}` : ""}
              {c.filing && " · "}
            </>
          )}
          {c.filing && <>SEC: <FilingRef f={c.filing} /></>}
        </div>
      </div>
    </div>
  );
}

// Bipartite supply-network view: upstream suppliers → the company → downstream
// customers. Curated edges are colored by worst edge risk; SEC-filing links (#74)
// are neutral and link to the filing that states them.
export function SupplierNetwork({ company, edges, filings = [] }: { company: Company; edges: SupplierEdge[]; filings?: FilingRelationship[] }) {
  const [showAll, setShowAll] = useState(false);
  const key = company.name.toLowerCase();
  const mine = filings.filter((f) => f.company.toLowerCase() === key);
  const partners = mine.filter((f) => f.side === "partner");
  const allSuppliers = mergeCounterparts(groupBy(edges.filter((e) => e.buyer.toLowerCase() === key), "supplier"), mine.filter((f) => f.side === "upstream"));
  const allCustomers = mergeCounterparts(groupBy(edges.filter((e) => e.supplier.toLowerCase() === key), "buyer"), mine.filter((f) => f.side === "downstream"));
  const suppliers = showAll ? allSuppliers : allSuppliers.slice(0, TOP);
  const customers = showAll ? allCustomers : allCustomers.slice(0, TOP);
  const hidden = allSuppliers.length - suppliers.length + allCustomers.length - customers.length;
  const rows = Math.max(suppliers.length, customers.length, 1);
  const height = rows * ROW_H;
  const centerY = height / 2;
  const rowY = (i: number) => i * ROW_H + ROW_H / 2 - 5;

  if (!allSuppliers.length && !allCustomers.length && !partners.length) {
    return <p className="text-sm text-[var(--text-faint)]">尚未为该公司映射供应商或客户关系。</p>;
  }

  return (
    <div>
      <div className="mb-2 grid grid-cols-[1fr_auto_1fr] gap-2 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">
        <span>上游供应商（{allSuppliers.length}）</span>
        <span />
        <span className="text-right">下游客户（{allCustomers.length}）</span>
      </div>
      <div className="relative" style={{ height }}>
        {/* connectors */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full">
          {suppliers.map((s, i) => (
            <line key={`s${s.name}`} x1="32%" y1={rowY(i)} x2="44%" y2={centerY} stroke={colorOf(s)} strokeOpacity={s.risk ? 0.45 : 0.3} strokeWidth={1.5} strokeDasharray={s.risk ? undefined : "4 3"} />
          ))}
          {customers.map((c, i) => (
            <line key={`c${c.name}`} x1="56%" y1={centerY} x2="68%" y2={rowY(i)} stroke={colorOf(c)} strokeOpacity={c.risk ? 0.45 : 0.3} strokeWidth={1.5} strokeDasharray={c.risk ? undefined : "4 3"} />
          ))}
        </svg>
        {/* left: suppliers */}
        <div className="absolute inset-y-0 left-0 w-[32%] space-y-[10px]">
          {suppliers.map((s) => <NodeCard key={s.name} c={s} align="right" />)}
        </div>
        {/* center: the company */}
        <div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top: centerY }}>
          <div className="flex flex-col items-center gap-1 rounded-xl border border-[var(--accent)]/40 bg-[var(--panel-2)] px-4 py-3">
            <CompanyLogo id={company.id} name={company.name} size={28} />
            <div className="max-w-[110px] truncate text-center text-xs font-semibold">{company.name}</div>
          </div>
        </div>
        {/* right: customers */}
        <div className="absolute inset-y-0 right-0 w-[32%] space-y-[10px]">
          {customers.map((c) => <NodeCard key={c.name} c={c} align="left" />)}
        </div>
      </div>
      {partners.length > 0 && <PartnerChips partners={partners} />}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[var(--text-faint)]">
        <span>
          实线 = 人工维护的一级关系，按最高风险着色（绿：低 · 琥珀：中 · 红：高）。虚线 = 在 SEC 申报文件中披露（通过 GDELT Cloud 获取 SEC EDGAR；未评估风险）。{showAll ? "当前显示全部。" : `每侧显示前 ${TOP} 项。`}
        </span>
        {(hidden > 0 || showAll) && (
          <button type="button" onClick={() => setShowAll((v) => !v)} className="rounded border border-[var(--panel-border)] px-1.5 py-0.5 text-[var(--text-dim)] hover:text-[var(--text)]">
            {showAll ? "显示前 8 项" : `显示全部（另有 ${hidden} 项）`}
          </button>
        )}
      </div>
    </div>
  );
}

/** Partners, counterparties and 8-K agreements (#80): no supply direction, so a
 *  separate group rather than a side of the network. */
export function PartnerChips({ partners }: { partners: FilingRelationship[] }) {
  return (
    <div className="mt-3 border-t border-[var(--panel-border)] pt-3">
      <div className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">
        合作伙伴与协议（{partners.length}，来自 SEC 申报文件）
      </div>
      <div className="flex flex-wrap gap-1.5">
        {partners.map((f) => (
          <span key={f.counterpart} className="rounded-md border border-[var(--panel-border)] bg-[var(--panel-2)] px-2 py-1 text-xs">
            <CompanyLink name={f.counterpart} />{" "}
            <span className="text-[10px] text-[var(--text-faint)]">
              {f.event ?? (f.kind === "counterparty" ? "交易对手" : "合作伙伴")} · <FilingRef f={f} />
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
