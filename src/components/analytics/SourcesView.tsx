"use client";
import type { SourceInfo } from "@/lib/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { SOURCE_STATUS_ZH } from "@/lib/zh";

const STATUS_COLOR = {
  healthy: "var(--risk-low)", degraded: "var(--risk-med)", offline: "var(--risk-high)",
  pending: "var(--text-faint)", curated: "var(--text-dim)",
} as const;

export function SourcesView({ sources }: { sources: SourceInfo[] }) {
  return (
    <div className="space-y-3">
      <PageHeader title="数据源" subtitle="平台所有数据源的来源链路 — 全部免费开放" />
      <Panel title="数据源注册表" bodyClassName="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] text-[var(--text-dim)]">
              <th className="pb-2 font-medium">来源</th>
              <th className="pb-2 font-medium">提供数据</th>
              <th className="pb-2 font-medium">更新频率</th>
              <th className="pb-2 font-medium">最近同步</th>
              <th className="pb-2 text-right font-medium">状态</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((s) => (
              <tr key={s.name} className="border-t border-[var(--panel-border)]">
                <td className="py-2.5 font-medium">
                  {s.name}
                  {s.free && <span className="ml-2 rounded bg-[var(--pos)]/10 px-1.5 py-0.5 text-[10px] text-[var(--pos)]">免费</span>}
                </td>
                <td className="py-2.5 text-[var(--text-dim)]">{s.provides}</td>
                <td className="py-2.5 whitespace-nowrap text-[var(--text-dim)]">{s.cadence}</td>
                <td className="py-2.5 whitespace-nowrap tabular-nums text-[var(--text-faint)]" title={s.lastSyncAt ?? s.note ?? undefined}>{s.lastSync}</td>
                <td className="py-2.5 text-right">
                  <span className="inline-flex items-center gap-1.5 text-xs capitalize" style={{ color: STATUS_COLOR[s.status] }}>
                    <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[s.status] }} />
                    {SOURCE_STATUS_ZH[s.status] ?? s.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[11px] text-[var(--text-faint)]">
          每次 ETL 运行后计算：最近同步为来源所写入数据集的最新写入时间（多个来源共享数据集时为近似值）；健康 = 在更新频率的两倍以内，降级 = 更早，离线 = 无数据，待配置 = 未配置 API 密钥，人工维护 = 手工维护的参考数据。
        </p>
      </Panel>
    </div>
  );
}
