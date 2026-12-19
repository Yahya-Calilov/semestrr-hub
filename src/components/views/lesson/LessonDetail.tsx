"use client";

import { useEffect, useRef, useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { STATUS_MAP, typeClass, typeShort } from "@/lib/constants";
import { fmtDateLong, fmtDateTime } from "@/lib/format";
import { Icon } from "@/lib/icons";
import type { Lesson } from "@/lib/types";
import type { CourseLite } from "./LessonRow";
import { FilesSection } from "./FilesSection";
import { LinksSection } from "./LinksSection";
import { SnippetsSection } from "./SnippetsSection";

export function LessonDetail({
  lesson,
  course,
  onEdit,
}: {
  lesson: Lesson;
  course: CourseLite;
  onEdit: () => void;
}) {
  const { patchLessonFields } = useData();
  const [tldr, setTldr] = useState(lesson.tldr);
  const [notes, setNotes] = useState(lesson.notes_md);
  const [saved, setSaved] = useState(false);
  const timer = useRef<number | null>(null);
  const pending = useRef<{ tldr?: string; notes_md?: string }>({});

  useEffect(() => {
    setTldr(lesson.tldr);
    setNotes(lesson.notes_md);
    pending.current = {};
  }, [lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const schedule = (patch: { tldr?: string; notes_md?: string }) => {
    // Dəyişiklikləri yığ (bir debounce pəncərəsində hər iki sahə redaktə oluna bilər).
    pending.current = { ...pending.current, ...patch };
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      const payload = pending.current;
      pending.current = {};
      if (!Object.keys(payload).length) return;
      const okRes = await patchLessonFields(lesson.id, payload);
      if (okRes) {
        setSaved(true);
        window.setTimeout(() => setSaved(false), 1500);
      }
    }, 650);
  };

  // Komponent açılmamışdan əvvəl gözləyən dəyişiklik varsa, yadda saxla.
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const st = STATUS_MAP[lesson.status] || STATUS_MAP.unread;

  return (
    <div className="jdetail">
      <div className="jdetail__in">
        <div className="jdetail__bar">
          <span className={"tag tag--type" + typeClass(lesson.lesson_type)}>
            {typeShort(lesson.lesson_type)}
          </span>
          <span className="tag tag--mono">Həftə {lesson.week_no}</span>
          <span className="tag tag--mono">{fmtDateLong(lesson.lesson_date)}</span>
          <span className="tag">
            <span className="dot" style={{ background: st.color }} />
            {st.label}
          </span>
          <div className="right row gap8">
            <button className="btn btn--sm" onClick={onEdit}>
              <Icon name="edit" size={13} /> Redaktə
            </button>
          </div>
        </div>

        {/* 1) TL;DR + qeyd redaktoru */}
        <div className="jsec">
          <div className="jsec__head">
            <span className="jsec__t">
              <Icon name="bulb" size={13} /> Xülasə & qeydlər
            </span>
            <span className={"savetag" + (saved ? " is-on" : "")}>
              <Icon name="chev" size={12} /> Yadda saxlanıldı
            </span>
            <span className="right tiny dim">
              yeniləndi: {fmtDateTime(lesson.updated_at)}
            </span>
          </div>
          <div className="jsec__body">
            <label>TL;DR (bir-iki cümlə)</label>
            <textarea
              className="textarea"
              rows={2}
              value={tldr}
              placeholder="Mövzunun qısa mahiyyəti…"
              onChange={(e) => {
                setTldr(e.target.value);
                schedule({ tldr: e.target.value });
              }}
            />
            <div style={{ height: 8 }} />
            <label>Ətraflı qeydlər (Markdown)</label>
            <textarea
              className="textarea"
              rows={9}
              value={notes}
              placeholder="Dərs qeydləri…"
              onChange={(e) => {
                setNotes(e.target.value);
                schedule({ notes_md: e.target.value });
              }}
            />
          </div>
        </div>

        {/* 2) Fayllar + drag-and-drop */}
        <FilesSection lessonId={lesson.id} />

        {/* 3) Linklər və kod/SQL parçaları */}
        <div className="jsec">
          <div className="jsec__head">
            <span className="jsec__t">
              <Icon name="link" size={13} /> Linklər və kod parçaları
            </span>
            <span className="right tiny dim">{course.code}</span>
          </div>
          <div className="jsec__body">
            <div className="jduo">
              <div className="jduo__sub">
                <div className="jduo__h">
                  <Icon name="link" size={12} /> LİNKLƏR
                </div>
                <LinksSection lessonId={lesson.id} />
              </div>
              <div className="jduo__sub">
                <div className="jduo__h">
                  <Icon name="code" size={12} /> KOD / SQL PARÇALARI
                </div>
                <SnippetsSection lessonId={lesson.id} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
