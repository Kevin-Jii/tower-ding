// 字典行转 value -> label 映射（记账列表与详情共用）
export function mapDict(
  rows: Array<{ value?: unknown; label?: unknown }>,
): Record<string, string> {
  const map: Record<string, string> = {};
  rows.forEach((r) => {
    const value = String(r?.value || "").trim();
    if (!value) return;
    map[value] = String(r?.label || r?.value || "").trim() || value;
  });
  return map;
}
