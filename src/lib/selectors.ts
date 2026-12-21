import { ACADEMIC_HOUR_MIN, STATUS, isSnippet, slotOf } from "./constants";
import { deadlineInfo, lessonHay, todayIndex } from "./format";
import type {
  AttendanceRecord,
  Course,
  JournalFilter,
  Lesson,
  LessonFile,
  LessonLink,
  ScheduleSlot,
  SearchResults,
  Workspace,
} from "./types";

/* ============================================================
   Törəmə (derived) selektorlar — Workspace üzərində hesablamalar
   ============================================================ */

export function courseById(ws: Workspace, id: string): Course | undefined {
  return ws.courses.find((c) => c.id === id);
}

export function lessonById(ws: Workspace, id: string): Lesson | undefined {
  return ws.lessons.find((l) => l.id === id);
}

export function filesOf(ws: Workspace, lessonId: string): LessonFile[] {
  return ws.files
    .filter((f) => f.lesson_id === lessonId)
    .sort((a, b) => a.file_name.localeCompare(b.file_name, "az"));
}

export function linksOf(ws: Workspace, lessonId: string): LessonLink[] {
  return ws.links.filter((l) => l.lesson_id === lessonId);
}

export function slotsOf(ws: Workspace, courseId: string): ScheduleSlot[] {
  return ws.slots.filter((s) => s.course_id === courseId);
}

/* ---------------- Qayıb (attendance) ---------------- */

/** Fənn üzrə qayıb qeydləri (ən yenidən köhnəyə). */
export function attendanceOf(
  ws: Workspace,
  courseId: string,
): AttendanceRecord[] {
  return ws.attendance
    .filter((a) => a.course_id === courseId)
    .sort((a, b) =>
      String(a.lesson_date) < String(b.lesson_date)
        ? 1
        : String(a.lesson_date) > String(b.lesson_date)
          ? -1
          : 0,
    );
}

/**
 * Qayıb vahidi (45 dəq vahidi).
 * `absent_units` DB-də GENERATED ALWAYS AS ... STORED sütundur — yalnız oxunur;
 * mövcud deyilsə period bayraqlarından hesablanır (client/selector fallback).
 */
export function attendanceUnits(r: {
  absent_units?: number | null;
  period_1_absent: boolean;
  period_2_absent: boolean;
}): number {
  const n = Number(r.absent_units);
  if (Number.isFinite(n)) return n;
  return (r.period_1_absent ? 1 : 0) + (r.period_2_absent ? 1 : 0);
}

export interface AttendanceStats {
  /** Cəmi qayıb vahidi (hər 45 dəq = 1 vahid). */
  total_units: number;
  /** Qayıbı olan 2×45 dərs sayı ("cüt"). */
  sessions: number;
  /** Cəmi qayıb dəqiqəsi (total_units × 45). */
  minutes: number;
  /** Fənn üzrə limit (null = limitsiz). */
  limit: number | null;
  /** Qalan limit (limit varsa). */
  remaining: number | null;
  /** Limitə nisbətən faiz (0..∞). */
  percent: number;
  /** Vəziyyət: none = limit yoxdur, ok/warn/danger. */
  level: "none" | "ok" | "warn" | "danger";
  records: AttendanceRecord[];
}

/** Fənn üzrə qayıb statistikası və limit göstəricisi. */
export function attendanceStats(
  ws: Workspace,
  courseId: string,
): AttendanceStats {
  const records = attendanceOf(ws, courseId);
  const total_units = records.reduce((sum, r) => sum + attendanceUnits(r), 0);
  const sessions = records.filter((r) => attendanceUnits(r) > 0).length;
  const minutes = total_units * ACADEMIC_HOUR_MIN;

  const course = courseById(ws, courseId);
  const limit =
    course && typeof course.absence_limit === "number"
      ? course.absence_limit
      : null;
  const remaining = limit === null ? null : limit - total_units;
  const percent =
    limit !== null && limit > 0 ? Math.round((total_units / limit) * 100) : 0;

  let level: AttendanceStats["level"] = "none";
  if (limit !== null) {
    if (total_units > 0 && total_units >= limit) level = "danger";
    else if (percent > 75) level = "warn";
    else level = "ok";
  }

  return {
    total_units,
    sessions,
    minutes,
    limit,
    remaining,
    percent,
    level,
    records,
  };
}

export interface Stats {
  total: number;
  done: number;
  unfinished: number;
  files: number;
  important: number;
  byStatus: Record<string, number>;
  percent: number;
}

export function courseStats(ws: Workspace, courseId: string): Stats {
  const lessons = ws.lessons.filter((l) => l.course_id === courseId);
  const ids = new Set(lessons.map((l) => l.id));
  const fileCount = ws.files.filter((f) => ids.has(f.lesson_id)).length;
  const byStatus: Record<string, number> = {};
  STATUS.forEach((s) => (byStatus[s.key] = 0));
  let done = 0;
  let important = 0;
  lessons.forEach((l) => {
    byStatus[l.status] = (byStatus[l.status] || 0) + 1;
    if (l.status === "done") done++;
    if (l.is_important) important++;
  });
  const total = lessons.length;
  return {
    total,
    done,
    unfinished: total - done,
    files: fileCount,
    important,
    byStatus,
    percent: total ? Math.round((done / total) * 100) : 0,
  };
}

export interface GlobalStats extends Stats {
  courses: number;
  slots: number;
}

export function globalStats(ws: Workspace): GlobalStats {
  const byStatus: Record<string, number> = {};
  STATUS.forEach((s) => (byStatus[s.key] = 0));
  let done = 0;
  let important = 0;
  ws.lessons.forEach((l) => {
    byStatus[l.status] = (byStatus[l.status] || 0) + 1;
    if (l.status === "done") done++;
    if (l.is_important) important++;
  });
  const total = ws.lessons.length;
  return {
    courses: ws.courses.length,
    slots: ws.slots.length,
    total,
    done,
    unfinished: total - done,
    files: ws.files.length,
    important,
    byStatus,
    percent: total ? Math.round((done / total) * 100) : 0,
  };
}

export function buildLookups(ws: Workspace) {
  const files = new Map<string, LessonFile[]>();
  const links = new Map<string, LessonLink[]>();
  ws.files.forEach((f) => {
    const a = files.get(f.lesson_id) || [];
    a.push(f);
    files.set(f.lesson_id, a);
  });
  ws.links.forEach((l) => {
    const a = links.get(l.lesson_id) || [];
    a.push(l);
    links.set(l.lesson_id, a);
  });
  return { files, links };
}

/** Jurnal üçün fənn dərsləri (filtr + axtarış tətbiq olunmuş). */
export function journalLessons(
  ws: Workspace,
  courseId: string,
  filter: JournalFilter,
  query: string,
): Lesson[] {
  const q = query.trim().toLowerCase();
  const { files, links } = buildLookups(ws);
  return ws.lessons
    .filter((l) => {
      if (l.course_id !== courseId) return false;
      if (filter === "review" && l.status !== "review") return false;
      if (filter === "important" && !l.is_important) return false;
      if (q) {
        const hay = lessonHay(l, files.get(l.id) || [], links.get(l.id) || []);
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.lesson_date).getTime() - new Date(a.lesson_date).getTime(),
    );
}

/** Qlobal axtarış: fənn, mövzu, qeyd, link, fayl adı. */
export function searchWorkspace(ws: Workspace, raw: string): SearchResults {
  const term = String(raw || "").trim().toLowerCase();
  const out: SearchResults = { courses: [], lessons: [], files: [] };
  if (!term) return out;
  const lessonsById = new Map(ws.lessons.map((l) => [l.id, l]));
  const { files, links } = buildLookups(ws);

  ws.courses.forEach((c) => {
    const hay = `${c.title} ${c.code} ${c.instructor}`.toLowerCase();
    if (hay.indexOf(term) !== -1) out.courses.push(c);
  });

  ws.lessons.forEach((l) => {
    const course = courseById(ws, l.course_id);
    if (!course) return;
    const hay = lessonHay(l, files.get(l.id) || [], links.get(l.id) || []);
    if (hay.indexOf(term) !== -1) {
      const where = l.title.toLowerCase().includes(term)
        ? "mövzu adı"
        : (l.tldr || "").toLowerCase().includes(term)
          ? "xülasə qeydi"
          : "dərs qeydi";
      out.lessons.push({ lesson: l, course, where });
    }
  });

  ws.files.forEach((f) => {
    if (f.file_name.toLowerCase().indexOf(term) !== -1) {
      const lesson = lessonsById.get(f.lesson_id);
      const course = lesson ? courseById(ws, lesson.course_id) : undefined;
      if (lesson && course) out.files.push({ file: f, lesson, course });
    }
  });

  return out;
}

export function searchCount(r: SearchResults): number {
  return r.courses.length + r.lessons.length + r.files.length;
}

export interface DeadlineItem {
  course: Course;
  lesson: Lesson;
  days: number;
}

export function deadlineItems(ws: Workspace): DeadlineItem[] {
  const out: DeadlineItem[] = [];
  ws.lessons.forEach((l) => {
    const dl = deadlineInfo(l);
    if (!dl) return;
    const course = courseById(ws, l.course_id);
    if (!course) return;
    out.push({ course, lesson: l, days: dl.days });
  });
  return out.sort((a, b) => a.days - b.days);
}

export function unfinishedLessons(
  ws: Workspace,
): Array<{ course: Course; lesson: Lesson }> {
  const out: Array<{ course: Course; lesson: Lesson }> = [];
  ws.lessons.forEach((l) => {
    if (l.status === "done") return;
    const course = courseById(ws, l.course_id);
    if (course) out.push({ course, lesson: l });
  });
  return out.sort(
    (a, b) =>
      new Date(b.lesson.lesson_date).getTime() -
      new Date(a.lesson.lesson_date).getTime(),
  );
}

export interface ScheduleItem {
  slot: ScheduleSlot;
  course: Course;
}

function slotStartMinutes(slot: ScheduleSlot): number {
  const [h, m] = slot.start_time.split(":").map(Number);
  return h * 60 + m;
}

export function entriesOfDay(ws: Workspace, day: number): ScheduleItem[] {
  return ws.slots
    .filter((s) => s.day_of_week === day)
    .map((slot) => ({ slot, course: courseById(ws, slot.course_id) }))
    .filter((x): x is ScheduleItem => !!x.course)
    .sort((a, b) => slotStartMinutes(a.slot) - slotStartMinutes(b.slot));
}

export interface NextLessonInfo {
  today: number;
  next: ScheduleItem | null;
  isToday: boolean;
}

export function nextLessonInfo(ws: Workspace): NextLessonInfo {
  const today = todayIndex();
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  if (today >= 0) {
    const todays = entriesOfDay(ws, today);
    const upcoming = todays.filter((e) => slotStartMinutes(e.slot) >= nowMin);
    if (upcoming.length) return { today, next: upcoming[0], isToday: true };
  }
  const base = Math.max(today, 0);
  for (let offset = 1; offset <= 7; offset++) {
    const day = (base + offset) % 6;
    const list = entriesOfDay(ws, day);
    if (list.length) return { today, next: list[0], isToday: false };
  }
  return { today, next: null, isToday: false };
}

export { isSnippet, slotOf };
