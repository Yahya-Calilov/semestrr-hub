"use client";

import { useEffect, useRef, useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { signOutAction } from "@/lib/actions/auth";
import { initials } from "@/lib/format";
import { Icon } from "@/lib/icons";

function nameFromEmail(email: string): string {
  const n = (email.split("@")[0] || "").replace(/[._-]+/g, " ");
  return n.charAt(0).toUpperCase() + n.slice(1);
}

export function AccountMenu({ userEmail }: { userEmail: string }) {
  const { ws, exportJson, importJson } = useData();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const name = nameFromEmail(userEmail) || "İstifadəçi";

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, []);

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setOpen(false);
    const text = await file.text();
    await importJson(text);
  };

  return (
    <div className="acct" ref={ref}>
      <button
        className="acct__chip"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="avatar">{initials(name)}</span>
        <span className="acct__name">{name}</span>
        <span className="acct__caret">▼</span>
      </button>

      {open ? (
        <div className="acct__menu">
          <div className="acct__head">
            <span className="avatar">{initials(name)}</span>
            <div style={{ minWidth: 0 }}>
              <div className="acct__name" style={{ maxWidth: 190 }}>
                {name}
              </div>
              <div className="acct__mail">{userEmail}</div>
            </div>
          </div>
          <div className="acct__sep" />
          <button
            className="acct__item"
            onClick={() => {
              setOpen(false);
              void exportJson();
            }}
          >
            <Icon name="down" size={14} /> JSON ixrac et <small>.json</small>
          </button>
          <button
            className="acct__item"
            onClick={() => {
              setOpen(false);
              fileRef.current?.click();
            }}
          >
            <Icon name="up" size={14} /> JSON-dan bərpa et <small>backup</small>
          </button>
          <div className="acct__sep" />
          <div
            style={{
              padding: "6px 8px 2px",
              fontSize: 10.5,
              color: "var(--text-3)",
            }}
          >
            Semestr: {ws.semester.title}
          </div>
          <div className="acct__sep" />
          <button
            className="acct__item acct__item--danger"
            onClick={() => signOutAction()}
          >
            <Icon name="logout" size={14} /> Çıxış
          </button>
        </div>
      ) : null}

      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={onPick}
      />
    </div>
  );
}
