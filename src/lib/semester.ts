/** Cari tarixə görə akademik semestr başlığı: "2026/2027 · Payız". */
export function defaultSemesterTitle(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = now.getMonth() + 1; // 1..12
  if (m >= 9) return `${y}/${y + 1} · Payız`;
  if (m <= 1) return `${y - 1}/${y} · Payız`;
  if (m <= 6) return `${y - 1}/${y} · Yaz`;
  return `${y}/${y + 1} · Yay`;
}

export function isValidSemesterTitle(title: string): boolean {
  return !!title && title.trim().length >= 2 && title.trim().length <= 80;
}
