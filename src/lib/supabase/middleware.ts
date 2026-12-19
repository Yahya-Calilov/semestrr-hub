import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "./env";

type CookieToSet = { name: string; value: string; options: CookieOptions };

/** Qorunan marşrutlar (giriş tələb olunur). */
const PROTECTED = ["/dashboard", "/schedule", "/journal"];

/** Yalnız qonaqlar üçün marşrutlar (giriş etmiş istifadəçi yönləndirilir). */
const GUEST_ONLY = ["/login", "/register"];

/**
 * Hər sorğuda Supabase sessiyasını yeniləyir və qorunan marşrutları qoruyur.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const env = getSupabaseEnv();
  const path = request.nextUrl.pathname;

  // Supabase konfiqurasiya olunmayıbsa auth yoxlaması aparılmır (dev-friendly).
  if (!env) return response;

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Vacib: getUser() sessiyanı yeniləyir.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (PROTECTED.some((p) => path === p || path.startsWith(p + "/")) && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  if (GUEST_ONLY.includes(path) && user) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return response;
}
