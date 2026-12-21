-- ============================================================
--  0002_attendance.sql
--  Fənn üzrə qayıb limiti + qayıb (attendance) qeydləri.
--  2×45 dəq məntiqi: hər 45 dəq = 1 vahid; cüt dərs = 0/1/2 vahid.
-- ============================================================

-- 1) courses.absence_limit (45 dəq akademik saat vahidi ilə; NULL = limitsiz)
alter table if exists public.courses
  add column if not exists absence_limit integer;

alter table if exists public.courses
  drop constraint if exists courses_absence_limit_nonneg;

alter table if exists public.courses
  add constraint courses_absence_limit_nonneg
  check (absence_limit is null or absence_limit >= 0);

-- 2) attendance_records
create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  semester_id uuid references public.semesters (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete set null,
  lesson_date date not null,
  slot_label text not null default '',
  period_1_absent boolean not null default false,
  period_2_absent boolean not null default false,
  -- GENERATED ALWAYS ... STORED: yazılmır, DB özü hesablayır (0/1/2).
  absent_units integer generated always as (
    (case when period_1_absent then 1 else 0 end) +
    (case when period_2_absent then 1 else 0 end)
  ) stored,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- Upsert açarı: istifadəçi + fənn + tarix + slot.
create unique index if not exists attendance_records_unique_slot
  on public.attendance_records (user_id, course_id, lesson_date, slot_label);

create index if not exists attendance_records_course_idx
  on public.attendance_records (user_id, course_id);

-- 3) RLS — yalnız öz sətirlərinə çıxış.
alter table public.attendance_records enable row level security;

drop policy if exists "attendance_select_own" on public.attendance_records;
create policy "attendance_select_own" on public.attendance_records
  for select using (auth.uid() = user_id);

drop policy if exists "attendance_insert_own" on public.attendance_records;
create policy "attendance_insert_own" on public.attendance_records
  for insert with check (auth.uid() = user_id);

drop policy if exists "attendance_update_own" on public.attendance_records;
create policy "attendance_update_own" on public.attendance_records
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "attendance_delete_own" on public.attendance_records;
create policy "attendance_delete_own" on public.attendance_records
  for delete using (auth.uid() = user_id);
