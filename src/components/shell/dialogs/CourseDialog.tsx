"use client";

import { useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { Modal } from "@/components/ui/Modal";
import type { Course } from "@/lib/types";

const COLORS = ["#3b82f6", "#3fb950", "#d29922", "#a371f7", "#f85149", "#0ea5e9"];

export function CourseDialog({
  initial,
  onClose,
}: {
  initial?: Course;
  onClose: () => void;
}) {
  const { addCourse, editCourse, removeCourse } = useData();
  const [code, setCode] = useState(initial?.code || "");
  const [title, setTitle] = useState(initial?.title || "");
  const [instructor, setInstructor] = useState(initial?.instructor || "");
  const [color, setColor] = useState(initial?.color || COLORS[0]);
  const [absenceLimit, setAbsenceLimit] = useState(
    initial?.absence_limit === null || initial?.absence_limit === undefined
      ? ""
      : String(initial.absence_limit),
  );
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    const payload = {
      code,
      title,
      instructor,
      color,
      absence_limit:
        absenceLimit.trim() === "" ? null : Number(absenceLimit),
    };
    const okRes = initial
      ? await editCourse(initial.id, payload)
      : !!(await addCourse(payload));
    setBusy(false);
    if (okRes) onClose();
  };

  const del = async () => {
    if (!initial) return;
    if (
      !window.confirm(
        "Bu fənn və ona aid bütün dərs, fayl və linklər silinəcək. Davam edilsin?",
      )
    )
      return;
    setBusy(true);
    const okRes = await removeCourse(initial.id);
    setBusy(false);
    if (okRes) onClose();
  };

  return (
    <Modal
      title={initial ? "Fənn redaktəsi" : "Yeni fənn"}
      onClose={onClose}
      footer={
        <>
          {initial ? (
            <button className="btn btn--danger" onClick={del} disabled={busy}>
              Sil
            </button>
          ) : null}
          <div className="spacer" />
          <button className="btn" onClick={onClose} disabled={busy}>
            Ləğv et
          </button>
          <button className="btn btn--primary" onClick={save} disabled={busy}>
            {busy ? "Yadda saxlanılır…" : "Yadda saxla"}
          </button>
        </>
      }
    >
      <div className="field-row">
        <div className="field">
          <label>Kod</label>
          <input
            className="input"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="INF-201"
          />
        </div>
        <div className="field">
          <label>Müəllim</label>
          <input
            className="input"
            value={instructor}
            onChange={(e) => setInstructor(e.target.value)}
            placeholder="Rəşad Məmmədov"
          />
        </div>
      </div>
      <div className="field">
        <label>Fənn adı *</label>
        <input
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Verilənlər Bazası"
          autoFocus
        />
      </div>
      <div className="field">
        <label>Qayıb limiti (45 dəq saatı ilə)</label>
        <input
          className="input"
          type="number"
          min={0}
          step={1}
          value={absenceLimit}
          onChange={(e) => setAbsenceLimit(e.target.value)}
          placeholder="Boş = limitsiz"
        />
        <div className="hint">
          Semestr üzrə icazə verilən maksimum qayıb (akademik saat, 1 saat =
          45 dəq). Boş buraxsanız limit tətbiq olunmur.
        </div>
      </div>
      <div className="field">
        <label>Rəng</label>
        <div className="row gap8 wrap">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              aria-label={"Rəng " + c}
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                background: c,
                border:
                  color === c
                    ? "2px solid var(--text)"
                    : "1px solid var(--border)",
              }}
            />
          ))}
        </div>
      </div>
    </Modal>
  );
}
