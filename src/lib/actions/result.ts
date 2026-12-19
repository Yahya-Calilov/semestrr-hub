/* Server Action nəticə tipi və köməkçiləri (bu fayl "use server" DEYİL). */

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail(error: string): ActionResult<never> {
  return { ok: false, error };
}

/** Supabase/xəta mesajını Azərbaycan dilində istifadəçi mesajına çevirir. */
export function azError(message: string): string {
  const m = String(message || "").toLowerCase();
  if (m.includes("invalid login credentials"))
    return "E-poçt və ya şifrə yanlışdır.";
  if (m.includes("email not confirmed"))
    return "E-poçt təsdiqlənməyib. Poçtunuzu yoxlayın.";
  if (m.includes("user already registered"))
    return "Bu e-poçt ilə istifadəçi artıq mövcuddur.";
  if (m.includes("password should be at least"))
    return "Şifrə çox qısadır (ən azı 6 simvol).";
  if (m.includes("rate limit"))
    return "Çox sayda cəhd. Bir az sonra yenidən yoxlayın.";
  if (m.includes("invalid email"))
    return "E-poçt ünvanı düzgün deyil.";
  if (m.includes("duplicate key"))
    return "Bu qeyd artıq mövcuddur.";
  if (m.includes("row-level security") || m.includes("permission denied"))
    return "Bu əməliyyat üçün icazəniz yoxdur.";
  return message || "Gözlənilməz xəta baş verdi.";
}
