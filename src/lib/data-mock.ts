// Mock enrichment data so every page of the demo looks populated before a real
// ETL run. Deterministic and self-contained: generated per industry from the
// seed companies in data.ts. All text is Simplified Chinese to match the UI.
// A real `make ingest` overwrites the datasets it fetches.
import type {
  Industry, Company, CompanyMeta, Deal, Supplier, ResearchRow, PatentRow, EsgProfile,
  MarketIntel, MarketSnapshot, SupplierProfile, FilingRelationship, RegNotice, UsTradeCountry,
  TradeShipment, Scores, Risk, Holdings, Filing, FinancialHistory, FinancialTTMPoint,
  FinancialHealth, CyberPosture,
} from "@/lib/types";
import { DATA } from "@/lib/data";
import { SUPPLY_DATA } from "@/lib/data-supply";

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
const between = (seed: string, lo: number, hi: number) => lo + (hash(seed) % (hi - lo + 1));
const pick = <T,>(seed: string, arr: T[]): T => arr[hash(seed) % arr.length];
const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

function bandOf(score: number): string {
  if (score < 35) return "A";
  if (score < 50) return "B";
  if (score < 62) return "C";
  if (score < 75) return "D";
  return "F";
}
function riskBand(score: number): "low" | "medium" | "high" {
  return score >= 66 ? "high" : score >= 40 ? "medium" : "low";
}

// ---------------------------------------------------------------------------
// Hand-written mock tables (per industry)
// ---------------------------------------------------------------------------

const DEALS: Record<Industry, Deal[]> = {
  semiconductor: [
    { date: "2026-11-18", parties: "TSMC ↔ NVIDIA", type: "产能预订", value: "$35.0B", description: "台积电预订 2027–2028 年 CoWoS 与 3nm 先进制程产能，保障下一代 AI 加速器供应。", companyId: "tsmc", company: "TSMC", counterparty: "NVIDIA", valueUsd: 35e9, source: "SEC 8-K Item 1.01", url: "https://www.sec.gov/edgar/search/", evidence: "filing" },
    { date: "2026-10-02", parties: "Broadcom ↔ OpenAI", type: "战略合作", value: "$10.0B", description: "博通与 OpenAI 联合开发定制 AI 加速器，首批 10GW 机架预计 2027 年交付。", companyId: "broadcom", company: "Broadcom", counterparty: "OpenAI", valueUsd: 10e9, source: "新闻 · Reuters", url: "https://www.reuters.com/technology/", evidence: "news" },
    { date: "2026-09-15", parties: "ASML ↔ Intel", type: "设备采购", value: "$4.2B", description: "英特尔采购 High-NA EUV 光刻系统，用于 14A 制程量产。", companyId: "asml", company: "ASML", counterparty: "Intel", valueUsd: 4.2e9, source: "SEC 8-K Item 1.01", url: "https://www.sec.gov/edgar/search/", evidence: "filing" },
    { date: "2026-08-21", parties: "SK hynix ↔ NVIDIA", type: "长期供货协议", value: "$16.0B", description: "SK hynix 扩大 HBM4 供应，锁定 NVIDIA 下一代平台内存配额。", companyId: "skhynix", company: "SK hynix", counterparty: "NVIDIA", valueUsd: 16e9, source: "新闻 · Bloomberg", url: "https://www.bloomberg.com/", evidence: "news" },
    { date: "2026-07-09", parties: "Samsung ↔ AMD", type: "代工协议", value: "$8.5B", description: "三星代工获得 AMD 2nm 服务器处理器订单。", companyId: "samsung", company: "Samsung", counterparty: "AMD", valueUsd: 8.5e9, source: "新闻 · Nikkei Asia", url: "https://asia.nikkei.com/", evidence: "news" },
    { date: "2026-06-12", parties: "Arm Holdings ↔ Qualcomm", type: "许可协议", value: "未披露", description: "Arm 与高通续签架构授权协议，覆盖移动与汽车 SoC。", companyId: "arm", company: "Arm Holdings", counterparty: "Qualcomm", valueUsd: null, source: "新闻 · Reuters", url: "https://www.reuters.com/technology/", evidence: "news" },
    { date: "2026-05-28", parties: "Applied Materials ↔ Micron", type: "设备采购", value: "$2.8B", description: "应用材料向美光供应先进沉积与刻蚀设备，用于 HBM 扩产。", companyId: "amat", company: "Applied Materials", counterparty: "Micron", valueUsd: 2.8e9, source: "SEC 8-K Item 1.01", url: "https://www.sec.gov/edgar/search/", evidence: "filing" },
  ],
  ai: [
    { date: "2026-11-25", parties: "Microsoft ↔ NVIDIA", type: "云算力协议", value: "$58.0B", description: "微软 Azure 扩充 GB300 集群采购，用于 OpenAI 训练与推理负载。", companyId: "microsoft", company: "Microsoft", counterparty: "NVIDIA", valueUsd: 58e9, source: "新闻 · Bloomberg", url: "https://www.bloomberg.com/", evidence: "news" },
    { date: "2026-10-30", parties: "OpenAI ↔ Broadcom", type: "定制芯片", value: "$10.0B", description: "OpenAI 与博通联合开发自研推理芯片，降低对单一 GPU 供应的依赖。", companyId: "openai", company: "OpenAI", counterparty: "Broadcom", valueUsd: 10e9, source: "新闻 · The Information", url: "https://www.theinformation.com/", evidence: "news" },
    { date: "2026-09-18", parties: "Alphabet ↔ TSMC", type: "晶圆代工协议", value: "$22.0B", description: "谷歌 TPU v7 订单扩大，锁定台积电 2nm 产能。", companyId: "alphabet", company: "Alphabet", counterparty: "TSMC", valueUsd: 22e9, source: "SEC 8-K Item 1.01", url: "https://www.sec.gov/edgar/search/", evidence: "filing" },
    { date: "2026-08-05", parties: "Amazon ↔ Anthropic", type: "战略投资", value: "$8.0B", description: "亚马逊追加对 Anthropic 的投资，并在 Trainium3 上部署 Claude 训练集群。", companyId: "amazon", company: "Amazon", counterparty: "Anthropic", valueUsd: 8e9, source: "新闻 · Reuters", url: "https://www.reuters.com/technology/", evidence: "news" },
    { date: "2026-07-14", parties: "Meta ↔ NVIDIA", type: "GPU 采购", value: "$26.0B", description: "Meta 采购下一代 GPU 与机架级系统，用于 Llama 训练。", companyId: "meta", company: "Meta", counterparty: "NVIDIA", valueUsd: 26e9, source: "新闻 · CNBC", url: "https://www.cnbc.com/technology/", evidence: "news" },
    { date: "2026-06-02", parties: "xAI ↔ NVIDIA", type: "GPU 采购", value: "$12.0B", description: "xAI 采购 50 万颗 GPU 用于 Colossus 2 数据中心。", companyId: "xai", company: "xAI", counterparty: "NVIDIA", valueUsd: 12e9, source: "新闻 · Reuters", url: "https://www.reuters.com/technology/", evidence: "news" },
    { date: "2026-05-20", parties: "Databricks ↔ Anthropic", type: "模型集成协议", value: "未披露", description: "Databricks 在湖仓平台中集成 Claude 模型，为企业客户提供统一 AI 数据服务。", companyId: "databricks", company: "Databricks", counterparty: "Anthropic", valueUsd: null, source: "新闻 · TechCrunch", url: "https://techcrunch.com/", evidence: "news" },
  ],
  battery: [
    { date: "2026-11-10", parties: "Tesla ↔ CATL", type: "电芯供应", value: "$9.0B", description: "特斯拉扩大 LFP 电芯采购，用于储能系统与标准续航车型。", companyId: "tesla", company: "Tesla", counterparty: "CATL", valueUsd: 9e9, source: "新闻 · Reuters", url: "https://www.reuters.com/business/autos-transportation/", evidence: "news" },
    { date: "2026-10-08", parties: "CATL ↔ Ford", type: "许可协议", value: "$3.5B", description: "宁德时代授权福特在密歇根工厂生产 LFP 电池技术。", companyId: "catl", company: "CATL", counterparty: null, valueUsd: 3.5e9, source: "新闻 · Bloomberg", url: "https://www.bloomberg.com/", evidence: "news" },
    { date: "2026-09-12", parties: "LG Energy ↔ GM", type: "合资扩产", value: "$4.5B", description: "Ultium Cells 俄亥俄工厂扩产，新增 40GWh 产能。", companyId: "lges", company: "LG Energy", counterparty: null, valueUsd: 4.5e9, source: "SEC 8-K Item 1.01", url: "https://www.sec.gov/edgar/search/", evidence: "filing" },
    { date: "2026-08-22", parties: "BYD ↔ Tesla", type: "供应协议", value: "$3.2B", description: "比亚迪向特斯拉供应刀片电池，用于入门车型。", companyId: "byd", company: "BYD", counterparty: "Tesla", valueUsd: 3.2e9, source: "新闻 · Nikkei Asia", url: "https://asia.nikkei.com/", evidence: "news" },
    { date: "2026-07-03", parties: "Panasonic ↔ Tesla", type: "电芯供应", value: "$5.6B", description: "松下扩产 4680 电芯，保障 Cybertruck 与储能产能。", companyId: "panasonic", company: "Panasonic", counterparty: "Tesla", valueUsd: 5.6e9, source: "新闻 · Reuters", url: "https://www.reuters.com/business/autos-transportation/", evidence: "news" },
    { date: "2026-06-15", parties: "Samsung SDI ↔ BMW", type: "战略合作", value: "$2.1B", description: "三星 SDI 与宝马签订第六代方形电池长期供应协议。", companyId: "samsungsdi", company: "Samsung SDI", counterparty: null, valueUsd: 2.1e9, source: "新闻 · Bloomberg", url: "https://www.bloomberg.com/", evidence: "news" },
  ],
};

const SUPPLIERS: Record<Industry, Supplier[]> = {
  semiconductor: [
    { name: "ASML", category: "光刻设备", risk: "high", overallRisk: 78, buyers: 4 },
    { name: "Applied Materials", category: "半导体设备", risk: "medium", overallRisk: 61, buyers: 5 },
    { name: "Tokyo Electron", category: "涂胶/刻蚀设备", risk: "medium", overallRisk: 58, buyers: 3 },
    { name: "Shin-Etsu Chemical", category: "硅晶圆", risk: "high", overallRisk: 72, buyers: 3 },
    { name: "Zeiss", category: "EUV 光学元件", risk: "high", overallRisk: 69, buyers: 1 },
    { name: "Cymer", category: "EUV 光源", risk: "medium", overallRisk: 52, buyers: 1 },
    { name: "SUMCO", category: "硅晶圆", risk: "medium", overallRisk: 55, buyers: 2 },
    { name: "Air Liquide", category: "特种气体", risk: "low", overallRisk: 34, buyers: 2 },
  ],
  ai: [
    { name: "NVIDIA", category: "GPU 加速器", risk: "high", overallRisk: 82, buyers: 8 },
    { name: "TSMC", category: "先进制程代工", risk: "high", overallRisk: 78, buyers: 6 },
    { name: "SK hynix", category: "HBM 内存", risk: "high", overallRisk: 74, buyers: 4 },
    { name: "Broadcom", category: "定制 ASIC", risk: "medium", overallRisk: 63, buyers: 3 },
    { name: "Vertiv", category: "冷却与供电", risk: "medium", overallRisk: 57, buyers: 3 },
    { name: "Dell", category: "AI 服务器", risk: "low", overallRisk: 42, buyers: 2 },
    { name: "Marvell", category: "网络与 ASIC", risk: "low", overallRisk: 39, buyers: 2 },
    { name: "CoreWeave", category: "云算力", risk: "medium", overallRisk: 60, buyers: 2 },
  ],
  battery: [
    { name: "Ganfeng Lithium", category: "锂资源", risk: "high", overallRisk: 76, buyers: 2 },
    { name: "Glencore", category: "钴资源", risk: "high", overallRisk: 73, buyers: 1 },
    { name: "POSCO Future M", category: "正极材料", risk: "medium", overallRisk: 58, buyers: 1 },
    { name: "Huayou Cobalt", category: "镍钴材料", risk: "high", overallRisk: 68, buyers: 1 },
    { name: "Umicore", category: "正极材料", risk: "medium", overallRisk: 55, buyers: 1 },
    { name: "Sumitomo", category: "镍资源", risk: "medium", overallRisk: 52, buyers: 1 },
    { name: "CATL", category: "电芯", risk: "high", overallRisk: 70, buyers: 1 },
    { name: "EVE Energy", category: "电芯", risk: "medium", overallRisk: 49, buyers: 1 },
  ],
};

const SUPPLIER_COUNTRY: Record<string, string> = {
  ASML: "Netherlands", "Applied Materials": "USA", "Tokyo Electron": "Japan", "Shin-Etsu Chemical": "Japan",
  Zeiss: "Germany", Cymer: "USA", SUMCO: "Japan", "Air Liquide": "France",
  NVIDIA: "USA", TSMC: "Taiwan", "SK hynix": "South Korea", Broadcom: "USA", Vertiv: "USA", Dell: "USA",
  Marvell: "USA", CoreWeave: "USA",
  "Ganfeng Lithium": "China", Glencore: "Switzerland", "POSCO Future M": "South Korea", "Huayou Cobalt": "China",
  Umicore: "Belgium", Sumitomo: "Japan", CATL: "China", "EVE Energy": "China",
};

const SUPPLIER_PRODUCTS: Record<string, string[]> = {
  ASML: ["EUV 光刻设备", "DUV 浸没式光刻机"], "Applied Materials": ["沉积设备", "刻蚀设备", "离子注入"],
  "Tokyo Electron": ["涂胶显影设备", "刻蚀设备"], "Shin-Etsu Chemical": ["12 英寸硅晶圆", "光刻胶"],
  Zeiss: ["EUV 光学镜头"], Cymer: ["EUV 光源"], SUMCO: ["12 英寸硅晶圆"], "Air Liquide": ["电子特气", "氖气"],
  NVIDIA: ["GPU 加速器", "NVLink 交换机"], TSMC: ["3nm/2nm 晶圆代工", "CoWoS 封装"], "SK hynix": ["HBM3E/HBM4 内存"],
  Broadcom: ["定制 AI ASIC", "高速交换机芯片"], Vertiv: ["液冷系统", "数据中心供电"], Dell: ["AI 服务器", "存储系统"],
  Marvell: ["光互连芯片", "定制 ASIC"], CoreWeave: ["GPU 云算力"], "Ganfeng Lithium": ["碳酸锂", "氢氧化锂"],
  Glencore: ["钴", "镍"], "POSCO Future M": ["NCM 正极材料", "负极材料"], "Huayou Cobalt": ["三元前驱体", "钴"],
  Umicore: ["正极材料", "回收材料"], Sumitomo: ["硫酸镍"], CATL: ["LFP 电芯", "麒麟电池"], "EVE Energy": ["圆柱电芯", "储能电芯"],
};

const SUPPLIER_BUYERS: Record<string, string[]> = {
  ASML: ["TSMC", "Intel", "Samsung"], "Applied Materials": ["TSMC", "Samsung"], "Tokyo Electron": ["TSMC", "Micron", "Samsung"],
  "Shin-Etsu Chemical": ["TSMC", "Micron", "Intel"], Zeiss: ["ASML"], Cymer: ["ASML"], SUMCO: ["TSMC", "Micron"],
  "Air Liquide": ["TSMC", "Intel"],
  NVIDIA: ["Microsoft", "Amazon", "Meta", "Alphabet", "xAI"], TSMC: ["NVIDIA", "Alphabet", "AMD", "Broadcom", "Qualcomm", "Meta"],
  "SK hynix": ["NVIDIA", "Amazon", "Microsoft"], Broadcom: ["Alphabet", "OpenAI", "Meta"], Vertiv: ["Microsoft", "Amazon", "Meta"],
  Dell: ["Microsoft", "Amazon"], Marvell: ["Amazon", "Microsoft"], CoreWeave: ["OpenAI", "Meta"],
  "Ganfeng Lithium": ["CATL", "BYD"], Glencore: ["CATL"], "POSCO Future M": ["LG Energy"], "Huayou Cobalt": ["CATL"],
  Umicore: ["Samsung SDI"], Sumitomo: ["Panasonic"], CATL: ["Tesla"], "EVE Energy": ["Tesla"],
};

const TOP_COMPANIES: Record<Industry, string[]> = {
  semiconductor: ["NVIDIA", "Broadcom", "TSMC", "Samsung", "ASML", "AMD", "Intel", "SK hynix"],
  ai: ["Microsoft", "Alphabet", "Amazon", "Meta", "OpenAI", "Alibaba", "Palantir", "Anthropic"],
  battery: ["CATL", "BYD", "Tesla", "LG Energy", "Panasonic", "Samsung SDI", "SK On", "Northvolt"],
};

const RESEARCH: Record<Industry, { company: string; expense: string; pct: string; patents: string }[]> = {
  semiconductor: [
    { company: "NVIDIA", expense: "$8.7B", pct: "14.1%", patents: "12,400" },
    { company: "Broadcom", expense: "$9.3B", pct: "17.8%", patents: "15,200" },
    { company: "TSMC", expense: "$7.2B", pct: "8.0%", patents: "18,600" },
    { company: "Samsung", expense: "$22.1B", pct: "11.1%", patents: "31,400" },
    { company: "ASML", expense: "$4.5B", pct: "15.0%", patents: "9,800" },
    { company: "AMD", expense: "$6.1B", pct: "24.0%", patents: "7,300" },
    { company: "Applied Materials", expense: "$3.2B", pct: "12.5%", patents: "14,900" },
    { company: "Intel", expense: "$16.0B", pct: "30.2%", patents: "29,700" },
  ],
  ai: [
    { company: "Microsoft", expense: "$29.0B", pct: "11.8%", patents: "18,400" },
    { company: "Alphabet", expense: "$45.0B", pct: "13.7%", patents: "26,800" },
    { company: "Amazon", expense: "$86.0B", pct: "13.9%", patents: "21,300" },
    { company: "Meta", expense: "$38.0B", pct: "24.4%", patents: "11,200" },
    { company: "OpenAI", expense: "$6.8B", pct: "45.0%", patents: "2,100" },
    { company: "Alibaba", expense: "$7.8B", pct: "6.1%", patents: "16,700" },
    { company: "Palantir", expense: "$1.2B", pct: "16.0%", patents: "1,450" },
    { company: "Anthropic", expense: "$2.6B", pct: "52.0%", patents: "860" },
  ],
  battery: [
    { company: "Tesla", expense: "$4.0B", pct: "4.1%", patents: "6,800" },
    { company: "CATL", expense: "$2.5B", pct: "4.5%", patents: "12,200" },
    { company: "BYD", expense: "$3.9B", pct: "4.6%", patents: "14,500" },
    { company: "LG Energy", expense: "$0.9B", pct: "3.8%", patents: "8,900" },
    { company: "Panasonic", expense: "$2.1B", pct: "3.3%", patents: "11,600" },
    { company: "Samsung SDI", expense: "$0.8B", pct: "4.4%", patents: "7,400" },
    { company: "Northvolt", expense: "$0.4B", pct: "12.0%", patents: "1,900" },
    { company: "QuantumScape", expense: "$0.3B", pct: "85.0%", patents: "1,300" },
  ],
};

const PATENT_COUNTS: Record<string, [number, number]> = {
  NVIDIA: [12400, 3100], Broadcom: [15200, 2800], TSMC: [18600, 4200], Samsung: [31400, 6900],
  ASML: [9800, 2100], AMD: [7300, 1500], "Applied Materials": [14900, 3300], Intel: [29700, 5400],
  "SK hynix": [13600, 2600], Microsoft: [18400, 3500], Alphabet: [26800, 4700], Amazon: [21300, 3800],
  Meta: [11200, 2400], OpenAI: [2100, 900], Alibaba: [16700, 3900], Palantir: [1450, 380],
  Anthropic: [860, 320], Tesla: [6800, 1400], CATL: [12200, 2900], BYD: [14500, 3100],
  "LG Energy": [8900, 1700], Panasonic: [11600, 2100], "Samsung SDI": [7400, 1500],
  Northvolt: [1900, 420], QuantumScape: [1300, 480],
};

const PATENT_CATEGORIES: Record<Industry, string[]> = {
  semiconductor: ["制程与工艺", "封装与互连", "存储技术", "光刻设备", "材料与化学", "芯片设计"],
  ai: ["模型与训练", "推理加速", "数据中心基础设施", "芯片与互连", "数据与标注", "应用软件"],
  battery: ["电芯化学", "正极材料", "负极材料", "电解液与隔膜", "制造工艺", "电池管理"],
};

const ESG_NUMBERS: Record<string, { s1: number; s2: number; s3: number; nz: string }> = {
  TSMC: { s1: 4.2, s2: 8.5, s3: 45.0, nz: "2050 年" }, Samsung: { s1: 8.1, s2: 12.4, s3: 86.0, nz: "2050 年" },
  NVIDIA: { s1: 0.4, s2: 1.2, s3: 12.8, nz: "2040 年" }, Broadcom: { s1: 0.9, s2: 1.4, s3: 11.2, nz: "2040 年" },
  ASML: { s1: 0.3, s2: 0.9, s3: 9.5, nz: "2040 年" }, Intel: { s1: 2.6, s2: 3.4, s3: 31.2, nz: "2040 年" },
  "SK hynix": { s1: 5.2, s2: 7.8, s3: 64.0, nz: "2050 年" }, AMD: { s1: 0.3, s2: 0.6, s3: 6.8, nz: "2045 年" },
  Microsoft: { s1: 1.6, s2: 5.8, s3: 118.0, nz: "2030 年" }, Alphabet: { s1: 1.2, s2: 4.9, s3: 96.0, nz: "2030 年" },
  Amazon: { s1: 6.3, s2: 12.1, s3: 142.0, nz: "2040 年" }, Meta: { s1: 0.8, s2: 3.6, s3: 48.0, nz: "2030 年" },
  OpenAI: { s1: 0.1, s2: 0.9, s3: 14.0, nz: "2030 年" }, Alibaba: { s1: 2.8, s2: 9.6, s3: 52.0, nz: "2030 年" },
  Palantir: { s1: 0.1, s2: 0.2, s3: 3.1, nz: "2040 年" }, Anthropic: { s1: 0.1, s2: 0.5, s3: 8.0, nz: "2030 年" },
  CATL: { s1: 3.1, s2: 6.4, s3: 82.0, nz: "2035 年" }, BYD: { s1: 2.4, s2: 5.1, s3: 76.0, nz: "2045 年" },
  Tesla: { s1: 1.8, s2: 3.2, s3: 54.0, nz: "2040 年" }, "LG Energy": { s1: 1.2, s2: 3.5, s3: 44.0, nz: "2050 年" },
  Panasonic: { s1: 2.0, s2: 4.1, s3: 58.0, nz: "2050 年" }, "Samsung SDI": { s1: 0.9, s2: 2.6, s3: 31.0, nz: "2050 年" },
  "SK On": { s1: 0.7, s2: 1.9, s3: 23.0, nz: "2050 年" }, Northvolt: { s1: 0.2, s2: 0.6, s3: 8.0, nz: "2030 年" },
};

const META_AI: Record<string, CompanyMeta> = {
  microsoft: { ceo: "Satya Nadella", hq: "美国雷德蒙德", country: "USA", employees: "221,000", founded: "1975", description: "全球领先的云与 AI 平台公司，拥有 Azure、Microsoft 365 与 Copilot 产品生态，并通过与 OpenAI 的深度合作布局前沿模型。", healthScore: 92, exposure: "medium", segments: [{ name: "智能云（Azure）", share: 45 }, { name: "生产力与业务流程", share: 30 }, { name: "更多个人计算", share: 25 }] },
  alphabet: { ceo: "Sundar Pichai", hq: "美国山景城", country: "USA", employees: "181,000", founded: "1998", description: "搜索与广告巨头，旗下拥有 Google DeepMind、自研 TPU 加速器与 Google Cloud，覆盖前沿模型到数据中心的完整 AI 栈。", healthScore: 93, exposure: "medium", segments: [{ name: "搜索与广告", share: 55 }, { name: "Google Cloud", share: 14 }, { name: "YouTube 广告", share: 10 }, { name: "订阅、平台与设备", share: 21 }] },
  amazon: { ceo: "Andy Jassy", hq: "美国西雅图", country: "USA", employees: "1,560,000", founded: "1994", description: "电商与云计算龙头，AWS 是全球最大云服务商，并自研 Trainium/Inferentia 芯片以降低 AI 算力成本。", healthScore: 88, exposure: "low", segments: [{ name: "北美电商", share: 45 }, { name: "国际电商", share: 25 }, { name: "AWS", share: 30 }] },
  meta: { ceo: "Mark Zuckerberg", hq: "美国门洛帕克", country: "USA", employees: "74,000", founded: "2004", description: "社交平台母公司，持续开源 Llama 大模型并大规模自建 AI 数据中心与自研 MTIA 加速器。", healthScore: 90, exposure: "medium", segments: [{ name: "广告", share: 90 }, { name: "其他收入", share: 10 }] },
  openai: { ceo: "Sam Altman", hq: "美国旧金山", country: "USA", employees: "3,000", founded: "2015", description: "ChatGPT 与前沿大模型的开发商，与微软、博通、英伟达等建立深度算力与芯片合作。", healthScore: 70, exposure: "high", segments: [{ name: "ChatGPT 订阅", share: 45 }, { name: "API 与企业服务", share: 45 }, { name: "其他", share: 10 }] },
  alibaba: { ceo: "Eddie Wu", hq: "中国杭州", country: "China", employees: "204,000", founded: "1999", description: "中国最大的云计算服务商，旗下通义千问（Qwen）系列模型开源生态广泛，阿里云提供全栈 AI 算力。", healthScore: 80, exposure: "medium", segments: [{ name: "中国电商", share: 62 }, { name: "阿里云", share: 15 }, { name: "国际及其他", share: 23 }] },
  palantir: { ceo: "Alex Karp", hq: "美国丹佛", country: "USA", employees: "3,900", founded: "2003", description: "面向政府与企业的 AI 数据与决策平台，核心产品 AIP 与 Foundry 广泛应用于国防、情报与工业场景。", healthScore: 84, exposure: "low", segments: [{ name: "政府业务", share: 55 }, { name: "商业业务", share: 45 }] },
  anthropic: { ceo: "Dario Amodei", hq: "美国旧金山", country: "USA", employees: "2,000", founded: "2021", description: "Claude 系列大模型开发商，聚焦 AI 安全与可解释性研究，深度依托亚马逊与谷歌的云算力。", healthScore: 68, exposure: "high", segments: [{ name: "API 服务", share: 55 }, { name: "企业订阅", share: 40 }, { name: "其他", share: 5 }] },
  databricks: { ceo: "Ali Ghodsi", hq: "美国旧金山", country: "USA", employees: "8,000", founded: "2013", description: "湖仓一体数据平台与 Mosaic AI 模型服务平台，帮助企业统一数据治理与大模型应用开发。", healthScore: 76, exposure: "medium", segments: [{ name: "数据平台", share: 65 }, { name: "AI 产品", share: 30 }, { name: "其他", share: 5 }] },
  xai: { ceo: "Elon Musk", hq: "美国帕洛阿尔托", country: "USA", employees: "700", founded: "2023", description: "Grok 大模型开发商，在孟菲斯建设 Colossus 超级计算集群，与 X 平台深度整合。", healthScore: 62, exposure: "high", segments: [{ name: "模型与 API 服务", share: 50 }, { name: "社交平台整合", share: 30 }, { name: "其他", share: 20 }] },
  perplexity: { hq: "美国旧金山", country: "USA", description: "AI 对话式搜索引擎，提供带引用的实时答案与企业研究助手。" },
  scaleai: { hq: "美国旧金山", country: "USA", description: "AI 数据标注、评测与模型部署平台，服务前沿实验室与政府客户。" },
  midjourney: { hq: "美国旧金山", country: "USA", description: "生成式图像创作平台，以高质量视觉生成模型与订阅社区著称。" },
  cerebras: { hq: "美国森尼韦尔", country: "USA", description: "晶圆级 AI 芯片与推理云服务提供商，主打超高速大模型推理。" },
  mistral: { hq: "法国巴黎", country: "France", description: "欧洲领先的大模型公司，开源 Mistral 系列模型并提供企业级部署方案。" },
  cohere: { hq: "加拿大多伦多", country: "Canada", description: "面向企业的生成式 AI 平台，提供 Command 模型与嵌入检索能力。" },
  abridge: { hq: "美国匹兹堡", country: "USA", description: "面向医疗场景的临床对话记录 AI，自动生成结构化病历文档。" },
  huggingface: { hq: "美国纽约", country: "USA", description: "全球最大的开源模型与数据集社区平台，提供托管、推理与协作工具。" },
  runway: { hq: "美国纽约", country: "USA", description: "生成式视频模型与创作工具开发商，服务影视与广告内容生产。" },
  deepseek: { hq: "中国杭州", country: "China", description: "专注高效开源大模型研发，以 DeepSeek-V/R 系列推理模型与低成本训练著称。" },
};

const META_BATTERY: Record<string, CompanyMeta> = {
  catl: { ceo: "Robin Zeng", hq: "中国宁德", country: "China", employees: "116,000", founded: "2011", description: "全球最大的动力电池制造商，麒麟电池、神行超充电池与钠离子电池技术领先，同时布局储能与回收。", healthScore: 86, exposure: "high", segments: [{ name: "动力电池", share: 72 }, { name: "储能电池", share: 18 }, { name: "电池材料及回收", share: 10 }] },
  byd: { ceo: "Wang Chuanfu", hq: "中国深圳", country: "China", employees: "700,000", founded: "1995", description: "垂直整合的新能源汽车与电池制造商，刀片电池与 e 平台覆盖从电芯到整车的完整产业链。", healthScore: 88, exposure: "medium", segments: [{ name: "汽车及相关产品", share: 80 }, { name: "手机部件与电池", share: 20 }] },
  tesla: { ceo: "Elon Musk", hq: "美国奥斯汀", country: "USA", employees: "140,000", founded: "2003", description: "电动车与储能龙头，自研 4680 电芯与 Megapack 储能系统，并在得州、内华达与上海布局超级工厂。", healthScore: 85, exposure: "high", segments: [{ name: "汽车", share: 82 }, { name: "能源发电与储能", share: 12 }, { name: "服务及其他", share: 6 }] },
  lges: { ceo: "Kim Dong-myung", hq: "韩国首尔", country: "South Korea", employees: "13,000", founded: "2020", description: "全球主要动力电池厂商，与通用、本田、现代等车企合资建设北美与欧洲产能。", healthScore: 74, exposure: "high", segments: [{ name: "动力电池", share: 78 }, { name: "储能系统", share: 22 }] },
  panasonic: { hq: "日本大阪", country: "Japan", employees: "230,000", founded: "1918", description: "特斯拉 4680 与 2170 电芯核心供应商，同时布局车载电池、储能与电池材料。", healthScore: 79, exposure: "high", segments: [{ name: "车载电池", share: 30 }, { name: "工业部门", share: 25 }, { name: "生活方式及其他", share: 45 }] },
  samsungsdi: { hq: "韩国龙仁", country: "South Korea", employees: "13,000", founded: "1970", description: "方形电池与全固态电池研发领先，长期供应宝马、大众等欧洲车企。", healthScore: 75, exposure: "medium", segments: [{ name: "动力电池", share: 62 }, { name: "储能电池", share: 28 }, { name: "电子材料", share: 10 }] },
  skon: { hq: "韩国首尔", country: "South Korea", employees: "4,000", founded: "2021", description: "SK 集团旗下电池公司，主攻高镍软包电池，在匈牙利与美国建设大型产能。", healthScore: 62, exposure: "high", segments: [{ name: "动力电池", share: 90 }, { name: "储能", share: 10 }] },
  calb: { ceo: "Liu Jingyu", hq: "中国常州", country: "China", employees: "8,000", founded: "2007", description: "中国主要动力电池厂商，专注三元与磷酸铁锂电池，航空电池方向亦有布局。", healthScore: 66, exposure: "medium", segments: [{ name: "动力电池", share: 85 }, { name: "储能及其他", share: 15 }] },
  eve: { hq: "中国惠州", country: "China", employees: "15,000", founded: "2001", description: "锂原电池、消费电池与动力/储能电池制造商，大圆柱电池进入国际车企供应链。", healthScore: 72, exposure: "medium", segments: [{ name: "消费电池", share: 45 }, { name: "动力电池", share: 35 }, { name: "储能电池", share: 20 }] },
  gotion: { hq: "中国合肥", country: "China", employees: "6,000", founded: "1995", description: "大众汽车战略投资的磷酸铁锂电池厂商，推进全球化产能布局与海外市场拓展。", healthScore: 64, exposure: "medium", segments: [{ name: "动力电池", share: 78 }, { name: "储能", share: 17 }, { name: "其他", share: 5 }] },
  toshiba: { hq: "日本东京", country: "Japan", description: "SCiB 钛酸锂电池技术开发商，面向电网储能与工业应用。" },
  clarios: { hq: "美国密尔沃基", country: "USA", description: "全球领先的低压蓄电池制造商，供应传统与 12V 锂电辅助电池。" },
  svolt: { hq: "中国常州", country: "China", description: "长城汽车孵化的动力电池企业，提供短刀电池与储能解决方案。" },
  aesc: { hq: "日本横滨", country: "Japan", description: "远景动力旗下电池公司，在英、法、美、日等地布局零碳电池工厂。" },
  sunwoda: { hq: "中国深圳", country: "China", description: "消费电池起家，扩展动力储能电池与电池管理系统业务。" },
  lishen: { hq: "中国天津", country: "China", description: "中国老牌锂电企业，主攻方形与圆柱动力电池。" },
  northvolt: { hq: "瑞典斯德哥尔摩", country: "Sweden", description: "欧洲本土电池制造商，面临产能爬坡与融资压力，处于重组阶段。" },
  exide: { hq: "印度加尔各答", country: "India", description: "印度铅酸与锂离子电池厂商，供应汽车与工业储能市场。" },
  quantumscape: { hq: "美国圣何塞", country: "USA", description: "固态锂金属电池研发企业，与大众合作推进下一代电池量产。" },
  gsyuasa: { hq: "日本京都", country: "Japan", description: "日本蓄电池制造商，供应汽车启停铅酸电池与锂电储能系统。" },
};

const MATERIAL_LANES: Record<Industry, TradeShipment[]> = {
  semiconductor: [
    { lane: "China → USA", origin: "China", destination: "USA", mode: "sea", commodity: "Gallium", volume: "$1.2B/yr", tariff: "MFN 2.5%", risk: "high" },
    { lane: "Japan → USA", origin: "Japan", destination: "USA", mode: "air", commodity: "Photoresist", volume: "$2.1B/yr", tariff: "0%", risk: "medium" },
    { lane: "USA → Taiwan", origin: "USA", destination: "Taiwan", mode: "air", commodity: "Advanced Logic", volume: "$6.0B/yr", tariff: "0%", risk: "low" },
    { lane: "China → Global", origin: "China", destination: "Global", mode: "sea", commodity: "Rare Earths", volume: "$3.4B/yr", tariff: "Export-controlled", risk: "high" },
  ],
  ai: [
    { lane: "Taiwan → USA", origin: "Taiwan", destination: "USA", mode: "air", commodity: "GPUs / Accelerators", volume: "$34B/yr", tariff: "0%", risk: "high" },
    { lane: "South Korea → Taiwan", origin: "South Korea", destination: "Taiwan", mode: "air", commodity: "HBM Memory", volume: "$9B/yr", tariff: "0%", risk: "medium" },
    { lane: "China → USA", origin: "China", destination: "USA", mode: "air", commodity: "AI Servers", volume: "$12B/yr", tariff: "Export-controlled", risk: "high" },
    { lane: "Japan → USA", origin: "Japan", destination: "USA", mode: "sea", commodity: "ABF Substrate", volume: "$2.4B/yr", tariff: "MFN 1.5%", risk: "medium" },
  ],
  battery: [
    { lane: "Australia → China", origin: "Australia", destination: "China", mode: "sea", commodity: "Lithium (spodumene)", volume: "$9B/yr", tariff: "0%", risk: "medium" },
    { lane: "DR Congo → China", origin: "DR Congo", destination: "China", mode: "sea", commodity: "Cobalt", volume: "$6B/yr", tariff: "0%", risk: "high" },
    { lane: "Indonesia → South Korea", origin: "Indonesia", destination: "South Korea", mode: "sea", commodity: "Nickel", volume: "$5B/yr", tariff: "0%", risk: "medium" },
    { lane: "China → Global", origin: "China", destination: "Global", mode: "sea", commodity: "Graphite", volume: "$3.2B/yr", tariff: "Export-controlled", risk: "high" },
  ],
};

const NOTICES: Record<Industry, RegNotice[]> = {
  semiconductor: [
    { id: "eu-tbt-1", symbol: "G/TBT/N/EU/1124", member: "EU", area: "TBT", type: "技术法规", date: "2026-11-20", commentDeadline: "2027-01-19", entryIntoForce: "2027-06-01", title: "关于半导体制造设备能效要求的实施法规草案", summary: "规定晶圆制造用光刻、刻蚀与沉积设备的能效基准与标签要求。", products: "半导体制造设备", hsCodes: ["8486.20", "8486.30"], matched: "半导体设备", url: "https://eping.wto.org/" },
    { id: "us-tbt-1", symbol: "G/TBT/N/USA/2168", member: "USA", area: "TBT", type: "技术法规", date: "2026-11-04", commentDeadline: "2027-01-03", entryIntoForce: "2027-04-01", title: "先进计算芯片能效与安全认证要求", summary: "要求数据中心加速器提供能耗与安全特性声明并接受合规检测。", products: "AI 加速器与高性能处理器", hsCodes: ["8542.31", "8473.30"], matched: "先进逻辑芯片", url: "https://eping.wto.org/" },
    { id: "cn-tbt-1", symbol: "G/TBT/N/CHN/1922", member: "China", area: "TBT", type: "技术法规", date: "2026-10-18", commentDeadline: "2026-12-17", entryIntoForce: "2027-05-01", title: "电子工业用高纯气体与化学品纯度标准", summary: "更新电子级氖气、光刻胶等材料的纯度分级与检测方法。", products: "电子特气与光刻胶", hsCodes: ["2804.29", "3707.90"], matched: "电子化学品", url: "https://eping.wto.org/" },
    { id: "kr-tbt-1", symbol: "G/TBT/N/KOR/1231", member: "South Korea", area: "TBT", type: "技术法规", date: "2026-09-26", commentDeadline: "2026-11-25", entryIntoForce: "2027-03-01", title: "半导体工厂化学品安全管理修订案", summary: "加强对晶圆厂危险化学品存储与泄漏监测的合规要求。", products: "晶圆制造设施", hsCodes: ["3824.99"], matched: "半导体制造", url: "https://eping.wto.org/" },
  ],
  ai: [
    { id: "eu-ai-1", symbol: "G/TBT/N/EU/1131", member: "EU", area: "TBT", type: "技术法规", date: "2026-11-22", commentDeadline: "2027-01-21", entryIntoForce: "2027-08-02", title: "人工智能系统分级合规与透明度指引（通用 AI 部分）", summary: "明确通用 AI 模型的评测报告、版权政策与系统卡披露要求。", products: "大模型与 AI 服务", hsCodes: ["8523.49"], matched: "AI 模型", url: "https://eping.wto.org/" },
    { id: "us-ai-1", symbol: "G/TBT/N/USA/2174", member: "USA", area: "TBT", type: "技术法规", date: "2026-11-08", commentDeadline: "2027-01-07", entryIntoForce: "2027-05-01", title: "AI 数据中心能效与用水披露要求", summary: "大型数据中心须申报 PUE、WUE 与负载利用率指标。", products: "数据中心设施", hsCodes: ["8471.50"], matched: "数据中心", url: "https://eping.wto.org/" },
    { id: "cn-ai-1", symbol: "G/TBT/N/CHN/1931", member: "China", area: "TBT", type: "技术法规", date: "2026-10-12", commentDeadline: "2026-12-11", entryIntoForce: "2027-04-01", title: "生成式人工智能服务安全与标识规范", summary: "要求生成内容添加显式与隐式标识，并提交安全评估。", products: "生成式 AI 内容", hsCodes: ["8523.49"], matched: "AI 服务", url: "https://eping.wto.org/" },
    { id: "uk-ai-1", symbol: "G/TBT/N/GBR/982", member: "UK", area: "TBT", type: "技术法规", date: "2026-09-15", commentDeadline: "2026-11-14", entryIntoForce: "2027-02-01", title: "AI 安全测试报告自愿框架（试点）", summary: "鼓励前沿模型开发者向监管沙盒提交模型能力与风险评估报告。", products: "前沿 AI 模型", hsCodes: ["8523.49"], matched: "AI 模型", url: "https://eping.wto.org/" },
  ],
  battery: [
    { id: "eu-bat-1", symbol: "G/TBT/N/EU/1140", member: "EU", area: "TBT", type: "技术法规", date: "2026-11-15", commentDeadline: "2027-01-14", entryIntoForce: "2027-08-18", title: "电池碳足迹核算与标签实施细则（第 7 号授权法案）", summary: "明确电动车电池碳足迹声明格式、核查机构与标签样式。", products: "动力电池与储能电池", hsCodes: ["8507.60"], matched: "电池", url: "https://eping.wto.org/" },
    { id: "us-bat-1", symbol: "G/TBT/N/USA/2181", member: "USA", area: "TBT", type: "技术法规", date: "2026-10-29", commentDeadline: "2026-12-28", entryIntoForce: "2027-06-01", title: "锂电池运输安全与追溯标识要求", summary: "扩大锂电芯运输的荷电状态与责任主体标识要求。", products: "锂离子电芯与模组", hsCodes: ["8507.60"], matched: "锂电芯", url: "https://eping.wto.org/" },
    { id: "cn-bat-1", symbol: "G/TBT/N/CHN/1938", member: "China", area: "TBT", type: "技术法规", date: "2026-10-05", commentDeadline: "2026-12-04", entryIntoForce: "2027-03-01", title: "电动汽车用动力蓄电池安全新国标", summary: "新增底部撞击、快充循环后安全与热扩散不起火要求。", products: "动力蓄电池包", hsCodes: ["8507.60"], matched: "动力电池", url: "https://eping.wto.org/" },
    { id: "id-bat-1", symbol: "G/TBT/N/IDN/415", member: "Indonesia", area: "TBT", type: "技术法规", date: "2026-09-08", commentDeadline: "2026-11-07", entryIntoForce: "2027-01-01", title: "镍加工产品本地含量与出口申报规定", summary: "要求镍冶炼产品申报本地化比例并接受第三方审计。", products: "硫酸镍、镍生铁", hsCodes: ["7502.20"], matched: "镍", url: "https://eping.wto.org/" },
  ],
};

// ---------------------------------------------------------------------------
// Generated per-company mock datasets (deterministic)
// ---------------------------------------------------------------------------

function capToB(mc: string): number {
  const n = parseFloat(mc.replace(/[^0-9.]/g, "")) || 0;
  return /T/i.test(mc) ? n * 1000 : n;
}
function fmtCap(n: number): string {
  if (n >= 1000) return `$${(n / 1000).toFixed(1)}T`;
  return `$${n.toFixed(0)}B`;
}

function buildMarketSnapshot(companies: Company[]): MarketSnapshot {
  const rows = companies.filter((c) => capToB(c.marketCap) > 0);
  const total = rows.reduce((s, c) => s + capToB(c.marketCap), 0) || 1;
  const byCap = [...rows].sort((a, b) => capToB(b.marketCap) - capToB(a.marketCap));
  const top3 = byCap.slice(0, 3).reduce((s, c) => s + capToB(c.marketCap), 0);
  const up = rows.filter((c) => c.change24h > 0);
  const down = rows.filter((c) => c.change24h < 0);
  const mover = (c: Company) => ({ id: c.id, name: c.name, ticker: c.ticker, changePct: round(c.change24h, 2) });
  return {
    totalMarketCap: fmtCap(total),
    tracked: rows.length,
    advancers: up.length,
    decliners: down.length,
    avgYtdPct: round(rows.reduce((s, c) => s + c.changeYtd, 0) / rows.length, 1),
    top3ConcentrationPct: round((top3 / total) * 100, 1),
    topGainers: [...up].sort((a, b) => b.change24h - a.change24h).slice(0, 3).map(mover),
    topLosers: [...down].sort((a, b) => a.change24h - b.change24h).slice(0, 3).map(mover),
    asOf: "2026-12-20 10:00 UTC",
    leaders: byCap.slice(0, 5).map((c) => ({
      id: c.id, name: c.name, ticker: c.ticker, marketCap: c.marketCap,
      capSharePct: round((capToB(c.marketCap) / total) * 100, 1),
    })),
  };
}

const MARKET_INTEL: Record<Industry, MarketIntel> = {
  semiconductor: {
    inventoryRatio: [
      { period: "25Q1", value: 104, companies: 9 }, { period: "25Q2", value: 101, companies: 9 },
      { period: "25Q3", value: 98, companies: 10 }, { period: "25Q4", value: 95, companies: 10 },
      { period: "26Q1", value: 97, companies: 10 }, { period: "26Q2", value: 102, companies: 10 },
      { period: "26Q3", value: 106, companies: 10 }, { period: "26Q4", value: 109, companies: 9 },
    ],
    inventorySource: "季度报表测算（演示数据）", inventoryMethod: "库存 / 季度销售成本 × 91",
    leadTimes: [
      { component: "先进制程晶圆", weeks: 16, delta: 2 }, { component: "HBM4 内存", weeks: 40, delta: 6 },
      { component: "CoWoS 先进封装", weeks: 32, delta: 4 }, { component: "EUV 光刻设备", weeks: 52, delta: 0 },
    ],
    utilization: [
      { segment: "先进制程", pct: 96 }, { segment: "成熟制程", pct: 82 },
      { segment: "存储芯片", pct: 91 }, { segment: "封装测试", pct: 88 },
    ],
  },
  ai: {
    inventoryRatio: [
      { period: "25Q1", value: 68, companies: 6 }, { period: "25Q2", value: 66, companies: 6 },
      { period: "25Q3", value: 64, companies: 7 }, { period: "25Q4", value: 62, companies: 7 },
      { period: "26Q1", value: 65, companies: 7 }, { period: "26Q2", value: 69, companies: 7 },
      { period: "26Q3", value: 72, companies: 7 }, { period: "26Q4", value: 74, companies: 7 },
    ],
    inventorySource: "季度报表测算（演示数据）", inventoryMethod: "库存 / 季度销售成本 × 91",
    leadTimes: [
      { component: "GPU 加速卡", weeks: 24, delta: 4 }, { component: "HBM3E 内存", weeks: 20, delta: 3 },
      { component: "AI 服务器整机", weeks: 16, delta: -2 }, { component: "数据中心变压器", weeks: 74, delta: 8 },
    ],
    utilization: [
      { segment: "GPU 先进封装", pct: 98 }, { segment: "AI 服务器组装", pct: 92 },
      { segment: "数据中心机柜", pct: 89 }, { segment: "液冷系统", pct: 84 },
    ],
  },
  battery: {
    inventoryRatio: [
      { period: "25Q1", value: 88, companies: 6 }, { period: "25Q2", value: 84, companies: 6 },
      { period: "25Q3", value: 81, companies: 6 }, { period: "25Q4", value: 79, companies: 6 },
      { period: "26Q1", value: 83, companies: 6 }, { period: "26Q2", value: 86, companies: 6 },
      { period: "26Q3", value: 84, companies: 6 }, { period: "26Q4", value: 82, companies: 6 },
    ],
    inventorySource: "季度报表测算（演示数据）", inventoryMethod: "库存 / 季度销售成本 × 91",
    leadTimes: [
      { component: "动力电芯", weeks: 12, delta: 1 }, { component: "正极材料", weeks: 10, delta: -1 },
      { component: "负极石墨", weeks: 14, delta: 2 }, { component: "电池制造设备", weeks: 28, delta: 0 },
    ],
    utilization: [
      { segment: "动力电池", pct: 78 }, { segment: "储能电池", pct: 91 },
      { segment: "正极材料", pct: 72 }, { segment: "负极材料", pct: 69 },
    ],
  },
};

export interface MockExtra {
  deals: Deal[];
  suppliers: Supplier[];
  research: ResearchRow[];
  patents: PatentRow[];
  esg: EsgProfile[];
  marketIntel: MarketIntel;
  supplierProfiles: SupplierProfile[];
  filingRelationships: FilingRelationship[];
  regNotices: RegNotice[];
  usTrade: UsTradeCountry[];
  materialLanes: TradeShipment[];
  scores: Record<string, Scores>;
  risks: Record<string, Risk[]>;
  holdings: Record<string, Holdings>;
  filings: Record<string, Filing[]>;
  financialHistory: Record<string, FinancialHistory>;
  financialsTTM: Record<string, FinancialTTMPoint[]>;
  financialHealth: Record<string, FinancialHealth>;
  companySummary: Record<string, string>;
  cyberPosture: Record<string, CyberPosture>;
  companyMetaExtra: Record<string, CompanyMeta>;
}

function buildMock(industry: Industry): MockExtra {
  const base = DATA[industry];
  const companies = base.companies;
  const byName = new Map(companies.map((c) => [c.name, c]));
  const finByCompany = new Map(base.financials.map((f) => [f.company, f]));
  const edges = SUPPLY_DATA[industry].supplierEdges;
  const facilities = base.facilities;

  // --- per-company deterministic numbers ---
  const scores: Record<string, Scores> = {};
  const risks: Record<string, Risk[]> = {};
  const financialHistory: Record<string, FinancialHistory> = {};
  const financialsTTM: Record<string, FinancialTTMPoint[]> = {};
  const financialHealth: Record<string, FinancialHealth> = {};
  const companySummary: Record<string, string> = {};
  const cyberPosture: Record<string, CyberPosture> = {};
  const filings: Record<string, Filing[]> = {};
  const holdings: Record<string, Holdings> = {};

  companies.forEach((c, idx) => {
    const seed = `${industry}:${c.id}`;
    const snap = finByCompany.get(c.name);
    const capB = capToB(c.marketCap);
    const revAnnual = snap?.revenue ?? round(Math.max(0.3, capB * (/Private/i.test(c.ticker) ? 0.06 : 0.22) * (0.6 + between(seed + "rev", 0, 80) / 100)));
    const margin = snap && snap.revenue ? snap.profit / snap.revenue : between(seed + "m", 8, 32) / 100;
    const rndAnnual = snap?.rnd ?? round(revAnnual * between(seed + "rnd", 4, 18) / 100, 2);
    const capexAnnual = snap?.capex ?? round(revAnnual * between(seed + "capex", 5, 16) / 100, 2);

    // Scores
    const geo = between(seed + "geo", 22, 88);
    const sup = between(seed + "sup", 28, 90);
    const cyber = between(seed + "cyber", 18, 82);
    const fin = between(seed + "fin", 15, 78);
    const esg = between(seed + "esg", 20, 80);
    const cust = between(seed + "cust", 25, 82);
    const overall = Math.round(geo * 0.2 + sup * 0.25 + cyber * 0.15 + fin * 0.2 + esg * 0.1 + cust * 0.1);
    const band = bandOf(overall);
    const trend = Array.from({ length: 12 }, (_, m) => {
      const period = `26${String(m + 1).padStart(2, "0")}`;
      const drift = Math.round((m - 6) * (between(seed + "tr", -2, 3) / 10));
      return { period, value: Math.max(5, Math.min(98, overall - drift + between(seed + period, -3, 3))) };
    });
    scores[c.id] = {
      supplierDependency: sup, customerDependency: cust, esg, cyber, financial: fin, geopolitical: geo,
      overall, band, trend,
      factors: {
        geopolitical: { note: "基于设施所在国政治稳定性" },
        supplierDependency: { note: "基于供应商集中度" },
        cyber: { note: "基于公开漏洞与事件记录" },
        financial: { note: snap ? "基于已报告财务数据" : "基于公司规模估算" },
        esg: { note: "基于排放与合规画像" },
        customerDependency: { buyers: between(seed + "buyers", 1, 6), estimated: idx % 5 === 4 },
      },
    };
    companySummary[c.id] =
      `${c.name} 的综合供应链风险评分为 ${overall}/100（等级 ${band}），主要驱动因素为${
        [["供应商集中度", sup], ["地缘政治", geo], ["财务风险", fin], ["网络安全", cyber]]
          .sort((a, b) => (b[1] as number) - (a[1] as number))[0][0]
      }。` +
      `公司在 ${facilities.filter((f) => f.companyId === c.id).length} 个站点开展运营，建议持续监控关键供应商交付与政策变化。`;

    // Risks (2 per company)
    const companyEdges = edges.filter((e) => e.buyer === c.name);
    const supNames = companyEdges.map((e) => e.supplier).slice(0, 2);
    const sup1 = supNames[0] ?? pick(seed, (SUPPLIERS[industry] ?? []).map((s) => s.name));
    const facs = facilities.filter((f) => f.companyId === c.id).map((f) => f.name);
    const templates: { category: string; title: string; actions: string[] }[] = [
      { category: "供应集中", title: `${sup1} 供应集中度上升，单一来源中断将影响交付`, actions: ["评估并认证第二供应商", "提高关键物料安全库存至 12 周", "与供应商签订产能预留协议"] },
      { category: "地缘政治", title: `${c.name} 关键产能所在地区政治与贸易政策风险`, actions: ["评估产能区域多元化方案", "准备关税与出口管制情景预案", "加强当地合规团队配置"] },
      { category: "网络安全", title: "运营技术与供应链系统面临网络攻击风险", actions: ["对供应商开展安全问卷评估", "部署关键系统分段与监控", "制定应急响应与恢复演练"] },
      { category: "监管合规", title: "出口管制与产品合规要求持续收紧", actions: ["建立出口管制分类台账", "定期审查客户与最终用途", "完善供应链尽调流程"] },
    ];
    const t0 = (hash(seed + "risk") + idx) % templates.length;
    const t1 = (t0 + 1 + (hash(seed + "risk1") % (templates.length - 1))) % templates.length;
    risks[c.id] = [t0, t1].map((ti, n) => {
      const t = templates[ti];
      return {
        id: `${c.id}-risk-${n + 1}`,
        category: t.category,
        title: t.title,
        severity: between(seed + "sev" + n, 45, 95),
        probability: between(seed + "prob" + n, 20, 78) / 100,
        financialImpactUsd: between(seed + "fin" + n, 50, 800) * 1e6,
        timeToRecoveryDays: between(seed + "ttr" + n, 30, 180),
        impactedSuppliers: supNames.length ? supNames : [sup1],
        impactedFacilities: facs.slice(0, 2),
        recommendedActions: t.actions,
        confidence: between(seed + "conf" + n, 62, 92) / 100,
        source: "演示评分模型",
      };
    });

    // Quarterly TTM (8 quarters 24Q4 → 26Q3) and annual FY history (2022–2025)
    const quarters: { period: string; end: string }[] = [
      { period: "24Q4", end: "2024-12-31" }, { period: "25Q1", end: "2025-03-31" },
      { period: "25Q2", end: "2025-06-30" }, { period: "25Q3", end: "2025-09-30" },
      { period: "25Q4", end: "2025-12-31" }, { period: "26Q1", end: "2026-03-31" },
      { period: "26Q2", end: "2026-06-30" }, { period: "26Q3", end: "2026-09-30" },
    ];
    const isPrivateCompany = /Private/i.test(c.ticker);
    financialsTTM[c.id] = isPrivateCompany ? [] : quarters.map((q, qi) => {
      const growth = 1 + (between(seed + "g" + qi, 1, 9) / 100);
      const rev = round((revAnnual / 4) * growth * (qi / quarters.length + 0.75), 2);
      return {
        period: q.period, end: q.end,
        revenue: rev,
        profit: round(rev * margin, 2),
        opIncome: round(rev * Math.max(0.04, margin + 0.05), 2),
        rnd: round(rev * (rndAnnual / Math.max(revAnnual, 0.1)), 2),
        capex: round(rev * (capexAnnual / Math.max(revAnnual, 0.1)), 2),
        currency: "USD", source: "SEC 10-Q（演示数据）",
        filed: q.end, url: "https://www.sec.gov/edgar/search/",
      };
    });
    const years = [2022, 2023, 2024, 2025];
    const growthRate = between(seed + "gr", 5, 26) / 100;
    const revHist = years.map((y, yi) => ({ year: y, val: round(revAnnual / (1 + growthRate) ** (3 - yi), 1) }));
    financialHistory[c.id] = {
      revenue: revHist,
      netIncome: revHist.map((p) => ({ year: p.year, val: round(p.val * margin, 1) })),
      rnd: revHist.map((p, yi) => ({ year: p.year, val: round(rndAnnual * (0.7 + yi * 0.1), 1) })),
      capex: revHist.map((p, yi) => ({ year: p.year, val: round(capexAnnual * (0.65 + yi * 0.12), 1) })),
      acquisitions: [{ year: 2025, val: round(between(seed + "acq", 2, 120) / 10, 1) }],
      source: "SEC EDGAR XBRL（演示数据）",
    };

    const metaKnown = DATA[industry].companyMeta?.[c.id];
    const healthScore = metaKnown?.healthScore ?? between(seed + "health", 58, 92);
    financialHealth[c.id] = {
      score: healthScore,
      asOf: "2026-09-30",
      inputs: {
        netMargin: round(margin, 4),
        revenueGrowth: round(growthRate, 4),
        currentRatio: round(1.1 + between(seed + "cr", 0, 180) / 100, 2),
        debtToEquity: round(0.15 + between(seed + "de", 0, 130) / 100, 2),
      },
      method: "财务健康评分模型（演示数据）", source: "演示数据", currency: "USD", fxToUsd: 1,
      fxDate: "2026-09-30", retrieved: "2026-12-20",
    };

    // Cyber posture (THOTH export shape) — an incident for a few companies
    const hasIncident = hash(seed + "inc") % 3 === 0;
    const incCount = hasIncident ? 1 : 0;
    cyberPosture[c.id] = {
      score: hasIncident ? between(seed + "cscore", 18, 55) : 0,
      incidentCount: incCount,
      leakClaims: hasIncident && hash(seed + "leak") % 2 === 0 ? 1 : 0,
      filings: hasIncident ? 1 : 0,
      incidents: hasIncident ? [{
        start: "2026-08-14", end: "2026-09-02", headlines: between(seed + "hl", 3, 18),
        leak: hash(seed + "leak") % 2, filing: 1, severe: false,
        sample: [{
          date: "2026-08-18",
          title: `${c.name} 披露供应链系统遭网络攻击并启动应急响应（演示数据）`,
          source: "Reuters", url: null,
        }],
      }] : [],
      thothId: `demo-${industry}-${c.id}`,
      exportedAt: "2026-12-20",
      source: "THOTH 网络安全新闻追踪器（演示数据）",
    };

    // Filings + holdings for public / top companies
    const isPrivate = /Private/i.test(c.ticker);
    if (!isPrivate) {
      filings[c.id] = [
        { form: "10-Q", date: "2026-11-06", label: "季度报告（10-Q）", href: "https://www.sec.gov/edgar/search/" },
        { form: "8-K", date: "2026-10-21", label: "重大事项公告（8-K）", href: "https://www.sec.gov/edgar/search/" },
        { form: "10-K", date: "2026-02-20", label: "年度报告（10-K）", href: "https://www.sec.gov/edgar/search/" },
        { form: "DEF 14A", date: "2026-04-12", label: "股东委托书（DEF 14A）", href: "https://www.sec.gov/edgar/search/" },
      ];
    }
  });

  const HOLDINGS: Record<string, Holdings> = {
    // semiconductor
    tsmc: { parent: null, subsidiaries: ["TSMC Arizona", "TSMC Kumamoto", "ESMC（德累斯顿）"], investments: ["世界先进", "采钰科技"] },
    nvidia: { parent: null, subsidiaries: ["Mellanox", "Run:ai"], investments: ["Arm Holdings"] },
    samsung: { parent: null, subsidiaries: ["Samsung Semiconductor", "Harman"], investments: ["ASML"] },
    broadcom: { parent: null, subsidiaries: ["VMware", "Brocade"], investments: [] },
    intel: { parent: null, subsidiaries: ["Mobileye", "Altera"], investments: ["ASML"] },
    asml: { parent: null, subsidiaries: ["Cymer", "HMI"], investments: ["蔡司 SMT"] },
    // ai
    microsoft: { parent: null, subsidiaries: ["LinkedIn", "GitHub"], investments: ["OpenAI"] },
    alphabet: { parent: null, subsidiaries: ["Google", "Waymo", "Google DeepMind"], investments: ["Anthropic"] },
    amazon: { parent: null, subsidiaries: ["AWS", "Annapurna Labs", "Zoox"], investments: ["Anthropic"] },
    meta: { parent: null, subsidiaries: ["Instagram", "WhatsApp", "Reality Labs"], investments: [] },
    alibaba: { parent: null, subsidiaries: ["阿里云", "菜鸟", "钉钉"], investments: ["月之暗面"] },
    // battery
    catl: { parent: null, subsidiaries: ["CATL 德国", "CATL 印尼", "邦普循环"], investments: ["Northvolt"] },
    tesla: { parent: null, subsidiaries: ["Tesla Energy", "Tesla Insurance"], investments: [] },
    lges: { parent: "LG Chem", subsidiaries: ["Ultium Cells（合资）", "Honda-LG 合资"], investments: [] },
    byd: { parent: null, subsidiaries: ["弗迪电池", "弗迪动力"], investments: ["腾势"] },
    panasonic: { parent: null, subsidiaries: ["Panasonic Energy"], investments: [] },
    samsungsdi: { parent: "Samsung", subsidiaries: ["Samsung SDI America"], investments: [] },
  };
  Object.assign(holdings, HOLDINGS);

  // Supplier profiles from SUPPLIERS
  const supplierProfiles: SupplierProfile[] = SUPPLIERS[industry].map((s) => {
    const seed = `${industry}:sup:${s.name}`;
    const overall = s.overallRisk ?? between(seed, 35, 80);
    const risk = {
      financial: Math.min(95, Math.max(10, overall + between(seed + "f", -14, 14))),
      cyber: Math.min(95, Math.max(10, overall + between(seed + "c", -18, 12))),
      esg: Math.min(95, Math.max(10, overall + between(seed + "e", -16, 10))),
      political: Math.min(95, Math.max(10, overall + between(seed + "p", -12, 18))),
      disaster: Math.min(95, Math.max(10, overall + between(seed + "d", -20, 12))),
    };
    return {
      name: s.name,
      country: SUPPLIER_COUNTRY[s.name] ?? null,
      companyId: byName.get(s.name)?.id ?? null,
      tier: s.buyers && s.buyers >= 4 ? 1 : s.buyers && s.buyers >= 2 ? 1 : 2,
      products: SUPPLIER_PRODUCTS[s.name] ?? [s.category],
      buyers: SUPPLIER_BUYERS[s.name] ?? [],
      tracked: byName.has(s.name),
      overallRisk: overall,
      overallBand: riskBand(overall),
      riskInputs: 5,
      risk,
      dependency: { soleSource: overall >= 68, alternates: overall >= 68 ? 0 : between(seed + "alt", 1, 4) },
    };
  });

  // Filing relationships from curated supplier edges
  const filingRelationships: FilingRelationship[] = [];
  for (const e of edges) {
    const buyerCo = byName.get(e.buyer);
    if (buyerCo) {
      filingRelationships.push({
        company: e.buyer, counterpart: e.supplier, side: "upstream", statedBy: "company",
        document: "10-K Item 1 (Business)", url: "https://www.sec.gov/edgar/search/",
        lastSeen: "2026-02-20", confidence: 0.92, source: "SEC EDGAR 全文检索（演示数据）", kind: "counterparty",
        event: null,
      });
    }
    const supplierCo = byName.get(e.supplier);
    if (supplierCo) {
      filingRelationships.push({
        company: e.supplier, counterpart: e.buyer, side: "downstream", statedBy: "company",
        document: "10-K Item 1 (Business)", url: "https://www.sec.gov/edgar/search/",
        lastSeen: "2026-02-20", confidence: 0.88, source: "SEC EDGAR 全文检索（演示数据）", kind: "counterparty",
        event: null,
      });
    }
  }

  // Patents
  const patents: PatentRow[] = (TOP_COMPANIES[industry] ?? []).map((name) => {
    const seed = `${industry}:pat:${name}`;
    const [total, pending] = PATENT_COUNTS[name] ?? [between(seed, 800, 6000), between(seed + "p", 100, 1200)];
    const cats = PATENT_CATEGORIES[industry];
    const weights = cats.map((_, i) => 0.6 + between(seed + cats[i], 0, 60) / 100);
    const wsum = weights.reduce((a, b) => a + b, 0);
    return {
      company: name, total, pending,
      categories: cats.map((c, i) => ({ name: c, count: Math.round((total * 0.72 * weights[i]) / wsum) })),
      scope: "全球已授权专利", asOf: "2026-09-30", form: "10-K", url: "https://www.sec.gov/edgar/search/",
      statement: "公司年报披露的专利组合规模（演示数据）", source: "USPTO PatentsView + 年报（演示数据）",
    };
  });

  // ESG
  const esg: EsgProfile[] = (TOP_COMPANIES[industry] ?? []).map((name) => {
    const e = ESG_NUMBERS[name] ?? { s1: 0.5, s2: 1.2, s3: 12, nz: "2040 年" };
    const seed = `${industry}:esg:${name}`;
    return {
      company: name, scope1: e.s1, scope2: e.s2, scope3: e.s3,
      waterRisk: pick(seed + "w", ["low", "medium", "high"] as const),
      netZeroTarget: e.nz,
      ethicalSourcing: pick(seed + "s", ["low", "medium", "high"] as const),
    };
  });

  const research: ResearchRow[] = RESEARCH[industry].map((r) => ({
    company: r.company, rndExpense: r.expense, rndPctRevenue: r.pct, patents: r.patents,
    rndUsdB: parseFloat(r.expense.replace(/[^0-9.]/g, "")), rndPct: parseFloat(r.pct),
    source: "公司年报（演示数据）",
  }));

  // US trade rows (24 months, ending 2026-11)
  const tradeCountries: Record<Industry, string[]> = {
    semiconductor: ["China", "Taiwan", "South Korea", "Japan", "Malaysia", "Netherlands"],
    ai: ["China", "Taiwan", "South Korea", "Japan", "UAE", "Ireland"],
    battery: ["China", "South Korea", "Japan", "Australia", "Chile", "Indonesia"],
  };
  const monthLabels: string[] = [];
  for (let y = 2024, m = 12; monthLabels.length < 24; ) {
    monthLabels.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1; if (m > 12) { m = 1; y += 1; }
  }
  const usTrade: UsTradeCountry[] = tradeCountries[industry].map((country, ci) => {
    const seed = `${industry}:trade:${country}`;
    const baseImp = between(seed + "i", 800, 9000);
    const baseExp = between(seed + "e", 400, 4000);
    const months = monthLabels.map((month, mi) => {
      const wave = 1 + Math.sin((mi + ci * 2) / 3) * 0.06;
      const imports = Math.round(baseImp * wave * (1 + mi * 0.004) + between(seed + month, -120, 120));
      const exports = Math.round(baseExp * wave * (1 + mi * 0.002) + between(seed + month + "x", -80, 80));
      return { month, exports, imports, balance: exports - imports };
    });
    const lastYear = months.slice(-12);
    const yearTotals = {
      exports: lastYear.reduce((s, m) => s + m.exports, 0),
      imports: lastYear.reduce((s, m) => s + m.imports, 0),
      balance: lastYear.reduce((s, m) => s + m.balance, 0),
    };
    return {
      country, code: String(5000 + ci), latestMonth: monthLabels[monthLabels.length - 1], months,
      lastFullYear: 2025, yearTotals, unit: "百万美元", url: "https://www.census.gov/foreign-trade/",
      source: "美国人口普查局（演示数据）",
    };
  });

  return {
    deals: DEALS[industry],
    suppliers: SUPPLIERS[industry],
    research,
    patents,
    esg,
    marketIntel: { ...MARKET_INTEL[industry], marketSnapshot: buildMarketSnapshot(companies) },
    supplierProfiles,
    filingRelationships,
    regNotices: NOTICES[industry],
    usTrade,
    materialLanes: MATERIAL_LANES[industry],
    scores,
    risks,
    holdings,
    filings,
    financialHistory,
    financialsTTM,
    financialHealth,
    companySummary,
    cyberPosture,
    companyMetaExtra: industry === "ai" ? META_AI : industry === "battery" ? META_BATTERY : {},
  };
}

const cache = new Map<Industry, MockExtra>();
export function getMockExtra(industry: Industry): MockExtra {
  let m = cache.get(industry);
  if (!m) { m = buildMock(industry); cache.set(industry, m); }
  return m;
}

export function getMockCompanyMeta(industry: Industry): Record<string, CompanyMeta> {
  return getMockExtra(industry).companyMetaExtra;
}
