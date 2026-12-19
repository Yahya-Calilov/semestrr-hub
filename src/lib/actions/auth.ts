"use server";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { azError } from "./result";

export interface AuthState {
  ok: boolean;
  error?: string;
  message?: string;
}

export async function signInAction(
  _prev: AuthState | null,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const next = String(formData.get("next") || "/dashboard");
  if (!email || !password)
    return { ok: false, error: "E-poçt və şifrə tələb olunur." };

  const supabase = createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: azError(error.message) };
  redirect(next.startsWith("/") ? next : "/dashboard");
}

export async function signUpAction(
  _prev: AuthState | null,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const password2 = String(formData.get("password2") || "");
  if (!email || !password)
    return { ok: false, error: "E-poçt və şifrə tələb olunur." };
  if (password.length < 6)
    return { ok: false, error: "Şifrə ən azı 6 simvol olmalıdır." };
  if (password !== password2)
    return { ok: false, error: "Şifrələr uyğun gəlmir." };

  const supabase = createServerSupabase();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return { ok: false, error: azError(error.message) };
  if (!data.session) {
    return {
      ok: true,
      message:
        "Qeydiyyat uğurludur. E-poçtunuza göndərilən təsdiq linkini açın, sonra daxil olun.",
    };
  }
  redirect("/dashboard");
}

export async function signOutAction(): Promise<void> {
  const supabase = createServerSupabase();
  await supabase.auth.signOut();
  redirect("/login");
}
