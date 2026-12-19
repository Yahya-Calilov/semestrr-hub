"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useData } from "@/components/providers/DataProvider";
import { Icon, type IconName } from "@/lib/icons";
import { globalStats } from "@/lib/selectors";
import { useUi } from "./UiProvider";

export function Sidebar() {
  const { ws } = useData();
  const { openPalette, openSemesters } = useUi();
  const pathname = usePathname();
  const g = globalStats(ws);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const navItem = (
    href: string,
    label: string,
    icon: IconName,
    count?: number,
  ) => (
    <Link
      href={href}
      className={"nav-item" + (isActive(href) ? " is-active" : "")}
    >
      <span className="nav-item__ico">
        <Icon name={icon} />
      </span>
      {label}
      {count !== undefined ? (
        <span className="nav-item__count">{count}</span>
      ) : null}
    </Link>
  );

  return (
    <aside className="sidebar">
      <div className="sb-brand">
        <div className="sb-mark" aria-hidden="true">
          <Icon name="cap" size={16} />
        </div>
        <div>
          <div className="sb-brand__name">SemestrHub</div>
          <div className="sb-brand__sub">Dərs jurnalı</div>
        </div>
      </div>

      <nav className="sb-nav" aria-label="Əsas naviqasiya">
        <div className="sb-nav__label">Naviqasiya</div>
        {navItem("/dashboard", "Ana səhifə", "home")}
        {navItem("/schedule", "Dərs cədvəli", "cal", ws.slots.length)}
        {navItem("/journal", "Dərs jurnalı", "book", g.total)}

        <div className="sb-nav__label">Alətlər</div>
        <button className="nav-item" onClick={openPalette}>
          <span className="nav-item__ico">
            <Icon name="search" />
          </span>
          Sürətli axtarış
          <span className="nav-item__count">Ctrl K</span>
        </button>
      </nav>

      <div className="sb-foot">
        <div className="sb-sem">
          <span className="sb-sem__k">SEMESTR</span>
          <button
            className="sb-sem__v"
            title={"Semestrləri idarə et: " + ws.semester.title}
            onClick={openSemesters}
            style={{ textAlign: "left" }}
          >
            {ws.semester.title}
          </button>
          <span className="sb-sem__m">
            {g.courses} fənn · {g.total} dərs · {g.percent}% tamam
          </span>
        </div>
      </div>
    </aside>
  );
}
