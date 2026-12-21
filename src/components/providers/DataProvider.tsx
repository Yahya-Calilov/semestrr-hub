"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { addLessonLink, deleteLessonLink, updateLessonLink, type LinkInput } from "@/lib/actions/links";
import { createCourse, deleteCourse, updateCourse, type CourseInput } from "@/lib/actions/courses";
import { createSlot, deleteSlot, updateSlot, type SlotInput } from "@/lib/actions/schedule";
import { createLesson, deleteLesson, patchLesson, updateLesson, type LessonInput } from "@/lib/actions/lessons";
import { deleteAttendance, listAttendance, upsertAttendance, type AttendanceInput } from "@/lib/actions/attendance";
import { deleteLessonFile, getFileSignedUrl, uploadLessonFile } from "@/lib/actions/files";
import {
  createSemester,
  deleteSemester,
  loadWorkspace,
  renameSemester,
  setActiveSemester,
} from "@/lib/actions/workspace";
import { exportBackup, importBackup, type ImportSummary } from "@/lib/actions/data";
import { isPlaceholderPath } from "@/lib/backup";
import {
  loadWorkspaceCache,
  readLastActivity,
  saveWorkspaceCache,
  writeLastActivity,
} from "@/lib/cache";
import { nowISO } from "@/lib/format";
import { buildRepeatMarkdown } from "@/lib/markdown";
import type {
  AttendanceRecord,
  Course,
  Lesson,
  LessonFile,
  LessonLink,
  LessonStatus,
  ScheduleSlot,
  Semester,
  Workspace,
} from "@/lib/types";
import { useToast } from "./ToastProvider";

export interface DataCtxValue {
  ws: Workspace;
  lastActivity: string;
  refresh: () => Promise<void>;
  // Fənn
  addCourse: (input: CourseInput) => Promise<Course | null>;
  editCourse: (id: string, input: CourseInput) => Promise<boolean>;
  removeCourse: (id: string) => Promise<boolean>;
  // Cədvəl
  addSlot: (input: SlotInput) => Promise<ScheduleSlot | null>;
  editSlot: (id: string, input: SlotInput) => Promise<boolean>;
  removeSlot: (id: string) => Promise<boolean>;
  // Dərs
  addLesson: (input: LessonInput) => Promise<Lesson | null>;
  editLesson: (id: string, input: LessonInput) => Promise<boolean>;
  patchLessonFields: (
    id: string,
    patch: Partial<{ status: LessonStatus; is_important: boolean; tldr: string; notes_md: string }>,
  ) => Promise<boolean>;
  removeLesson: (id: string) => Promise<boolean>;
  // Fayl
  uploadFile: (lessonId: string, file: File, allowDuplicate?: boolean) => Promise<boolean>;
  removeFile: (id: string) => Promise<boolean>;
  openFile: (file: LessonFile) => Promise<void>;
  // Link / parça
  addLink: (lessonId: string, input: LinkInput) => Promise<boolean>;
  editLink: (id: string, input: LinkInput) => Promise<boolean>;
  removeLink: (id: string) => Promise<boolean>;
  // Qayıb (attendance) — 2×45 dəq
  saveAttendance: (input: AttendanceInput) => Promise<AttendanceRecord | null>;
  removeAttendance: (id: string) => Promise<boolean>;
  refreshAttendance: (courseId: string) => Promise<void>;
  // Semestr
  addSemester: (title: string) => Promise<boolean>;
  activateSemester: (id: string) => Promise<boolean>;
  editSemester: (id: string, title: string) => Promise<boolean>;
  removeSemester: (id: string) => Promise<boolean>;
  // Data
  exportJson: () => Promise<void>;
  importJson: (text: string) => Promise<ImportSummary | null>;
  copyRepeatMarkdown: () => Promise<void>;
  downloadText: (filename: string, text: string) => void;
}

const DataCtx = createContext<DataCtxValue | null>(null);

export function useData(): DataCtxValue {
  const ctx = useContext(DataCtx);
  if (!ctx) throw new Error("useData yalnız DataProvider daxilində işləyir.");
  return ctx;
}

/** Fayl endirmə (brauzer). */
function download(filename: string, text: string, mime = "text/plain") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function slugDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function DataProvider({
  initial,
  offline = false,
  children,
}: {
  initial: Workspace;
  offline?: boolean;
  children: ReactNode;
}) {
  const { toast } = useToast();
  const router = useRouter();
  const [ws, setWs] = useState<Workspace>(initial);
  const [lastActivity, setLastActivity] = useState<string>(nowISO());
  const hydrated = useRef(false);
  // Keş yazma qapısı: oflayn yükləmə tamamlanana qədər keşi üzərinə yazmırıq.
  const [cacheReady, setCacheReady] = useState(!offline);

  const touch = useCallback(() => {
    const iso = nowISO();
    setLastActivity(iso);
    writeLastActivity(iso);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const next = await loadWorkspace();
      setWs(next);
      router.refresh();
    } catch {
      toast("Məlumatlar yenilənə bilmədi.", "danger");
    }
  }, [router, toast]);

  // İlk yükləmədə son aktivlik + (yalnız oflayn olduqda) keşi bərpa et.
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    const la = readLastActivity();
    if (la) setLastActivity(la);
    if (!offline) {
      setCacheReady(true);
      return;
    }
    void loadWorkspaceCache().then((cached) => {
      if (cached) {
        setWs(cached);
        toast("Oflayn rejim: son keşlənmiş məlumat göstərilir.", "warn");
      }
      setCacheReady(true);
      if (typeof navigator === "undefined" || navigator.onLine) void refresh();
    });
  }, [offline, refresh, toast]);

  // Şəbəkə bərpa olunduqda avtomatik yenilə.
  useEffect(() => {
    const onOnline = () => void refresh();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [refresh]);

  // İstənilən dəyişiklikdə keşi yenilə (qapı açıldıqdan sonra).
  useEffect(() => {
    if (!cacheReady) return;
    void saveWorkspaceCache(ws);
  }, [ws, cacheReady]);

  /* ---------------- Fənn ---------------- */
  const addCourse = useCallback<DataCtxValue["addCourse"]>(
    async (input) => {
      const res = await createCourse(ws.semester.id, input);
      if (!res.ok) {
        toast(res.error, "danger");
        return null;
      }
      setWs((prev) => ({ ...prev, courses: [...prev.courses, res.data] }));
      touch();
      toast("Fənn əlavə olundu.", "ok");
      return res.data;
    },
    [ws.semester.id, toast, touch],
  );

  const editCourse = useCallback<DataCtxValue["editCourse"]>(
    async (id, input) => {
      const res = await updateCourse(id, input);
      if (!res.ok) {
        toast(res.error, "danger");
        return false;
      }
      setWs((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => (c.id === id ? res.data : c)),
      }));
      touch();
      toast("Fənn yeniləndi.", "ok");
      return true;
    },
    [toast, touch],
  );

  const removeCourse = useCallback<DataCtxValue["removeCourse"]>(
    async (id) => {
      const backup = ws;
      const lessonIds = new Set(
        ws.lessons.filter((l) => l.course_id === id).map((l) => l.id),
      );
      setWs((prev) => ({
        ...prev,
        courses: prev.courses.filter((c) => c.id !== id),
        slots: prev.slots.filter((s) => s.course_id !== id),
        lessons: prev.lessons.filter((l) => l.course_id !== id),
        files: prev.files.filter((f) => !lessonIds.has(f.lesson_id)),
        links: prev.links.filter((l) => !lessonIds.has(l.lesson_id)),
      }));
      const res = await deleteCourse(id);
      if (!res.ok) {
        setWs(backup);
        toast(res.error, "danger");
        return false;
      }
      touch();
      toast("Fənn silindi.", "ok");
      return true;
    },
    [ws, toast, touch],
  );

  /* ---------------- Cədvəl ---------------- */
  const addSlot = useCallback<DataCtxValue["addSlot"]>(
    async (input) => {
      const res = await createSlot(input);
      if (!res.ok) {
        toast(res.error, "danger");
        return null;
      }
      setWs((prev) => ({ ...prev, slots: [...prev.slots, res.data] }));
      touch();
      toast("Cədvələ əlavə olundu.", "ok");
      return res.data;
    },
    [toast, touch],
  );

  const editSlot = useCallback<DataCtxValue["editSlot"]>(
    async (id, input) => {
      const res = await updateSlot(id, input);
      if (!res.ok) {
        toast(res.error, "danger");
        return false;
      }
      setWs((prev) => ({
        ...prev,
        slots: prev.slots.map((s) => (s.id === id ? res.data : s)),
      }));
      touch();
      toast("Cədvəl yeniləndi.", "ok");
      return true;
    },
    [toast, touch],
  );

  const removeSlot = useCallback<DataCtxValue["removeSlot"]>(
    async (id) => {
      const backup = ws.slots;
      setWs((prev) => ({ ...prev, slots: prev.slots.filter((s) => s.id !== id) }));
      const res = await deleteSlot(id);
      if (!res.ok) {
        setWs((prev) => ({ ...prev, slots: backup }));
        toast(res.error, "danger");
        return false;
      }
      touch();
      toast("Cədvəl qeydi silindi.", "ok");
      return true;
    },
    [ws.slots, toast, touch],
  );

  /* ---------------- Dərs ---------------- */
  const addLesson = useCallback<DataCtxValue["addLesson"]>(
    async (input) => {
      const res = await createLesson(input);
      if (!res.ok) {
        toast(res.error, "danger");
        return null;
      }
      setWs((prev) => ({ ...prev, lessons: [...prev.lessons, res.data] }));
      touch();
      toast("Dərs əlavə olundu.", "ok");
      return res.data;
    },
    [toast, touch],
  );

  const editLesson = useCallback<DataCtxValue["editLesson"]>(
    async (id, input) => {
      const res = await updateLesson(id, input);
      if (!res.ok) {
        toast(res.error, "danger");
        return false;
      }
      setWs((prev) => ({
        ...prev,
        lessons: prev.lessons.map((l) => (l.id === id ? res.data : l)),
      }));
      touch();
      toast("Dərs yeniləndi.", "ok");
      return true;
    },
    [toast, touch],
  );

  const patchLessonFields = useCallback<DataCtxValue["patchLessonFields"]>(
    async (id, patch) => {
      const backup = ws.lessons;
      setWs((prev) => ({
        ...prev,
        lessons: prev.lessons.map((l) =>
          l.id === id ? { ...l, ...patch, updated_at: nowISO() } : l,
        ),
      }));
      const res = await patchLesson(id, patch);
      if (!res.ok) {
        setWs((prev) => ({ ...prev, lessons: backup }));
        toast(res.error, "danger");
        return false;
      }
      setWs((prev) => ({
        ...prev,
        lessons: prev.lessons.map((l) => (l.id === id ? res.data : l)),
      }));
      touch();
      return true;
    },
    [ws.lessons, toast, touch],
  );

  const removeLesson = useCallback<DataCtxValue["removeLesson"]>(
    async (id) => {
      const backup = ws;
      setWs((prev) => ({
        ...prev,
        lessons: prev.lessons.filter((l) => l.id !== id),
        files: prev.files.filter((f) => f.lesson_id !== id),
        links: prev.links.filter((l) => l.lesson_id !== id),
      }));
      const res = await deleteLesson(id);
      if (!res.ok) {
        setWs(backup);
        toast(res.error, "danger");
        return false;
      }
      touch();
      toast("Dərs silindi.", "ok");
      return true;
    },
    [ws, toast, touch],
  );

  /* ---------------- Fayl ---------------- */
  const uploadFile = useCallback<DataCtxValue["uploadFile"]>(
    async (lessonId, file, allowDuplicate = false) => {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadLessonFile(lessonId, fd, allowDuplicate);
      if (!res.ok) {
        if (res.error.startsWith("DUPLICATE:")) {
          toast(
            "Eyni ad və ölçüdə fayl bu dərsdə artıq var. Yenə də yükləmək istəyirsinizsə ikinci dəfə seçin.",
            "warn",
          );
        } else {
          toast(res.error, "danger");
        }
        return false;
      }
      setWs((prev) => ({ ...prev, files: [...prev.files, res.data] }));
      touch();
      toast("Fayl yükləndi.", "ok");
      return true;
    },
    [toast, touch],
  );

  const removeFile = useCallback<DataCtxValue["removeFile"]>(
    async (id) => {
      const backup = ws.files;
      setWs((prev) => ({ ...prev, files: prev.files.filter((f) => f.id !== id) }));
      const res = await deleteLessonFile(id);
      if (!res.ok) {
        setWs((prev) => ({ ...prev, files: backup }));
        toast(res.error, "danger");
        return false;
      }
      touch();
      toast("Fayl silindi.", "ok");
      return true;
    },
    [ws.files, toast, touch],
  );

  const openFile = useCallback<DataCtxValue["openFile"]>(
    async (file) => {
      if (isPlaceholderPath(file.storage_path)) {
        toast(
          "Bu fayl JSON bərpasındandır — binar fayl mövcud deyil. Yenidən yükləyin.",
          "warn",
        );
        return;
      }
      const res = await getFileSignedUrl(file.storage_path);
      if (!res.ok) {
        toast(res.error, "danger");
        return;
      }
      window.open(res.data, "_blank", "noopener,noreferrer");
    },
    [toast],
  );

  /* ---------------- Link / parça ---------------- */
  const addLink = useCallback<DataCtxValue["addLink"]>(
    async (lessonId, input) => {
      const res = await addLessonLink(lessonId, input);
      if (!res.ok) {
        toast(res.error, "danger");
        return false;
      }
      setWs((prev) => ({ ...prev, links: [...prev.links, res.data] }));
      touch();
      return true;
    },
    [toast, touch],
  );

  const editLink = useCallback<DataCtxValue["editLink"]>(
    async (id, input) => {
      const res = await updateLessonLink(id, input);
      if (!res.ok) {
        toast(res.error, "danger");
        return false;
      }
      setWs((prev) => ({
        ...prev,
        links: prev.links.map((l) => (l.id === id ? res.data : l)),
      }));
      touch();
      return true;
    },
    [toast, touch],
  );

  const removeLink = useCallback<DataCtxValue["removeLink"]>(
    async (id) => {
      const backup = ws.links;
      setWs((prev) => ({ ...prev, links: prev.links.filter((l) => l.id !== id) }));
      const res = await deleteLessonLink(id);
      if (!res.ok) {
        setWs((prev) => ({ ...prev, links: backup }));
        toast(res.error, "danger");
        return false;
      }
      touch();
      return true;
    },
    [ws.links, toast, touch],
  );

  /* ---------------- Qayıb (attendance) ---------------- */
  const saveAttendance = useCallback<DataCtxValue["saveAttendance"]>(
    async (input) => {
      const res = await upsertAttendance(input);
      if (!res.ok) {
        toast(res.error, "danger");
        return null;
      }
      setWs((prev) => {
        // Eyni gün + fənn + slot üzrə köhnə sətirləri çıxar (upsert).
        const key = (a: AttendanceRecord) =>
          `${a.course_id}|${String(a.lesson_date).slice(0, 10)}|${a.slot_label}`;
        const target = key(res.data);
        const rest = prev.attendance.filter(
          (a) => a.id !== res.data.id && key(a) !== target,
        );
        return { ...prev, attendance: [...rest, res.data] };
      });
      touch();
      toast("Qayıb qeydi yadda saxlanıldı.", "ok");
      return res.data;
    },
    [toast, touch],
  );

  const removeAttendance = useCallback<DataCtxValue["removeAttendance"]>(
    async (id) => {
      const backup = ws.attendance;
      setWs((prev) => ({
        ...prev,
        attendance: prev.attendance.filter((a) => a.id !== id),
      }));
      const res = await deleteAttendance(id);
      if (!res.ok) {
        setWs((prev) => ({ ...prev, attendance: backup }));
        toast(res.error, "danger");
        return false;
      }
      touch();
      toast("Qayıb qeydi silindi.", "ok");
      return true;
    },
    [ws.attendance, toast, touch],
  );

  const refreshAttendance = useCallback<DataCtxValue["refreshAttendance"]>(
    async (courseId) => {
      const res = await listAttendance(courseId);
      if (!res.ok) return;
      setWs((prev) => ({
        ...prev,
        attendance: [
          ...prev.attendance.filter((a) => a.course_id !== courseId),
          ...res.data.records,
        ],
      }));
    },
    [],
  );

  /* ---------------- Semestr ---------------- */
  const addSemester = useCallback<DataCtxValue["addSemester"]>(
    async (title) => {
      const res = await createSemester(title);
      if (!res.ok) {
        toast(res.error, "danger");
        return false;
      }
      await refresh();
      toast("Yeni semestr yaradıldı.", "ok");
      return true;
    },
    [refresh, toast],
  );

  const activateSemester = useCallback<DataCtxValue["activateSemester"]>(
    async (id) => {
      const res = await setActiveSemester(id);
      if (!res.ok) {
        toast(res.error, "danger");
        return false;
      }
      await refresh();
      toast("Aktiv semestr dəyişdirildi.", "ok");
      return true;
    },
    [refresh, toast],
  );

  const editSemester = useCallback<DataCtxValue["editSemester"]>(
    async (id, title) => {
      const res = await renameSemester(id, title);
      if (!res.ok) {
        toast(res.error, "danger");
        return false;
      }
      setWs((prev) => ({
        ...prev,
        semesters: prev.semesters.map((s) => (s.id === id ? res.data : s)),
        semester: prev.semester.id === id ? res.data : prev.semester,
      }));
      touch();
      return true;
    },
    [toast, touch],
  );

  const removeSemester = useCallback<DataCtxValue["removeSemester"]>(
    async (id) => {
      const res = await deleteSemester(id);
      if (!res.ok) {
        toast(res.error, "danger");
        return false;
      }
      await refresh();
      toast("Semestr silindi.", "ok");
      return true;
    },
    [refresh, toast],
  );

  /* ---------------- Data ---------------- */
  const exportJson = useCallback<DataCtxValue["exportJson"]>(async () => {
    const res = await exportBackup();
    if (!res.ok) {
      toast(res.error, "danger");
      return;
    }
    download(`semestrhub-${slugDate()}.json`, res.data, "application/json");
    toast("JSON ixrac edildi.", "ok");
  }, [toast]);

  const importJson = useCallback<DataCtxValue["importJson"]>(
    async (text) => {
      const res = await importBackup(text);
      if (!res.ok) {
        toast(res.error, "danger");
        return null;
      }
      await refresh();
      toast(
        `Bərpa olundu: ${res.data.courses} fənn, ${res.data.lessons} dərs.`,
        "ok",
      );
      return res.data;
    },
    [refresh, toast],
  );

  const copyRepeatMarkdown = useCallback<DataCtxValue["copyRepeatMarkdown"]>(
    async () => {
      const md = buildRepeatMarkdown(ws);
      try {
        await navigator.clipboard.writeText(md);
        toast("Təkrar siyahısı kopyalandı (Markdown).", "ok");
      } catch {
        download(`tekrar-siyahi-${slugDate()}.md`, md, "text/markdown");
        toast("Təkrar siyahısı .md kimi endirildi.", "ok");
      }
    },
    [ws, toast],
  );

  const downloadText = useCallback<DataCtxValue["downloadText"]>(
    (filename, text) => download(filename, text),
    [],
  );

  const value = useMemo<DataCtxValue>(
    () => ({
      ws,
      lastActivity,
      refresh,
      addCourse,
      editCourse,
      removeCourse,
      addSlot,
      editSlot,
      removeSlot,
      addLesson,
      editLesson,
      patchLessonFields,
      removeLesson,
      uploadFile,
      removeFile,
      openFile,
      addLink,
      editLink,
      removeLink,
      saveAttendance,
      removeAttendance,
      refreshAttendance,
      addSemester,
      activateSemester,
      editSemester,
      removeSemester,
      exportJson,
      importJson,
      copyRepeatMarkdown,
      downloadText,
    }),
    [
      ws,
      lastActivity,
      refresh,
      addCourse,
      editCourse,
      removeCourse,
      addSlot,
      editSlot,
      removeSlot,
      addLesson,
      editLesson,
      patchLessonFields,
      removeLesson,
      uploadFile,
      removeFile,
      openFile,
      addLink,
      editLink,
      removeLink,
      saveAttendance,
      removeAttendance,
      refreshAttendance,
      addSemester,
      activateSemester,
      editSemester,
      removeSemester,
      exportJson,
      importJson,
      copyRepeatMarkdown,
      downloadText,
    ],
  );

  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

