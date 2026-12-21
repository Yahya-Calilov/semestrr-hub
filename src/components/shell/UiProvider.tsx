"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Course, Lesson, ScheduleSlot } from "@/lib/types";
import { CommandPalette } from "./CommandPalette";
import { CourseDialog } from "./dialogs/CourseDialog";
import { SlotDialog } from "./dialogs/SlotDialog";
import { LessonDialog } from "./dialogs/LessonDialog";
import { SemesterDialog } from "./dialogs/SemesterDialog";
import { AttendanceDialog } from "./dialogs/AttendanceDialog";

export interface SlotPrefill {
  day: number;
  start?: string;
  end?: string;
}

export interface LessonPrefill {
  courseId: string;
}

export interface AttendancePrefill {
  courseId: string;
  lessonId?: string | null;
  /** "YYYY-MM-DD" (default: bu gün). */
  date?: string;
  /** Slot etiketi, məs. "08:30–10:05". */
  slotLabel?: string;
}

interface UiCtxValue {
  openPalette: () => void;
  openCourse: (course?: Course) => void;
  openSlot: (slot?: ScheduleSlot, prefill?: SlotPrefill) => void;
  openLesson: (lesson?: Lesson, prefill?: LessonPrefill) => void;
  openSemesters: () => void;
  openAttendance: (prefill: AttendancePrefill) => void;
}

const UiCtx = createContext<UiCtxValue | null>(null);

export function useUi(): UiCtxValue {
  const ctx = useContext(UiCtx);
  if (!ctx) throw new Error("useUi yalnız UiProvider daxilində işləyir.");
  return ctx;
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [palette, setPalette] = useState(false);
  const [course, setCourse] = useState<{ open: boolean; value?: Course }>({
    open: false,
  });
  const [slot, setSlot] = useState<{
    open: boolean;
    value?: ScheduleSlot;
    prefill?: SlotPrefill;
  }>({ open: false });
  const [lesson, setLesson] = useState<{
    open: boolean;
    value?: Lesson;
    prefill?: LessonPrefill;
  }>({ open: false });
  const [semester, setSemester] = useState(false);
  const [attendance, setAttendance] = useState<{
    open: boolean;
    prefill?: AttendancePrefill;
  }>({ open: false });

  // Ctrl/Cmd + K → qlobal axtarış
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const value: UiCtxValue = {
    openPalette: () => setPalette(true),
    openCourse: (c) => setCourse({ open: true, value: c }),
    openSlot: (s, p) => setSlot({ open: true, value: s, prefill: p }),
    openLesson: (l, p) => setLesson({ open: true, value: l, prefill: p }),
    openSemesters: () => setSemester(true),
    openAttendance: (p) => setAttendance({ open: true, prefill: p }),
  };

  return (
    <UiCtx.Provider value={value}>
      {children}
      {palette ? <CommandPalette onClose={() => setPalette(false)} /> : null}
      {course.open ? (
        <CourseDialog
          initial={course.value}
          onClose={() => setCourse({ open: false })}
        />
      ) : null}
      {slot.open ? (
        <SlotDialog
          initial={slot.value}
          prefill={slot.prefill}
          onClose={() => setSlot({ open: false })}
        />
      ) : null}
      {lesson.open ? (
        <LessonDialog
          initial={lesson.value}
          prefill={lesson.prefill}
          onClose={() => setLesson({ open: false })}
        />
      ) : null}
      {semester ? (
        <SemesterDialog onClose={() => setSemester(false)} />
      ) : null}
      {attendance.open && attendance.prefill ? (
        <AttendanceDialog
          prefill={attendance.prefill}
          onClose={() => setAttendance({ open: false })}
        />
      ) : null}
    </UiCtx.Provider>
  );
}
