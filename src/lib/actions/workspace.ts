"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { STORAGE_BUCKET } from "@/lib/constants";
import { defaultSemesterTitle, isValidSemesterTitle } from "@/lib/semester";
import { createServerSupabase, requireUser } from "@/lib/supabase/server";
import type { Semester, Workspace } from "@/lib/types";
import { type ActionResult, azError, dbError, fail, ok } from "./result";

/** İstifadəçinin aktiv semestrini qaytarır; yoxdursa default yaradır. */
export async function ensureActiveSemester(
  supabase: SupabaseClient,
  userId: string,
): Promise<Semester> {
  const { data: active } = await supabase
    .from("semesters")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1);

  if (active && active.length) return active[0] as Semester;

  const { data: anySem } = await supabase
    .from("semesters")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1);
  if (anySem && anySem.length) {
    const s = anySem[0] as Semester;
    await supabase
      .from("semesters")
      .update({ is_active: true })
      .eq("id", s.id)
      .eq("user_id", userId);
    return { ...s, is_active: true };
  }

  const { data: created, error } = await supabase
    .from("semesters")
    .insert({ user_id: userId, title: defaultSemesterTitle(), is_active: true })
    .select("*")
    .single();
  if (error)
    throw new Error(
      dbError({ table: "semesters", op: "insert", userId }, error),
    );
  return created as Semester;
}

/** Aktiv semestrin tam iş sahəsini yükləyir. */
export async function loadWorkspace(): Promise<Workspace> {
  const user = await requireUser();
  const supabase = createServerSupabase();

  const semester = await ensureActiveSemester(supabase, user.id);

  const [
    semestersRes,
    coursesRes,
    slotsRes,
    lessonsRes,
    filesRes,
    linksRes,
    attendanceRes,
  ] = await Promise.all([
    supabase
      .from("semesters")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("courses")
      .select("*")
      .eq("user_id", user.id)
      .eq("semester_id", semester.id)
      .order("sort_order", { ascending: true }),
    supabase.from("schedule_slots").select("*").eq("user_id", user.id),
    supabase.from("lessons").select("*").eq("user_id", user.id),
    supabase.from("lesson_files").select("*").eq("user_id", user.id),
    supabase.from("lesson_links").select("*").eq("user_id", user.id),
    supabase.from("attendance_records").select("*").eq("user_id", user.id),
  ]);

  const courses = (coursesRes.data as Workspace["courses"]) || [];
  const courseIds = new Set(courses.map((c) => c.id));
  const lessons = ((lessonsRes.data as Workspace["lessons"]) || []).filter((l) =>
    courseIds.has(l.course_id),
  );
  const lessonIds = new Set(lessons.map((l) => l.id));
  const slots = ((slotsRes.data as Workspace["slots"]) || []).filter((s) =>
    courseIds.has(s.course_id),
  );
  const files = ((filesRes.data as Workspace["files"]) || []).filter((f) =>
    lessonIds.has(f.lesson_id),
  );
  const links = ((linksRes.data as Workspace["links"]) || []).filter((l) =>
    lessonIds.has(l.lesson_id),
  );
  const attendance = ((attendanceRes.data as Workspace["attendance"]) || []).filter(
    (a) => courseIds.has(a.course_id),
  );

  return {
    semesters: (semestersRes.data as Semester[]) || [semester],
    semester,
    courses,
    slots,
    lessons,
    files,
    links,
    attendance,
  };
}

/** Yalnız semestr siyahısı + aktiv semestr. */
export async function listSemesters(): Promise<ActionResult<Semester[]>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    await ensureActiveSemester(supabase, user.id);
    const { data, error } = await supabase
      .from("semesters")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });
    if (error)
      return fail(
        dbError({ table: "semesters", op: "select", userId: user.id }, error),
      );
    return ok((data as Semester[]) || []);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function createSemester(
  title: string,
): Promise<ActionResult<Semester>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const clean = String(title || "").trim();
    if (!isValidSemesterTitle(clean))
      return fail("Semestr adı 2–80 simvol arasında olmalıdır.");

    await supabase
      .from("semesters")
      .update({ is_active: false })
      .eq("user_id", user.id);

    const { data, error } = await supabase
      .from("semesters")
      .insert({ user_id: user.id, title: clean, is_active: true })
      .select("*")
      .single();
    if (error)
      return fail(
        dbError({ table: "semesters", op: "insert", userId: user.id }, error),
      );
    return ok(data as Semester);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function setActiveSemester(
  id: string,
): Promise<ActionResult<Semester>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    await supabase
      .from("semesters")
      .update({ is_active: false })
      .eq("user_id", user.id);
    const { data, error } = await supabase
      .from("semesters")
      .update({ is_active: true })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error)
      return fail(
        dbError({ table: "semesters", op: "update", userId: user.id }, error),
      );
    return ok(data as Semester);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function renameSemester(
  id: string,
  title: string,
): Promise<ActionResult<Semester>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const clean = String(title || "").trim();
    if (!isValidSemesterTitle(clean))
      return fail("Semestr adı 2–80 simvol arasında olmalıdır.");
    const { data, error } = await supabase
      .from("semesters")
      .update({ title: clean })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error)
      return fail(
        dbError({ table: "semesters", op: "update", userId: user.id }, error),
      );
    return ok(data as Semester);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function deleteSemester(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();

    // Əvvəlcə bu semestrə aid faylları Storage-dən sil.
    const { data: courses } = await supabase
      .from("courses")
      .select("id")
      .eq("user_id", user.id)
      .eq("semester_id", id);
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
        const paths = (files || []).map(
          (f: { storage_path: string }) => f.storage_path,
        );
        if (paths.length) {
          await supabase.storage.from(STORAGE_BUCKET).remove(paths);
        }
      }
    }

    const { error } = await supabase
      .from("semesters")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error)
      return fail(
        dbError({ table: "semesters", op: "delete", userId: user.id }, error),
      );

    await ensureActiveSemester(supabase, user.id);
    return ok(undefined);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}