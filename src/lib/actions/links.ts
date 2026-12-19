"use server";

import { normUrl } from "@/lib/format";
import { createServerSupabase, requireUser } from "@/lib/supabase/server";
import type { LessonLink } from "@/lib/types";
import { type ActionResult, azError, dbError, fail, ok } from "./result";

export interface LinkInput {
  label: string;
  url?: string;
  snippet_code?: string;
  snippet_lang?: string;
}

export async function addLessonLink(
  lessonId: string,
  input: LinkInput,
): Promise<ActionResult<LessonLink>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    if (!lessonId) return fail("Dərs tapılmadı.");
    const label = (input.label || "").trim();
    const isSnippet = !!(input.snippet_code && input.snippet_code.trim());
    if (!label && !isSnippet && !input.url)
      return fail("Başlıq və ya məzmun tələb olunur.");

    // Dərsin cari istifadəçiyə aid olduğunu yoxla (RLS/FK pozuntusunun qarşısı).
    const { data: ownedLesson } = await supabase
      .from("lessons")
      .select("id")
      .eq("id", lessonId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!ownedLesson) return fail("Dərs tapılmadı.");

    const { data, error } = await supabase
      .from("lesson_links")
      .insert({
        user_id: user.id,
        lesson_id: lessonId,
        label: label || (isSnippet ? "Kod parçası" : "Link"),
        url: isSnippet ? "" : normUrl(input.url || ""),
        snippet_code: isSnippet ? input.snippet_code!.trim() : "",
        snippet_lang: (input.snippet_lang || "").trim(),
      })
      .select("*")
      .single();
    if (error)
      return fail(
        dbError({ table: "lesson_links", op: "insert", userId: user.id }, error),
      );
    return ok(data as LessonLink);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function updateLessonLink(
  id: string,
  input: LinkInput,
): Promise<ActionResult<LessonLink>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const label = (input.label || "").trim();
    const isSnippet = !!(input.snippet_code && input.snippet_code.trim());
    const { data, error } = await supabase
      .from("lesson_links")
      .update({
        label: label || (isSnippet ? "Kod parçası" : "Link"),
        url: isSnippet ? "" : normUrl(input.url || ""),
        snippet_code: isSnippet ? input.snippet_code!.trim() : "",
        snippet_lang: (input.snippet_lang || "").trim(),
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error)
      return fail(
        dbError({ table: "lesson_links", op: "update", userId: user.id }, error),
      );
    return ok(data as LessonLink);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function deleteLessonLink(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const { error } = await supabase
      .from("lesson_links")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error)
      return fail(
        dbError({ table: "lesson_links", op: "delete", userId: user.id }, error),
      );
    return ok(undefined);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}
