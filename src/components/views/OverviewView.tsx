"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useData } from "@/components/providers/DataProvider";
import { useUi } from "@/components/shell/UiProvider";
import { Icon } from "@/lib/icons";
import { deadlineInfo, monogram, relDate, statusColor } from "@/lib/format";
import {
  courseStats,
  deadlineItems,
  globalStats,
  unfinishedLessons,
} from "@/lib/selectors";

export function OverviewView() {
  const { ws, lastActivity } = useData();
  const { openCourse, openLesson, openSemesters } = useUi();
  const router = useRouter();

  const g = useMemo(() => globalStats(ws), [ws]);
  const unfinished = useMemo(() => unfinishedLessons(ws), [ws]);
  const deadlines = useMemo(() => deadlineItems(ws), [ws]);

  const daysSince = Math.floor(
    (Date.now() - new Date(lastActivity).getTime()) / 86400000,
  );
  const showResume = daysSince >= 3 && unfinished.length > 0;

  const goJournal = (courseId?: string, lessonId?: string) => {
    const q = new URLSearchParams();
    if (courseId) q.set("course", courseId);
    if (lessonId) q.set("lesson", lessonId);
    router.push("/journal" + (q.toString() ? `?${q.toString()}` : ""));
  };

  return (
    <>
      {showResume ? (
        <section className="resume">
          <div className="resume__ico">
            <Icon name="clock" size={15} />
          </div>
          <div style={{ flex: "1 1 240px", minWidth: 200 }}>
            <div className="resume__t">Qaldığın yerdən davam et</div>
            <div className="resume__s">
              Son aktivlik: <b>{relDate(lastActivity)}</b> ·{" "}
              <b>{unfinished.length}</b> dərs tamamlanmayıb
            </div>
            <div className="resume__list">
              {unfinished.slice(0, 3).map(({ course, lesson }) => (
                <button
                  key={lesson.id}
                  className="resume__pill"
                  onClick={() => goJournal(course.id, lesson.id)}
                >
                  <span
                    className="dot"
                    style={{ background: statusColor(lesson.status) }}
                  />
                  {lesson.title.length > 30
                    ? lesson.title.slice(0, 29) + "…"
                    : lesson.title}
                  <span className="dim">{course.code}</span>
                </button>
              ))}
            </div>
          </div>
          <button
            className="btn btn--primary"
            onClick={() =>
              unfinished[0] &&
              goJournal(unfinished[0].course.id, unfinished[0].lesson.id)
            }
          >
            Davam et
          </button>
        </section>
      ) : null}

      <div className="metrics">
        <div className="metric">
          <div className="metric__k">Fənnlər</div>
          <div className="metric__v">
            {g.courses}
            <small>fənn</small>
          </div>
          <div className="metric__sub">Cədvəldə {g.slots} dərs saatı</div>
        </div>
        <div className="metric">
          <div className="metric__k">Dərslər</div>
          <div className="metric__v">
            {g.total}
            <small>dərs</small>
          </div>
          <div className="metric__sub">
            {g.done} hazır · {g.unfinished} tamamlanmayıb
          </div>
        </div>
        <div className="metric">
          <div className="metric__k">Tamamlanma</div>
          <div className="metric__v">{g.percent}%</div>
          <div className="bar" style={{ marginTop: 7 }}>
            <i style={{ width: g.percent + "%" }} />
          </div>
        </div>
        <div className="metric">
          <div className="metric__k">Vacib mövzular</div>
          <div className="metric__v">
            {g.important}
            <small>★</small>
          </div>
          <div className="metric__sub">{g.files} fayl qeydi</div>
        </div>
      </div>

      {deadlines.length ? (
        <>
          <div className="section-title">Yaxınlaşan son tarixlər</div>
          <div className="panel" style={{ marginBottom: 14 }}>
            {deadlines.slice(0, 5).map(({ course, lesson, days }) => {
              const dl = deadlineInfo(lesson);
              return (
                <button
                  key={lesson.id}
                  className="dlrow"
                  style={{ width: "100%", textAlign: "left" }}
                  onClick={() => goJournal(course.id, lesson.id)}
                >
                  <span
                    className={
                      "dl " +
                      (days < 0 ? "dl--past" : days <= 5 ? "dl--soon" : "")
                    }
                  >
                    ⏱{" "}
                    {days < 0
                      ? `${Math.abs(days)} gün əvvəl`
                      : days === 0
                        ? "bu gün"
                        : `${days} gün`}
                  </span>
                  <span style={{ flex: "1 1 auto", minWidth: 0 }}>
                    <span className="strong truncate">{lesson.title}</span>
                    <span className="tiny dim" style={{ display: "block" }}>
                      {course.title} · {dl?.label}
                    </span>
                  </span>
                  <span className="tiny dim right">{course.code}</span>
                </button>
              );
            })}
          </div>
        </>
      ) : null}

      <div className="row" style={{ marginBottom: 8 }}>
        <div className="section-title" style={{ margin: 0 }}>
          Fənnlər
        </div>
        <div className="right row gap8">
          <span className="hint">Karta klikləyərək jurnala keç</span>
          <button className="btn btn--sm" onClick={openSemesters}>
            <Icon name="cal" size={13} /> Semestr
          </button>
          <button className="btn btn--sm" onClick={() => openCourse()}>
            <Icon name="plus" size={13} /> Yeni fənn
          </button>
        </div>
      </div>

      {ws.courses.length ? (
        <div className="cards">
          {ws.courses.map((course) => {
            const st = courseStats(ws, course.id);
            const room =
              ws.slots.find((s) => s.course_id === course.id)?.room || "—";
            return (
              <div
                key={course.id}
                className="card"
                role="button"
                tabIndex={0}
                onClick={() => goJournal(course.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") goJournal(course.id);
                }}
              >
                <div className="card__top">
                  <div className="tile">{monogram(course.title)}</div>
                  <div style={{ minWidth: 0, flex: "1 1 auto" }}>
                    <div className="card__name">{course.title}</div>
                    <div className="card__meta">
                      {course.code} · {course.instructor} · otaq {room}
                    </div>
                  </div>
                  <button
                    className="btn btn--ghost btn--icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      openCourse(course);
                    }}
                    title="Fənn redaktəsi"
                  >
                    <Icon name="edit" size={14} />
                  </button>
                </div>
                <div className="card__prog">
                  <div className="bar">
                    <i style={{ width: st.percent + "%" }} />
                  </div>
                  <span className="card__pct">{st.percent}%</span>
                </div>
                <div className="card__stats">
                  <span>{st.total} dərs</span>
                  <span>{st.files} fayl</span>
                  {st.important ? <span>{st.important} vacib ★</span> : null}
                </div>
                <div className="row gap8">
                  <button
                    className="btn btn--sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      openLesson(undefined, { courseId: course.id });
                    }}
                  >
                    <Icon name="plus" size={13} /> Dərs
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="panel">
          <div className="empty">
            Hələ fənn yoxdur. <b>Yeni fənn</b> düyməsi ilə başla.
          </div>
        </div>
      )}
    </>
  );
}
