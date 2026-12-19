import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { requireSupabaseEnv } from "./env";

type CookieToSet = { name: string; value: string; options: CookieOptions };

/**
 * Server komponentləri və Server Action-lar üçün Supabase klienti.
 * Sessiya `cookies` vasitəsilə oxunur/yazılır (Next.js App Router).
 */
export function createServerSupabase(): SupabaseClient {
  const { url, anonKey } = requireSupabaseEnv();
  const cookieStore = cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server komponentindən çağırıldıqda cookie yazmaq mümkün olmaya bilər.
          // Sessiya yeniləməsi middleware-də həyata keçirilir.
        }
      },
    },
  });
}

/** Cari istifadəçini qaytarır (yoxdursa null). */
export async function getCurrentUser(): Promise<User | null> {
  const supabase = createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/** Cari istifadəçini məcburi tələb edir; olmadıqda xəta atır. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Giriş tələb olunur (autentifikasiya olunmamışsınız).");
  return user;
}
