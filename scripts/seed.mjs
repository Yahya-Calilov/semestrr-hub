// ============================================================
//  SemestrHub — seed script (nümunə məlumatlar)
//  İstifadə:
//    1) .env.local faylına SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
//       SEED_EMAIL və (istəyə görə) SEED_PASSWORD əlavə edin.
//    2) node scripts/seed.mjs
//  XƏBƏRDARLIQ: service role açarı RLS-i keçir — yalnız lokal/etibarlı
//  mühitdə istifadə edin.
// ============================================================

import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

// .env.local faylını sadə oxuyucu ilə yüklə (dotenv asılılığı olmadan).
function loadEnv() {
  const path = resolve(process.cwd(), ".env.local");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m) continue;
    const key = m[1];
    let val = m[2].trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    )
      val = val.slice(1, -1);
    if (!process.env[key]) process.env[key] = val;
  }
}
loadEnv();

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const EMAIL = process.env.SEED_EMAIL;
const PASSWORD = process.env.SEED_PASSWORD || "demo1234";

if (!URL || !SERVICE) {
  console.error(
    "Xəta: NEXT_PUBLIC_SUPABASE_URL və SUPABASE_SERVICE_ROLE_KEY tələb olunur.",
  );
  process.exit(1);
}
if (!EMAIL) {
  console.error(
    "Xəta: SEED_EMAIL təyin edin (məs. SEED_EMAIL=test@example.com).",
  );
  process.exit(1);
}

const supabase = createClient(URL, SERVICE, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const days = (n) => new Date(Date.now() - n * 86400000).toISOString();

async function ensureUser() {
  const { data, error } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const found = data.users.find(
    (u) => (u.email || "").toLowerCase() === EMAIL.toLowerCase(),
  );
  if (found) return found;
  const { data: created, error: cErr } = await supabase.auth.admin.createUser({
    email: EMAIL,
    password: PASSWORD,
    email_confirm: true,
  });
  if (cErr) throw cErr;
  console.log(`Yeni istifadəçi yaradıldı: ${EMAIL} / ${PASSWORD}`);
  return created.user;
}

async function main() {
  const user = await ensureUser();
  console.log("İstifadəçi:", user.id);

  // Mövcud semestri sil (yenidən seed üçün təmiz başlanğıc).
  await supabase.from("semesters").delete().eq("user_id", user.id);

  const { data: semester, error: sErr } = await supabase
    .from("semesters")
    .insert({
      user_id: user.id,
      title: "2026/2027 · Payız",
      is_active: true,
    })
    .select("*")
    .single();
  if (sErr) throw sErr;

  const courses = [
    { code: "INF-201", title: "Verilənlər Bazası", instructor: "Rəşad Məmmədov", color: "#3b82f6" },
    { code: "INF-215", title: "Kompüter Şəbəkələri", instructor: "Leyla Həsənova", color: "#3fb950" },
    { code: "CMP-102", title: "Alqoritmlər", instructor: "Emin Quliyev", color: "#d29922" },
    { code: "WEB-301", title: "Veb Proqramlaşdırma", instructor: "Nurlan Əliyev", color: "#a371f7" },
  ];

  for (let i = 0; i < courses.length; i++) {
    const c = courses[i];
    const { data: course, error } = await supabase
      .from("courses")
      .insert({
        user_id: user.id,
        semester_id: semester.id,
        code: c.code,
        title: c.title,
        instructor: c.instructor,
        color: c.color,
        sort_order: i,
      })
      .select("*")
      .single();
    if (error) throw error;

    // Cədvəl — həftənin müxtəlif günləri
    await supabase.from("schedule_slots").insert([
      {
        user_id: user.id,
        course_id: course.id,
        day_of_week: i % 5,
        start_time: ["09:00", "10:30", "12:10", "13:40"][i % 4],
        end_time: ["10:20", "11:50", "13:30", "15:00"][i % 4],
        room: ["214", "305", "108", "210"][i % 4],
        lesson_type: i % 2 === 0 ? "Mühazirə" : "Laboratoriya",
      },
    ]);

    // Dərslər
    const lessons = [
      { title: `${c.title} — giriş`, week: 1, d: 35, status: "done", important: false },
      { title: `${c.title} — əsas mövzular`, week: 2, d: 28, status: "done", important: false },
      { title: `${c.title} — praktika`, week: 3, d: 21, status: "review", important: true },
      { title: `${c.title} — növbəti mövzu`, week: 4, d: 14, status: "unread", important: false },
    ];
    for (const l of lessons) {
      const { data: lesson, error: lErr } = await supabase
        .from("lessons")
        .insert({
          user_id: user.id,
          course_id: course.id,
          week_no: l.week,
          lesson_date: days(l.d),
          title: l.title,
          lesson_type: "Mühazirə",
          status: l.status,
          is_important: l.important,
          deadline_text: l.important ? `Lab təhvili|${days(l.d - 3).slice(0, 10)}` : "",
          tldr: l.important
            ? "Bu mövzu imtahanda çıxır — təkrar et."
            : "Dərsin qısa xülasəsi.",
          notes_md: `# ${l.title}\n\n- Qeyd 1\n- Qeyd 2`,
        })
        .select("*")
        .single();
      if (lErr) throw lErr;

      await supabase.from("lesson_links").insert([
        {
          user_id: user.id,
          lesson_id: lesson.id,
          label: "Rəsmi sənədlər",
          url: "https://developer.mozilla.org/",
        },
      ]);
    }
  }

  console.log("Seed tamamlandı ✓");
}

main().catch((e) => {
  console.error("Seed xətası:", e.message || e);
  process.exit(1);
});
