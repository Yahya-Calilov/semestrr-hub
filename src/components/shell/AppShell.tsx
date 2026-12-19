"use client";

import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { UiProvider } from "./UiProvider";

export function AppShell({
  userEmail,
  children,
}: {
  userEmail: string;
  children: ReactNode;
}) {
  return (
    <UiProvider>
      <div className="app">
        <Sidebar />
        <div className="main">
          <Topbar userEmail={userEmail} />
          <div className="content">{children}</div>
        </div>
      </div>
    </UiProvider>
  );
}
