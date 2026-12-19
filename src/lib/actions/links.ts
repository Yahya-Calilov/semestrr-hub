"use server";

import { normUrl } from "@/lib/format";
import { createServerSupabase, requireUser } from "@/lib/supabase/server";
import type { LessonLink } from "@/lib/types";
import { type ActionResult, azError, fail, ok } from "./result";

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
    if (error) return fail(azError(error.message));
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
    await requireUser();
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
      .select("*")
      .single();
    if (error) return fail(azError(error.message));
    return ok(data as LessonLink);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

export async function deleteLessonLink(id: string): Promise<ActionResult> {
  try {
    await requireUser();
    const supabase = createServerSupabase();
    const { error } = await supabase.from("lesson_links").delete().eq("id", id);
    if (error) return fail(azError(error.message));
    return ok(undefined);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}
