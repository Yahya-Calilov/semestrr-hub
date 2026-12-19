"use client";

import { useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { Modal } from "@/components/ui/Modal";
import { AZ_DAYS, LESSON_TYPES, SLOTS } from "@/lib/constants";
import type { ScheduleSlot } from "@/lib/types";
import type { SlotPrefill } from "../UiProvider";

export function SlotDialog({
  initial,
  prefill,
  onClose,
}: {
  initial?: ScheduleSlot;
  prefill?: SlotPrefill;
  onClose: () => void;
}) {
  const { ws, addSlot, editSlot, removeSlot } = useData();
  const [courseId, setCourseId] = useState(
    initial?.course_id || ws.courses[0]?.id || "",
  );
  const [day, setDay] = useState(
    initial ? initial.day_of_week : prefill ? prefill.day : 0,
  );
  const [start, setStart] = useState(
    initial?.start_time || prefill?.start || SLOTS[0].start,
  );
  const [end, setEnd] = useState(
    initial?.end_time || prefill?.end || SLOTS[0].end,
  );
  const [room, setRoom] = useState(initial?.room || "");
  const [type, setType] = useState(initial?.lesson_type || LESSON_TYPES[0]);
  const [busy, setBusy] = useState(false);

  const noCourses = ws.courses.length === 0;

  const save = async () => {
    if (noCourses) return;
    setBusy(true);
    const payload = {
      course_id: courseId,
      day_of_week: day,
      start_time: start,
      end_time: end,
      room,
      lesson_type: type,
    };
    const okRes = initial
      ? await editSlot(initial.id, payload)
      : !!(await addSlot(payload));
    setBusy(false);
    if (okRes) onClose();
  };

  const del = async () => {
    if (!initial) return;
    setBusy(true);
    const okRes = await removeSlot(initial.id);
    setBusy(false);
    if (okRes) onClose();
  };

  return (
    <Modal
      title={initial ? "Cədvəl qeydini redaktə et" : "Cədvələ dərs əlavə et"}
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
        <div className="login__note">
          Əvvəlcə fənn yaratmalısınız. Sonra cədvələ dərs əlavə edə bilərsiniz.
        </div>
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
          <label>Gün</label>
          <select
            className="select"
            value={day}
            onChange={(e) => setDay(Number(e.target.value))}
          >
            {AZ_DAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </div>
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
      </div>

      <div className="field-row">
        <div className="field">
          <label>Başlama</label>
          <input
            className="input"
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Bitmə</label>
          <input
            className="input"
            type="time"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label>Otaq</label>
        <input
          className="input"
          value={room}
          onChange={(e) => setRoom(e.target.value)}
          placeholder="214"
        />
      </div>

      <div
        className="hint"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 6,
        }}
      >
        <span>Tez seçim:</span>
        {SLOTS.map((s) => (
          <button
            key={s.id}
            className="btn btn--sm"
            onClick={() => {
              setStart(s.start);
              setEnd(s.end);
            }}
          >
            {s.start}–{s.end}
          </button>
        ))}
      </div>
    </Modal>
  );
}
