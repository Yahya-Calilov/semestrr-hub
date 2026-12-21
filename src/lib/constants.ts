import type { JournalFilter, LessonStatus, NavTab } from "./types";

/* ============================================================
   Sabitlər — v3 demosundan port edilmiş (dizayn/UX uyğunluğu)
   ============================================================ */

export interface StatusDef {
  key: LessonStatus;
  label: string;
  short: string;
  color: string;
}

export const STATUS: StatusDef[] = [
  { key: "unread", label: "Oxunmayıb", short: "Oxunmayıb", color: "#7d868f" },
  { key: "partial", label: "Yarımçıq", short: "Yarımçıq", color: "#d29922" },
  { key: "review", label: "Təkrar lazımdır", short: "Təkrar", color: "#a371f7" },
  { key: "done", label: "Hazırdır", short: "Hazır", color: "#3fb950" },
];

export const STATUS_MAP: Record<string, StatusDef> = STATUS.reduce(
  (acc, s) => {
    acc[s.key] = s;
    return acc;
  },
  {} as Record<string, StatusDef>,
);

export function statusOf(k: string): StatusDef {
  return STATUS_MAP[k] || STATUS_MAP.unread;
}

export const J_FILTERS: Array<{ key: JournalFilter; label: string }> = [
  { key: "all", label: "Hamısı" },
  { key: "review", label: "Təkrar" },
  { key: "important", label: "Vacib" },
];

export interface SlotDef {
  id: string;
  start: string;
  end: string;
}

/* Standart dərs saatı aralıqları (universitet cədvəli üçün). */
export const SLOTS: SlotDef[] = [
  { id: "s1", start: "08:30", end: "10:05" },
  { id: "s2", start: "10:15", end: "11:50" },
  { id: "s3", start: "12:00", end: "13:35" },
  { id: "s4", start: "14:05", end: "15:40" },
  { id: "s5", start: "15:50", end: "17:25" },
  { id: "s6", start: "17:35", end: "19:10" },
];

export function slotOf(id: string): SlotDef {
  return SLOTS.find((s) => s.id === id) || SLOTS[0];
}

export function slotLabel(id: string): string {
  const s = slotOf(id);
  return `${s.start}–${s.end}`;
}

/* --- Qayıb (attendance) — 2×45 dəq məntiqi --- */

/** Bir akademik saat = 45 dəqiqə (vahid hesablaması üçün). */
export const ACADEMIC_HOUR_MIN = 45;

/** Bir cüt dərs = 2 × 45 dəq (2 period). */
export const PERIODS_PER_SESSION = 2;

/** Slot etiketi: "08:30–10:05". */
export function timesLabel(start: string, end: string): string {
  return `${start}–${end}`;
}

/** Başlama saatına uyğun standart slot (varsa). */
export function slotByStart(start: string): SlotDef | undefined {
  return SLOTS.find((s) => s.start === start);
}

export const LESSON_TYPES = [
  "Mühazirə",
  "Laboratoriya",
  "Seminar",
  "Praktik",
  "Quiz",
  "Kolokvium",
];

export const TYPE_SHORT: Record<string, string> = {
  Mühazirə: "Müh.",
  Laboratoriya: "Lab",
  Seminar: "Sem.",
  Praktik: "Prakt.",
  Quiz: "Quiz",
  Kolokvium: "Kol.",
};

export function typeShort(t: string): string {
  return TYPE_SHORT[t] || (t ? String(t).slice(0, 6) : "Dərs");
}

export function typeClass(t: string): string {
  if (t === "Quiz" || t === "Kolokvium") return " is-quiz";
  if (t === "Laboratoriya" || t === "Praktik") return " is-lab";
  return "";
}

/* --- Həftə günləri (0 = Bazar ertəsi) --- */
export const AZ_DAYS_S = ["B.e", "Ç.a", "Ç", "C.a", "C", "Ş"];
export const AZ_DAYS = [
  "Bazar ertəsi",
  "Çərşənbə axşamı",
  "Çərşənbə",
  "Cümə axşamı",
  "Cümə",
  "Şənbə",
];
export const AZ_DAYS_FULL = [
  "Bazar ertəsi",
  "Çərşənbə axşamı",
  "Çərşənbə günü",
  "Cümə axşamı",
  "Cümə günü",
  "Şənbə günü",
];

export const TAB_META: Record<NavTab, { title: string; ico: string }> = {
  overview: { title: "Ana səhifə", ico: "home" },
  schedule: { title: "Dərs cədvəli", ico: "cal" },
  journal: { title: "Dərs jurnalı", ico: "book" },
};

/* --- Fayl ikonları --- */
export const FILE_ICONS: Record<string, string> = {
  pdf: "📕",
  pptx: "📊",
  ppt: "📊",
  doc: "📘",
  docx: "📘",
  zip: "🗜️",
  rar: "🗜️",
  "7z": "🗜️",
  py: "🐍",
  js: "🟨",
  ts: "🟦",
  java: "☕",
  c: "🔧",
  cpp: "🔧",
  cs: "🔷",
  sql: "🧾",
  xlsx: "📗",
  xls: "📗",
  csv: "📗",
  png: "🖼️",
  jpg: "🖼️",
  jpeg: "🖼️",
  gif: "🖼️",
  webp: "🖼️",
  svg: "🖼️",
  txt: "📄",
  md: "📝",
  html: "🌐",
  css: "🎨",
  json: "🧩",
  mpp: "📅",
};

/* --- Fayl yükləmə limitləri (server + klient validasiya) --- */
export const STORAGE_BUCKET = "lesson-files";

export const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

export const ALLOWED_MIME = new Set<string>([
  // sənədlər
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "text/csv",
  // arxivlər
  "application/zip",
  "application/x-zip-compressed",
  "application/x-7z-compressed",
  "application/vnd.rar",
  "application/x-rar-compressed",
  // kod / mətn
  "text/plain",
  "text/markdown",
  "text/html",
  "text/css",
  "text/javascript",
  "application/javascript",
  "application/json",
  "application/x-python",
  "application/x-sql",
  "text/x-python",
  "text/x-sql",
  "text/x-c",
  "text/x-c++",
  "text/x-java-source",
  // şəkillər
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/svg+xml",
]);

export const ALLOWED_EXT = new Set<string>(
  Object.keys(FILE_ICONS),
);

/** Lokal keş (offline) açarları. */
export const LS_THEME = "semesterhub_theme";
export const LS_WORKSPACE = "semesterhub_workspace_cache";
export const LS_LAST_ACTIVITY = "semesterhub_last_activity";
export const IDB_NAME = "semesterhub";
export const IDB_STORE = "workspace";

/* --- Link/snippet ayrımı --- */
export function isSnippet(row: { snippet_code?: string | null }): boolean {
  return !!(row && row.snippet_code && String(row.snippet_code).trim());
}
