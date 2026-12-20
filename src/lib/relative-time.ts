// "2小时前" / "3天前" / "8个月前" / "1.5年前" from an ISO date, computed at
// render so stored strings never go stale.
export function relativeAgo(iso: string, now: number = Date.now()): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, (now - t) / 1000);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}分钟前`;
  if (s < 86400) return `${Math.floor(s / 3600)}小时前`;
  const d = s / 86400;
  if (d < 30) return `${Math.floor(d)}天前`;
  // d >= 30 here but 30.44 is the mean month, so clamp to avoid "0mo ago"
  if (d < 365) return `${Math.max(1, Math.floor(d / 30.44))}个月前`;
  const y = d / 365.25;
  return `${y >= 10 ? Math.round(y) : parseFloat(y.toFixed(1))}年前`;
}
