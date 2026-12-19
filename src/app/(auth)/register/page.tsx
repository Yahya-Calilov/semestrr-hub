import { AuthForm } from "@/components/auth/AuthForm";
import { SetupNotice } from "@/components/auth/SetupNotice";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default function RegisterPage() {
  return (
    <div className="login">
      <div className="login__card">
        {isSupabaseConfigured() ? (
          <AuthForm mode="register" />
        ) : (
          <SetupNotice />
        )}
      </div>
    </div>
  );
}
