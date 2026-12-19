import { ALLOWED_EXT, ALLOWED_MIME, MAX_FILE_BYTES } from "./constants";
import { fileExt, formatBytes } from "./format";

/* ============================================================
   Fayl validasiyası (klient + server tərəfdə ortaq)
   ============================================================ */

export interface FileValidation {
  ok: boolean;
  error?: string;
}

/** Ad + MIME növü + ölçüyə görə yoxlama. */
export function validateFile(
  name: string,
  type: string,
  size: number,
): FileValidation {
  if (!name || !name.trim()) return { ok: false, error: "Fayl adı boşdur." };
  if (size <= 0) return { ok: false, error: "Fayl boşdur (0 bayt)." };
  if (size > MAX_FILE_BYTES) {
    return {
      ok: false,
      error: `Fayl çox böyükdür (${formatBytes(size)}). Limit: ${formatBytes(
        MAX_FILE_BYTES,
      )}.`,
    };
  }
  const ext = fileExt(name);
  const mime = String(type || "").toLowerCase();
  const extOk = ALLOWED_EXT.has(ext);
  const mimeOk = !mime || ALLOWED_MIME.has(mime);
  if (!extOk && !mimeOk) {
    return {
      ok: false,
      error: `İcazə verilməyən fayl növü (.${ext}). İcazə verilənlər: PDF, PPTX, DOCX, XLSX, ZIP, PY, SQL, JS, CSS, HTML, şəkillər və s.`,
    };
  }
  return { ok: true };
}

/** Fayl adını Storage üçün təhlükəsiz formata salır. */
export function sanitizeName(name: string): string {
  return (
    String(name || "fayl")
      .normalize("NFKD")
      .replace(/[^\w.\-]+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 120) || "fayl"
  );
}

/** Storage yolu: {user_id}/{lesson_id}/{timestamp}-{ad}. */
export function buildStoragePath(
  userId: string,
  lessonId: string,
  fileName: string,
): string {
  const safe = sanitizeName(fileName);
  return `${userId}/${lessonId}/${Date.now()}-${safe}`;
}

/** SHA-256 yoxlama cəmi (mövcud olduqda Web Crypto ilə). */
export async function sha256Hex(file: File): Promise<string> {
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const buf = await file.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    /* Web Crypto mövcud deyilsə boş qaytar */
  }
  return "";
}

/** Ad + ölçü üzrə dublikat aşkarlanması (eyni dərs kontekstində). */
export function findDuplicate(
  existing: Array<{ file_name: string; size_bytes: number }>,
  name: string,
  size: number,
): boolean {
  return existing.some(
    (f) => f.file_name === name && Number(f.size_bytes) === Number(size),
  );
}

/** Yüklənmiş fayl üçün insan-oxunaqlı etiket. */
export function fileTagType(name: string): string {
  return "tag--" + fileExt(name);
}
