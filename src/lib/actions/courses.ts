"use server";

import { STORAGE_BUCKET } from "@/lib/constants";
import { createServerSupabase, requireUser } from "@/lib/supabase/server";
import type { Course } from "@/lib/types";
import { type ActionResult, azError, dbError, fail, ok } from "./result";

export interface CourseInput {
  code: string;
  title: string;
  instructor?: string;
  color?: string;
}

function validate(input: CourseInput): string | null {
  if (!input.title || input.title.trim().length < 2)
    return "Fənn adı ən azı 2 simvol olmalıdır.";
  if (input.title.trim().length > 120) return "Fənn adı çox uzundur.";
  if (input.code && input.code.length > 24) return "Kod çox uzundur.";
  return null;
}

export async function createCourse(
  semesterId: string,
  input: CourseInput,
): Promise<ActionResult<Course>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const err = validate(input);
    if (err) return fail(err);
    if (!semesterId) return fail("Semestr tapılmadı.");

    // Semestrin cari istifadəçiyə aid olduğunu yoxla (RLS/FK pozuntusunun qarşısı).
    const { data: ownedSemester } = await supabase
      .from("semesters")
      .select("id")
      .eq("id", semesterId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!ownedSemester) return fail("Semestr tapılmadı.");

    const { data: existing } = await supabase
      .from("courses")
      .select("sort_order")
      .eq("user_id", user.id)
      .eq("semester_id", semesterId)
      .order("sort_order", { ascending: false })
      .limit(1);
    const nextOrder =
      existing && existing.length ? (existing[0].sort_order as number) + 1 : 0;

    const { data, error } = await supabase
      .from("courses")
      .insert({
        user_id: user.id,
        semester_id: semesterId,
        code: (input.code || "").trim(),
        title: input.title.trim(),
        instructor: (input.instructor || "").trim(),
        color: input.color || "#3b82f6",
        sort_order: nextOrder,
      })
      .select("*")
      .single();
    if (error)
      return fail(
        dbError({ table: "courses", op: "insert", userId: user.id }, error),
      );
    return ok(data as Course);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function updateCourse(
  id: string,
  input: CourseInput,
): Promise<ActionResult<Course>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const err = validate(input);
    if (err) return fail(err);
    const { data, error } = await supabase
      .from("courses")
      .update({
        code: (input.code || "").trim(),
        title: input.title.trim(),
        instructor: (input.instructor || "").trim(),
        color: input.color || "#3b82f6",
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error)
      return fail(
        dbError({ table: "courses", op: "update", userId: user.id }, error),
      );
    return ok(data as Course);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function deleteCourse(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();

    // Əvvəlcə faylları Storage-dən sil.
    const { data: lessons } = await supabase
      .from("lessons")
      .select("id")
      .eq("user_id", user.id)
      .eq("course_id", id);
    const lessonIds = (lessons || []).map((l: { id: string }) => l.id);
    if (lessonIds.length) {
      const { data: files } = await supabase
        .from("lesson_files")
        .select("storage_path")
        .eq("user_id", user.id)
        .in("lesson_id", lessonIds);
      const paths = (files || []).map(
        (f: { storage_path: string }) => f.storage_path,
      );
      if (paths.length) {
        await supabase.storage.from(STORAGE_BUCKET).remove(paths);
      }
    }

    const { error } = await supabase
      .from("courses")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error)
      return fail(
        dbError({ table: "courses", op: "delete", userId: user.id }, error),
      );
    return ok(undefined);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}
