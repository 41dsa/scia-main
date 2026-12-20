import type { Industry, Policy, EsgProfile, GeoRisk, Chokepoint, RadarAxis } from "@/lib/types";

// Risk & Compliance fixtures. Live sources later: gov RSS / GDELT (policies),
// CDP + company reports (ESG), GDELT + World Bank (geopolitical).
interface RiskBlock {
  policies: Policy[];
  esg: EsgProfile[];
  geo: GeoRisk[];
  // Per-entity radars for side-by-side compare (0-100 risk per axis).
  compareRadar: { entity: string; color: string; axes: RadarAxis[] }[];
}

const AXES = ["Geopolitical", "Supplier Conc.", "Financial", "Operational", "Regulatory", "ESG", "Raw Material", "Logistics"];
const mk = (vals: number[]): RadarAxis[] => AXES.map((axis, i) => ({ axis, value: vals[i] }));

// Build the entity series plus a curated sector-wide composite reference line
// (NOT an average of the few listed leaders — a whole-sector risk assessment).
// The dashboard radar derives from this same composite (see fixtures.ts), so the
// two radars always agree.
type Entity = { entity: string; color: string; vals: number[] };
function withComposite(entities: Entity[], composite: number[]): { entity: string; color: string; axes: RadarAxis[] }[] {
  const series = entities.map((e) => ({ entity: e.entity, color: e.color, axes: mk(e.vals) }));
  return [...series, { entity: "Sector Composite", color: "#f59e0b", axes: mk(composite) }];
}

export const CHOKEPOINTS: Chokepoint[] = [
  { name: "Taiwan Strait", share: "约 90% 的先进逻辑芯片经此运输/产自此处", risk: "high" },
  { name: "Strait of Malacca", share: "约占全球贸易量的 40%", risk: "high" },
  { name: "South China Sea", share: "约占全球航运量的 33%", risk: "high" },
  { name: "Suez Canal", share: "约占全球贸易的 12%", risk: "medium" },
  { name: "Panama Canal", share: "约占全球贸易的 5%（受干旱限制通航）", risk: "medium" },
  { name: "Strait of Hormuz", share: "约 20% 的石油 + 特种气体", risk: "medium" },
];

const semiconductor: RiskBlock = {
  policies: [
    { id: "p1", title: "美国《芯片与科学法案》——晶圆厂激励第三批", authority: "美国商务部", region: "美国", date: "2024-05-12", severity: "medium", targets: ["Intel", "TSMC", "Samsung"], summary: "新增 66 亿美元拨款条件，将资金与本土产能里程碑挂钩。" },
    { id: "p2", title: "对华先进芯片出口管制（2023 年 10 月更新）", authority: "美国工业与安全局（BIS）", region: "美国 → 中国", date: "2024-04-04", severity: "high", targets: ["NVIDIA", "AMD", "Applied Materials"], summary: "收紧性能密度阈值；A800/H800 级别芯片被禁售。" },
    { id: "p3", title: "欧盟《芯片法案》——第二支柱产能资助", authority: "欧盟委员会", region: "欧盟", date: "2024-03-21", severity: "medium", targets: ["TSMC (ESMC)", "Intel", "Infineon"], summary: "调动 430 亿欧元；德累斯顿超级晶圆厂通过国家援助审查。" },
    { id: "p4", title: "中国镓/锗出口许可制度", authority: "中国商务部", region: "中国 → 全球", date: "2023-08-01", severity: "high", targets: ["化合物半导体制造商"], summary: "需申请出口许可；最初数月出货量下降约 50%。" },
    { id: "p5", title: "荷兰 DUV 浸没式光刻设备出口限制", authority: "荷兰政府 / ASML", region: "荷兰 → 中国", date: "2024-01-01", severity: "high", targets: ["ASML", "SMIC"], summary: "NXT:2000i 级浸没式设备对华出口许可被拒。" },
    { id: "p6", title: "日本 23 类设备出口管制", authority: "日本经济产业省（METI）", region: "日本 → 中国", date: "2023-07-23", severity: "medium", targets: ["Tokyo Electron", "Nikon"], summary: "与美国的沉积/光刻设备管制保持一致。" },
  ],
  esg: [], // no sourced emissions figures yet (#96)
  geo: [
    { country: "Taiwan", flag: "🇹🇼", tension: null, role: "先进逻辑芯片（≤5nm 节点 >90%）", chokepoints: ["Taiwan Strait"] },
    { country: "China", flag: "🇨🇳", tension: null, role: "成熟制程、封装、镓/稀土", chokepoints: ["Taiwan Strait", "South China Sea"] },
    { country: "South Korea", flag: "🇰🇷", tension: null, role: "存储芯片（DRAM/HBM/NAND）", chokepoints: ["South China Sea"] },
    { country: "USA", flag: "🇺🇸", tension: null, role: "设计、EDA、设备；晶圆厂回流", chokepoints: [] },
    { country: "Japan", flag: "🇯🇵", tension: null, role: "材料（光刻胶、晶圆）、设备", chokepoints: ["South China Sea"] },
    { country: "Netherlands", flag: "🇳🇱", tension: null, role: "EUV 光刻垄断（ASML）", chokepoints: [] },
    { country: "Ukraine", flag: "🇺🇦", tension: null, role: "氖气（2022 年前约占 50%；工厂停产，中国现居首）", chokepoints: [] },
  ],
  compareRadar: withComposite([
    { entity: "TSMC", color: "#38bdf8", vals: [85, 60, 25, 55, 60, 45, 65, 60] },
    { entity: "Intel", color: "#a78bfa", vals: [40, 55, 70, 65, 45, 40, 55, 45] },
    { entity: "Samsung", color: "#34d399", vals: [60, 55, 40, 55, 50, 50, 60, 55] },
  ], [82, 74, 35, 58, 66, 49, 71, 55]),
};

const ai: RiskBlock = {
  policies: [
    { id: "a1", title: "AI 扩散规则——算力出口分级", authority: "美国工业与安全局（BIS）", region: "美国 → 全球", date: "2024-05-02", severity: "high", targets: ["NVIDIA", "AMD", "超大规模云厂商"], summary: "按国家分级限制加速器出口；按 TPP 设定许可门槛。" },
    { id: "a2", title: "欧盟《人工智能法案》——通用 AI 义务生效", authority: "欧盟委员会", region: "欧盟", date: "2024-08-01", severity: "medium", targets: ["OpenAI", "Anthropic", "Meta"], summary: "系统性风险模型义务：评估、事件报告、网络安全。" },
    { id: "a3", title: "数据中心电网并网暂停令（多地）", authority: "州/国家监管机构", region: "美国 / 爱尔兰 / 荷兰", date: "2024-03-15", severity: "medium", targets: ["Microsoft", "Amazon", "Google"], summary: "电力紧张地区暂停新的数据中心并网。" },
    { id: "a4", title: "针对境外训练任务的云服务 KYC（拟议）", authority: "美国商务部", region: "美国", date: "2024-01-29", severity: "medium", targets: ["AWS", "Azure", "GCP"], summary: "IaaS 提供商须核验境外大型训练客户的身份。" },
  ],
  esg: [], // no sourced emissions figures yet (#96)
  geo: [
    { country: "USA", flag: "🇺🇸", tension: null, role: "前沿模型、GPU、超大规模数据中心", chokepoints: [] },
    { country: "Taiwan", flag: "🇹🇼", tension: null, role: "GPU 制造 + CoWoS 封装", chokepoints: ["Taiwan Strait"] },
    { country: "South Korea", flag: "🇰🇷", tension: null, role: "HBM 存储（SK hynix/Samsung）", chokepoints: ["South China Sea"] },
    { country: "China", flag: "🇨🇳", tension: null, role: "受限市场模型 + 国产加速器", chokepoints: ["South China Sea"] },
    { country: "Middle East", flag: "🇦🇪", tension: null, role: "主权 AI 数据中心建设", chokepoints: ["Strait of Hormuz"] },
  ],
  compareRadar: withComposite([
    { entity: "NVIDIA", color: "#38bdf8", vals: [70, 88, 20, 55, 75, 40, 60, 45] },
    { entity: "Microsoft", color: "#a78bfa", vals: [45, 80, 15, 50, 60, 55, 40, 35] },
    { entity: "CoreWeave", color: "#34d399", vals: [50, 90, 65, 60, 55, 45, 55, 40] },
  ], [70, 88, 30, 62, 74, 68, 55, 48]),
};

const battery: RiskBlock = {
  policies: [
    { id: "b1", title: "欧盟《关键原材料法案》——基准指标生效", authority: "欧盟委员会", region: "欧盟", date: "2024-05-23", severity: "medium", targets: ["CATL", "LG Energy", "Umicore"], summary: "2030 年目标：本土开采 10%、加工 40%、回收 25%。" },
    { id: "b2", title: "IRA 30D——外国关注实体规则", authority: "美国财政部 / 能源部", region: "美国", date: "2024-01-01", severity: "high", targets: ["CATL", "Gotion", "Ford-CATL 合资"], summary: "若电池组件来自 FEOC（含中国），电动车税收抵免失效。" },
    { id: "b3", title: "中国石墨出口许可制度", authority: "中国商务部", region: "中国 → 全球", date: "2023-12-01", severity: "high", targets: ["负极材料厂商", "Tesla", "Panasonic"], summary: "球形/人造石墨需申请出口许可。" },
    { id: "b4", title: "欧盟《电池法规》——碳足迹声明", authority: "欧盟委员会", region: "欧盟", date: "2024-02-18", severity: "medium", targets: ["所有电芯厂商"], summary: "自 2025 年起，每款电池型号须披露碳排放。" },
    { id: "b5", title: "印度尼西亚镍矿出口禁令（持续中）", authority: "印度尼西亚政府", region: "印度尼西亚", date: "2020-01-01", severity: "medium", targets: ["镍精炼商"], summary: "迫使本土 HPAL/冶炼投资；重塑全球镍供应流向。" },
  ],
  esg: [], // no sourced emissions figures yet (#96)
  geo: [
    { country: "China", flag: "🇨🇳", tension: null, role: "电芯制造（约 75%）、石墨、精炼主导地位", chokepoints: ["South China Sea", "Strait of Malacca"] },
    { country: "DR Congo", flag: "🇨🇩", tension: null, role: "钴矿开采（约占全球 74%）", chokepoints: [] },
    { country: "Indonesia", flag: "🇮🇩", tension: null, role: "镍（约占全球 55%，HPAL 热潮）", chokepoints: ["Strait of Malacca"] },
    { country: "Australia", flag: "🇦🇺", tension: null, role: "锂辉石（约 47%）", chokepoints: [] },
    { country: "Chile", flag: "🇨🇱", tension: null, role: "盐湖锂（约 24%），国有化趋势", chokepoints: ["Panama Canal"] },
    { country: "USA", flag: "🇺🇸", tension: null, role: "超级工厂建设，IRA 本土化", chokepoints: [] },
  ],
  compareRadar: withComposite([
    { entity: "CATL", color: "#38bdf8", vals: [75, 70, 35, 55, 70, 80, 85, 60] },
    { entity: "Tesla", color: "#a78bfa", vals: [55, 75, 30, 50, 55, 65, 80, 55] },
    { entity: "LG Energy", color: "#34d399", vals: [50, 60, 45, 55, 50, 55, 75, 50] },
  ], [78, 84, 45, 60, 62, 80, 86, 58]),
};

export const RISK_DATA: Record<Industry, RiskBlock> = { semiconductor, ai, battery };
