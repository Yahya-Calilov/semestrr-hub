import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/auth/SetupNotice";
import { AppShell } from "@/components/shell/AppShell";
import { DataProvider } from "@/components/providers/DataProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { loadWorkspace } from "@/lib/actions/workspace";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";
import type { Workspace } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Oflayn/keş rejimi üçün placeholder semestr identifikatoru. */
const OFFLINE_SEMESTER_ID = "00000000-0000-0000-0000-000000000000";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="login">
        <div className="login__card">
          <SetupNotice />
        </div>
      </div>
    );
  }

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let ws: Workspace;
  let offline = false;
  try {
    ws = await loadWorkspace();
  } catch {
    // Serverə çatmaq mümkün olmadıqda (şəbəkə) klient keşə düşür.
    offline = true;
    ws = {
      semesters: [],
      semester: {
        id: OFFLINE_SEMESTER_ID,
        user_id: user.id,
        title: "Oflayn rejim",
        is_active: true,
        created_at: new Date().toISOString(),
      },
      courses: [],
      slots: [],
      lessons: [],
      files: [],
      links: [],
      attendance: [],
    };
  }

  return (
    <ThemeProvider>
      <ToastProvider>
        <DataProvider initial={ws} offline={offline}>
          <AppShell userEmail={user.email || ""}>{children}</AppShell>
        </DataProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
