import { FILE_ICONS, STATUS_MAP } from "./constants";
import type { Lesson } from "./types";

/* ============================================================
   Format / tarix / fayl köməkçiləri (v3 demosundan port)
   ============================================================ */

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

export function p2(n: number): string {
  return String(n).padStart(2, "0");
}

export function uid(prefix = "id"): string {
  return (
    prefix +
    "-" +
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 8)
  );
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function daysAgoISO(n: number): string {
  return new Date(Date.now() - n * 86400000).toISOString();
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`;
}

const AZ_MONTHS = [
  "Yanvar", "Fevral", "Mart", "Aprel", "May", "İyun",
  "İyul", "Avqust", "Sentyabr", "Oktyabr", "Noyabr", "Dekabr",
];

export function fmtDateLong(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return `${d.getDate()} ${AZ_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtNumeric(iso: string | null | undefined): string {
  return fmtDate(iso);
}

export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return `${fmtDate(iso)} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}

export function dayDiff(iso: string | null | undefined): number {
  if (!iso) return 0;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

export function relDate(iso: string | null | undefined): string {
  const d = dayDiff(iso);
  if (d <= 0) return "bu gün";
  if (d === 1) return "dünən";
  if (d < 7) return d + " gün əvvəl";
  if (d < 30) return Math.floor(d / 7) + " həftə əvvəl";
  return fmtDate(iso);
}

export function formatBytes(b: number): string {
  if (!b || b < 0) return "0 B";
  if (b < 1024) return b + " B";
  if (b < 1048576) return (b / 1024).toFixed(1) + " KB";
  if (b < 1073741824) return (b / 1048576).toFixed(1) + " MB";
  return (b / 1073741824).toFixed(2) + " GB";
}

export function fileExt(name: string): string {
  const m = String(name || "")
    .toLowerCase()
    .match(/\.([a-z0-9]+)$/);
  return m ? m[1] : "fayl";
}

export function fileIcon(name: string): string {
  return FILE_ICONS[fileExt(name)] || "📎";
}

export function initials(str: string): string {
  const parts = String(str || "?").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function monogram(name: string): string {
  const clean = String(name || "").trim().replace(/[^\p{L}\p{N} ]/gu, "");
  const words = clean.split(/\s+/).filter(Boolean);
  if (!words.length) return "??";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/* --- Bugünün indeksi (0 = Bazar ertəsi, 5 = Şənbə, həftəsonu = -1) --- */
export function todayIndex(): number {
  const g = new Date().getDay();
  const i = (g + 6) % 7;
  return i <= 5 ? i : -1;
}

function startOfDay(v: number | string | Date): Date {
  const d = new Date(v);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function daysUntil(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (isNaN(t)) return null;
  return Math.round(
    (startOfDay(t).getTime() - startOfDay(Date.now()).getTime()) / 86400000,
  );
}

export function dateInputToISO(v: string | null | undefined): string | null {
  if (!v) return null;
  const d = new Date(v + "T12:00:00");
  return isNaN(d.getTime()) ? null : d.toISOString();
}

export function isoToDateInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

export interface DeadlineInfo {
  days: number;
  label: string;
  st: "past" | "soon" | "ok";
  short: string;
  text: string;
}

/** deadline_text formatı: "LABEL|YYYY-MM-DD" (və ya sadəcə mətn → tarix yoxdur). */
export function deadlineInfo(l: {
  deadline_text?: string | null;
}): DeadlineInfo | null {
  const text = l && l.deadline_text ? String(l.deadline_text).trim() : "";
  if (!text) return null;
  const parts = text.split("|");
  const label = parts[0] || "Son tarix";
  const iso = parts[1] || null;
  if (!iso) return null;
  const dd = daysUntil(iso);
  if (dd === null) return null;
  return {
    days: dd,
    label,
    st: dd < 0 ? "past" : dd <= 5 ? "soon" : "ok",
    short: label + " · " + fmtNumeric(iso).slice(0, 5),
    text:
      dd < 0
        ? Math.abs(dd) + " gün əvvəl bitib"
        : dd === 0
          ? "bu gün son gündür"
          : dd === 1
            ? "sabah son gündür"
            : dd + " gün qalıb",
  };
}

export function splitDeadline(text: string | null | undefined): {
  label: string;
  date: string;
} {
  const t = String(text || "");
  const parts = t.split("|");
  return { label: parts[0] || "", date: parts[1] || "" };
}

export function packDeadline(label: string, iso: string | null): string {
  const l = String(label || "").trim();
  if (!iso) return l;
  return (l || "Son tarix") + "|" + iso.slice(0, 10);
}

/* --- Axtarış üçün "haystack" --- */
export function lessonHay(
  l: Lesson,
  files: { file_name: string }[] = [],
  links: { label: string; url: string; snippet_code: string }[] = [],
): string {
  return [
    l.title,
    l.tldr || "",
    l.notes_md || "",
    l.lesson_type || "",
    l.deadline_text || "",
    links.map((x) => x.label + " " + x.url + " " + x.snippet_code).join(" "),
    files.map((f) => f.file_name).join(" "),
  ]
    .join(" ")
    .toLowerCase();
}

export function statusColor(k: string): string {
  return (STATUS_MAP[k] || STATUS_MAP.unread).color;
}

export function normUrl(u: string): string {
  let v = String(u || "").trim();
  if (!v) return "";
  if (!/^https?:\/\//i.test(v)) v = "https://" + v;
  return v;
}

export function linkIcon(url: string): string {
  const u = String(url || "").toLowerCase();
  if (u.indexOf("github") !== -1) return "🐙";
  if (u.indexOf("youtu") !== -1) return "▶";
  if (u.indexOf("drive.google") !== -1) return "📁";
  if (
    u.indexOf("edu") !== -1 ||
    u.indexOf("portal") !== -1 ||
    u.indexOf("univer") !== -1
  )
    return "🎓";
  return "🔗";
}

/** Sorğuda uyğun gələn mətni <mark> ilə vurğulamaq üçün parçalayıcı. */
export function highlightParts(
  text: string,
  query: string,
): Array<{ t: string; hit: boolean }> {
  const q = String(query || "").trim();
  if (!q) return [{ t: text, hit: false }];
  const re = new RegExp(
    "(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")",
    "ig",
  );
  const out: Array<{ t: string; hit: boolean }> = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: text.slice(last, m.index), hit: false });
    out.push({ t: m[0], hit: true });
    last = m.index + m[0].length;
    if (m.index === re.lastIndex) re.lastIndex++;
  }
  if (last < text.length) out.push({ t: text.slice(last), hit: false });
  return out;
}
