export interface NavChild {
  label: string;
  href: string;
}
export interface NavGroup {
  label: string;
  icon: string; // lucide icon name
  href?: string; // group with a landing page
  children?: NavChild[];
}

// Sidebar navigation tree, mirroring the enterprise layout.
export const NAV: NavGroup[] = [
  { label: "仪表盘", icon: "LayoutDashboard", href: "/" },
  {
    label: "公司",
    icon: "Building2",
    children: [
      { label: "前十强概览", href: "/companies" },
      { label: "公司探索", href: "/companies/explorer" },
      { label: "财务数据", href: "/companies/financials" },
      { label: "新闻与事件", href: "/companies/news" },
      { label: "交易与合作", href: "/companies/deals" },
      { label: "研发与专利", href: "/companies/patents" },
    ],
  },
  {
    label: "供应链",
    icon: "Network",
    children: [
      { label: "供应商与厂商", href: "/supply-chain/suppliers" },
      { label: "原材料", href: "/supply-chain/materials" },
      { label: "制造设施", href: "/supply-chain/facilities" },
      { label: "供应链地图", href: "/supply-chain/map" },
      { label: "贸易与货运", href: "/supply-chain/trade" },
    ],
  },
  {
    label: "风险与合规",
    icon: "ShieldAlert",
    children: [
      { label: "风险雷达", href: "/risk/radar" },
      { label: "政策与法规", href: "/risk/policies" },
      { label: "环境与 ESG", href: "/risk/esg" },
      { label: "地缘政治风险", href: "/risk/geopolitical" },
    ],
  },
  {
    label: "数据与分析",
    icon: "LineChart",
    children: [
      { label: "市场情报", href: "/analytics/market" },
      { label: "报告", href: "/analytics/reports" },
      { label: "数据源", href: "/analytics/sources" },
    ],
  },
  {
    label: "监测",
    icon: "BellRing",
    children: [
      { label: "警报与通知", href: "/monitoring/alerts" },
      { label: "关注列表", href: "/monitoring/watchlist" },
    ],
  },
];

// Only feeds actually wired into the ETL (etl/sources/*). Keep in sync with
// SOURCES in data-analytics.ts — no aspirational/unconnected feeds here.
// Same names as etl/sources/registry.py (checked by etl/tests/test_sources.py, #98).
export const DATA_SOURCES = [
  "Yahoo Finance",
  "SEC EDGAR",
  "Korea DART",
  "Eastmoney announcements",
  "UN Comtrade",
  "World Bank WITS (TRAINS)",
  "US Census Bureau (foreign trade)",
  "WTO Quantitative Restrictions",
  "WTO ePing",
  "GDELT DOC",
  "GDELT Cloud",
  "Hacker News (Algolia)",
  "NIST NVD + CISA KEV",
  "THOTH cyber-news tracker",
  "US Federal Register",
  "World Bank WGI",
  "INFORM Risk Index (EC JRC)",
  "Wikidata",
  "USPTO PatentsView",
];
