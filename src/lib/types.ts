/* ============================================================
   SemestrHub — verilənlər modeli (DB sxemi ilə 1:1 uyğun)
   ============================================================ */

export type LessonStatus = "unread" | "partial" | "review" | "done";

/** Jurnal filtri: Hamısı · Təkrar · Vacib */
export type JournalFilter = "all" | "review" | "important";

export type NavTab = "overview" | "schedule" | "journal";

export interface Semester {
  id: string;
  user_id: string;
  title: string;
  is_active: boolean;
  created_at: string;
}

export interface Course {
  id: string;
  semester_id: string;
  user_id: string;
  code: string;
  title: string;
  instructor: string;
  color: string;
  sort_order: number;
  /** Qayıb limiti (45 dəq akademik saat vahidi ilə). null/undefined = limitsiz. */
  absence_limit?: number | null;
}

export interface ScheduleSlot {
  id: string;
  course_id: string;
  user_id: string;
  day_of_week: number; // 0 = Bazar ertəsi ... 5 = Şənbə
  start_time: string; // "09:00"
  end_time: string; // "10:20"
  room: string;
  lesson_type: string;
}

export interface Lesson {
  id: string;
  course_id: string;
  user_id: string;
  week_no: number;
  lesson_date: string; // ISO
  title: string;
  lesson_type: string;
  status: LessonStatus;
  is_important: boolean;
  deadline_text: string;
  tldr: string;
  notes_md: string;
  updated_at: string;
}

export interface LessonFile {
  id: string;
  lesson_id: string;
  user_id: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  checksum_sha256: string;
  created_at: string;
  /** Klient tərəfdə signed URL (DB-də saxlanmır). */
  url?: string;
}

export interface LessonLink {
  id: string;
  lesson_id: string;
  user_id: string;
  label: string;
  url: string;
  snippet_code: string;
  snippet_lang: string;
}

/**
 * Qayıb (attendance) qeydi — 2×45 dəq məntiqi.
 * `lesson_date` "YYYY-MM-DD" formatında saxlanılır (upsert açarı:
 * istifadəçi + fənn + tarix + slot).
 */
export interface AttendanceRecord {
  id: string;
  user_id: string;
  semester_id: string | null;
  course_id: string;
  lesson_id: string | null;
  lesson_date: string; // "YYYY-MM-DD"
  slot_label: string; // məs. "08:30–10:05"
  period_1_absent: boolean;
  period_2_absent: boolean;
  /**
   * DB-də GENERATED ALWAYS AS ... STORED sütundur — yalnız oxunur;
   * insert/update payload-ına DAXİL EDİLMİR. 0 | 1 | 2 (hər 45 dəq = 1 vahid).
   */
  absent_units?: number;
  note: string;
  created_at: string;
}

/* --------- Birləşdirilmiş (nested) klient modeli --------- */

export interface LessonBundle extends Lesson {
  files: LessonFile[];
  links: LessonLink[];
  /** Determinist link/snippet ayrımı üçün. */
  isSnippet: (row: LessonLink) => boolean;
}

export interface CourseBundle extends Course {
  lessons: Lesson[];
  slots: ScheduleSlot[];
}

/** Bütün iş sahəsi (aktiv semestr üçün) — tək mənbə (single source of truth). */
export interface Workspace {
  semesters: Semester[];
  semester: Semester;
  courses: Course[];
  slots: ScheduleSlot[];
  lessons: Lesson[];
  files: LessonFile[];
  links: LessonLink[];
  attendance: AttendanceRecord[];
}

/** JSON export/import formatı. */
export interface BackupPayload {
  app: "semestrhub";
  version: number;
  exported_at: string;
  semester: { title: string; is_active: boolean };
  courses: Array<Course & {
    slots: ScheduleSlot[];
    lessons: Array<Lesson & { files: Omit<LessonFile, "url">[]; links: LessonLink[] }>;
  }>;
}

export interface SearchResults {
  courses: Course[];
  lessons: Array<{ lesson: Lesson; course: Course; where: string }>;
  files: Array<{ file: LessonFile; lesson: Lesson; course: Course }>;
}
