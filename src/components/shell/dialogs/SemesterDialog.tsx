"use client";

import { useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { Modal } from "@/components/ui/Modal";
import { fmtDate } from "@/lib/format";
import { defaultSemesterTitle } from "@/lib/semester";
import { Icon } from "@/lib/icons";

export function SemesterDialog({ onClose }: { onClose: () => void }) {
  const { ws, addSemester, activateSemester, editSemester, removeSemester } =
    useData();
  const [title, setTitle] = useState(defaultSemesterTitle());
  const [busy, setBusy] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const create = async () => {
    setBusy(true);
    const okRes = await addSemester(title);
    setBusy(false);
    if (okRes) setTitle(defaultSemesterTitle());
  };

  return (
    <Modal
      title="Semestrlər"
      onClose={onClose}
      maxWidth={560}
      footer={
        <button className="btn" onClick={onClose}>
          Bağla
        </button>
      }
    >
      <div className="field">
        <label>Yeni semestr</label>
        <div className="row gap8">
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="2026/2027 · Payız"
            onKeyDown={(e) => {
              if (e.key === "Enter") create();
            }}
          />
          <button
            className="btn btn--primary"
            onClick={create}
            disabled={busy || !title.trim()}
          >
            <Icon name="plus" size={13} /> Yarat
          </button>
        </div>
      </div>

      <div className="section-title">Mövcud semestrlər</div>
      <div className="jtable" style={{ padding: 0 }}>
        {ws.semesters.map((s) => {
          const isActive = s.id === ws.semester.id;
          return (
            <div
              key={s.id}
              className="dlrow"
              style={{ borderRadius: 0 }}
            >
              <span
                className="dot"
                style={{
                  background: isActive ? "var(--ok)" : "var(--text-3)",
                }}
              />
              <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                {editId === s.id ? (
                  <input
                    className="input"
                    value={editTitle}
                    autoFocus
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={async (e) => {
                      if (e.key === "Enter") {
                        await editSemester(s.id, editTitle);
                        setEditId(null);
                      } else if (e.key === "Escape") setEditId(null);
                    }}
                  />
                ) : (
                  <div className="strong truncate">{s.title}</div>
                )}
                <div className="tiny dim">
                  {fmtDate(s.created_at)} · {isActive ? "aktiv" : "arşiv"}
                </div>
              </div>

              {editId === s.id ? (
                <button
                  className="btn btn--sm btn--primary"
                  onClick={async () => {
                    await editSemester(s.id, editTitle);
                    setEditId(null);
                  }}
                >
                  Saxla
                </button>
              ) : (
                <>
                  {!isActive ? (
                    <button
                      className="btn btn--sm"
                      onClick={() => activateSemester(s.id)}
                      disabled={busy}
                    >
                      Aktiv et
                    </button>
                  ) : null}
                  <button
                    className="icb"
                    title="Adı dəyiş"
                    onClick={() => {
                      setEditId(s.id);
                      setEditTitle(s.title);
                    }}
                  >
                    <Icon name="edit" size={14} />
                  </button>
                  {ws.semesters.length > 1 ? (
                    <button
                      className="icb icb--del"
                      title="Sil"
                      onClick={() => {
                        if (
                          window.confirm(
                            `"${s.title}" və bütün məzmunu silinəcək. Davam?`,
                          )
                        )
                          removeSemester(s.id);
                      }}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  ) : null}
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="login__note">
        Aktiv semestr sidebar-ın aşağısında göstərilir. Semestr dəyişdirdikdə
        jurnal və cədvəl həmin semestrin məlumatlarını göstərir.
      </div>
    </Modal>
  );
}
