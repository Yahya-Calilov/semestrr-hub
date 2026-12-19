"use client";

import Link from "next/link";
import { useFormState, useFormStatus } from "react-dom";
import { signInAction, signUpAction, type AuthState } from "@/lib/actions/auth";
import { Icon } from "@/lib/icons";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn--primary btn--block" type="submit" disabled={pending}>
      {pending ? "Gözləyin…" : label}
    </button>
  );
}

export function AuthForm({
  mode,
  next,
}: {
  mode: "login" | "register";
  next?: string;
}) {
  const action = mode === "login" ? signInAction : signUpAction;
  const [state, formAction] = useFormState<AuthState | null, FormData>(
    action,
    null,
  );

  return (
    <>
      <div className="login__brand">
        <div className="sb-mark" aria-hidden="true">
          <Icon name="cap" size={16} />
        </div>
        <div>
          <div className="sb-brand__name">SemestrHub</div>
          <div className="sb-brand__sub">Dərs cədvəli və jurnal</div>
        </div>
      </div>

      <div className="login__h">
        {mode === "login" ? "Daxil ol" : "Qeydiyyatdan keç"}
      </div>
      <p className="login__p">
        {mode === "login"
          ? "Dərs cədvəlini, jurnalı və faylları bir yerdə idarə et. Qovluq axtarmaq yox — qaldığın yerdən davam et."
          : "Hesab yarat və semestr məlumatlarını bulud-da saxla, istənilən cihazdan davam et."}
      </p>

      <form action={formAction} style={{ marginTop: 16 }} noValidate>
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <div className="field">
          <label htmlFor="authEmail">E-poçt</label>
          <input
            className="input"
            id="authEmail"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="ad@universitet.edu.az"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="authPass">Şifrə</label>
          <input
            className="input"
            id="authPass"
            name="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder="••••••••"
            required
          />
        </div>
        {mode === "register" ? (
          <div className="field">
            <label htmlFor="authPass2">Şifrə (təkrar)</label>
            <input
              className="input"
              id="authPass2"
              name="password2"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              required
            />
          </div>
        ) : null}

        {state?.error ? <div className="login__err">{state.error}</div> : null}
        {state?.message ? (
          <div className="login__note" style={{ marginTop: 10 }}>
            {state.message}
          </div>
        ) : null}

        <div style={{ marginTop: 14 }}>
          <SubmitButton label={mode === "login" ? "Daxil ol" : "Qeydiyyatdan keç"} />
        </div>
      </form>

      <div className="login__switch">
        {mode === "login" ? (
          <>
            Hesabın yoxdur? <Link href="/register">Qeydiyyat</Link>
          </>
        ) : (
          <>
            Artıq hesabın var? <Link href="/login">Daxil ol</Link>
          </>
        )}
      </div>

      <div className="login__note">
        <b>Qeyd:</b> Bütün məlumatlar Supabase-də saxlanılır və yalnız sənə
        görünür (RLS aktiv). Fayllar private bucket-də, imzalanmış URL-lərlə
        açılır.
      </div>
      <div className="login__foot">SemestrHub · v1 · Next.js + Supabase</div>
    </>
  );
}
