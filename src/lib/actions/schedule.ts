"use server";

import { createServerSupabase, requireUser } from "@/lib/supabase/server";
import type { ScheduleSlot } from "@/lib/types";
import { type ActionResult, azError, dbError, fail, ok } from "./result";

export interface SlotInput {
  course_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room?: string;
  lesson_type?: string;
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function validate(input: SlotInput): string | null {
  if (!input.course_id) return "Fənn seçilməlidir.";
  if (
    !Number.isInteger(input.day_of_week) ||
    input.day_of_week < 0 ||
    input.day_of_week > 5
  )
    return "Gün düzgün deyil.";
  if (!TIME_RE.test(input.start_time) || !TIME_RE.test(input.end_time))
    return "Saat formatı GG:DD olmalıdır (məs. 09:00).";
  if (input.start_time >= input.end_time)
    return "Başlama saatı bitmə saatından əvvəl olmalıdır.";
  return null;
}

export async function createSlot(
  input: SlotInput,
): Promise<ActionResult<ScheduleSlot>> {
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
      .from("schedule_slots")
      .insert({
        user_id: user.id,
        course_id: input.course_id,
        day_of_week: input.day_of_week,
        start_time: input.start_time,
        end_time: input.end_time,
        room: (input.room || "").trim(),
        lesson_type: input.lesson_type || "Mühazirə",
      })
      .select("*")
      .single();
    if (error)
      return fail(
        dbError(
          { table: "schedule_slots", op: "insert", userId: user.id },
          error,
        ),
      );
    return ok(data as ScheduleSlot);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function updateSlot(
  id: string,
  input: SlotInput,
): Promise<ActionResult<ScheduleSlot>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const err = validate(input);
    if (err) return fail(err);

    const { data: ownedCourse } = await supabase
      .from("courses")
      .select("id")
      .eq("id", input.course_id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!ownedCourse) return fail("Fənn tapılmadı.");

    const { data, error } = await supabase
      .from("schedule_slots")
      .update({
        course_id: input.course_id,
        day_of_week: input.day_of_week,
        start_time: input.start_time,
        end_time: input.end_time,
        room: (input.room || "").trim(),
        lesson_type: input.lesson_type || "Mühazirə",
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error)
      return fail(
        dbError(
          { table: "schedule_slots", op: "update", userId: user.id },
          error,
        ),
      );
    return ok(data as ScheduleSlot);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function deleteSlot(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const { error } = await supabase
      .from("schedule_slots")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error)
      return fail(
        dbError(
          { table: "schedule_slots", op: "delete", userId: user.id },
          error,
        ),
      );
    return ok(undefined);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}
