"use client";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { useIndustry } from "@/lib/industry-context";
import { INDUSTRY_LABEL, type MarketIntel } from "@/lib/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";

function utilColor(pct: number) {
  return pct >= 95 ? "var(--risk-high)" : pct >= 80 ? "var(--risk-med)" : "var(--risk-low)";
}

function pctColor(v: number) {
  return v > 0 ? "var(--pos)" : v < 0 ? "var(--neg)" : "var(--text-faint)";
}
function fmtPct(v: number) {
  return `${v > 0 ? "+" : ""}${v.toFixed(2)}%`;
}

export function MarketIntelView({ marketIntel: m }: { marketIntel: MarketIntel }) {
  const industry = useIndustry();
  const snap = m.marketSnapshot;

  return (
    <div className="space-y-3">
      <PageHeader title="市场情报" subtitle={`${INDUSTRY_LABEL[industry]} · 实时股价快照与季度报表中的库存天数`} />

      {snap && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
          <Panel title="行业快照（实时行情）" action={snap.asOf ? `Yahoo Finance · ${snap.asOf}` : "Yahoo Finance"}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-wide text-[var(--text-faint)]">总市值</div>
                <div className="text-2xl font-semibold tabular-nums">{snap.totalMarketCap}</div>
                <div className="text-[10px] text-[var(--text-faint)]">追踪 {snap.tracked} 家公司</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-[var(--text-faint)]">年初至今均值</div>
                <div className="text-2xl font-semibold tabular-nums" style={{ color: pctColor(snap.avgYtdPct) }}>{fmtPct(snap.avgYtdPct)}</div>
                <div className="text-[10px] text-[var(--text-faint)]">覆盖所有追踪标的</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-[var(--text-faint)]">24 小时涨跌家数</div>
                <div className="text-sm tabular-nums">
                  <span style={{ color: "var(--pos)" }}>▲ {snap.advancers}</span>{" · "}
                  <span style={{ color: "var(--neg)" }}>▼ {snap.decliners}</span>
                </div>
                <div className="text-[10px] text-[var(--text-faint)]">上涨 / 下跌</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-[var(--text-faint)]">前三集中度</div>
                <div className="text-sm font-semibold tabular-nums" style={{ color: snap.top3ConcentrationPct >= 60 ? "var(--risk-high)" : snap.top3ConcentrationPct >= 40 ? "var(--risk-med)" : "var(--risk-low)" }}>{snap.top3ConcentrationPct}%</div>
                <div className="text-[10px] text-[var(--text-faint)]">前 3 家公司占行业市值</div>
              </div>
            </div>
          </Panel>

          <Panel title="涨跌幅榜（24 小时）">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="mb-1 text-[10px] uppercase tracking-wide" style={{ color: "var(--pos)" }}>上涨</div>
                <ul className="space-y-1.5">
                  {snap.topGainers.length === 0 && <li className="text-[var(--text-faint)]">无上涨的追踪标的</li>}
                  {snap.topGainers.map((c) => (
                    <li key={c.id} className="flex justify-between">
                      <span className="text-[var(--text-dim)]">{c.ticker || c.name}</span>
                      <span className="tabular-nums" style={{ color: pctColor(c.changePct) }}>{fmtPct(c.changePct)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="mb-1 text-[10px] uppercase tracking-wide" style={{ color: "var(--neg)" }}>下跌</div>
                <ul className="space-y-1.5">
                  {snap.topLosers.length === 0 && <li className="text-[var(--text-faint)]">无下跌的追踪标的</li>}
                  {snap.topLosers.map((c) => (
                    <li key={c.id} className="flex justify-between">
                      <span className="text-[var(--text-dim)]">{c.ticker || c.name}</span>
                      <span className="tabular-nums" style={{ color: pctColor(c.changePct) }}>{fmtPct(c.changePct)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Panel>

          <Panel title="市值龙头">
            <div className="space-y-2.5">
              {snap.leaders.map((c) => (
                <div key={c.id}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span>{c.name} <span className="text-[var(--text-faint)]">{c.ticker}</span></span>
                    <span className="tabular-nums text-[var(--text-dim)]">{c.marketCap} · {c.capSharePct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--panel-2)]">
                    <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${c.capSharePct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
        <Panel title="库存天数（行业中位数）">
          {m.inventoryRatio.length ? (<>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={m.inventoryRatio} margin={{ top: 6, right: 10, bottom: 0, left: -16 }}>
              <XAxis dataKey="period" tick={{ fill: "#8695ab", fontSize: 10 }} />
              <YAxis tick={{ fill: "#5b6a80", fontSize: 10 }} />
              <Tooltip contentStyle={{ background: "#0d1420", border: "1px solid #1e2a3d", borderRadius: 8, fontSize: 12 }} />
              <Line type="monotone" dataKey="value" name="库存天数" stroke="#3b82f6" strokeWidth={2} dot={{ r: 2.5 }} />
            </LineChart>
          </ResponsiveContainer>
          <p className="mt-1 text-[10px] text-[var(--text-faint)]">
            {m.inventoryMethod ?? "库存 / 季度销售成本 × 91"} · {m.inventorySource ?? "季度报表"} · 仅含 ≥3 家公司的季度
          </p>
          </>) : <p className="text-sm text-[var(--text-faint)]">暂无数据：报告库存与销售成本的公司过少。</p>}
        </Panel>

        <Panel title="交货周期">
          {!m.leadTimes.length && <p className="text-sm text-[var(--text-faint)]">暂无数据：没有免费且可引用的元器件交货周期来源。</p>}
          <ul className="space-y-2.5">
            {m.leadTimes.map((l) => (
              <li key={l.component} className="flex items-center justify-between text-sm">
                <span className="text-[var(--text-dim)]">{l.component}</span>
                <span className="tabular-nums">
                  {l.weeks} 周{" "}
                  <span className="text-xs" style={{ color: l.delta > 0 ? "var(--neg)" : l.delta < 0 ? "var(--pos)" : "var(--text-faint)" }}>
                    {l.delta > 0 ? `▲ +${l.delta}` : l.delta < 0 ? `▼ ${l.delta}` : "—"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {m.leadTimes.length > 0 && <p className="mt-3 text-[10px] text-[var(--text-faint)]">较上一季度的变化（周）。</p>}
        </Panel>

        <Panel title="产能利用率">
          {!m.utilization.length && <p className="text-sm text-[var(--text-faint)]">暂无数据：没有免费且可引用的工厂产能利用率来源。</p>}
          <div className="space-y-3">
            {m.utilization.map((u) => (
              <div key={u.segment}>
                <div className="mb-1 flex justify-between text-xs">
                  <span>{u.segment}</span>
                  <span className="tabular-nums" style={{ color: utilColor(u.pct) }}>{u.pct}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--panel-2)]">
                  <div className="h-full rounded-full" style={{ width: `${u.pct}%`, background: utilColor(u.pct) }} />
                </div>
              </div>
            ))}
          </div>
          {m.utilization.length > 0 && <p className="mt-3 text-[10px] text-[var(--text-faint)]">≥95% 表示配给风险；≤70% 表示供过于求。</p>}
        </Panel>
      </div>
    </div>
  );
}
