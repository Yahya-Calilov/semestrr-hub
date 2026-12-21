"use client";

import { useEffect, useMemo, useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { Modal } from "@/components/ui/Modal";
import { ACADEMIC_HOUR_MIN, SLOTS, timesLabel } from "@/lib/constants";
import { fmtNumeric } from "@/lib/format";
import { Icon } from "@/lib/icons";
import { attendanceUnits } from "@/lib/selectors";
import type { AttendanceRecord } from "@/lib/types";
import type { AttendancePrefill } from "../UiProvider";

/** Bu günün tarixi "YYYY-MM-DD". */
function todayInput(): string {
  const d = new Date();
  const p2 = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

function sameDay(a: string, b: string): boolean {
  return String(a).slice(0, 10) === String(b).slice(0, 10);
}

/** İştirak / Qayıb seçimi (bir 45 dəq period üçün). */
function PeriodToggle({
  label,
  absent,
  onChange,
}: {
  label: string;
  absent: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="field" style={{ marginBottom: 0 }}>
      <label>{label}</label>
      <div className="row gap8">
        <button
          type="button"
          className="btn btn--sm"
          style={
            !absent
              ? { background: "var(--ok)", borderColor: "var(--ok)", color: "#fff" }
              : undefined
          }
          onClick={() => onChange(false)}
        >
          İştirak
        </button>
        <button
          type="button"
          className="btn btn--sm"
          style={
            absent
              ? {
                  background: "var(--danger)",
                  borderColor: "var(--danger)",
                  color: "#fff",
                }
              : undefined
          }
          onClick={() => onChange(true)}
        >
          Qayıb
        </button>
      </div>
    </div>
  );
}

export function AttendanceDialog({
  prefill,
  onClose,
}: {
  prefill: AttendancePrefill;
  onClose: () => void;
}) {
  const { ws, saveAttendance, removeAttendance, refreshAttendance } = useData();
  const [courseId, setCourseId] = useState(prefill.courseId);
  const [date, setDate] = useState(prefill.date || todayInput());
  const [slot, setSlot] = useState(
    prefill.slotLabel || timesLabel(SLOTS[0].start, SLOTS[0].end),
  );
  const [p1, setP1] = useState(false);
  const [p2, setP2] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  // Açılanda fənnin qayıb qeydlərini serverdən təzələ.
  useEffect(() => {
    void refreshAttendance(courseId);
  }, [courseId, refreshAttendance]);

  const slotOptions = useMemo(() => {
    const labels = SLOTS.map((s) => timesLabel(s.start, s.end));
    if (slot && labels.indexOf(slot) === -1) labels.unshift(slot);
    return labels;
  }, [slot]);

  const records = useMemo(
    () =>
      ws.attendance
        .filter((a) => a.course_id === courseId)
        .sort((a, b) => (String(a.lesson_date) < String(b.lesson_date) ? 1 : -1)),
    [ws.attendance, courseId],
  );

  // Eyni gün + fənn + slot üzrə mövcud sətir (redaktə üçün).
  const existing = useMemo(
    () =>
      records.find((a) => sameDay(a.lesson_date, date) && a.slot_label === slot),
    [records, date, slot],
  );

  useEffect(() => {
    if (existing) {
      setP1(!!existing.period_1_absent);
      setP2(!!existing.period_2_absent);
      setNote(existing.note || "");
    } else {
      setP1(false);
      setP2(false);
      setNote("");
    }
  }, [existing]);

  const units = (p1 ? 1 : 0) + (p2 ? 1 : 0);
  const course = ws.courses.find((c) => c.id === courseId);
  const noCourses = ws.courses.length === 0;

  const save = async () => {
    setBusy(true);
    const res = await saveAttendance({
      course_id: courseId,
      lesson_id: prefill.lessonId || null,
      lesson_date: date,
      slot_label: slot,
      period_1_absent: p1,
      period_2_absent: p2,
      note,
    });
    setBusy(false);
    if (res) onClose();
  };

  const del = async (id: string) => {
    setBusy(true);
    await removeAttendance(id);
    setBusy(false);
  };

  return (
    <Modal
      title="Qayıb qeyd et (2×45 dəq)"
      onClose={onClose}
      maxWidth={560}
      footer={
        <>
          <div className="spacer" />
          <button className="btn" onClick={onClose} disabled={busy}>
            Ləğv et
          </button>
          <button
            className="btn btn--primary"
            onClick={save}
            disabled={busy || noCourses}
          >
            {busy ? "Yadda saxlanılır…" : existing ? "Yenilə" : "Yadda saxla"}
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

      <div className="field-row">
        <div className="field">
          <label>Tarix</label>
          <input
            className="input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Dərs saatı (slot)</label>
          <select
            className="select"
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
          >
            {slotOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-row">
        <PeriodToggle label="1-ci 45 dəq" absent={p1} onChange={setP1} />
        <PeriodToggle label="2-ci 45 dəq" absent={p2} onChange={setP2} />
      </div>

      <div
        className="hint"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          margin: "4px 0 12px",
        }}
      >
        <span className="tag tag--mono">Ümumi: {units} vahid</span>
        <span>
          {units} × {ACADEMIC_HOUR_MIN} dəq = {units * ACADEMIC_HOUR_MIN} dəq qayıb
        </span>
        {existing ? <span className="dim">· mövcud qeyd yenilənəcək</span> : null}
      </div>

      <div className="field">
        <label>Qeyd (opsional)</label>
        <input
          className="input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Məs. tibbi arayış"
        />
      </div>

      {records.length ? (
        <div className="field" style={{ marginBottom: 0 }}>
          <label>{course ? course.title : "Fənn"} üzrə qayıb qeydləri</label>
          <div className="flist">
            {records.map((r: AttendanceRecord) => (
              <div className="frow" key={r.id}>
                <span className="frow__i">
                  <Icon name="clock" size={13} />
                </span>
                <span className="frow__n">
                  {fmtNumeric(r.lesson_date)} · {r.slot_label}
                  {r.note ? <span className="dim"> · {r.note}</span> : null}
                </span>
                <span className="frow__m">{attendanceUnits(r)} vahid</span>
                <span className="frow__a">
                  <button
                    className="icb icb--del"
                    title="Sil"
                    aria-label="Qayıb qeydini sil"
                    disabled={busy}
                    onClick={() => del(r.id)}
                  >
                    <Icon name="trash" size={13} />
                  </button>
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
