"use client";
import { useState } from "react";
import Link from "next/link";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useIndustry } from "@/lib/industry-context";
import { safeHref } from "@/lib/safe-href";
import {
  INDUSTRY_LABEL,
  type Company,
  type CompanyMeta,
  type FinancialHealth,
  type Deal,
  type CyberPosture,
  type FinancialCheck,
  type Facility,
  type FinancialTTMPoint,
  type NewsItem,
  type PatentRow,
  type Holdings,
  type Filing,
  type FinancialHistory,
  type Scores,
  type SupplierEdge,
  type FilingRelationship,
} from "@/lib/types";
import { Panel } from "@/components/ui/Panel";
import { StatTile } from "@/components/ui/StatTile";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { NewsFeed } from "@/components/dashboard/NewsFeed";
import { DealsTable } from "@/components/dashboard/DealsTable";
import { CompanyLink } from "@/components/ui/CompanyLink";
import { CompanyLogo } from "@/components/ui/CompanyLogo";
import { CompanyScorecard } from "./CompanyScorecard";
import { SupplierNetwork } from "./SupplierNetwork";
import { ManufacturingFootprint } from "@/components/dashboard/ManufacturingFootprint";
import { FACILITY_STATUS_ZH, FACILITY_TYPE_ZH, RISK_LABEL, zhCountry } from "@/lib/zh";

export function CompanyProfile({
  id,
  company,
  meta: m,
  ttm,
  facilities: allFacilities,
  news: allNews,
  patents: allPatents,
  holdings,
  filings,
  history,
  scores,
  summary,
  supplierEdges,
  filingRelationships = [],
  companyNews = [],
  health = null,
  check = null,
  deals = [],
  posture = null,
}: {
  id: string;
  company: Company;
  meta: CompanyMeta;
  ttm: FinancialTTMPoint[];
  facilities: Facility[];
  news: NewsItem[];
  patents: PatentRow[];
  holdings: Holdings | null;
  filings: Filing[];
  history: FinancialHistory | null;
  scores: Scores | null;
  summary: string | null;
  supplierEdges: SupplierEdge[];
  filingRelationships?: FilingRelationship[];
  companyNews?: NewsItem[];
  health?: FinancialHealth | null;
  check?: FinancialCheck | null;
  deals?: Deal[];
  posture?: CyberPosture | null;
}) {
  const industry = useIndustry();
  const [allNewsShown, setAllNewsShown] = useState(false);
  const [allFilingsShown, setAllFilingsShown] = useState(false);

  if (!company) {
    return (
      <div className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel)] p-6">
        <p className="text-sm text-[var(--text-dim)]">
          <span className="font-medium text-[var(--text)]">{id}</span> 未在 {INDUSTRY_LABEL[industry]} 中追踪。请在侧边栏切换行业聚焦，或<Link href={`/${industry}/companies`} className="text-[var(--accent)] hover:underline">浏览公司</Link>。
        </p>
      </div>
    );
  }

  const facilities = allFacilities.filter((f) => f.companyId === id);
  // The company's own feed (#80) first, then its industry-feed items; deduped by headline.
  const seenHeadlines = new Set<string>();
  const companyFeed = [...companyNews, ...allNews.filter((n) => n.company.toLowerCase() === company.name.toLowerCase())]
    .filter((n) => !seenHeadlines.has(n.headline.toLowerCase()) && seenHeadlines.add(n.headline.toLowerCase()))
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const news = allNewsShown ? companyFeed : companyFeed.slice(0, 6);
  const shownFilings = allFilingsShown ? filings : filings.slice(0, 6);
  const patent = allPatents.find((p) => p.company.toLowerCase() === company.name.toLowerCase());

  // Merge the SEC-filing annual series (R&D / capex / acquisitions) into one
  // year-indexed dataset for the grouped bar chart.
  const spendByYear = new Map<number, { year: number; rnd?: number; capex?: number; acquisitions?: number }>();
  for (const key of ["rnd", "capex", "acquisitions"] as const) {
    for (const p of history?.[key] ?? []) {
      const row = spendByYear.get(p.year) ?? { year: p.year };
      row[key] = p.val;
      spendByYear.set(p.year, row);
    }
  }
  const spendSeries = [...spendByYear.values()].sort((a, b) => a.year - b.year);
  const latestAcq = history?.acquisitions?.at(-1);

  // Annual revenue / net income (FY) — longer horizon than the TTM trend above.
  const perfByYear = new Map<number, { year: number; revenue?: number; netIncome?: number }>();
  for (const key of ["revenue", "netIncome"] as const) {
    for (const p of history?.[key] ?? []) {
      const row = perfByYear.get(p.year) ?? { year: p.year };
      row[key] = p.val;
      perfByYear.set(p.year, row);
    }
  }
  const perfSeries = [...perfByYear.values()].sort((a, b) => a.year - b.year);
  const revRows = perfSeries.filter((r) => r.revenue != null && r.revenue > 0);
  const revFirst = revRows[0];
  const revLast = revRows.at(-1);
  const revCagr =
    revFirst && revLast && revLast.year > revFirst.year
      ? (Math.pow(revLast.revenue! / revFirst.revenue!, 1 / (revLast.year - revFirst.year)) - 1) * 100
      : null;

  return (
    <div className="space-y-3">
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <CompanyLogo id={company.id} name={company.name} size={44} />
          <div>
            <div className="flex items-center gap-2">
              <Link href={`/${industry}/companies`} className="text-xs text-[var(--accent)] hover:underline">← 公司</Link>
            </div>
            <h1 className="mt-1 text-xl font-bold">{company.name}</h1>
            {m.description && <p className="max-w-2xl text-xs text-[var(--text-dim)]">{m.description}</p>}
            {m.summary && <p className="mt-1 max-w-3xl text-xs text-[var(--text-faint)]">{m.summary}</p>}
            <MetaSource m={m} />
          </div>
        </div>
        {m.exposure && <RiskBadge level={m.exposure} label={`供应敞口：${RISK_LABEL[m.exposure]}`} />}
      </div>

      {/* AI executive summary */}
      {summary && (
        <div className="rounded-xl border border-[var(--panel-border)] bg-[var(--panel-2)] p-4">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-faint)]">执行摘要 · AI 辅助</div>
          <p className="text-sm text-[var(--text-dim)]">{summary}</p>
        </div>
      )}

      {/* composite risk scorecard */}
      {scores && <CompanyScorecard scores={scores} />}

      {/* stat tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <StatTile label="市值" value={company.marketCap} icon="DollarSign" />
        <StatTile label="股票代码" value={company.ticker} icon="Hash" accent="#a78bfa" />
        <StatTile label={m.ceoTitle ? "最高执行官" : "首席执行官"} value={m.ceo ?? "—"} icon="User" accent="#22d3ee"
          sub={m.ceoTitle ?? (m.ceoSince ? `自 ${m.ceoSince} 起` : m.ceo ? undefined : "未披露")} />
        <StatTile label="总部" value={m.hq ?? "—"} icon="MapPin" accent="#34d399" />
        <StatTile label="员工数" value={m.employees ?? "—"} icon="Users" accent="#f59e0b"
          sub={m.employeesAsOf ? `截至 ${m.employeesAsOf}` : m.employees ? undefined : "未披露"} />
        <StatTile label="成立年份" value={m.founded ?? "—"} icon="Calendar" accent="#f472b6" />
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
        {/* financials TTM */}
        <Panel title="季度业绩（十亿美元，美元）" className="xl:col-span-2">
          {ttm.length ? (
            <>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={ttm} margin={{ top: 6, right: 12, bottom: 0, left: -14 }}>
                  <XAxis dataKey="period" tick={{ fill: "#8695ab", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#5b6a80", fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{ background: "#0d1420", border: "1px solid #1e2a3d", borderRadius: 8, fontSize: 12 }}
                    labelFormatter={(_, p) => {
                      const q = p?.[0]?.payload as FinancialTTMPoint | undefined;
                      return q ? `${q.period} · 季度截至 ${q.end ?? "—"} · ${q.source ?? ""}` : "";
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="revenue" name="营收" stroke="#3b82f6" strokeWidth={2} dot={{ r: 2 }} connectNulls />
                  <Line type="monotone" dataKey="profit" name="净利润" stroke="#34d399" strokeWidth={2} dot={{ r: 2 }} connectNulls />
                  <Line type="monotone" dataKey="rnd" name="研发费用" stroke="#f59e0b" strokeWidth={2} dot={{ r: 2 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
              <QuarterSources ttm={ttm} health={health} />
            </>
          ) : (
            <p className="text-sm text-[var(--text-faint)]">
              暂无已披露的季度业绩 — {!company.ticker || ["—", "Private"].includes(company.ticker) ? "私有公司，无公开申报文件" : "我们可读取的数据源中暂无发布"}。
            </p>
          )}
        </Panel>

        {/* segments */}
        <Panel title={health ? "财务健康与业务分部" : "按分部营收"}>
          <div className="space-y-3">
            {m.segments?.length ? (
              m.segments.map((s) => (
                <div key={s.name}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span>{s.name}</span>
                    <span className="text-[var(--text-dim)]">{s.share}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--panel-2)]">
                    <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${s.share}%` }} />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-[var(--text-faint)]">我们的数据源暂无该公司的分部营收。</p>
            )}
            {health && <HealthBlock h={health} />}
          </div>
        </Panel>
      </div>

      {check ? <FilingCheckPanel c={check} /> : ttm.length > 0 && (
        <p className="text-[10px] text-[var(--text-faint)]">
          未做交叉核验：我们无法获取该上市主体的机器可读政府申报文件（例如中国 CNINFO、日本 EDINET、欧盟发行人）；数据来自 Yahoo Finance。
        </p>
      )}

      {posture && (
        <Panel title={`网络安全事件记录 · ${posture.score}/100 · 近 12 个月`}>
          {posture.incidents.length ? (
            <ul className="space-y-2">
              {posture.incidents.map((inc) => (
                <li key={inc.start} className="text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-[var(--text-dim)]">
                    <span className="tabular-nums">{inc.start === inc.end ? inc.start : `${inc.start} → ${inc.end}`}</span>
                    <span>{inc.headlines} 条报道</span>
                    {inc.severe && <span className="rounded px-1 text-[10px] font-semibold uppercase" style={{ background: "#ef444422", color: "#ef4444" }}>勒索软件 / 停运</span>}
                    {inc.leak > 0 && <span className="rounded px-1 text-[10px] uppercase" style={{ background: "#f59e0b22", color: "#f59e0b" }}>泄露站点声称（未证实）</span>}
                    {inc.filing > 0 && <span className="rounded px-1 text-[10px] uppercase" style={{ background: "#34d39922", color: "#34d399" }}>事件申报</span>}
                  </div>
                  {inc.sample.map((h) => {
                    const href = safeHref(h.url ?? "");
                    return (
                      <div key={h.date + h.title} className="mt-0.5 truncate">
                        {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{h.title}</a> : h.title}
                        <span className="ml-1 text-[10px] text-[var(--text-faint)]">{h.source} · {h.date}</span>
                      </div>
                    );
                  })}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--text-faint)]">近 12 个月内未发现涉及 {company.name} 的网络安全事件。</p>
          )}
          <p className="mt-2 text-[10px] text-[var(--text-faint)]">
            数据来源：THOTH 网络安全新闻追踪器（覆盖 49 种语言的新闻、ransomware.live 泄露站点声称、MOPS / SEC / DART 申报文件），导出时间 {posture.exportedAt ?? "—"}。
            评分 = 100 × (1 − e^(−points/50))；每起事件计 15 + 5·log₂(报道数)，上限 40，勒索软件或停运加 20，90 天后按一半计；每条泄露声称加 15，每份申报文件加 20。
          </p>
        </Panel>
      )}

      <Panel title={`交易与协议（${deals.length}）· 近 12 个月`} bodyClassName="overflow-x-auto">
        {deals.length ? (
          <DealsTable deals={deals} />
        ) : (
          <p className="text-sm text-[var(--text-faint)]">
            近 12 个月内，{company.name} 的申报文件或交易新闻中暂无交易或重大协议。
          </p>
        )}
      </Panel>

      {/* annual FY performance + historical spending — parsed from SEC XBRL / Yahoo filings */}
      {(perfSeries.length > 0 || spendSeries.length > 0) && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {perfSeries.length > 0 && (
            <Panel title="年度营收与净利润（财年，十亿美元）" className={spendSeries.length === 0 ? "xl:col-span-2" : undefined}>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={perfSeries} margin={{ top: 6, right: 12, bottom: 0, left: -14 }}>
                  <XAxis dataKey="year" tick={{ fill: "#8695ab", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#5b6a80", fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: "#0d1420", border: "1px solid #1e2a3d", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="revenue" name="营收" fill="#3b82f6" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="netIncome" name="净利润" fill="#34d399" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-2 flex items-center justify-between border-t border-[var(--panel-border)] pt-2 text-xs">
                <span className="text-[var(--text-dim)]">营收年复合增长率（{revFirst?.year}–{revLast?.year}）</span>
                {revCagr != null ? (
                  <span className="font-semibold" style={{ color: revCagr >= 0 ? "var(--pos)" : "var(--neg)" }}>
                    {revCagr >= 0 ? "+" : ""}{revCagr.toFixed(1)}%/年
                  </span>
                ) : (
                  <span className="text-[var(--text-faint)]">—</span>
                )}
              </div>
            </Panel>
          )}
          {spendSeries.length > 0 && (
            <Panel title="历史支出、研发与收购（十亿美元）" className={perfSeries.length === 0 ? "xl:col-span-2" : undefined}>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={spendSeries} margin={{ top: 6, right: 12, bottom: 0, left: -14 }}>
                  <XAxis dataKey="year" tick={{ fill: "#8695ab", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#5b6a80", fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: "#0d1420", border: "1px solid #1e2a3d", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="rnd" name="研发费用" fill="#f59e0b" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="capex" name="资本开支" fill="#3b82f6" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="acquisitions" name="收购" fill="#a78bfa" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-[var(--panel-border)] pt-2 text-xs">
                {history?.rnd?.at(-1) && (
                  <span>研发费用 <span className="font-semibold text-[#f59e0b]">${history.rnd.at(-1)!.val.toFixed(1)}B</span></span>
                )}
                {history?.capex?.at(-1) && (
                  <span>资本开支 <span className="font-semibold text-[#3b82f6]">${history.capex.at(-1)!.val.toFixed(1)}B</span></span>
                )}
                {latestAcq && (
                  <span>收购 <span className="font-semibold text-[#a78bfa]">${latestAcq.val.toFixed(1)}B</span></span>
                )}
                <span className="ml-auto text-[10px] text-[var(--text-faint)]">年度数据来自{history?.source ?? "公司申报文件"}。</span>
              </div>
            </Panel>
          )}
        </div>
      )}

      {/* Operations map worldwide — this company's facilities only.
          NB: do not let this comment start with the word "global" — ESLint
          reads such a block comment as a globals-declaration directive and
          reports every word in it as an unused variable. */}
      {facilities.length > 0 && (
        <Panel title={`全球运营（${facilities.length} 个设施）`}>
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[2fr_1fr]">
            <ManufacturingFootprint facilities={facilities} />
            <ul className="max-h-[340px] space-y-2 overflow-y-auto text-sm">
              {facilities.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--panel-border)] bg-[var(--panel-2)] px-2.5 py-1.5">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium">{f.name}</div>
                    <div className="text-[10px] text-[var(--text-faint)]">{f.city}, {zhCountry(f.country)}</div>
                  </div>
                  <span className="shrink-0 text-[10px] capitalize text-[var(--text-dim)]">{FACILITY_TYPE_ZH[f.type]} · {FACILITY_STATUS_ZH[f.status]}</span>
                </li>
              ))}
            </ul>
          </div>
        </Panel>
      )}

      {/* supply-chain network — upstream suppliers / downstream customers */}
      <Panel title="供应链网络">
        <SupplierNetwork company={company} edges={supplierEdges} filings={filingRelationships} />
      </Panel>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {/* patents */}
        <Panel title="专利与创新">
          {patent ? (
            <div>
              <div className="flex items-baseline gap-4">
                <div><div className="text-xl font-bold">{patent.total.toLocaleString()}</div><div className="text-[10px] text-[var(--text-faint)]">总计</div></div>
                <div><div className="text-xl font-bold">{patent.pending != null ? patent.pending.toLocaleString() : "—"}</div><div className="text-[10px] text-[var(--text-faint)]">待审</div></div>
              </div>
              <div className="mt-3 space-y-2">
                {patent.categories.map((c) => {
                  const max = Math.max(...patent.categories.map((x) => x.count), 1);
                  return (
                    <div key={c.name}>
                      <div className="mb-0.5 flex justify-between text-[11px]"><span>{c.name}</span><span className="text-[var(--text-dim)]">{c.count}</span></div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--panel-2)]"><div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${(c.count / max) * 100}%` }} /></div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-faint)]">暂无专利数据。</p>
          )}
        </Panel>

        {/* news */}
        <Panel title="近期新闻">
          {news.length ? <NewsFeed news={news} /> : <p className="text-sm text-[var(--text-faint)]">暂无该公司近期新闻。</p>}
          {companyFeed.length > 6 && (
            <button type="button" onClick={() => setAllNewsShown((v) => !v)} className="mt-3 rounded border border-[var(--panel-border)] px-2 py-0.5 text-[11px] text-[var(--text-dim)] hover:text-[var(--text)]">
              {allNewsShown ? "显示最新 6 条" : `显示全部 ${companyFeed.length} 条新闻`}
            </button>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {/* corporate structure & investments (Wikidata) */}
        <Panel title="公司架构与投资">
          {holdings && (holdings.parent || holdings.subsidiaries.length || holdings.investments.length) ? (
            <div className="space-y-3 text-sm">
              {holdings.parent && (
                <div>
                  <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-[var(--text-faint)]">母公司</div>
                  <CompanyLink name={holdings.parent} />
                </div>
              )}
              {holdings.subsidiaries.length > 0 && (
                <div>
                  <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-[var(--text-faint)]">子公司（{holdings.subsidiaries.length}）</div>
                  <div className="flex flex-wrap gap-1.5">
                    {holdings.subsidiaries.map((s) => (
                      <span key={s} className="rounded-md border border-[var(--panel-border)] bg-[var(--panel-2)] px-2 py-0.5 text-[12px]"><CompanyLink name={s} /></span>
                    ))}
                  </div>
                </div>
              )}
              {holdings.investments.length > 0 && (
                <div>
                  <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-[var(--text-faint)]">持股与投资（{holdings.investments.length}）</div>
                  <div className="flex flex-wrap gap-1.5">
                    {holdings.investments.map((s) => (
                      <span key={s} className="rounded-md border border-[var(--panel-border)] bg-[var(--panel-2)] px-2 py-0.5 text-[12px]"><CompanyLink name={s} /></span>
                    ))}
                  </div>
                </div>
              )}
              <p className="pt-1 text-[10px] text-[var(--text-faint)]">所有权关系来自 Wikidata（母公司、子公司、持股实体）。</p>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-faint)]">暂无公开的所有权关系记录。</p>
          )}
        </Panel>

        {/* recent regulatory filings incl. M&A (SEC EDGAR 8-K items / Korea DART) */}
        <Panel title="近期申报文件与并购">
          {filings.length ? (
            <ul className="divide-y divide-[var(--panel-border)] text-sm">
              {shownFilings.map((f, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate">{f.label}</div>
                    <div className="text-[11px] text-[var(--text-faint)]">{f.form} · {f.date}</div>
                  </div>
                  {safeHref(f.href) && (
                    <Link href={safeHref(f.href)!} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs text-[var(--accent)] hover:underline">{f.form === "DART" ? "DART" : "EDGAR"} →</Link>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--text-faint)]">暂无监管申报记录（可能为私有公司，或所属司法辖区尚未接入）。</p>
          )}
          {filings.length > 6 && (
            <button type="button" onClick={() => setAllFilingsShown((v) => !v)} className="mt-2 rounded border border-[var(--panel-border)] px-2 py-0.5 text-[11px] text-[var(--text-dim)] hover:text-[var(--text)]">
              {allFilingsShown ? "显示最新 6 份" : `显示全部 ${filings.length} 份申报文件`}
            </button>
          )}
        </Panel>
      </div>
    </div>
  );
}

/** Where the company details came from, with retrieval date (#82). */
function MetaSource({ m }: { m: CompanyMeta }) {
  if (!m.source) return <p className="mt-1 text-[10px] text-[var(--text-faint)]">{m.note ?? "未找到公开的公司简介。"}</p>;
  return (
    <p className="mt-1 text-[10px] text-[var(--text-faint)]">
      公司详情：{m.source}
      {m.qid && (
        <>
          {" "}(<a href={`https://www.wikidata.org/wiki/${m.qid}`} target="_blank" rel="noopener noreferrer" className="hover:underline">{m.qid}</a>)
        </>
      )}
      {m.retrieved && <> · 获取于 {m.retrieved}</>}
      {m.website && safeHref(m.website) && (
        <> · <a href={safeHref(m.website)!} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{m.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></>
      )}
    </p>
  );
}

const pct = (v?: number) => (v == null ? "—" : `${(v * 100).toFixed(1)}%`);

/** Health score with the reported ratios behind it (#84). */
function HealthBlock({ h }: { h: FinancialHealth }) {
  const color = h.score >= 80 ? "var(--risk-low)" : h.score >= 60 ? "var(--risk-med)" : "var(--risk-high)";
  const rows: [string, string][] = [
    ["净利率（TTM）", pct(h.inputs.netMargin)],
    ["营收同比增长（同比季度）", pct(h.inputs.revenueGrowth)],
    ["流动比率", h.inputs.currentRatio == null ? "—" : h.inputs.currentRatio.toFixed(2)],
    ["负债权益比", h.inputs.debtToEquity == null ? "—" : h.inputs.debtToEquity.toFixed(2)],
  ];
  return (
    <div className="mt-4 border-t border-[var(--panel-border)] pt-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-[var(--text-dim)]" title={h.method}>财务健康 ⓘ</span>
        <span className="font-semibold" style={{ color }}>{h.score}/100</span>
      </div>
      <dl className="mt-2 space-y-1">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between text-[11px]">
            <dt className="text-[var(--text-faint)]">{k}</dt>
            <dd className="tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[10px] text-[var(--text-faint)]">
        报表截至 {h.asOf} · {h.source} · {h.currency !== "USD" ? `${h.currency}→USD ${h.fxToUsd.toPrecision(4)} (${h.fxDate}) · ` : ""}获取于 {h.retrieved}
      </p>
    </div>
  );
}

/** Where each quarter came from: the filing (linked) or the data vendor. */
function QuarterSources({ ttm, health }: { ttm: FinancialTTMPoint[]; health: FinancialHealth | null }) {
  const last = ttm[ttm.length - 1];
  const filed = ttm.filter((p) => p.url);
  return (
    <p className="mt-1 text-[10px] text-[var(--text-faint)]">
      已披露 {ttm.length} 个季度，截至 {last?.end ?? last?.period}
      {last?.currency && last.currency !== "USD" && <> · 以 {last.currency} 报告，按 {health ? `${health.fxToUsd.toPrecision(4)} (${health.fxDate})` : "当日汇率"} 折算</>}
      {filed.length > 0 ? (
        <>
          {" "}· 其中 {filed.length} 个来自政府申报文件：{" "}
          {filed.slice(-4).map((p, i) => (
            <span key={p.end}>
              {i > 0 && "、"}
              <a href={safeHref(p.url) ?? undefined} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">
                {p.period} {p.source}
              </a>
            </span>
          ))}
        </>
      ) : (
        <> · 来源：Yahoo Finance</>
      )}
    </p>
  );
}

/** Yahoo Finance vs the government filing, per quarter (#84). */
function FilingCheckPanel({ c }: { c: FinancialCheck }) {
  const cell = (x?: { filing: number; yahoo: number; diffPct: number | null }) =>
    x ? (
      <>
        <td className="py-1 pr-3 text-right tabular-nums">{x.filing.toFixed(2)}</td>
        <td className="py-1 pr-3 text-right tabular-nums text-[var(--text-dim)]">{x.yahoo.toFixed(2)}</td>
        <td className="py-1 pr-3 text-right tabular-nums" style={{ color: x.diffPct != null && Math.abs(x.diffPct) > 2 ? "var(--risk-high)" : "var(--pos)" }}>
          {x.diffPct == null ? "—" : `${x.diffPct > 0 ? "+" : ""}${x.diffPct.toFixed(2)}%`}
        </td>
      </>
    ) : (
      <td colSpan={3} className="py-1 pr-3 text-center text-[var(--text-faint)]">—</td>
    );
  return (
    <Panel title="对照政府申报文件核验">
      <p className="mb-2 text-xs text-[var(--text-dim)]">
        <span className="font-semibold" style={{ color: c.status === "matches" ? "var(--pos)" : "var(--risk-high)" }}>
          {c.status === "matches" ? "✓ 一致" : "⚠ 存在差异"}
        </span>{" "}
        — Yahoo Finance 对比 {c.url ? <a href={safeHref(c.url) ?? undefined} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{c.authority}</a> : c.authority}
        {c.maxDiffPct != null && <> · 最大差异 {c.maxDiffPct.toFixed(2)}%</>} · 核验于 {c.checked}。
        {c.status === "differs" && " 存在差异时，上方显示的是申报文件中的数据。"}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-[11px]">
          <thead className="text-[var(--text-faint)]">
            <tr>
              <th className="py-1 pr-3 text-left font-normal">期间</th>
              <th className="py-1 pr-3 text-right font-normal">营收：申报值</th>
              <th className="py-1 pr-3 text-right font-normal">Yahoo</th>
              <th className="py-1 pr-3 text-right font-normal">Δ</th>
              <th className="py-1 pr-3 text-right font-normal">净利润：申报值</th>
              <th className="py-1 pr-3 text-right font-normal">Yahoo</th>
              <th className="py-1 pr-3 text-right font-normal">Δ</th>
            </tr>
          </thead>
          <tbody>
            {c.quarters.map((q) => (
              <tr key={q.end} className="border-t border-[var(--panel-border)]">
                <td className="py-1 pr-3">{q.period ?? `季度截至 ${q.end}`}</td>
                {cell(q.revenue)}
                {cell(q.profit)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-[10px] text-[var(--text-faint)]">十亿美元，美元。Δ = (Yahoo − 申报值) / 申报值。净利润归属于母公司股东。</p>
    </Panel>
  );
}
