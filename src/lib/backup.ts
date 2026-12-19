import type { BackupPayload, Workspace } from "./types";

/** Aktiv semestrin tam strukturunu ehtiyat nüsxə obyektinə çevirir. */
export function toBackup(ws: Workspace): BackupPayload {
  return {
    app: "semestrhub",
    version: 1,
    exported_at: new Date().toISOString(),
    semester: {
      title: ws.semester.title,
      is_active: ws.semester.is_active,
    },
    courses: ws.courses
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => ({
        ...c,
        slots: ws.slots.filter((s) => s.course_id === c.id),
        lessons: ws.lessons
          .filter((l) => l.course_id === c.id)
          .map((l) => ({
            ...l,
            files: ws.files
              .filter((f) => f.lesson_id === l.id)
              .map(({ url: _url, ...rest }) => rest),
            links: ws.links.filter((x) => x.lesson_id === l.id),
          })),
      })),
  };
}

export function backupToJson(ws: Workspace): string {
  return JSON.stringify(toBackup(ws), null, 2);
}

export interface ParseResult {
  ok: boolean;
  payload?: BackupPayload;
  error?: string;
}

/** JSON mətnini yoxlayıb BackupPayload-a çevirir. */
export function parseBackup(text: string): ParseResult {
  let obj: unknown;
  try {
    obj = JSON.parse(text);
  } catch {
    return { ok: false, error: "JSON faylı oxunmadı (format xətası)." };
  }
  const b = obj as Partial<BackupPayload>;
  if (!b || typeof b !== "object")
    return { ok: false, error: "Fayl strukturu düzgün deyil." };
  if (b.app !== "semestrhub")
    return { ok: false, error: "Bu fayl SemestrHub ehtiyat nüsxəsi deyil." };
  if (!Array.isArray(b.courses))
    return { ok: false, error: "Ehtiyat nüsxədə 'courses' massivi yoxdur." };
  return {
    ok: true,
    payload: {
      app: "semestrhub",
      version: Number(b.version) || 1,
      exported_at: b.exported_at || new Date().toISOString(),
      semester: b.semester || { title: "", is_active: true },
      courses: b.courses,
    },
  };
}

/** İdxal olunmuş (binar faylı olmayan) fayl qeydi üçün placeholder yol. */
export const IMPORT_PLACEHOLDER_PREFIX = "imported/";

export function isPlaceholderPath(path: string): boolean {
  return String(path || "").startsWith(IMPORT_PLACEHOLDER_PREFIX);
}
