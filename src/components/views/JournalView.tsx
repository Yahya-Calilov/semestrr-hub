"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useData } from "@/components/providers/DataProvider";
import { useUi } from "@/components/shell/UiProvider";
import { J_FILTERS } from "@/lib/constants";
import { Icon } from "@/lib/icons";
import { attendanceStats, courseStats, journalLessons } from "@/lib/selectors";
import type { JournalFilter } from "@/lib/types";
import { AttendanceBadge } from "./AttendanceBadge";
import { LessonRow } from "./lesson/LessonRow";

export function JournalView() {
  const { ws, copyRepeatMarkdown } = useData();
  const { openLesson, openCourse, openAttendance } = useUi();
  const params = useSearchParams();
  const router = useRouter();

  const [courseId, setCourseId] = useState("");
  const [filter, setFilter] = useState<JournalFilter>("all");
  const [query, setQuery] = useState("");
  const [openLessonId, setOpenLessonId] = useState<string | null>(null);

  const qc = params.get("course");
  const ql = params.get("lesson");

  // URL parametrləri dəyişdikcə (məs. Ctrl+K ilə naviqasiya) sinxronlaşdır.
  useEffect(() => {
    if (qc) setCourseId(qc);
    setOpenLessonId(ql || null);
  }, [qc, ql]);

  // Default fənn seçimi / keçərsiz fənn id-si korreksiyası.
  useEffect(() => {
    if (!ws.courses.length) return;
    if (!courseId || !ws.courses.some((c) => c.id === courseId)) {
      setCourseId(ws.courses[0].id);
    }
  }, [courseId, ws.courses]);

  const course = ws.courses.find((c) => c.id === courseId);
  const lessons = useMemo(
    () => (course ? journalLessons(ws, course.id, filter, query) : []),
    [ws, course, filter, query],
  );
  const st = course ? courseStats(ws, course.id) : null;
  const attStats = useMemo(
    () => (course ? attendanceStats(ws, course.id) : null),
    [ws, course],
  );

  const pickCourse = (id: string) => {
    setCourseId(id);
    setOpenLessonId(null);
    router.replace(`/journal?course=${id}`, { scroll: false });
  };

  const toggleLesson = (id: string) => {
    const next = openLessonId === id ? null : id;
    setOpenLessonId(next);
    const q = new URLSearchParams();
    q.set("course", courseId);
    if (next) q.set("lesson", next);
    router.replace(`/journal?${q.toString()}`, { scroll: false });
  };

  if (!ws.courses.length) {
    return (
      <div className="panel">
        <div className="empty">
          Hələ fənn yoxdur.
          <br />
          <button
            className="btn btn--primary"
            style={{ marginTop: 12 }}
            onClick={() => openCourse()}
          >
            <Icon name="plus" size={13} /> Yeni fənn
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="jr-tabs" role="tablist">
        {ws.courses.map((c) => {
          const cs = courseStats(ws, c.id);
          return (
            <button
              key={c.id}
              role="tab"
              aria-selected={c.id === courseId}
              className={"jr-tab" + (c.id === courseId ? " is-active" : "")}
              onClick={() => pickCourse(c.id)}
            >
              {c.title}
              <span className="jr-tab__n">{cs.total}</span>
            </button>
          );
        })}
        <button className="jr-tab" onClick={() => openCourse()} title="Yeni fənn">
          <Icon name="plus" size={12} /> Fənn
        </button>
      </div>

      {course ? (
        <>
          {attStats ? (
            <AttendanceBadge
              stats={attStats}
              onRecord={() => openAttendance({ courseId: course.id })}
            />
          ) : null}
          <CourseJournal
            courseId={course.id}
            courseTitle={course.title}
            courseCode={course.code}
            courseInstructor={course.instructor}
            lessons={lessons}
            filter={filter}
            setFilter={setFilter}
            query={query}
            setQuery={setQuery}
            openLessonId={openLessonId}
            onToggleLesson={toggleLesson}
            percent={st?.percent ?? 0}
            onNewLesson={() => openLesson(undefined, { courseId: course.id })}
            onRepeatExport={() => copyRepeatMarkdown()}
          />
        </>
      ) : null}
    </>
  );
}

function CourseJournal({
  courseId,
  courseTitle,
  courseCode,
  courseInstructor,
  lessons,
  filter,
  setFilter,
  query,
  setQuery,
  openLessonId,
  onToggleLesson,
  percent,
  onNewLesson,
  onRepeatExport,
}: {
  courseId: string;
  courseTitle: string;
  courseCode: string;
  courseInstructor: string;
  lessons: import("@/lib/types").Lesson[];
  filter: JournalFilter;
  setFilter: (f: JournalFilter) => void;
  query: string;
  setQuery: (q: string) => void;
  openLessonId: string | null;
  onToggleLesson: (id: string) => void;
  percent: number;
  onNewLesson: () => void;
  onRepeatExport: () => void;
}) {
  const course = {
    id: courseId,
    title: courseTitle,
    code: courseCode,
    instructor: courseInstructor,
  };

  return (
    <>
      <div className="jr-bar">
        <div className="jr-search">
          <span className="jr-search__i">
            <Icon name="search" size={14} />
          </span>
          <input
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Bu fənn daxilində axtar…"
          />
        </div>
        <select
          className="select jr-sel"
          value={filter}
          onChange={(e) => setFilter(e.target.value as JournalFilter)}
          aria-label="Filtr"
        >
          {J_FILTERS.map((f) => (
            <option key={f.key} value={f.key}>
              {f.label}
            </option>
          ))}
        </select>
        <span className="jr-count">
          {lessons.length} dərs · {percent}% tamam
        </span>
        <div className="jr-bar__r">
          <button className="btn btn--sm" onClick={onNewLesson}>
            <Icon name="plus" size={13} /> Yeni dərs
          </button>
          <button
            className="btn btn--sm"
            onClick={onRepeatExport}
            title="★ Vacib və Təkrar dərslərini Markdown kimi kopyala"
          >
            <Icon name="repeat" size={13} /> Təkrar ixracı
          </button>
          <button className="btn btn--sm" onClick={() => window.print()} title="Çap et">
            <Icon name="print" size={13} />
          </button>
        </div>
      </div>

      {filter !== "all" ? (
        <div className="jr-rep">
          <span className="tag tag--accent">
            {filter === "review" ? "Təkrar lazımdır" : "★ Vacib"}
          </span>
          <span className="hint">
            Yalnız seçilmiş filtrə uyğun dərslər göstərilir.
          </span>
          <button className="btn btn--sm right" onClick={() => setFilter("all")}>
            Filtri sıfırla
          </button>
        </div>
      ) : null}

      <div className="print-only">
        <h3>{courseTitle}</h3>
        <div className="hint">
          {courseCode} · {courseInstructor}
        </div>
      </div>

      <div className="jtable">
        <div className="jhead">
          <div className="h-c">Həftə</div>
          <div>Mövzu</div>
          <div>Tarix</div>
          <div className="h-r">Fayl</div>
          <div className="h-r">Status</div>
          <div />
        </div>

        {lessons.length ? (
          lessons.map((lesson) => (
            <LessonRow
              key={lesson.id}
              lesson={lesson}
              course={course}
              isOpen={openLessonId === lesson.id}
              onToggle={() => onToggleLesson(lesson.id)}
            />
          ))
        ) : (
          <div className="empty">
            Bu filtrə uyğun dərs yoxdur.
            <br />
            <button
              className="btn btn--primary"
              style={{ marginTop: 12 }}
              onClick={onNewLesson}
            >
              <Icon name="plus" size={13} /> Yeni dərs əlavə et
            </button>
          </div>
        )}
      </div>
    </>
  );
}
