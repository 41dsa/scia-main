"use client";
import { safeHref } from "@/lib/safe-href";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ComposedChart, Line, Legend } from "recharts";
import { useIndustry } from "@/lib/industry-context";
import { INDUSTRY_LABEL, type PatentRow, type ResearchRow, type Company, type Facility } from "@/lib/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { StatTile } from "@/components/ui/StatTile";
import { AiInsight } from "@/components/ui/AiInsight";
import { CompanyLink } from "@/components/ui/CompanyLink";
import { WORLD_LAND_PATH } from "@/lib/world-land-path";
import { zhCountry } from "@/lib/zh";

const num = (s: string) => parseFloat(s.replace(/[^0-9.]/g, "")) || 0;

const W = 720, H = 360;
const px = (lng: number) => ((lng + 180) / 360) * W;
const py = (lat: number) => ((90 - lat) / 180) * H;

// World map with a patent-count bubble at each company HQ (geo derived from
// the tracked HQ facility — patents data itself carries no location).
function InnovationMap({ spots }: { spots: { name: string; total: number; lat: number; lng: number; city: string; country: string }[] }) {
  const max = Math.max(...spots.map((s) => s.total), 1);
  return (
    <div className="relative mx-auto aspect-[2/1] w-full overflow-hidden rounded-lg border border-[var(--panel-border)] bg-[var(--panel-2)]">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full">
        <path d={WORLD_LAND_PATH} fill="#1b2740" fillOpacity={0.85} stroke="#2b3b5a" strokeWidth={0.4} />
        {spots.map((s) => {
          const r = 4 + Math.sqrt(s.total / max) * 14;
          const x = px(s.lng), y = py(s.lat);
          return (
            <g key={s.name}>
              <circle cx={x} cy={y} r={r} fill="var(--accent)" fillOpacity={0.16} stroke="var(--accent)" strokeOpacity={0.6} strokeWidth={0.8}>
                <title>{`${s.name} · ${s.city}, ${zhCountry(s.country)} — ${s.total.toLocaleString()} 项专利`}</title>
              </circle>
              <circle cx={x} cy={y} r={1.8} fill="var(--accent)" />
              {r > 9 && (
                <text x={x} y={y - r - 3} textAnchor="middle" fontSize={9} fill="#8695ab">{s.name}</text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function CompaniesPatents({
  patents: allPatents,
  research,
  companies,
  facilities,
}: {
  patents: PatentRow[];
  research: ResearchRow[];
  companies: Company[];
  facilities: Facility[];
}) {
  const industry = useIndustry();
  const patents = [...allPatents].sort((a, b) => b.total - a.total);
  const chart = patents.map((p) => ({ company: p.company, total: p.total }));

  const totalPatents = patents.reduce((s, p) => s + p.total, 0);
  const stated = patents.some((p) => p.scope);     // company statements: bases differ, so no grand total
  const scopes = new Set(patents.map((p) => p.scope ?? "USPTO"));
  const pendingKnown = patents.filter((p) => p.pending != null);
  const totalPending = pendingKnown.reduce((s, p) => s + (p.pending ?? 0), 0);
  const leader = patents[0];
  const domainTotals = patents.flatMap((p) => p.categories).reduce<Record<string, number>>((a, c) => ((a[c.name] = (a[c.name] ?? 0) + c.count), a), {});
  const topDomain = Object.entries(domainTotals).sort((a, b) => b[1] - a[1])[0];

  // R&D spend for EVERY tracked company with a reported R&D line (#112), with
  // its stated patent count where it states one. Before, only companies with a
  // patent count were plotted, so the intensity "leader" ignored most of them.
  const rndVal = (r: ResearchRow) => r.rndUsdB ?? (r.rndExpense === "—" ? null : num(r.rndExpense));
  const pctVal = (r: ResearchRow) => r.rndPct ?? (r.rndPctRevenue === "—" ? null : num(r.rndPctRevenue));
  const rndRows = research
    .filter((r) => rndVal(r) != null)
    .map((r) => {
      const p = patents.find((x) => x.company.toLowerCase() === r.company.toLowerCase());
      return { company: r.company, rnd: rndVal(r) as number, rndPct: pctVal(r), patents: p ? p.total : null };
    })
    .sort((a, b) => b.rnd - a.rnd);
  const intensityLeader = [...rndRows].filter((r) => r.rndPct != null).sort((a, b) => (b.rndPct as number) - (a.rndPct as number))[0];
  const hasDomains = patents.some((p) => p.categories && p.categories.length > 0);
  const notStated = research.filter((r) => !patents.some((p) => p.company.toLowerCase() === r.company.toLowerCase()));

  // HQ location per company → innovation map bubbles.
  const nameToId = new Map(companies.map((c) => [c.name.toLowerCase(), c.id]));
  const mapSpots = patents.flatMap((p) => {
    const id = nameToId.get(p.company.toLowerCase());
    const hq = facilities.find((f) => f.companyId === id && f.type === "hq") ?? facilities.find((f) => f.companyId === id);
    return hq ? [{ name: p.company, total: p.total, lat: hq.lat, lng: hq.lng, city: hq.city, country: hq.country }] : [];
  });

  const summary = !patents.length
    ? `暂无${INDUSTRY_LABEL[industry]}行业的专利数据。其追踪公司均未在 SEC 年度报告中披露专利数量；添加 API 密钥后将补充 USPTO 数据。下方研发支出数据来自公司申报文件。`
    : stated
    ? `${patents.length} 家追踪的${INDUSTRY_LABEL[industry]}公司在最新 SEC 年度报告中披露了专利持有量。 ` +
      (scopes.size > 1 ? "各公司统计口径不同（全球、仅美国、专利族等），因此数据并列展示，不做加总。 " : "") +
      (leader ? `${leader.company} 披露的专利组合最大（${leader.total.toLocaleString()}，${leader.scope ?? "USPTO"}）。 ` : "") +
      (intensityLeader ? `在所有 ${rndRows.length} 家披露研发支出的公司中，${intensityLeader.company} 的研发强度最高，占营收 ${(intensityLeader.rndPct as number).toFixed(1)}%。` : "")
    : `${patents.length} 家追踪的${INDUSTRY_LABEL[industry]}公司共拥有 ${totalPatents.toLocaleString()} 项授权专利（USPTO）` +
    (pendingKnown.length ? `，另有 ${totalPending.toLocaleString()} 项待审。 ` : "。 ") +
    (leader ? `${leader.company} 的专利组合领先（${leader.total.toLocaleString()} 项专利）。 ` : "") +
    (intensityLeader ? `${intensityLeader.company} 的研发强度最高，占营收 ${(intensityLeader.rndPct as number).toFixed(1)}%。 ` : "") +
    (topDomain ? `创新集中在 ${topDomain[0]}，这是专利最多的技术领域 — 预示着下一轮竞争优势的构建方向。` : "");

  return (
    <div className="space-y-3">
      <PageHeader title="研发与专利" subtitle={`${INDUSTRY_LABEL[industry]} · 知识产权产出与技术领域`} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stated ? (
          <StatTile label="披露公司数" value={patents.length} icon="FileText" accent="#38bdf8" sub="在 10-K / 20-F 中披露" />
        ) : (
          <StatTile label="授权专利" value={patents.length ? totalPatents.toLocaleString() : "—"} icon="FileText" accent="#38bdf8" sub={patents.length ? "USPTO" : "USPTO 密钥待配置"} />
        )}
        <StatTile label="披露待审专利" value={pendingKnown.length ? (stated ? pendingKnown.length : totalPending.toLocaleString()) : "—"} icon="Clock" accent="#f59e0b" sub={stated && pendingKnown.length ? "家公司" : undefined} />
        <StatTile label="专利领头企业" value={leader?.total.toLocaleString() ?? "—"} sub={leader?.company} icon="Award" accent="#a78bfa" />
        {hasDomains
          ? <StatTile label="领先技术领域" value={topDomain?.[0] ?? "—"} icon="Cpu" accent="#34d399" />
          : <StatTile label="研发强度最高" value={intensityLeader ? `${(intensityLeader.rndPct as number).toFixed(1)}%` : "—"} sub={intensityLeader?.company} icon="Cpu" accent="#34d399" />}
      </div>

      <AiInsight text={summary} />

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {mapSpots.length > 0 && (
          <Panel title="创新地图 — 各总部专利产出">
            <InnovationMap spots={mapSpots} />
            <p className="mt-2 text-[10px] text-[var(--text-faint)]">气泡大小 = 有效专利数；位置 = 公司总部。</p>
          </Panel>
        )}
        {rndRows.length > 0 && (
          <Panel title="研发投入与披露专利对比" action="TTM，公司申报文件">
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={rndRows} margin={{ top: 6, right: 0, bottom: 4, left: -8 }}>
                <XAxis dataKey="company" tick={{ fill: "#8695ab", fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={54} />
                <YAxis yAxisId="rnd" tick={{ fill: "#5b6a80", fontSize: 10 }} />
                <YAxis yAxisId="pat" orientation="right" tick={{ fill: "#5b6a80", fontSize: 10 }} />
                <Tooltip cursor={{ fill: "#ffffff", fillOpacity: 0.04 }} contentStyle={{ background: "#0d1420", border: "1px solid #1e2a3d", borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar yAxisId="rnd" dataKey="rnd" name="研发支出（十亿美元）" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                <Line yAxisId="pat" type="monotone" dataKey="patents" name="披露专利数" stroke="#38bdf8" strokeWidth={0} connectNulls={false} dot={{ r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </Panel>
        )}

        {chart.length > 0 && (
        <Panel title="披露专利持有量" action="统计口径不同，不可一一比较">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chart} margin={{ top: 6, right: 8, bottom: 4, left: -8 }}>
              <XAxis dataKey="company" tick={{ fill: "#8695ab", fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={54} />
              <YAxis tick={{ fill: "#5b6a80", fontSize: 10 }} />
              <Tooltip cursor={{ fill: "#ffffff", fillOpacity: 0.04 }} contentStyle={{ background: "#0d1420", border: "1px solid #1e2a3d", borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="total" name="披露专利数" fill="#3b82f6" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        )}

        {hasDomains && (
        <Panel title="技术领域分布" bodyClassName="space-y-3">
          {patents.slice(0, 5).map((p) => {
            const max = Math.max(...p.categories.map((c) => c.count), 1);
            return (
              <div key={p.company}>
                <div className="mb-1 text-xs font-medium">{p.company}</div>
                <div className="flex gap-1">
                  {p.categories.map((c, i) => (
                    <div
                      key={c.name}
                      title={`${c.name}: ${c.count}`}
                      className="h-2.5 rounded-sm"
                      style={{ width: `${(c.count / max) * 40 + 8}%`, background: ["#3b82f6", "#a78bfa", "#34d399"][i % 3] }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
          <div className="flex gap-3 pt-1 text-[10px] text-[var(--text-dim)]">
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[#3b82f6]" />核心技术</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[#a78bfa]" />材料</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[#34d399]" />封装</span>
          </div>
        </Panel>
        )}
      </div>

      <Panel title="专利组合" bodyClassName="overflow-x-auto" action={stated ? "公司披露数量，SEC 年度报告" : undefined}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] text-[var(--text-dim)]">
              <th className="pb-2 font-medium">公司</th>
              <th className="pb-2 text-right font-medium">总计</th>
              <th className="pb-2 text-right font-medium">待审</th>
              <th className="pb-2 text-right font-medium">研发支出</th>
              <th className="pb-2 text-right font-medium">研发费用占营收比</th>
              <th className="pb-2 font-medium">{stated ? "统计口径 · 截至" : "主要领域"}</th>
            </tr>
          </thead>
          <tbody>
            {patents.map((p) => {
              const r = research.find((x) => x.company.toLowerCase() === p.company.toLowerCase());
              return (
                <tr key={p.company} className="border-t border-[var(--panel-border)]">
                  <td className="py-2 font-medium"><CompanyLink name={p.company} /></td>
                  <td className="py-2 text-right tabular-nums">{p.total.toLocaleString()}</td>
                  <td className="py-2 text-right tabular-nums text-[var(--text-dim)]">{p.pending != null ? p.pending.toLocaleString() : "—"}</td>
                  <td className="py-2 text-right tabular-nums text-[var(--text-dim)]">{r?.rndExpense ?? "—"}</td>
                  <td className="py-2 text-right tabular-nums text-[var(--text-dim)]">{r?.rndPctRevenue ?? "—"}</td>
                  <td className="py-2 text-[var(--text-dim)]">
                    {p.scope ? (
                      <span title={p.statement}>
                        {p.scope} · {p.asOf}{" "}
                        {p.url && safeHref(p.url) && <a href={safeHref(p.url)!} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{p.form}</a>}
                      </span>
                    ) : p.categories.map((c) => c.name).join(", ") || "—"}
                  </td>
                </tr>
              );
            })}
            {notStated.map((r) => (
              <tr key={`ns-${r.company}`} className="border-t border-[var(--panel-border)] text-[var(--text-dim)]">
                <td className="py-2"><CompanyLink name={r.company} /></td>
                <td className="py-2 text-right">—</td>
                <td className="py-2 text-right">—</td>
                <td className="py-2 text-right tabular-nums">{r.rndExpense}</td>
                <td className="py-2 text-right tabular-nums">{r.rndPctRevenue}</td>
                <td className="py-2 text-[11px] text-[var(--text-faint)]">未在 SEC 年度报告中披露专利数量（或非 SEC 申报公司）；USPTO 数据需要 API 密钥</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
