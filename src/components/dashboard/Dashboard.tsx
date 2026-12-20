"use client";
import { useIndustry } from "@/lib/industry-context";
import { INDUSTRY_LABEL, type IndustryData, type RadarAxis } from "@/lib/types";
import { Panel } from "@/components/ui/Panel";
import { KpiRow } from "@/components/dashboard/KpiRow";
import { ManufacturingFootprint } from "@/components/dashboard/ManufacturingFootprint";
import { MarketSnapshot } from "@/components/dashboard/MarketSnapshot";
import { NewsFeed } from "@/components/dashboard/NewsFeed";
import { RawMaterialsSankey } from "@/components/dashboard/RawMaterialsSankey";
import { RiskRadar } from "@/components/dashboard/RiskRadar";
import { FinancialPerformance } from "@/components/dashboard/FinancialPerformance";
import { DealsTable } from "@/components/dashboard/DealsTable";
import { TopSuppliers } from "@/components/dashboard/TopSuppliers";
import { ResearchInnovation } from "@/components/dashboard/ResearchInnovation";
import { DataSourcesFooter } from "@/components/dashboard/DataSourcesFooter";

type DashboardData = Pick<IndustryData,
  "kpis" | "companies" | "facilities" | "news" | "sankey" | "financials" | "deals" | "suppliers" | "research">
  & { radar: RadarAxis[] };

export function Dashboard({ data }: { data: DashboardData }) {
  const industry = useIndustry();

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-lg font-bold">仪表盘</h1>
        <p className="text-xs text-[var(--text-dim)]">
          {INDUSTRY_LABEL[industry]} · 全球供应链风险概览
        </p>
      </div>

      <KpiRow kpis={data.kpis} />

      {/* Ordered by importance: risk + market intelligence first, the map mid-
          page, materials movement next, then deals/suppliers/research, financials. */}

      {/* 1. Risk + market pulse — the headline signals */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <Panel title="供应链风险雷达" action="查看全部风险" className="xl:col-span-4">
          <RiskRadar data={data.radar} />
        </Panel>
        <Panel title="市场快照（前十）" className="xl:col-span-5">
          <MarketSnapshot companies={data.companies} />
        </Panel>
        <Panel title="最新新闻与市场影响" action="查看全部" className="xl:col-span-3">
          <NewsFeed news={data.news} />
        </Panel>
      </div>

      {/* 2. World map — mid-page, full-width landscape */}
      <Panel title="全球制造布局" action="全部设施">
        <ManufacturingFootprint facilities={data.facilities} />
      </Panel>

      {/* 3. Materials movement — full-width landscape */}
      <Panel title="原材料流动（30 天）" action="查看贸易与货运">
        <RawMaterialsSankey data={data.sankey} compact />
      </Panel>

      {/* 4. Deals / suppliers / research */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <Panel title="近期交易与合作" action="查看全部" className="xl:col-span-5" bodyClassName="overflow-x-auto">
          <DealsTable deals={data.deals} limit={6} />
        </Panel>
        <Panel title="采购额最高供应商" action="查看全部" className="xl:col-span-4">
          <TopSuppliers suppliers={data.suppliers} />
        </Panel>
        <Panel title="研发与创新（TTM）" action="查看全部" className="xl:col-span-3">
          <ResearchInnovation rows={data.research} />
        </Panel>
      </div>

      {/* 5. Financial performance — full width */}
      <Panel title="财务表现（TTM）" action="查看财务详情">
        <FinancialPerformance data={data.financials} />
      </Panel>

      <DataSourcesFooter />
    </div>
  );
}
