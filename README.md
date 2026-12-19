# SemestrHub

Şəxsi **dərs cədvəli, jurnal və fayl idarəetməsi** tətbiqi — Next.js (App Router) +
TypeScript + Supabase (Auth, PostgreSQL, RLS, Storage) ilə hazırlanmış tam
full-stack veb tətbiq. Dizayn və UX v3 demosundan qorunub: tünd rejim default,
tək aksent rəngi, AI gradient/glassmorphism olmadan sadə və sıx interfeys.

---

## Xüsusiyyətlər

- **Auth:** E-poçt/şifrə ilə qeydiyyat, giriş, çıxış; qorunan marşrutlar (middleware).
- **Dərs cədvəli:** Həftəlik tor (otaq, müəllim, növ), bugünkü sütun, növbəti
  yaxınlaşan dərs indikatoru, kliklə jurnala keçid, tam CRUD.
- **Dərs jurnalı:** Sıx 2 sətirlik sətirlər; fənn sekmələri (mobildə üfüqi scroll);
  jurnal daxilində `Təkrar` və `Vacib` filtrləri; sətir açılanda 3 bölməli panel:
  1) TL;DR + qeyd redaktoru (avtoyadda saxlama), 2) fayllar + drag & drop,
  3) linklər və kod/SQL parçaları.
- **Fayl saxlama:** Supabase Storage private bucket, signed URL-lərlə baxış/yükləmə,
  tip + ölçü validasiyası, ad+ölçü üzrə dublikat xəbərdarlığı, silinəndə həm
  DB-dən həm Storage-dən silinmə.
- **Ctrl+K qlobal axtarış:** fənn, mövzu, qeyd, link və fayl adına görə.
- **JSON Export/Import:** bütün semestr/fənn/dərs/qeyd/link strukturunun ehtiyat
  nüsxəsi və bərpası.
- **İmtahan/Təkrar ixracı:** `★ Vacib` və `Təkrar lazımdır` dərslərini Markdown
  kimi kopyalama.
- **Offline & sync:** IndexedDB (localStorage fallback) keşi, optimistic UI,
  `updated_at` avtomatik sinxronizasiyası.
- **Tema:** Tünd/Açıq rejim, topbar-da tək tema ikonu.

---

## Texnoloji yığın

| Sahə | Texnologiya |
| --- | --- |
| Frontend | Next.js 14 (App Router), React 18, TypeScript |
| Stil | Xüsusi CSS dizayn sistemi (`src/app/globals.css`) |
| Auth | Supabase Auth (`@supabase/ssr`) |
| DB | PostgreSQL + Row Level Security |
| Fayl | Supabase Storage (private bucket) |

---

## Qovluq strukturu

```
.
├── .env.example
├── next.config.mjs
├── package.json
├── tsconfig.json
├── scripts/
│   └── seed.mjs                 # nümunə məlumat seed script
├── supabase/
│   └── migrations/
│       └── 0001_init.sql        # sxem + indekslər + RLS + Storage
└── src/
    ├── middleware.ts            # sessiya yeniləmə + marşrut qorunması
    ├── app/
    │   ├── globals.css          # dizayn sistemi (port edilmiş)
    │   ├── layout.tsx
    │   ├── page.tsx             # → /dashboard
    │   ├── (auth)/login|register
    │   └── (app)/dashboard|schedule|journal
    ├── components/
    │   ├── auth/                # AuthForm, SetupNotice
    │   ├── providers/           # Theme, Toast, Data (mərkəzi store)
    │   ├── shell/               # AppShell, Sidebar, Topbar, AccountMenu,
    │   │   └── dialogs/         #   UiProvider, CommandPalette, CRUD dialoqları
    │   ├── ui/Modal.tsx
    │   └── views/               # Overview, Schedule, Journal, lesson/*
    └── lib/
        ├── actions/             # Server Action-lar (auth, workspace, courses,
        │                        #   schedule, lessons, files, links, data)
        ├── supabase/            # client, server, middleware, env
        ├── backup.ts  cache.ts  constants.ts  files.ts  format.ts
        ├── icons.tsx  markdown.ts  semester.ts  selectors.ts  types.ts
```

---



## Test siyahısı (əsas axınlar)

**Auth**
- [ ] Qeydiyyat → e-poçt/şifrə validasiyası; uğurlu giriş `/dashboard`-a keçir.
- [ ] Səhv şifrə → Azərbaycanca xəta mesajı.
- [ ] Çıxış → `/login`; qorunan marşruta (məs. `/journal`) giriş → `/login?next=…`.
- [ ] Giriş etmiş istifadəçi `/login` açanda → `/dashboard`.

**Semestr / Fənn / Cədvəl**
- [ ] Yeni fənn yaratma, redaktə, silmə (silinəndə dərs/fayl/linklər də silinir).
- [ ] Cədvəl xanasına dərs əlavə etmə, redaktə, silmə.
- [ ] Bugünkü sütun və növbəti dərs indikatoru düzgün göstərilir.
- [ ] Semestr yaratma/aktiv etmə — cədvəl və jurnal yeni semestrə keçir.

**Jurnal**
- [ ] Fənn sekmələri scroll olunur; filtr (`Hamısı/Təkrar/Vacib`) işləyir.
- [ ] Sətir açılır → 3 bölmə panel; TL;DR/qeyd avtoyadda saxlanılır (`Yadda saxlanıldı`).
- [ ] Status popover-dən dəyişmə; ★ vacib toggle.

**Fayllar**
- [ ] Drag & drop və klik ilə yükləmə; icazəsiz tip/ölçü → xəta.
- [ ] Eyni ad+ölçü fayl → təsdiq sorğusu; təsdiqlə → yüklənir.
- [ ] Açma → signed URL; silmə → DB + Storage-dən silinir.

**Linklər / kod parçaları**
- [ ] Link əlavə etmə/silmə; kod parçası əlavə etmə, kopyalama, silmə.

**Axtarış & Data**
- [ ] `Ctrl+K` → fənn/mövzu/qeyd/link/fayl axtarışı; naviqasiya (↑/↓/Enter).
- [ ] JSON ixrac → `.json` fayl; JSON-dan bərpa → struktur əvəzlənir.
- [ ] `Təkrar ixracı` → Markdown kopyalanır/endirilir.

**Tema & Offline**
- [ ] Tema dəyişdirmə davamlıdır (yeniləmədə qalır).
- [ ] Şəbəkə kəsiləndə son keş göstərilir; yenidən qoşulanda sync olur.

---

## Təhlükəsizlik qeydləri

- Bütün cədvəllərdə **RLS aktiv**; hər istifadəçi yalnız `auth.uid() = user_id`
  olan sətirlərə çıxış əldə edir.
- Storage bucket **private**; fayl yolu `{user_id}/…` formatındadır və Storage
  siyasətləri yalnız öz qovluğuna icazə verir. Fayllar yalnız **signed URL** ilə açılır.
- Fayl validasiyası həm klientdə, həm Server Action-da aparılır.

