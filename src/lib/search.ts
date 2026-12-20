// Global search (GET /api/search): input validation and the in-memory matching
// over already-loaded datasets (issue #64). The route handler only loads the
// datasets and serialises the result, so everything here is unit-tested.
import { INDUSTRIES, type Industry } from "@/lib/types";
import type { Chokepoint, Company, FinancialSeriesPoint, RawMaterial, TradeShipment } from "@/lib/types";
import { RISK_LABEL, zhCategory, zhChokepoint, zhLane, zhMaterial, zhUsedIn } from "@/lib/zh";

/** Longest query accepted, in characters after trimming. Company and material names are far shorter. */
export const MAX_QUERY_LENGTH = 64;
/** Hits returned per group. */
export const GROUP_LIMIT = 6;

export interface Hit { type: string; label: string; sub: string; href: string; id?: string }
export interface Group { name: string; items: Hit[] }

export type SearchParse =
  | { ok: true; industry: Industry; q: string }
  | { ok: false; status: 400; error: string };

/**
 * Validate the query string. `industry` must be one of INDUSTRIES; `q` is
 * trimmed and lower-cased, may be empty (no results), and may not exceed
 * MAX_QUERY_LENGTH. Repeated parameters: the first value counts, as with
 * URLSearchParams.get.
 */
export function parseSearchParams(params: URLSearchParams): SearchParse {
  const industry = params.get("industry") ?? "";
  if (!(INDUSTRIES as readonly string[]).includes(industry)) {
    return { ok: false, status: 400, error: `industry 必须是以下之一：${INDUSTRIES.join(", ")}` };
  }
  const q = (params.get("q") ?? "").trim();
  if (q.length > MAX_QUERY_LENGTH) {
    return { ok: false, status: 400, error: `q 长度不能超过 ${MAX_QUERY_LENGTH} 个字符` };
  }
  return { ok: true, industry: industry as Industry, q: q.toLowerCase() };
}

export interface SearchData {
  companies: Company[];
  materials: RawMaterial[];
  chokepoints: Chokepoint[];
  shipments: TradeShipment[];
  lanes: TradeShipment[];
  financials: FinancialSeriesPoint[];
}

/** Grouped hits for a validated, lower-cased query. Empty groups are dropped. */
export function searchGroups(industry: Industry, q: string, data: SearchData): Group[] {
  if (q.length < 1) return [];
  const has = (s?: string) => (s ?? "").toLowerCase().includes(q);
  const wants = (re: RegExp) => re.test(q);
  const base = `/${industry}`;

  const companyHits: Hit[] = data.companies.filter((c) => has(c.name) || has(c.ticker))
    .slice(0, GROUP_LIMIT)
    .map((c) => ({ type: "公司", label: c.name, sub: `${c.ticker} · ${c.marketCap}`, href: `${base}/companies/${encodeURIComponent(c.id)}`, id: c.id }));

  const finHits: Hit[] = data.financials
    .filter((f) => has(f.company) || wants(/revenue|profit|sales|income|margin|earnings|营收|利润|收入|毛利|盈利/))
    .sort((a, b) => b.revenue - a.revenue).slice(0, GROUP_LIMIT)
    .map((f) => ({ type: "财务", label: f.company, sub: `营收 $${f.revenue}B · 利润 $${f.profit}B`, href: `${base}/companies/financials` }));

  const materialHits: Hit[] = data.materials
    .filter((m) => has(m.name) || has(m.category) || has(m.usedIn)
      || has(zhMaterial(m.name)) || has(zhCategory(m.category)) || has(zhUsedIn(m.usedIn)))
    .slice(0, GROUP_LIMIT)
    .map((m) => ({ type: "原材料", label: zhMaterial(m.name), sub: `${zhCategory(m.category)} · ${RISK_LABEL[m.supplyRisk]}风险 · ${m.price}`, href: `${base}/supply-chain/materials` }));

  const cpHits: Hit[] = data.chokepoints
    .filter((c) => has(c.name) || has(zhChokepoint(c.name)) || wants(/chokepoint|strait|canal|maritime|咽喉|海峡|运河/))
    .slice(0, GROUP_LIMIT)
    .map((c) => ({ type: "咽喉要道", label: zhChokepoint(c.name), sub: c.share, href: `${base}/risk/geopolitical` }));

  const seen = new Set<string>();
  const tradeHits: Hit[] = [...data.shipments, ...data.lanes]
    .filter((s) => has(s.lane) || has(s.commodity) || has(s.origin) || has(s.destination)
      || has(zhLane(s.lane)) || has(zhMaterial(s.commodity)) || wants(/trade|shipment|lane|export|贸易|货运|航线|出口/))
    .filter((s) => { const k = `${s.lane}|${s.commodity}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, GROUP_LIMIT)
    .map((s) => ({ type: "贸易", label: zhLane(s.lane), sub: `${zhMaterial(s.commodity)} · ${s.volume}`, href: `${base}/supply-chain/trade` }));

  return [
    { name: "公司", items: companyHits },
    { name: "原材料", items: materialHits },
    { name: "海上咽喉要道", items: cpHits },
    { name: "贸易与货运", items: tradeHits },
    { name: "营收与利润", items: finHits },
  ].filter((g) => g.items.length > 0);
}
