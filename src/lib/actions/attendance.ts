"use server";

import { createServerSupabase, requireUser } from "@/lib/supabase/server";
import type { AttendanceRecord } from "@/lib/types";
import { type ActionResult, azError, dbError, fail, ok } from "./result";

/* ============================================================
   Qayıb (attendance) — 2×45 dəq məntiqi
   Hər 45 dəq = 1 vahid; bir cüt dərs = 0, 1 və ya 2 vahid qayıb.
   Upsert açarı: istifadəçi + fənn + tarix + slot.
   ============================================================ */

/** Tarixi "YYYY-MM-DD" formatına salır (etibarsızdırsa null). */
function normalizeDate(v: string): string | null {
  const s = String(v || "").trim();
  if (!s) return null;
  const d = new Date(s.length <= 10 ? s + "T12:00:00" : s);
  if (isNaN(d.getTime())) return null;
  const p2 = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

/**
 * Qayıb vahidini oxuyur/hesablayır.
 * `absent_units` DB-də GENERATED ALWAYS AS ... STORED sütundur — YAZILMIR;
 * yalnız oxunur, yoxdursa period bayraqlarından hesablanır (fallback).
 */
function unitsOf(r: {
  absent_units?: number | null;
  period_1_absent: boolean;
  period_2_absent: boolean;
}): number {
  const n = Number(r.absent_units);
  if (Number.isFinite(n)) return n;
  return (r.period_1_absent ? 1 : 0) + (r.period_2_absent ? 1 : 0);
}

export interface AttendanceInput {
  course_id: string;
  lesson_id?: string | null;
  /** "YYYY-MM-DD" və ya ISO sətir. */
  lesson_date: string;
  /** Slot etiketi, məs. "08:30–10:05". */
  slot_label: string;
  period_1_absent: boolean;
  period_2_absent: boolean;
  note?: string;
}

export interface AttendanceSummary {
  records: AttendanceRecord[];
  /** Fənn üzrə cəmi qayıb vahidi (45 dəq vahidi ilə). */
  total_absent_units: number;
}

function validate(input: AttendanceInput): string | null {
  if (!input.course_id) return "Fənn seçilməlidir.";
  if (!normalizeDate(input.lesson_date)) return "Tarix düzgün deyil.";
  if (!String(input.slot_label || "").trim())
    return "Dərs saatı (slot) seçilməlidir.";
  return null;
}

/** Qayıb qeyd et / yenilə — eyni gün + fənn + slot üçün mövcud sətri upsert edir. */
export async function upsertAttendance(
  input: AttendanceInput,
): Promise<ActionResult<AttendanceRecord>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const err = validate(input);
    if (err) return fail(err);

    const lessonDate = normalizeDate(input.lesson_date) as string;
    const slotLabel = String(input.slot_label).trim();
    const p1 = !!input.period_1_absent;
    const p2 = !!input.period_2_absent;

    // Fənnin cari istifadəçiyə aid olduğunu yoxla + semester_id-ni götür.
    const { data: ownedCourse } = await supabase
      .from("courses")
      .select("id, semester_id")
      .eq("id", input.course_id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!ownedCourse) return fail("Fənn tapılmadı.");

    // QEYD: `absent_units` GENERATED ALWAYS AS ... STORED sütundur — insert/update
    // payload-ına DAXİL EDİLMİR. Yalnız period bayraqları yazılır; DB özü hesablayır.
    const row = {
      user_id: user.id,
      semester_id: (ownedCourse as { semester_id: string }).semester_id,
      course_id: input.course_id,
      lesson_id: input.lesson_id || null,
      lesson_date: lessonDate,
      slot_label: slotLabel,
      period_1_absent: p1,
      period_2_absent: p2,
      note: (input.note || "").trim(),
    };

    // Eyni gün + fənn + slot üzrə mövcud sətri tap (upsert üçün).
    const { data: existing } = await supabase
      .from("attendance_records")
      .select("id")
      .eq("user_id", user.id)
      .eq("course_id", input.course_id)
      .eq("lesson_date", lessonDate)
      .eq("slot_label", slotLabel)
      .maybeSingle();

    const existingId = existing ? (existing as { id: string }).id : null;
    if (existingId) {
      const { data, error } = await supabase
        .from("attendance_records")
        .update(row)
        .eq("id", existingId)
        .eq("user_id", user.id)
        .select("*")
        .single();
      if (error)
        return fail(
          dbError(
            { table: "attendance_records", op: "update", userId: user.id },
            error,
          ),
        );
      return ok(data as AttendanceRecord);
    }

    const { data, error } = await supabase
      .from("attendance_records")
      .insert(row)
      .select("*")
      .single();
    if (error)
      return fail(
        dbError(
          { table: "attendance_records", op: "insert", userId: user.id },
          error,
        ),
      );
    return ok(data as AttendanceRecord);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

/** Fənn üzrə qayıb qeydlərini və cəmi `absent_units` sayını qaytarır. */
export async function listAttendance(
  courseId: string,
): Promise<ActionResult<AttendanceSummary>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    if (!courseId) return fail("Fənn tapılmadı.");
    const { data, error } = await supabase
      .from("attendance_records")
      .select("*")
      .eq("user_id", user.id)
      .eq("course_id", courseId)
      .order("lesson_date", { ascending: false });
    if (error)
      return fail(
        dbError(
          { table: "attendance_records", op: "select", userId: user.id },
          error,
        ),
      );
    const records = (data as AttendanceRecord[]) || [];
    const total = records.reduce((sum, r) => sum + unitsOf(r), 0);
    return ok({ records, total_absent_units: total });
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

/** Qayıb qeydini silir (yalnız öz sətri). */
export async function deleteAttendance(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const { error } = await supabase
      .from("attendance_records")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error)
      return fail(
        dbError(
          { table: "attendance_records", op: "delete", userId: user.id },
          error,
        ),
      );
    return ok(undefined);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}
