import type { Industry, MarketIntel, SourceInfo, AlertItem } from "@/lib/types";

// Analytics + Monitoring fixtures. Live later: derived macros (World Bank/OECD),
// pipeline sync metadata (real), GDELT-driven alerting.

const MARKET: Record<Industry, MarketIntel> = {
  semiconductor: {
    inventoryRatio: [],
    leadTimes: [],
    utilization: [],
  },
  ai: {
    inventoryRatio: [],
    leadTimes: [],
    utilization: [],
  },
  battery: {
    inventoryRatio: [],
    leadTimes: [],
    utilization: [],
  },
};

// Every feed here is actually wired in etl/sources/*. Keep in sync with
// DATA_SOURCES in nav.ts. MOCK for the demo; the real list is computed by
// etl/sources/registry.py from dataset timestamps (#98) on `make ingest`.
export const SOURCES: SourceInfo[] = [
  { name: "Yahoo Finance", provides: "行情报价、市值、TTM 财务", cadence: "每日", lastSync: "2 小时前", status: "healthy", free: true, kind: "feed" },
  { name: "SEC EDGAR", provides: "美国申报文件（8-K/10-K/10-Q）、XBRL 财务、交易、专利数", cadence: "每日", lastSync: "3 小时前", status: "healthy", free: true, kind: "feed" },
  { name: "Korea DART", provides: "韩国申报文件与季度报表", cadence: "每日", lastSync: "—", status: "pending", free: true, kind: "feed", note: "DART_API_KEY 未配置" },
  { name: "Eastmoney announcements", provides: "A 股 / 港股公告索引：交易与公司新闻", cadence: "每日", lastSync: "4 小时前", status: "healthy", free: true, kind: "feed" },
  { name: "UN Comtrade", provides: "双边贸易航线；映射 HS 编码的生产国份额", cadence: "每月", lastSync: "6 天前", status: "healthy", free: true, kind: "feed" },
  { name: "World Bank WITS (TRAINS)", provides: "贸易航线适用的 MFN 进口关税", cadence: "每月", lastSync: "6 天前", status: "healthy", free: true, kind: "feed" },
  { name: "US Census Bureau (foreign trade)", provides: "美国与主要国家的月度货物贸易", cadence: "每周", lastSync: "1 天前", status: "healthy", free: true, kind: "feed" },
  { name: "WTO Quantitative Restrictions", provides: "主要生产国通报的出口限制措施", cadence: "每周", lastSync: "—", status: "pending", free: true, kind: "feed", note: "WTO_API_KEY 未配置" },
  { name: "WTO ePing", provides: "WTO 成员通报的产品法规", cadence: "每日", lastSync: "—", status: "pending", free: true, kind: "feed", note: "WTO_API_KEY 未配置" },
  { name: "GDELT DOC", provides: "按公司聚合的全球新闻", cadence: "每日", lastSync: "1 小时前", status: "healthy", free: true, kind: "feed" },
  { name: "GDELT Cloud", provides: "SEC 申报文件中披露的供应商 / 客户关系", cadence: "每周", lastSync: "—", status: "pending", free: true, kind: "feed", note: "GDELT_CLOUD_API_KEY 未配置" },
  { name: "Hacker News (Algolia)", provides: "私有 AI 公司的科技媒体报道", cadence: "每日", lastSync: "2 小时前", status: "healthy", free: true, kind: "feed" },
  { name: "NIST NVD + CISA KEV", provides: "各厂商高危 CVE 与被利用漏洞", cadence: "每日", lastSync: "5 小时前", status: "healthy", free: true, kind: "feed" },
  { name: "THOTH cyber-news tracker", provides: "各公司网络事件、勒索泄露声明与申报", cadence: "每周", lastSync: "2 天前", status: "healthy", free: true, kind: "feed" },
  { name: "US Federal Register", provides: "出口管制与《芯片法案》规则", cadence: "每日", lastSync: "3 小时前", status: "healthy", free: true, kind: "feed" },
  { name: "World Bank WGI", provides: "各国政治稳定性评分", cadence: "每月", lastSync: "12 天前", status: "degraded", free: true, kind: "feed" },
  { name: "INFORM Risk Index (EC JRC)", provides: "各国自然灾害暴露度（供应商画像）", cadence: "每月", lastSync: "12 天前", status: "healthy", free: true, kind: "feed" },
  { name: "Wikidata", provides: "公司元数据：CEO、总部、成立时间", cadence: "每周", lastSync: "2 天前", status: "healthy", free: true, kind: "feed" },
  { name: "USPTO PatentsView", provides: "按受让人的专利授权数量", cadence: "每周", lastSync: "—", status: "pending", free: true, kind: "feed", note: "PATENTSVIEW_API_KEY 未配置" },
  { name: "Curated reference", provides: "设施位置、买卖双方关系、咽喉要道、原材料价格与生产国份额", cadence: "静态", lastSync: "—", status: "curated", free: true, kind: "curated" },
];

const ALERTS: Record<Industry, AlertItem[]> = {
  semiconductor: [
    { id: "s1", severity: "high", title: "预计本周出台新一轮 BIS 出口管制一揽子措施", entity: "美国 → 中国 政策", href: "/risk/policies", ago: "35分钟前" },
    { id: "s2", severity: "high", title: "台湾海峡海军活动升温", entity: "台湾", href: "/risk/geopolitical", ago: "2小时前" },
    { id: "s3", severity: "medium", title: "HBM 交货周期延长至 40 周", entity: "SK hynix / Micron", href: "/analytics/market", ago: "5小时前" },
    { id: "s4", severity: "medium", title: "氖气现货价格周环比上涨 18%", entity: "氖气", href: "/supply-chain/materials", ago: "9小时前" },
    { id: "s5", severity: "low", title: "TSMC 亚利桑那工厂达成认证里程碑", entity: "TSMC", href: "/companies/tsmc", ago: "1天前" },
    { id: "s6", severity: "high", title: "镓出口许可审批速度放缓", entity: "中国商务部", href: "/supply-chain/materials", ago: "1天前" },
  ],
  ai: [
    { id: "a1", severity: "high", title: "CoWoS 产能至 2025 年已全部订满", entity: "TSMC 封装", href: "/analytics/market", ago: "1小时前" },
    { id: "a2", severity: "high", title: "数据中心并网排队超过 3 年", entity: "美国电网", href: "/analytics/market", ago: "4小时前" },
    { id: "a3", severity: "medium", title: "欧盟《人工智能法案》通用 AI 执法指南发布", entity: "欧盟政策", href: "/risk/policies", ago: "8小时前" },
    { id: "a4", severity: "medium", title: "HBM3e 供应已分配给前三大买家", entity: "NVIDIA / MSFT / Meta", href: "/supply-chain/suppliers", ago: "1天前" },
    { id: "a5", severity: "low", title: "CoreWeave 新增 2 座新泽西数据中心", entity: "CoreWeave", href: "/companies/coreweave", ago: "2天前" },
  ],
  battery: [
    { id: "b1", severity: "high", title: "刚果（金）科卢韦齐钴物流中断", entity: "刚果（金）", href: "/risk/geopolitical", ago: "50分钟前" },
    { id: "b2", severity: "high", title: "3 家负极材料厂商的石墨出口许可被延迟", entity: "中国商务部", href: "/supply-chain/materials", ago: "3小时前" },
    { id: "b3", severity: "medium", title: "锂现货价格自周期低点反弹 6%", entity: "锂", href: "/supply-chain/materials", ago: "7小时前" },
    { id: "b4", severity: "medium", title: "FEOC 指南更新影响 2 个合资架构", entity: "美国 IRA 政策", href: "/risk/policies", ago: "1天前" },
    { id: "b5", severity: "low", title: "CATL 钠离子电池进入量产", entity: "CATL", href: "/companies/catl", ago: "2天前" },
  ],
};

export function getMarketIntelData(industry: Industry): MarketIntel {
  return MARKET[industry];
}
export function getAlertsData(industry: Industry): AlertItem[] {
  return ALERTS[industry];
}
