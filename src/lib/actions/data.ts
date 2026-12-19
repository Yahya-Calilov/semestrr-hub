"use server";

import { randomUUID } from "crypto";
import { IMPORT_PLACEHOLDER_PREFIX, parseBackup, toBackup } from "@/lib/backup";
import { STORAGE_BUCKET } from "@/lib/constants";
import { createServerSupabase, requireUser } from "@/lib/supabase/server";
import type { LessonStatus } from "@/lib/types";
import { type ActionResult, azError, dbError, fail, ok } from "./result";
import { loadWorkspace } from "./workspace";

const STATUSES: LessonStatus[] = ["unread", "partial", "review", "done"];

/** Aktiv semestrin tam strukturunu JSON kimi ixrac edir. */
export async function exportBackup(): Promise<ActionResult<string>> {
  try {
    const ws = await loadWorkspace();
    return ok(JSON.stringify(toBackup(ws), null, 2));
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

async function activeSemesterId(userId: string): Promise<string | null> {
  const supabase = createServerSupabase();
  const { data } = await supabase
    .from("semesters")
    .select("id")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1);
  return data && data.length ? (data[0].id as string) : null;
}

/** Aktiv semestrin mövcud məzmununu (və Storage fayllarını) təmizləyir. */
export async function clearActiveSemester(): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const semesterId = await activeSemesterId(user.id);
    if (!semesterId) return fail("Aktiv semestr tapılmadı.");
    const supabase = createServerSupabase();

    const { data: courses } = await supabase
      .from("courses")
      .select("id")
      .eq("user_id", user.id)
      .eq("semester_id", semesterId);
    const courseIds = (courses || []).map((c: { id: string }) => c.id);
    if (courseIds.length) {
      const { data: lessons } = await supabase
        .from("lessons")
        .select("id")
        .eq("user_id", user.id)
        .in("course_id", courseIds);
      const lessonIds = (lessons || []).map((l: { id: string }) => l.id);
      if (lessonIds.length) {
        const { data: files } = await supabase
          .from("lesson_files")
          .select("storage_path")
          .eq("user_id", user.id)
          .in("lesson_id", lessonIds);
        const paths = (files || [])
          .map((f: { storage_path: string }) => f.storage_path)
          .filter((p: string) => p && !p.startsWith(IMPORT_PLACEHOLDER_PREFIX));
        if (paths.length) {
          await supabase.storage.from(STORAGE_BUCKET).remove(paths);
        }
      }
      await supabase
        .from("courses")
        .delete()
        .in("id", courseIds)
        .eq("user_id", user.id);
    }
    return ok(undefined);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export interface ImportSummary {
  courses: number;
  lessons: number;
}

/** JSON ehtiyat nüsxəsini aktiv semestrə bərpa edir (mövcud məzmun əvəzlənir). */
export async function importBackup(
  json: string,
): Promise<ActionResult<ImportSummary>> {
  try {
    const parsed = parseBackup(String(json || ""));
    if (!parsed.ok || !parsed.payload)
      return fail(parsed.error || "Ehtiyat nüsxə oxunmadı.");

    const user = await requireUser();
    const cleared = await clearActiveSemester();
    if (!cleared.ok) return fail(cleared.error);
    const semesterId = await activeSemesterId(user.id);
    if (!semesterId) return fail("Aktiv semestr tapılmadı.");
    const supabase = createServerSupabase();

    let lessonCount = 0;
    let order = 0;
    for (const c of parsed.payload.courses) {
      const courseId = randomUUID();
      const { error: cErr } = await supabase.from("courses").insert({
        id: courseId,
        user_id: user.id,
        semester_id: semesterId,
        code: c.code || "",
        title: c.title || "Fənn",
        instructor: c.instructor || "",
        color: c.color || "#3b82f6",
        sort_order: order++,
      });
      if (cErr)
        return fail(
          dbError({ table: "courses", op: "insert", userId: user.id }, cErr),
        );

      for (const s of c.slots || []) {
        const { error: sErr } = await supabase
          .from("schedule_slots")
          .insert({
            user_id: user.id,
            course_id: courseId,
            day_of_week: Number(s.day_of_week) || 0,
            start_time: s.start_time || "09:00",
            end_time: s.end_time || "10:20",
            room: s.room || "",
            lesson_type: s.lesson_type || "Mühazirə",
          });
        if (sErr)
          dbError(
            { table: "schedule_slots", op: "insert", userId: user.id },
            sErr,
          );
      }

      for (const l of c.lessons || []) {
        const lessonId = randomUUID();
        const status = STATUSES.includes(l.status as LessonStatus)
          ? (l.status as LessonStatus)
          : "unread";
        const { error: lErr } = await supabase.from("lessons").insert({
          id: lessonId,
          user_id: user.id,
          course_id: courseId,
          week_no: Number(l.week_no) || 1,
          lesson_date: l.lesson_date || new Date().toISOString(),
          title: l.title || "Dərs",
          lesson_type: l.lesson_type || "Mühazirə",
          status,
          is_important: !!l.is_important,
          deadline_text: l.deadline_text || "",
          tldr: l.tldr || "",
          notes_md: l.notes_md || "",
        });
        if (lErr)
          dbError({ table: "lessons", op: "insert", userId: user.id }, lErr);
        lessonCount++;

        for (const x of l.links || []) {
          const { error: xErr } = await supabase
            .from("lesson_links")
            .insert({
              user_id: user.id,
              lesson_id: lessonId,
              label: x.label || "",
              url: x.url || "",
              snippet_code: x.snippet_code || "",
              snippet_lang: x.snippet_lang || "",
            });
          if (xErr)
            dbError(
              { table: "lesson_links", op: "insert", userId: user.id },
              xErr,
            );
        }
        for (const f of l.files || []) {
          const { error: fErr } = await supabase
            .from("lesson_files")
            .insert({
              user_id: user.id,
              lesson_id: lessonId,
              file_name: f.file_name || "fayl",
              storage_path:
                IMPORT_PLACEHOLDER_PREFIX +
                lessonId +
                "/" +
                (f.file_name || "fayl"),
              mime_type: f.mime_type || "application/octet-stream",
              size_bytes: Number(f.size_bytes) || 0,
              checksum_sha256: f.checksum_sha256 || "",
            });
          if (fErr)
            dbError(
              { table: "lesson_files", op: "insert", userId: user.id },
              fErr,
            );
        }
      }
    }

    return ok({ courses: parsed.payload.courses.length, lessons: lessonCount });
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}
