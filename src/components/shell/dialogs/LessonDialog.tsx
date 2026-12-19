"use client";

import { useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Modal } from "@/components/ui/Modal";
import { LESSON_TYPES, STATUS } from "@/lib/constants";
import { isoToDateInput, splitDeadline } from "@/lib/format";
import type { Lesson, LessonStatus } from "@/lib/types";
import type { LessonPrefill } from "../UiProvider";

/** "YYYY-MM-DD" → ISO; boş/keçərsizdirsə cari tarixi qaytarır. */
function toISO(v: string): string {
  const d = new Date(v + "T12:00:00");
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function LessonDialog({
  initial,
  prefill,
  onClose,
}: {
  initial?: Lesson;
  prefill?: LessonPrefill;
  onClose: () => void;
}) {
  const { ws, addLesson, editLesson, removeLesson } = useData();
  const { toast } = useToast();
  const dl = splitDeadline(initial?.deadline_text);

  const [courseId, setCourseId] = useState(
    initial?.course_id || prefill?.courseId || ws.courses[0]?.id || "",
  );
  const [week, setWeek] = useState(initial?.week_no || 1);
  const [date, setDate] = useState(
    isoToDateInput(initial?.lesson_date || new Date().toISOString()),
  );
  const [title, setTitle] = useState(initial?.title || "");
  const [type, setType] = useState(initial?.lesson_type || LESSON_TYPES[0]);
  const [status, setStatus] = useState<LessonStatus>(initial?.status || "unread");
  const [important, setImportant] = useState(!!initial?.is_important);
  const [dlLabel, setDlLabel] = useState(dl.label);
  const [dlDate, setDlDate] = useState(dl.date);
  const [tldr, setTldr] = useState(initial?.tldr || "");
  const [notes, setNotes] = useState(initial?.notes_md || "");
  const [busy, setBusy] = useState(false);

  const noCourses = ws.courses.length === 0;

  const save = async () => {
    if (noCourses) return;
    if (!title.trim()) {
      toast("Mövzu adı tələb olunur.", "danger");
      return;
    }
    setBusy(true);
    const payload = {
      course_id: courseId,
      week_no: Number(week) || 1,
      lesson_date: toISO(date),
      title,
      lesson_type: type,
      status,
      is_important: important,
      deadline_label: dlLabel,
      deadline_date: dlDate ? toISO(dlDate) : null,
      tldr,
      notes_md: notes,
    };
    const okRes = initial
      ? await editLesson(initial.id, payload)
      : !!(await addLesson(payload));
    setBusy(false);
    if (okRes) onClose();
  };

  const del = async () => {
    if (!initial) return;
    if (!window.confirm("Bu dərs və ona aid fayl/linklər silinəcək. Davam?"))
      return;
    setBusy(true);
    const okRes = await removeLesson(initial.id);
    setBusy(false);
    if (okRes) onClose();
  };

  return (
    <Modal
      title={initial ? "Dərs redaktəsi" : "Yeni dərs"}
      onClose={onClose}
      maxWidth={620}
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
          <button
            className="btn btn--primary"
            onClick={save}
            disabled={busy || noCourses}
          >
            {busy ? "Yadda saxlanılır…" : "Yadda saxla"}
          </button>
        </>
      }
    >
      {noCourses ? (
        <div className="login__note">Əvvəlcə fənn yaratmalısınız.</div>
      ) : null}

      <div className="field">
        <label>Fənn *</label>
        <select
          className="select"
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
        >
          {ws.courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title} ({c.code})
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label>Mövzu *</label>
        <input
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="SQL JOIN-lər"
          autoFocus
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label>Həftə</label>
          <input
            className="input"
            type="number"
            min={1}
            max={52}
            value={week}
            onChange={(e) => setWeek(Number(e.target.value))}
          />
        </div>
        <div className="field">
          <label>Tarix</label>
          <input
            className="input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label>Növ</label>
          <select
            className="select"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {LESSON_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Status</label>
          <select
            className="select"
            value={status}
            onChange={(e) => setStatus(e.target.value as LessonStatus)}
          >
            {STATUS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label>Son tarix (ad)</label>
          <input
            className="input"
            value={dlLabel}
            onChange={(e) => setDlLabel(e.target.value)}
            placeholder="Lab 2 təhvili"
          />
        </div>
        <div className="field">
          <label>Son tarix (gün)</label>
          <input
            className="input"
            type="date"
            value={dlDate}
            onChange={(e) => setDlDate(e.target.value)}
          />
        </div>
      </div>

      <label className="tick" style={{ marginBottom: 12 }}>
        <input
          type="checkbox"
          checked={important}
          onChange={(e) => setImportant(e.target.checked)}
        />
        ★ Vacib (imtahan/təkrar üçün)
      </label>

      <div className="field">
        <label>TL;DR (qısa xülasə)</label>
        <textarea
          className="textarea"
          rows={2}
          value={tldr}
          onChange={(e) => setTldr(e.target.value)}
          placeholder="Bir-iki cümləlik xülasə…"
        />
      </div>

      <div className="field" style={{ marginBottom: 0 }}>
        <label>Qeydlər (Markdown)</label>
        <textarea
          className="textarea"
          rows={5}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Dərs qeydləri…"
        />
      </div>
    </Modal>
  );
}
