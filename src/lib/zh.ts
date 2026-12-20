// Chinese display labels for data values that live in Postgres/Redis in English.
// The stored values (enum values, country names, chokepoint names, material names)
// are used as lookup keys by routing/search/ETL logic, so they stay untouched in
// the data layer and are translated only at render time.
import type { FacilityStatus, FacilityType, RiskLevel } from "@/lib/types";

export const RISK_LABEL: Record<RiskLevel, string> = {
  low: "低",
  medium: "中",
  high: "高",
};

export const KPI_LABEL_ZH: Record<string, string> = {
  "Companies Tracked": "追踪公司",
  "Suppliers & Vendors Monitored": "监测供应商与厂商",
  "Facilities Worldwide": "全球设施",
  "Raw Materials Tracked": "追踪原材料",
  "Countries Monitored": "监测国家",
  "Policy & Regulatory Updates": "政策与监管动态",
  "News Impacting Markets": "影响市场的新闻",
};

export const KPI_SUB_ZH: Record<string, string> = {
  "in this industry": "属于本行业",
  "named in the supplier graph": "在供应商关系图中具名",
  "mapped sites of tracked companies": "追踪公司已测绘的站点",
  "with trade data": "含贸易数据",
  "with a mapped site or geopolitical profile": "有已测绘站点或地缘政治画像",
  "Federal Register + curated rules": "联邦公报 + 精选规则",
  "headlines in the industry feed": "行业资讯流中的新闻",
};

export const RADAR_AXIS_ZH: Record<string, string> = {
  // Dashboard (long) labels
  "Geopolitical Risk": "地缘政治风险",
  "Supplier Concentration": "供应商集中度",
  "Financial Stability": "财务稳定性",
  "Operational Risk": "运营风险",
  "Regulatory Risk": "监管风险",
  "ESG & Environmental Risk": "ESG 与环境风险",
  "Raw Material Risk": "原材料风险",
  "Logistics Risk": "物流风险",
  // Compare-chart (short) labels
  Geopolitical: "地缘政治",
  "Supplier Conc.": "供应商集中度",
  Financial: "财务",
  Operational: "运营",
  Regulatory: "监管",
  ESG: "ESG",
  "Raw Material": "原材料",
  Logistics: "物流",
  // Per-company score factors (sources/scores.py)
  "Supplier Dependency": "供应商依赖",
  "Customer Dependency": "客户依赖",
  Cyber: "网络安全",
  Overall: "综合",
};

export const ENTITY_ZH: Record<string, string> = {
  "Sector Composite": "行业综合",
};

const COUNTRY_ZH: Record<string, string> = {
  Global: "全球",
  Europe: "欧洲",
  Asia: "亚洲",
  Africa: "非洲",
  Oceania: "大洋洲",
  "North America": "北美",
  "South America": "南美",
  "Middle East": "中东",
  EU: "欧盟",
  USA: "美国",
  UK: "英国",
  NL: "荷兰",
  "S. Korea": "韩国",
  "South Korea": "韩国",
  China: "中国",
  "Hong Kong": "中国香港",
  Taiwan: "台湾",
  Japan: "日本",
  Singapore: "新加坡",
  Malaysia: "马来西亚",
  Thailand: "泰国",
  Vietnam: "越南",
  Indonesia: "印度尼西亚",
  Philippines: "菲律宾",
  India: "印度",
  Australia: "澳大利亚",
  "New Zealand": "新西兰",
  Canada: "加拿大",
  Mexico: "墨西哥",
  Brazil: "巴西",
  Argentina: "阿根廷",
  Chile: "智利",
  Peru: "秘鲁",
  Colombia: "哥伦比亚",
  Netherlands: "荷兰",
  Germany: "德国",
  France: "法国",
  Ireland: "爱尔兰",
  Italy: "意大利",
  Spain: "西班牙",
  Poland: "波兰",
  Hungary: "匈牙利",
  Sweden: "瑞典",
  Finland: "芬兰",
  Norway: "挪威",
  Denmark: "丹麦",
  Belgium: "比利时",
  Switzerland: "瑞士",
  Austria: "奥地利",
  Czechia: "捷克",
  Ukraine: "乌克兰",
  Russia: "俄罗斯",
  Israel: "以色列",
  Turkey: "土耳其",
  Egypt: "埃及",
  "Saudi Arabia": "沙特阿拉伯",
  UAE: "阿联酋",
  Qatar: "卡塔尔",
  Kuwait: "科威特",
  Bahrain: "巴林",
  Iran: "伊朗",
  Iraq: "伊拉克",
  "DR Congo": "刚果（金）",
  "South Africa": "南非",
  Gabon: "加蓬",
  Madagascar: "马达加斯加",
  Mozambique: "莫桑比克",
  Myanmar: "缅甸",
  Nigeria: "尼日利亚",
  Morocco: "摩洛哥",
};

export function zhCountry(value: string | null | undefined): string {
  if (!value) return "";
  return COUNTRY_ZH[value] ?? value;
}

const CHOKEPOINT_ZH: Record<string, string> = {
  "Taiwan Strait": "台湾海峡",
  "Strait of Malacca": "马六甲海峡",
  "Malacca Strait": "马六甲海峡",
  "South China Sea": "南海",
  "Suez Canal": "苏伊士运河",
  "Panama Canal": "巴拿马运河",
  "Strait of Hormuz": "霍尔木兹海峡",
};

export function zhChokepoint(value: string): string {
  return CHOKEPOINT_ZH[value] ?? value;
}

const MATERIAL_ZH: Record<string, string> = {
  Polysilicon: "多晶硅",
  Silicon: "硅",
  "Neon Gas": "氖气",
  Neon: "氖",
  Gallium: "镓",
  Germanium: "锗",
  Photoresist: "光刻胶",
  "Rare Earths": "稀土",
  Palladium: "钯",
  Tungsten: "钨",
  Lithium: "锂",
  Cobalt: "钴",
  Nickel: "镍",
  Graphite: "石墨",
  Manganese: "锰",
  "HBM Memory": "HBM 内存",
  "HBM/Memory": "HBM/内存",
  "CoWoS Packaging": "CoWoS 封装",
  "ABF Substrate": "ABF 载板",
  GPUs: "GPU",
  "Grid Power": "电网电力",
  "EUV Systems": "EUV 光刻系统",
  "EUV Lithography": "EUV 光刻",
  Deposition: "沉积设备",
  "Coater/Developer": "涂胶/显影设备",
  "Silicon Wafers": "硅晶圆",
  "Advanced Logic": "先进逻辑芯片",
  "EUV Optics": "EUV 光学元件",
  "Light Sources (ASML subsidiary)": "光源（ASML 子公司）",
  Etch: "刻蚀设备",
  "AI Servers": "AI 服务器",
  "TPU ASICs": "TPU ASIC",
  "Trainium ASICs": "Trainium ASIC",
  "Cooling/Power": "冷却/供电",
  "LFP Cells": "LFP 电芯",
  "Cells (4680)": "电芯（4680）",
  "Cells (Ultium Cells JV)": "电芯（Ultium Cells 合资）",
  Cathode: "正极材料",
  Anode: "负极材料",
  "Nickel/Cobalt": "镍/钴",
  "Gallium/Germanium": "镓/锗",
  "EDA / IP cores": "EDA / IP 核",
  "AI GPUs": "AI GPU",
  "Lithium (spodumene)": "锂（锂辉石）",
  "Graphite (anode)": "石墨（负极）",
  "GPUs / Accelerators": "GPU / 加速器",
};

export function zhMaterial(value: string): string {
  return MATERIAL_ZH[value] ?? value;
}

const CATEGORY_ZH: Record<string, string> = {
  Substrate: "基底材料",
  "Process Gas": "工艺气体",
  Compound: "化合物",
  Chemical: "化学品",
  Elements: "元素",
  Metal: "金属",
  Mineral: "矿产",
  Component: "组件",
  Accelerator: "加速器",
  Utility: "公用事业",
};

export function zhCategory(value: string): string {
  return CATEGORY_ZH[value] ?? value;
}

const USED_IN_ZH: Record<string, string> = {
  Wafers: "晶圆",
  Lithography: "光刻",
  "RF / Power chips": "射频 / 功率芯片",
  "Optics / IR": "光学 / 红外",
  Patterning: "图形化",
  "Magnets / Polishing": "磁体 / 抛光",
  Plating: "电镀",
  Interconnects: "互连",
  "AI accelerators": "AI 加速器",
  "GPU packaging": "GPU 封装",
  "Advanced packaging": "先进封装",
  "Training/Inference": "训练 / 推理",
  Datacenters: "数据中心",
  "Cathode / Electrolyte": "正极 / 电解液",
  Cathode: "正极",
  "High-Ni Cathode": "高镍正极",
  Anode: "负极",
  "NMC Cathode": "NMC 正极",
};

export function zhUsedIn(value: string): string {
  return USED_IN_ZH[value] ?? value;
}

/** "China → USA" / "NL → Taiwan" etc. */
export function zhLane(lane: string): string {
  return lane
    .split("→")
    .map((leg) => leg.split("/").map((part) => zhCountry(part.trim())).join(" / "))
    .join(" → ");
}

export function zhImpactLabel(label: string): string {
  const map: Record<string, string> = {
    High: "高",
    Medium: "中",
    Low: "低",
  };
  const m = label.match(/^(Market|Policy) Impact:\s*(High|Medium|Low)$/);
  if (m) return `${m[1] === "Market" ? "市场" : "政策"}影响：${map[m[2]]}`;
  return label;
}

export const FACILITY_STATUS_ZH: Record<FacilityStatus, string> = {
  operating: "运营中",
  planned: "规划中",
  construction: "建设中",
  risk: "风险预警",
};

export const FACILITY_TYPE_ZH: Record<FacilityType, string> = {
  fab: "制造工厂",
  backend: "数据中心",
  rnd: "研发中心",
  hq: "总部",
  refinery: "精炼厂",
};

export const SOURCE_STATUS_ZH: Record<string, string> = {
  healthy: "健康",
  degraded: "降级",
  offline: "离线",
  pending: "待配置",
  curated: "人工维护",
};

const TARIFF_ZH: Record<string, string> = {
  "Export-controlled": "出口管制",
  restricted: "受限",
  constrained: "受限",
  "capacity-bound": "产能受限",
  tight: "供应偏紧",
  "n/a": "暂无",
};

/** Trade-lane tariff / volume / price status words; unknown values pass through. */
export function zhTradeStatus(value: string): string {
  return TARIFF_ZH[value] ?? value;
}

export function zh<K extends string>(value: K, map: Partial<Record<K, string>>): string {
  return map[value] ?? value;
}
