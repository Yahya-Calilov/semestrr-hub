"use server";

import { STORAGE_BUCKET } from "@/lib/constants";
import { buildStoragePath, findDuplicate, sha256Hex, validateFile } from "@/lib/files";
import { createServerSupabase, requireUser } from "@/lib/supabase/server";
import type { LessonFile } from "@/lib/types";
import { type ActionResult, azError, dbError, fail, ok } from "./result";

/** Fayl yükləyir: validasiya → dublikat xəbərdarlığı → Storage → DB qeydi. */
export async function uploadLessonFile(
  lessonId: string,
  formData: FormData,
  allowDuplicate = false,
): Promise<ActionResult<LessonFile>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();

    const raw = formData.get("file");
    if (!raw || typeof raw === "string") return fail("Fayl seçilmədi.");
    const file = raw as File;
    if (typeof file.arrayBuffer !== "function") return fail("Fayl oxunmadı.");
    if (!lessonId) return fail("Dərs tapılmadı.");

    const check = validateFile(file.name, file.type, file.size);
    if (!check.ok) return fail(check.error || "Fayl qəbul edilmədi.");

    // Dərsin cari istifadəçiyə aid olduğunu yoxla (RLS/FK pozuntusunun qarşısı).
    const { data: ownedLesson } = await supabase
      .from("lessons")
      .select("id")
      .eq("id", lessonId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!ownedLesson) return fail("Dərs tapılmadı.");

    // Ad + ölçü üzrə dublikat yoxlaması (eyni dərs daxilində).
    if (!allowDuplicate) {
      const { data: existing } = await supabase
        .from("lesson_files")
        .select("file_name, size_bytes")
        .eq("user_id", user.id)
        .eq("lesson_id", lessonId);
      if (
        findDuplicate(
          (existing as Array<{ file_name: string; size_bytes: number }>) || [],
          file.name,
          file.size,
        )
      ) {
        return fail(
          `DUPLICATE: "${file.name}" (${file.size} bayt) bu dərsdə artıq mövcuddur.`,
        );
      }
    }

    const path = buildStoragePath(user.id, lessonId, file.name);
    const checksum = await sha256Hex(file);

    const { error: upErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(path, file, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });
    if (upErr)
      return fail(
        dbError(
          { table: "storage.lesson-files", op: "upload", userId: user.id },
          upErr,
        ),
      );

    const { data, error } = await supabase
      .from("lesson_files")
      .insert({
        user_id: user.id,
        lesson_id: lessonId,
        file_name: file.name,
        storage_path: path,
        mime_type: file.type || "application/octet-stream",
        size_bytes: file.size,
        checksum_sha256: checksum,
      })
      .select("*")
      .single();
    if (error) {
      // DB xətası olarsa Storage-dən təmizlə.
      await supabase.storage.from(STORAGE_BUCKET).remove([path]);
      return fail(
        dbError({ table: "lesson_files", op: "insert", userId: user.id }, error),
      );
    }
    return ok(data as LessonFile);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

/** Faylı Storage-dən və DB-dən silir. */
export async function deleteLessonFile(
  fileId: string,
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    const { data: row, error: getErr } = await supabase
      .from("lesson_files")
      .select("storage_path")
      .eq("user_id", user.id)
      .eq("id", fileId)
      .single();
    if (getErr)
      return fail(
        dbError({ table: "lesson_files", op: "select", userId: user.id }, getErr),
      );

    if (row?.storage_path) {
      await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([row.storage_path as string]);
    }
    const { error } = await supabase
      .from("lesson_files")
      .delete()
      .eq("id", fileId)
      .eq("user_id", user.id);
    if (error)
      return fail(
        dbError({ table: "lesson_files", op: "delete", userId: user.id }, error),
      );
    return ok(undefined);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}

/** Fayl üçün qısaömürlü imzalanmış (signed) URL yaradır. */
export async function getFileSignedUrl(
  storagePath: string,
  expiresIn = 3600,
): Promise<ActionResult<string>> {
  try {
    const user = await requireUser();
    const supabase = createServerSupabase();
    // Fayl yolu {user_id}/… formatındadır — yalnız öz qovluğuna icazə ver.
    if (storagePath && !storagePath.startsWith(`${user.id}/`))
      return fail("Bu fayla giriş icazəniz yoxdur.");
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(storagePath, expiresIn);
    if (error)
      return fail(
        dbError(
          { table: "storage.lesson-files", op: "signedUrl", userId: user.id },
          error,
        ),
      );
    return ok(data.signedUrl);
  } catch (e) {
    return fail(azError((e as Error).message));
  }
}
