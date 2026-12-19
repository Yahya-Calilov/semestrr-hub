"use server";

import { STORAGE_BUCKET } from "@/lib/constants";
import { packDeadline } from "@/lib/format";
import { createServerSupabase, requireUser } from "@/lib/supabase/server";
import type { Lesson, LessonStatus } from "@/lib/types";
import { type ActionResult, azError, dbError, fail, ok } from "./result";

const VALID_STATUS: LessonStatus[] = ["unread", "partial", "review", "done"];

export interface LessonInput {
  course_id: string;
  week_no: number;
  lesson_date: string; // ISO
  title: string;
  lesson_type?: string;
  status?: LessonStatus;
  is_important?: boolean;
  deadline_label?: string;
  deadline_date?: string | null;
  tldr?: string;
  notes_md?: string;
}

function validate(input: LessonInput): string | null {
  if (!input.course_id) return "Fənn seçilməlidir.";
  if (!input.title || input.title.trim().length < 2)
    return "Mövzu adı ən azı 2 simvol olmalıdır.";
  if (!input.lesson_date || isNaN(new Date(input.lesson_date).getTime()))
    return "Dərs tarixi düzgün deyil.";
  if (!Number.isFinite(Number(input.week_no)) || Number(input.week_no) < 1)
    return "Həftə nömrəsi ən azı 1 olmalıdır.";
  return null;
}

function toRow(userId: string, input: LessonInput) {
  return {
    user_id: userId,
    course_id: input.course_id,
    week_no: Number(input.week_no) || 1,
    lesson_date: input.lesson_date,
    title: input.title.trim(),
    lesson_type: input.lesson_type || "Mühazirə",
    status:
      input.status && VALID_STATUS.includes(input.status)
        ? input.status
        : "unread",
    is_important: !!input.is_important,
    deadline_text: packDeadline(
      input.deadline_label || "",
      input.deadline_date || null,
    ),
    tldr: input.tldr || "",
    notes_md: input.notes_md || "",
    updated_at: new Date().toISOString(),
  };
}

export async function createLesson(
  input: LessonInput,
): Promise<ActionResult<Lesson>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const err = validate(input);
    if (err) return fail(err);

    // Fənnin cari istifadəçiyə aid olduğunu yoxla (RLS/FK pozuntusunun qarşısı).
    const { data: ownedCourse } = await supabase
      .from("courses")
      .select("id")
      .eq("id", input.course_id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!ownedCourse) return fail("Fənn tapılmadı.");

    const { data, error } = await supabase
      .from("lessons")
      .insert(toRow(user.id, input))
      .select("*")
      .single();
    if (error)
      return fail(
        dbError({ table: "lessons", op: "insert", userId: user.id }, error),
      );
    return ok(data as Lesson);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function updateLesson(
  id: string,
  input: LessonInput,
): Promise<ActionResult<Lesson>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const err = validate(input);
    if (err) return fail(err);
    const { data, error } = await supabase
      .from("lessons")
      .update(toRow(user.id, input))
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error)
      return fail(
        dbError({ table: "lessons", op: "update", userId: user.id }, error),
      );
    return ok(data as Lesson);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

/** Qismən yeniləmə (status, important, qeyd) — optimistic UI üçün. */
export async function patchLesson(
  id: string,
  patch: Partial<{
    status: LessonStatus;
    is_important: boolean;
    tldr: string;
    notes_md: string;
  }>,
): Promise<ActionResult<Lesson>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const update: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (patch.status && VALID_STATUS.includes(patch.status))
      update.status = patch.status;
    if (typeof patch.is_important === "boolean")
      update.is_important = patch.is_important;
    if (typeof patch.tldr === "string") update.tldr = patch.tldr;
    if (typeof patch.notes_md === "string") update.notes_md = patch.notes_md;

    const { data, error } = await supabase
      .from("lessons")
      .update(update)
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error)
      return fail(
        dbError({ table: "lessons", op: "update", userId: user.id }, error),
      );
    return ok(data as Lesson);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function deleteLesson(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();

    // Faylları əvvəlcə Storage-dən sil.
    const { data: files } = await supabase
      .from("lesson_files")
      .select("storage_path")
      .eq("user_id", user.id)
      .eq("lesson_id", id);
    const paths = (files || []).map(
      (f: { storage_path: string }) => f.storage_path,
    );
    if (paths.length) {
      await supabase.storage.from(STORAGE_BUCKET).remove(paths);
    }

    const { error } = await supabase
      .from("lessons")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error)
      return fail(
        dbError({ table: "lessons", op: "delete", userId: user.id }, error),
      );
    return ok(undefined);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}
