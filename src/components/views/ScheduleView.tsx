"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useData } from "@/components/providers/DataProvider";
import { useUi } from "@/components/shell/UiProvider";
import { AZ_DAYS, AZ_DAYS_S, SLOTS, timesLabel, typeShort } from "@/lib/constants";
import { todayIndex } from "@/lib/format";
import { Icon } from "@/lib/icons";
import { nextLessonInfo } from "@/lib/selectors";
import type { Course, ScheduleSlot } from "@/lib/types";

export function ScheduleView() {
  const { ws } = useData();
  const { openSlot, openAttendance } = useUi();
  const router = useRouter();
  const today = todayIndex();
  const nx = useMemo(() => nextLessonInfo(ws), [ws]);

  const starts = useMemo(() => {
    const set = new Set<string>();
    SLOTS.forEach((s) => set.add(s.start));
    ws.slots.forEach((s) => set.add(s.start_time));
    return Array.from(set).sort();
  }, [ws.slots]);

  const courseOf = useMemo(() => {
    const map = new Map<string, Course>();
    ws.courses.forEach((c) => map.set(c.id, c));
    return (id: string) => map.get(id);
  }, [ws.courses]);

  const endFor = (start: string): string => {
    const def = SLOTS.find((s) => s.start === start);
    if (def) return def.end;
    const s = ws.slots.find((x) => x.start_time === start);
    return s ? s.end_time : "";
  };

  const entriesAt = (day: number, start: string): ScheduleSlot[] =>
    ws.slots
      .filter((s) => s.day_of_week === day && s.start_time === start)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));

  const nextId = nx.next?.slot.id || null;
  const goJournal = (courseId: string) =>
    router.push(`/journal?course=${courseId}`);

  return (
    <>
      {nx.next ? (
        <div className="next-bar">
          <div className="next-bar__ico">
            <Icon name="clock" size={14} />
          </div>
          <div>
            <div className="next-bar__t">
              {nx.isToday ? "Bu gün · növbəti dərs" : "Növbəti dərs"}
            </div>
            <div className="next-bar__s">
              <b>{nx.next.course.title}</b> · {nx.next.slot.start_time}–
              {nx.next.slot.end_time} · otaq {nx.next.slot.room || "—"} ·{" "}
              {nx.next.course.instructor || "—"}
            </div>
          </div>
          <div className="right row gap8">
            <span className="tag tag--mono">
              {nx.isToday
                ? today >= 0
                  ? AZ_DAYS[today]
                  : "Bu gün"
                : AZ_DAYS[nx.next.slot.day_of_week]}
            </span>
            <button
              className="btn btn--sm"
              onClick={() =>
                openAttendance({
                  courseId: nx.next!.course.id,
                  slotLabel: timesLabel(
                    nx.next!.slot.start_time,
                    nx.next!.slot.end_time,
                  ),
                })
              }
            >
              <Icon name="clock" size={12} /> Qayıb qeyd et
            </button>
            <button
              className="btn btn--sm"
              onClick={() => goJournal(nx.next!.course.id)}
            >
              Jurnala keç <Icon name="chev" size={12} />
            </button>
          </div>
        </div>
      ) : null}

      {ws.courses.length === 0 ? (
        <div className="panel" style={{ marginBottom: 12 }}>
          <div className="empty">
            Cədvəl boşdur. Əvvəlcə fənn yaradın, sonra xanalara dərs əlavə edin.
          </div>
        </div>
      ) : null}

      <div className="panel">
        <div className="sch-wrap">
          <div className="sch">
            <div className="sch__hd">Saat</div>
            {AZ_DAYS_S.map((d, i) => (
              <div
                key={i}
                className={"sch__hd" + (i === today ? " is-today" : "")}
              >
                {d}
                <small>{AZ_DAYS[i]}</small>
              </div>
            ))}

            {starts.map((start) => (
              <Row
                key={start}
                start={start}
                end={endFor(start)}
                today={today}
                nextId={nextId}
                entriesAt={entriesAt}
                courseOf={courseOf}
                onOpenCourse={goJournal}
                onNew={(day) =>
                  openSlot(undefined, { day, start, end: endFor(start) })
                }
                onEdit={(slot) => openSlot(slot)}
                onAbsent={(slot) =>
                  openAttendance({
                    courseId: slot.course_id,
                    slotLabel: timesLabel(slot.start_time, slot.end_time),
                  })
                }
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function Row({
  start,
  end,
  today,
  nextId,
  entriesAt,
  courseOf,
  onOpenCourse,
  onNew,
  onEdit,
  onAbsent,
}: {
  start: string;
  end: string;
  today: number;
  nextId: string | null;
  entriesAt: (day: number, start: string) => ScheduleSlot[];
  courseOf: (id: string) => Course | undefined;
  onOpenCourse: (courseId: string) => void;
  onNew: (day: number) => void;
  onEdit: (slot: ScheduleSlot) => void;
  onAbsent: (slot: ScheduleSlot) => void;
}) {
  return (
    <>
      <div className="sch__time">
        {start}
        <br />
        {end}
      </div>
      {[0, 1, 2, 3, 4, 5].map((d) => {
        const list = entriesAt(d, start);
        return (
          <div
            key={d}
            className={"sch__cell" + (d === today ? " is-today" : "")}
          >
            {list.length ? (
              list.map((slot) => {
                const course = courseOf(slot.course_id);
                if (!course) return null;
                const isNext = nextId === slot.id;
                return (
                  <div className="sch-entry-wrap" key={slot.id}>
                    <button
                      className={"sch-entry" + (isNext ? " is-next" : "")}
                      title={`${course.title} · ${slot.lesson_type} · ${
                        course.instructor
                      } · otaq ${slot.room}`}
                      onClick={() => onOpenCourse(slot.course_id)}
                    >
                      <div className="sch-entry__n">{course.title}</div>
                      <div className="sch-entry__m">
                        otaq {slot.room || "—"} · {course.instructor || "—"}
                      </div>
                      <div className="sch-entry__t">
                        {typeShort(slot.lesson_type)} · {course.code}
                      </div>
                      {isNext ? (
                        <div className="sch-entry__next">
                          <span className="dot" />
                          Növbəti dərs · {slot.start_time}
                        </div>
                      ) : null}
                    </button>
                    <button
                      className="sch-entry__edit"
                      title="Dərsi redaktə et"
                      aria-label="Dərsi redaktə et"
                      onClick={() => onEdit(slot)}
                    >
                      ✎
                    </button>
                    <button
                      className="sch-entry__absent"
                      title="Qayıb qeyd et (2×45 dəq)"
                      aria-label="Qayıb qeyd et"
                      onClick={() => onAbsent(slot)}
                    >
                      ⊘
                    </button>
                  </div>
                );
              })
            ) : (
              <button
                className="sch__add"
                title={`${start} xanasına dərs əlavə et`}
                onClick={() => onNew(d)}
              >
                +
              </button>
            )}
          </div>
        );
      })}
    </>
  );
}
