"use client";

import { usePathname } from "next/navigation";
import { useData } from "@/components/providers/DataProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { TAB_META } from "@/lib/constants";
import { Icon } from "@/lib/icons";
import { globalStats } from "@/lib/selectors";
import type { NavTab } from "@/lib/types";
import { AccountMenu } from "./AccountMenu";
import { useUi } from "./UiProvider";

function tabFromPath(pathname: string): NavTab {
  if (pathname.startsWith("/schedule")) return "schedule";
  if (pathname.startsWith("/journal")) return "journal";
  return "overview";
}

export function Topbar({ userEmail }: { userEmail: string }) {
  const pathname = usePathname();
  const { ws } = useData();
  const { theme, toggle } = useTheme();
  const { openPalette } = useUi();

  const tab = tabFromPath(pathname);
  const meta = TAB_META[tab];
  const g = globalStats(ws);

  const sub =
    tab === "schedule"
      ? `${g.slots} dərs saatı`
      : tab === "journal"
        ? `${g.courses} fənn · ${g.total} dərs`
        : `${g.courses} fənn · ${g.total} dərs · ${g.files} fayl`;

  return (
    <header className="topbar">
      <div>
        <div className="topbar__title">{meta.title}</div>
        <div className="topbar__sub">{sub}</div>
      </div>
      <div className="right row gap8">
        <button
          className="btn btn--sm"
          onClick={openPalette}
          title="Sürətli axtarış"
        >
          <Icon name="search" size={14} /> Axtar <kbd>Ctrl</kbd>
          <kbd>K</kbd>
        </button>
        <button
          className="btn btn--icon"
          onClick={toggle}
          title={theme === "dark" ? "Açıq tema" : "Tünd tema"}
          aria-label="Tema dəyişdir"
        >
          <Icon name={theme === "dark" ? "sun" : "moon"} size={15} />
        </button>
        <AccountMenu userEmail={userEmail} />
      </div>
    </header>
  );
}
