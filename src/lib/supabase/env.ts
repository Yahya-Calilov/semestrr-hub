/* Supabase mühit dəyişənlərinin yoxlanması (server + klient tərəfdə ortaq). */

export interface SupabaseEnv {
  url: string;
  anonKey: string;
}

export function getSupabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function requireSupabaseEnv(): SupabaseEnv {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(
      "Supabase konfiqurasiyası tapılmadı. .env.local faylında " +
        "NEXT_PUBLIC_SUPABASE_URL və NEXT_PUBLIC_SUPABASE_ANON_KEY dəyərlərini təyin edin.",
    );
  }
  return env;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}
