"use client";

import { useEffect, useRef, useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { useUi } from "@/components/shell/UiProvider";
import { STATUS, STATUS_MAP, typeClass, typeShort } from "@/lib/constants";
import { deadlineInfo, fmtNumeric } from "@/lib/format";
import { Icon } from "@/lib/icons";
import type { Lesson, LessonStatus } from "@/lib/types";
import { LessonDetail } from "./LessonDetail";

export interface CourseLite {
  id: string;
  title: string;
  code: string;
  instructor?: string;
}

export function LessonRow({
  lesson,
  course,
  isOpen,
  onToggle,
}: {
  lesson: Lesson;
  course: CourseLite;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { ws, patchLessonFields } = useData();
  const { openLesson } = useUi();
  const [menu, setMenu] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node))
        setMenu(false);
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, []);

  const filesCount = ws.files.filter((f) => f.lesson_id === lesson.id).length;
  const st = STATUS_MAP[lesson.status] || STATUS_MAP.unread;
  const dl = deadlineInfo(lesson);

  const setStatus = (s: LessonStatus) => {
    setMenu(false);
    void patchLessonFields(lesson.id, { status: s });
  };

  return (
    <>
      <div className={"jrow" + (isOpen ? " is-open" : "")}>
        <div className="j-w">
          <span className="hw">H{lesson.week_no}</span>
        </div>

        <div className="j-t">
          <button
            className={"star-b" + (lesson.is_important ? " is-on" : "")}
            title={lesson.is_important ? "Vacibliyi götür" : "★ Vacib kimi işarələ"}
            onClick={() =>
              patchLessonFields(lesson.id, {
                is_important: !lesson.is_important,
              })
            }
          >
            <Icon name="star" size={13} />
          </button>
          <button
            className="j-t__x"
            style={{ textAlign: "left" }}
            onClick={onToggle}
          >
            {lesson.title}
          </button>
        </div>

        <div className="j-s">
          <div className="spill-wrap" ref={wrapRef}>
            <button
              className="spill"
              onClick={() => setMenu((v) => !v)}
              aria-haspopup="true"
              aria-expanded={menu}
            >
              <span className="dot" style={{ background: st.color }} />
              <span className="spill__t">{st.short}</span>
              <span className="spill__c">▼</span>
            </button>
            {menu ? (
              <div className="spill-menu">
                {STATUS.map((s) => (
                  <button
                    key={s.key}
                    className={
                      "spill-item" +
                      (s.key === lesson.status ? " is-cur" : "")
                    }
                    onClick={() => setStatus(s.key)}
                  >
                    <span className="dot" style={{ background: s.color }} />
                    {s.label}
                    {s.key === lesson.status ? (
                      <span className="spill-item__c">✓</span>
                    ) : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="j-e">
          <button
            className={"exp" + (isOpen ? " is-open" : "")}
            aria-label={isOpen ? "Bağla" : "Aç"}
            onClick={onToggle}
          >
            <Icon name="chev" size={14} />
          </button>
        </div>

        <div className="j-meta">
          <span className="j-meta__d">
            <Icon name="cal" size={12} /> {fmtNumeric(lesson.lesson_date)}
          </span>
          <span className={"tag tag--type" + typeClass(lesson.lesson_type)}>
            {typeShort(lesson.lesson_type)}
          </span>
          <span className="j-meta__d">
            <Icon name="file" size={12} /> {filesCount} fayl
          </span>
          {dl ? (
            <span
              className={
                "dl " +
                (dl.st === "past"
                  ? "dl--past"
                  : dl.st === "soon"
                    ? "dl--soon"
                    : "")
              }
            >
              ⏱ {dl.short}
            </span>
          ) : null}
        </div>

        <div className="j-d">{fmtNumeric(lesson.lesson_date)}</div>

        <div className="j-fc">
          {filesCount ? <b>{filesCount}</b> : "—"}
        </div>
      </div>

      {isOpen ? (
        <LessonDetail
          lesson={lesson}
          course={course}
          onEdit={() => openLesson(lesson)}
        />
      ) : null}
    </>
  );
}
