import { STATUS_MAP, isSnippet, typeShort } from "./constants";
import { deadlineInfo, fmtDateLong, fmtNumeric, nowISO } from "./format";
import type { Course, Lesson, LessonFile, LessonLink, Workspace } from "./types";

/* ============================================================
   İmtahan / təkrar ixracı — Markdown generasiyası
   ============================================================ */

interface RepeatItem {
  course: Course;
  lesson: Lesson;
  files: LessonFile[];
  links: LessonLink[];
}

function collect(ws: Workspace, predicate: (l: Lesson) => boolean): RepeatItem[] {
  const byCourse = new Map(ws.courses.map((c) => [c.id, c]));
  const filesByLesson = new Map<string, LessonFile[]>();
  const linksByLesson = new Map<string, LessonLink[]>();
  ws.files.forEach((f) => {
    const arr = filesByLesson.get(f.lesson_id) || [];
    arr.push(f);
    filesByLesson.set(f.lesson_id, arr);
  });
  ws.links.forEach((l) => {
    const arr = linksByLesson.get(l.lesson_id) || [];
    arr.push(l);
    linksByLesson.set(l.lesson_id, arr);
  });
  const out: RepeatItem[] = [];
  ws.lessons
    .filter(predicate)
    .sort((a, b) => new Date(b.lesson_date).getTime() - new Date(a.lesson_date).getTime())
    .forEach((lesson) => {
      const course = byCourse.get(lesson.course_id);
      if (!course) return;
      out.push({
        course,
        lesson,
        files: filesByLesson.get(lesson.id) || [],
        links: linksByLesson.get(lesson.id) || [],
      });
    });
  return out;
}

function itemLines(it: RepeatItem): string[] {
  const { lesson: l, course } = it;
  const lines: string[] = [];
  const marks: string[] = [];
  if (l.is_important) marks.push("★ vacib");
  marks.push((STATUS_MAP[l.status] || STATUS_MAP.unread).label);
  lines.push(
    `- **${l.title}** · ${marks.join(" · ")} · Həftə ${l.week_no} · ${fmtNumeric(
      l.lesson_date,
    )} · ${typeShort(l.lesson_type)}`,
  );
  const dl = deadlineInfo(l);
  if (dl) lines.push(`  - ⏱ ${dl.short} — ${dl.text}`);
  if (l.tldr) lines.push(`  - ${String(l.tldr).replace(/\s*\n\s*/g, " ")}`);
  it.links
    .filter((x) => !isSnippet(x))
    .forEach((x) => lines.push(`  - 🔗 ${x.label} — ${x.url}`));
  it.links
    .filter((x) => isSnippet(x))
    .forEach((x) => lines.push(`  - \`${x.snippet_lang || "kod"}\` ${x.label}`));
  if (it.files.length) {
    lines.push(
      `  - 📎 ${it.files.length} fayl: ${it.files
        .map((f) => f.file_name)
        .join(", ")}`,
    );
  }
  void course;
  return lines;
}

function groupByCourse(items: RepeatItem[], title: string): string {
  const lines: string[] = [];
  lines.push(`# ${title}`);
  lines.push("");
  lines.push(
    `_${fmtDateLong(nowISO())} tarixində SemestrHub-dan çıxarıldı · ${items.length} mövzu_`,
  );
  lines.push("");
  let current = "";
  items.forEach((it) => {
    if (current !== it.course.id) {
      current = it.course.id;
      lines.push("");
      lines.push(
        `## ${it.course.title} (${it.course.code}) — ${
          it.course.instructor || "—"
        }`,
      );
    }
    itemLines(it).forEach((l) => lines.push(l));
  });
  if (!items.length) lines.push("_Seçilmiş filtrə uyğun dərs yoxdur._");
  lines.push("");
  return lines.join("\n");
}

/** ★ Vacib və Təkrar lazımdır dərslərini Markdown kimi ixrac edir. */
export function buildRepeatMarkdown(ws: Workspace): string {
  const items = collect(
    ws,
    (l) => l.status === "review" || l.is_important,
  );
  return groupByCourse(items, `Təkrar siyahısı — ${ws.semester.title}`);
}

export function buildDeadlinesMarkdown(ws: Workspace): string {
  const items = collect(ws, (l) => !!deadlineInfo(l));
  items.sort((a, b) => {
    const da = deadlineInfo(a.lesson)?.days ?? 0;
    const db = deadlineInfo(b.lesson)?.days ?? 0;
    return da - db;
  });
  return groupByCourse(items, `Son tarixlər — ${ws.semester.title}`);
}

/** Yalnız bir fənnin təkrar siyahısı. */
export function buildCourseRepeatMarkdown(
  ws: Workspace,
  courseId: string,
): string {
  const items = collect(
    ws,
    (l) => l.course_id === courseId && (l.status === "review" || l.is_important),
  );
  const course = ws.courses.find((c) => c.id === courseId);
  return groupByCourse(
    items,
    `Təkrar siyahısı — ${course ? course.title : ws.semester.title}`,
  );
}
