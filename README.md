# FlipCard

Aplikasi web card game — kartu pertanyaan (Talk) & tantangan (Action) buat ngobrol sama teman, keluarga, pasangan, atau anak. Dimainkan bareng di satu device.

## Format Kartu

Selain kartu obrolan, deck bisa berisi kartu kuis & latihan yang punya sisi jawaban. Kartu dibuka (sampul → pertanyaan), lalu dibalik sekali lagi untuk melihat jawabannya.

| Format | `card_type` | Isi `details` |
| --- | --- | --- |
| Talk / Action / Special | `talk` `action` `special` | — |
| Tanya jawab | `quiz` | `answer` |
| Pilihan ganda | `multiple_choice` | `options`, `correctIndex` |
| Mitos atau fakta | `true_false` | `isTrue` |
| Tebak clue | `clue` | `clues`, `answer` |
| Urutkan | `ordering` | `items` (urutan benar; diacak saat main) |
| Mendengar | `listening` | `questions[{question, answer}]` — teks yang dibacakan ada di `content_text` |
| Berpendapat | `opinion` | — (pernyataan ada di `content_text`; sisi Agree/Disagree diundi saat main) |

Kartu berpendapat (`opinion`, deck berjenis `berpendapat`) dibuka seperti kartu lain: sampul → pernyataan, lalu dibalik sekali lagi untuk melihat sisi yang harus dibela pembuka — AGREE atau DISAGREE, beserta frasa pembuka dalam bahasa deck. Sisinya tidak disimpan di kartu: tiap kali deck dimainkan, aplikasi mengundinya seimbang (separuh agree, separuh disagree) di `apps/web/src/lib/cards/stance.ts`. Pemain lain bebas menanggapi; kartu ini tidak dinilai.

Semua format kuis boleh punya `explanation`. Tingkat kesulitannya memakai kolom `level` (1–5 bintang). Pilihan ganda & mitos/fakta dinilai otomatis; format lain dinilai sendiri oleh pemain (Benar/Belum), dan skornya tampil di layar selesai. Bentuk `details` didefinisikan di `packages/types/src/database.ts` dan divalidasi di `apps/web/src/lib/cards/formats.ts`.

## Tech Stack

- **Monorepo**: Turborepo + pnpm
- **Frontend**: React + Vite + TypeScript + React Router
- **Backend**: TypeScript Netlify Functions (`/api/ai-access`, `/api/decks/generate`)
- **Database**: Supabase (PostgreSQL + Auth)
- **Styling**: Tailwind CSS 4 + shadcn/ui (base-nova)
- **Animasi**: Framer Motion
- **State**: Zustand dengan localStorage persistence

## Getting Started

### 1. Install dependencies

```bash
pnpm install
```

### 2. Setup Supabase

1. Buat project di [Supabase](https://supabase.com)
2. Di SQL Editor, jalankan migration: `packages/supabase/migrations/00001_initial_schema.sql`
3. Jalankan migration AI deck berurutan: `packages/supabase/migrations/00002_ai_decks.sql`, `00003_ai_access.sql`, `00004_deck_theme.sql` (warna deck), `00005_ai_quota.sql` (akses AI untuk semua akun + kuota 2 deck), lalu `20260930094439_unlimited_ai_for_zikrulihsanmd.sql` (pengecualian kuota untuk satu akun). Sampai migration terakhir dijalankan, aplikasi tetap memakai kuota bawaan. Setelah itu jalankan `00006_card_formats.sql` (format kartu kuis & mendengar) sebagai eksekusi tersendiri. Lalu `00007_deck_mode.sql` (jenis deck: ngobrol, tantangan, kuis, mendengar). Lalu `00008_deck_language.sql` (bahasa isi deck: Indonesia atau Inggris). Lalu `00009_share_links.sql` (link main tanpa akun, papan skor grup, atribusi pendaftaran — lihat [Link Main](#link-main)). Lalu `00010_credits.sql` (saldo kredit, draf deck, revisi, pesanan paket kredit — lihat [Kredit, draf & revisi](#kredit-draf--revisi)). **Jalankan `00010` sebelum mendeploy versi web yang memakainya** — generate menyimpan draf berstatus `draft`, kolom yang baru ada setelah migration ini. Lalu `00011_premium.sql` (seri premium, pembelian volume/seri, hadiah, versi pribadi, salin deck — lihat [Deck Premium](#deck-premium)), `00012_card_hidden.sql`, `00013_share_timer.sql`, `00014_opinion_cards.sql` (format kartu berpendapat) sebagai eksekusi tersendiri, dan terakhir `00015_ai_input_retention.sql` (isian bebas formulir AI dikosongkan otomatis setelah 30 hari — lihat [Retensi isian AI](#retensi-isian-ai)).
4. Lalu jalankan seed data (urut):
   - `packages/supabase/seed.sql` — kategori **Pasangan**
   - `packages/supabase/seed_anak_orang_tua.sql` — kategori **Anak & Orang Tua**
   - `packages/supabase/seed_kuis_mendengar.sql` — deck **Latihan Mendengar** dan **Uji Diri: AI Engineering** (butuh migration `00006` dan `00007`)
   - `packages/supabase/seed_english.sql` — versi English keempat deck di atas: **Couples**, **Kids & Parents**, **Listening Practice**, **Self-Test: AI Engineering** (butuh migration `00006`–`00008`)
   - `packages/supabase/seed_english_speaking.sql` — seri premium **English Speaking Practice**, 3 volume × 24 kartu (butuh migration `00011`)
   - `packages/supabase/seed_edisi_ngobrol.sql` — seri **Edisi Ngobrol**, 6 edisi × 36 kartu (butuh migration `00019`). Masuk dalam keadaan tersembunyi; cara menayangkannya ada di awal berkas. Dibangun dari `content/ngobrol/edisi.py` lewat `build.py` di folder yang sama
   - `packages/supabase/seed_jago_fokus.sql` — seri **Jago Fokus** untuk anak, 4 edisi × 30 kartu mendengar dan logika. Sama-sama masuk tersembunyi; dibangun dari `content/fokus_anak/soal.py`
   - `packages/supabase/seed_kalau_kamu.sql` — seri **Kalau Kamu, Gimana?** untuk pendidikan karakter anak, 3 edisi × 30 studi kasus. Sama-sama masuk tersembunyi; dibangun dari `content/karakter_anak/kasus.py`
   - `packages/supabase/update_kartu_ngobrol.sql` — hanya untuk database yang sudah berisi kartu lama: mengganti 297 kartu obrolan. Database baru tidak perlu
   - `packages/supabase/seed_berpendapat.sql` — deck gratis **Agree or Disagree** untuk latihan berpendapat, 3 section × 8 kartu (butuh migration `00014`, jalankan terpisah)
   - `packages/supabase/seed_cpns.sql` — seri premium **Latihan SKD CPNS** (TWK, TIU, TKP), 3 volume × 18 soal pilihan ganda berpembahasan; soal TKP berpoin 1–5. Landing page-nya di `/cpns` (butuh migration `00011`; cek harga di file sebelum dijalankan)
   - `packages/supabase/seed_cpns_kisi_2026.sql` — tambahan seri CPNS sesuai kisi-kisi KepmenPANRB 674/2026 (integritas, bela negara, bahasa Indonesia, penalaran induktif, perbandingan kuantitatif, pola simbol, jejaring & etika TIK). Jalankan setelah `seed_cpns.sql`; aman diulang
5. Salin `.env.example` ke `apps/web/.env.local`, lalu isi URL dan anon key:

```bash
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxx
VITE_TRIAL_FREE_CARDS=4   # opsional: jumlah kartu pertama tiap deck yang bisa dimainkan tanpa akun di /coba
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=xxx
```

### 2a. Setup link masuk lewat email

Login memakai Google. Pembeli tamu yang emailnya bukan akun Google masuk lewat
link sekali pakai (`signInWithOtp`), tanpa password. Pengirim bawaan Supabase hanya melayani email anggota tim, jadi
produksi butuh **Authentication → Emails → SMTP Settings** dengan SMTP sendiri.

Tautan di email dibentuk Supabase. Setel **Authentication → URL
Configuration** pada project produksi agar kembali ke origin aplikasi.

Isi di dashboard Supabase project produksi:

| Field | Nilai |
| --- | --- |
| **Site URL** | `https://flipcard.id` |
| **Redirect URLs** | `https://flipcard.id/callback`, plus `http://localhost:5173/callback` untuk dev |

Catatan penting:

- `emailRedirectTo` dari aplikasi menunjuk `/callback` pada origin tempat
  pengguna meminta link. URL itu harus ada di daftar **Redirect URLs**.
- Tautan lama berbentuk `/?code=...` masih diarahkan oleh React Router ke
  `/callback`; host yang salah pada tautan email perlu diperbaiki di dashboard.
- Tautan bawaan (`{{ .ConfirmationURL }}`) mengarah ke `supabase.co`. Setelah
  halaman `/konfirmasi` tayang di produksi, ganti `href` di template **Magic
  link** dan **Confirm sign up** menjadi
  `https://flipcard.id/konfirmasi#token_hash={{ .TokenHash }}`. Domain link jadi
  sama dengan domain pengirim, link bisa dibuka di browser lain, dan pemindai
  email tidak menghabiskan token. Jangan diganti sebelum halamannya tayang:
  tautannya akan berujung 404. Link dari Deploy Preview dan dev ikut membuka
  situs produksi.
- Setelah membayar, pembeli tamu bisa mengetik kode dari email yang sama
  (`{{ .Token }}` di kedua template). Ini satu-satunya cara masuk yang jalan di
  browser dalam aplikasi Instagram atau TikTok, karena Google menolak login dari
  sana. Tambahkan kodenya ke template sebelum merilis formulir kodenya.

### 2b. Login dengan Google

1. Buat OAuth client bertipe **Web application** di Google Cloud. Isi
   **Authorized JavaScript origins** dengan `https://flipcard.id` dan
   **Authorized redirect URIs** dengan
   `https://<project-ref>.supabase.co/auth/v1/callback` dari dashboard Supabase.
2. Di Supabase **Authentication → Providers → Google**, aktifkan provider dan
   isi Client ID serta Client Secret dari Google Cloud.
3. Pastikan `https://flipcard.id/callback` ada di **Redirect URLs** Supabase.
   Untuk dev, tambahkan `http://localhost:5173/callback`.

Supaya layar Google menampilkan `flipcard.id`, bukan `<project-ref>.supabase.co`:

1. Di OAuth client yang sama, tambahkan `https://flipcard.id/callback` ke
   **Authorized redirect URIs**. Jangan hapus URI Supabase: Deploy Preview dan
   dev masih memakainya.
2. Setelah itu, isi `VITE_GOOGLE_CLIENT_ID` di Netlify dengan Client ID yang
   sama seperti di Supabase, lalu deploy ulang. Kalau urutannya dibalik, login
   Google di produksi gagal dengan `redirect_uri_mismatch`.
3. Untuk menampilkan nama dan logo FlipCard, verifikasi branding di Google
   Cloud **Google Auth Platform → Branding**.

Mengosongkan `VITE_GOOGLE_CLIENT_ID` dan deploy ulang mengembalikan alur lama.
Kodenya di `apps/web/src/lib/google-oauth.ts`.

Tanpa variabel itu, callback Google memakai alur PKCE di browser. Client Secret hanya disimpan di
dashboard Supabase, tidak di repo atau variabel `VITE_`.

Variabel produksi `NEXT_PUBLIC_SUPABASE_URL` dan
`NEXT_PUBLIC_SUPABASE_ANON_KEY` yang lama masih dibaca sementara untuk
membantu migrasi. Nama baru yang disarankan adalah `VITE_SUPABASE_URL` dan
`VITE_SUPABASE_ANON_KEY`; kedua nilai ini masuk ke bundle browser. Untuk
Functions, setel `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di Netlify. Setelah
mengubah env build, lakukan deploy ulang.

### 2c. Setup AI (fitur generate deck)

Fitur generate mendukung dua provider. Isi salah satu (atau dua-duanya) di `apps/web/.env.local`:

```bash
# Google Gemini
GEMINI_API_KEY=xxx

# Anthropic Claude
ANTHROPIC_API_KEY=sk-ant-xxx
```

**Provider mana yang dipakai:**

1. Kalau `AI_PROVIDER` diisi (`gemini` atau `anthropic`), itu yang menang.
2. Kalau tidak, dipakai key yang tersedia — Gemini lebih dulu.

Opsional, untuk mengunci versi model:

```bash
AI_PROVIDER=gemini          # paksa provider tertentu
GEMINI_MODEL=gemini-3.6-flash
GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite   # dipakai saat model utama penuh; "none" untuk mematikan
ANTHROPIC_MODEL=claude-opus-5
```

Key hanya dipakai di Netlify Function `/api/decks/generate` dan tidak dikirim ke browser. Jangan pakai prefix `VITE_`.

### 3. Run dev server

```bash
pnpm dev
```

Buka [http://localhost:5173](http://localhost:5173). Plugin Netlify Vite
menjalankan Functions secara lokal pada origin yang sama.

### Deploy di Netlify

Gunakan base directory root repo. `netlify.toml` membangun `apps/web/dist` dan
membundel `apps/web/netlify/functions`. Rewrite `/api/*` ada di
`netlify.toml`. Rewrite halaman dibuat saat build di `dist/_redirects` dari
rute di `apps/web/src/App.tsx`; URL lain dijawab 404, jadi jangan tambahkan
`/* → /index.html`. File `apps/web/netlify.toml` dipakai plugin Netlify saat
`pnpm dev` dijalankan dari workspace web.

Halaman yang sering dibuka langsung dari iklan atau tautan punya HTML sendiri
(`entryPages()` di `vite.config.ts`): `/cpns` isinya sudah ditulis saat build
lewat `src/prerender.tsx`, dan `/seri/:slug` langsung mengunduh kode halamannya.
Komponen di halaman tema harus bisa dirender tanpa `window`.

Halaman publik baru perlu ditambahkan ke `apps/web/public/sitemap.xml`.

### Halaman kebijakan dan kontak

`/syarat`, `/privasi`, dan `/refund` publik dan ditautkan dari footer landing,
halaman Toko, dan formulir daftar. Isinya ada di
`apps/web/src/lib/legal/content.ts`; nama usaha, alamat, email dan WhatsApp
bantuan, serta tanggal kebijakan ada di `apps/web/src/lib/business.ts`. Ubah
nilai-nilai itu di sana kalau identitas usaha atau kontaknya berubah.

## Google Analytics

Kode pengirimnya hanya di `apps/web/src/lib/analytics.ts`. Selama
`VITE_GA_MEASUREMENT_ID` kosong, skrip Google tidak dimuat sama sekali.

1. Di [Google Analytics](https://analytics.google.com) buat properti (zona waktu
   Indonesia, mata uang IDR) dan data stream **Web** untuk `https://flipcard.id`.
2. Di data stream itu **matikan Enhanced measurement**. Kalau menyala, Google
   mencatat sendiri alamat asli halaman (termasuk token link main dan kode
   hadiah) dan isi link WhatsApp, serta menghitung kunjungan dua kali.
3. Isi `VITE_GA_MEASUREMENT_ID=G-...` di Netlify untuk konteks **Production**
   saja, lalu deploy ulang.
4. Supaya bisa dipakai di laporan, daftarkan custom dimension (scope Event) di
   Admin → Custom definitions: `play_source`, `deck`, `deck_mode`, `audience`,
   `error_code`; dan custom metric `duration_s`, `card_count`.

| Kejadian | Kapan |
| --- | --- |
| `page_view` | Tiap halaman dibuka. ID, token, dan kode di alamat diganti `:id`. |
| `play_start`, `play_complete` | Mulai dan selesai main, dengan asalnya (`play_source`). Deck buatan pengguna selalu tercatat `custom`. |
| `generate_deck_start`, `generate_deck_success`, `generate_deck_error` | Membuat deck AI, dengan lama tunggu dan kode errornya. |
| `revise_deck`, `revise_deck_error`, `save_deck` | Revisi dan simpan draf. |
| `view_item`, `begin_checkout`, `purchase` | Lihat seri, mulai checkout, lunas. |
| `login`, `sign_up`, `login_error` | Kembali dari Google atau link email. |
| `share`, `share_link_on`, `copy_shared_deck`, `gift_deck`, `redeem_gift` | Membagikan dan menghadiahkan deck. |

`purchase` hanya tercatat kalau pembeli kembali ke situs di perangkat yang sama
setelah lunas, jadi angka penjualan yang pasti tetap di `credit_orders`.

Jangan mengirim email, nama, isian formulir, nama deck buatan pengguna, atau ID
akun ke `track()`; Kebijakan Privasi menjanjikan hal itu.

## Struktur

```
apps/
  web/                 # Vite app dan Netlify Functions
packages/
  types/               # Shared TypeScript types
  supabase/            # SQL migrations & seed
  config/              # Shared configs
```

## Konten

| Kategori | Section |
| --- | --- |
| **Pasangan** | Warm Up · Appreciation · Deep Talk · Intimate · Future & Dreams |
| **Anak & Orang Tua** | Orang Tua & Anak · Kids & Life |

- **Orang Tua & Anak** — pertanyaan dua arah antara orang tua dan anak, plus action ringan untuk dilakukan bareng.
- **Kids & Life** — role play dan studi kasus dari cerita serta pengalaman anak di sekolah.

## Fitur MVP (Phase 1)

- [x] Auth (Google OAuth; link email sebagai cadangan pembeli tamu, tanpa password)
- [x] Browse categories
- [x] Section picker (pilih level yang mau dimainkan)
- [x] Card game session:
  - Card flip animation (ketuk untuk buka)
  - Swipe left/right untuk navigasi
  - Progress bar
  - Difficulty colors (easy/medium/hard)
  - Special cards (Free Pass, Switch, Double)
  - Completion screen
- [x] Profile + logout
- [x] Store placeholder
- [x] Generate deck pakai AI (`/create`) — kartu ditulis AI berdasarkan input user, jadi draf yang bisa direvisi lalu disimpan dengan 1 kredit

## Generate Deck dengan AI

Halaman `/create` membuat deck baru lewat LLM dengan structured output. Provider bisa Gemini (default `gemini-3.5-flash`) atau Claude (default `claude-opus-5`) — lihat setup di atas. Prompt, validasi, dan penyimpanan sama persis untuk keduanya; yang berbeda hanya file di `apps/web/src/lib/ai/providers/`.

### Kredit, draf & revisi

Sejak migration `00010`, jatah "2 deck AI per akun" diganti **saldo kredit**.
Rencana bisnisnya ada di [`docs/monetisasi.md`](docs/monetisasi.md).

| Aturan | Detail |
| --- | --- |
| Kredit awal | Akun baru dapat 2 kredit (trigger `on_auth_user_created_credits`). Akun lama dapat sisa jatah lamanya sebagai kredit. |
| 1 kredit = 1 deck jadi | Generate menghasilkan **draf** (`categories.status = 'draft'`). Kredit baru terpotong saat draf disimpan lewat tombol "Simpan & main" (`save_deck()`). |
| Syarat generate | Akses aktif, saldo ≥ 1 (atau `ai_unlimited`), tidak ada draf lain yang masih terbuka, maksimal 5 draf per 24 jam. |
| Revisi gratis | Per deck: 3x generate ulang penuh + 5x ganti kartu satuan (`/api/decks/revise`). Jatah dicatat setelah revisinya berhasil (`use_revision()`), jadi revisi gagal tidak memakan jatah. |
| Lewat batas | 1 kredit membuka jatah revisi baru (hitungan mulai dari revisi itu). |
| Paket kredit | 10 kredit Rp 25.000, dibayar lewat Midtrans atau DOKU. |

Angka aturannya ada di dua tempat dan harus diubah bersamaan:
fungsi `signup_credits()`, `free_regenerations()`, `free_card_swaps()` di
migration `00010`, dan `apps/web/src/lib/credits.ts` (yang juga berisi daftar
paket dan batas draf harian).

**Penjagaan:**

| Lapis | Yang dicegah |
| --- | --- |
| `credit_ledger` hanya bisa dibaca user; ditulis lewat fungsi `SECURITY DEFINER` atau service_role | user menambah saldonya sendiri |
| Policy insert kategori: `status = 'draft'`, jatah revisi 0, `has_ai_access()` (saldo ≥ 1) | deck tersimpan tanpa membayar |
| Privilege kolom: user hanya boleh mengubah `name`, `description`, `theme` kategori | user mengubah status atau mereset jatah revisi |
| Unique index `deck_save` per kategori dan `purchase` per pesanan, plus kunci per akun di `spend_credit()` | potongan/penambahan ganda saat dua permintaan datang bersamaan |
| `credit_orders` hanya ditulis Function memakai service_role; harga diambil dari daftar paket di server | user mengubah harga atau menandai pesanan lunas |

**Admin — tambah atau koreksi kredit manual** (mis. transfer bank):

```sql
insert into credit_ledger (user_id, delta, reason, note)
values ('<user-id>', 5, 'admin', 'transfer manual 10 Okt');

-- saldo satu akun
select coalesce(sum(delta), 0) from credit_ledger where user_id = '<user-id>';
```

`profiles.ai_enabled = false` tetap jadi sakelar pemutus untuk akun yang
menyalahgunakan fitur, dan `profiles.ai_unlimited = true` membebaskan satu
akun dari potongan kredit.

### Setup pembayaran (Midtrans)

Selama kunci Midtrans belum diset, paket kredit tampil "segera hadir" dan
checkout menolak. Untuk membukanya:

1. Di env Netlify, set `SUPABASE_SERVICE_ROLE_KEY` (dari Supabase → Project
   Settings → API) dan `MIDTRANS_SERVER_KEY` (dari dashboard Midtrans). Pakai
   kunci sandbox dulu; `MIDTRANS_PRODUCTION=true` hanya untuk transaksi
   sungguhan, dan tanpa itu hanya email di `PAYMENT_TEST_EMAILS` yang bisa
   membeli. Jangan beri prefix `VITE_`.
2. Di dashboard Midtrans, isi **Payment Notification URL** dengan
   `https://flipcard.id/api/payments/midtrans`.
3. Set `VITE_CREDITS_ON_SALE=true` supaya landing dan `/coba` ikut menyebut
   paketnya bisa dibeli, lalu redeploy.

Alurnya: `/store` → `/api/credits/checkout` (pesanan dicatat, harga dari
server) → halaman bayar Midtrans → kembali ke `/store?order=<id>` →
Midtrans memanggil webhook → tanda tangan diperiksa, status diambil ulang dari
API Midtrans, nominal dicocokkan → `fulfill_credit_order()` menambah saldo
sekali saja per pesanan.

**Pesanan yang webhook-nya terlewat.** Kalau pesanan masih `pending` sekitar
satu menit setelah pembeli kembali, halamannya memanggil `/api/orders/check`:
server menanyakan statusnya ke Midtrans atau DOKU (paling sering sekali per
20 detik per pesanan). Untuk pembeli yang tidak kembali ke situs, function terjadwal
`orders-reconcile` berjalan tiap 15 menit: setiap pesanan `pending` berumur
5 menit–7 hari ditanyakan langsung ke API Midtrans dan diterapkan dengan
aturan yang sama dengan webhook (`apps/web/netlify/orders.ts`). Pesanan yang
tidak pernah punya transaksi di Midtrans ditutup `expired` setelah 24 jam.
Kalau log Netlify menampilkan `reconcile.webhook-terlewat`, periksa Payment
Notification URL di dashboard Midtrans. Scheduled function hanya berjalan di
deploy produksi, tidak di `pnpm dev`.

### Pindah ke DOKU

Pesanan baru tetap ke Midtrans sampai `PAYMENT_PROVIDER=doku` diset.

1. Ambil Client ID dan Secret Key **sandbox** dari
   [DOKU Sandbox](https://sandbox.doku.com/bo/login) (Settings → API Keys), lalu di
   deploy preview (bukan produksi) set `PAYMENT_PROVIDER=doku`,
   `DOKU_CLIENT_ID`, `DOKU_SECRET_KEY`, dan `DOKU_PRODUCTION=false`. Lakukan
   satu pembelian uji sampai pesanannya lunas. Isi juga `PAYMENT_TEST_EMAILS`
   dengan email pembeli ujinya: selama sandbox, email lain ditolak, karena
   preview memakai database live. Bayar lewat
   [simulator DOKU](https://sandbox.doku.com/integration/simulator/).
   Variabel baru berlaku setelah preview di-deploy ulang.
2. Setelah akun DOKU terverifikasi, set variabel yang sama di produksi dengan
   kunci produksi dan `DOKU_PRODUCTION=true`, lalu redeploy.
3. Di dashboard DOKU (sandbox dan live masing-masing), buka Settings → Payment
   Settings dan isi Notification URL **di setiap metode bayar yang aktif**
   dengan `https://flipcard.id/api/payments/doku`. Kalau kosong, DOKU tidak
   mengirim notifikasi sama sekali. Checkout hanya mengganti domainnya (mis. ke
   deploy preview); path-nya harus sama.
   Di sandbox (uji 23 Desember 2026, VA BCA dan Mandiri) notifikasi tetap tidak
   terkirim walau URL sudah diisi; pesanan BCA lunas lewat `orders-reconcile`.
   Di deploy preview `orders-reconcile` tidak terjadwal, jadi jalankan lewat **Run now**
   di halaman fungsinya di Netlify. Setelah pindah ke live, pastikan satu
   notifikasi benar-benar masuk (Settings → HTTP Notifications di DOKU).
4. Cara bayar yang muncul di lembar bayar FlipCard ada di
   `apps/web/src/lib/payment-methods.ts`. Pembeli memilih di sana lalu langsung
   sampai di halaman metode itu di DOKU. Setelah satu metode aktif di akun live
   (mis. QRIS), isi Notification URL-nya, ubah `active` menjadi `true`, lalu rilis.
5. Biarkan `MIDTRANS_SERVER_KEY` terpasang minimal 7 hari, supaya pesanan lama
   yang masih menunggu tetap bisa lunas. Untuk kembali ke Midtrans, hapus
   `PAYMENT_PROVIDER` lalu redeploy.

Pesanan DOKU dicari lewat `credit_orders.provider_ref` (nomor invoice `FC…`).

**Field input:**

| Field | Wajib | Keterangan |
| --- | --- | --- |
| Mau dimainkan sama siapa | ya | pasangan / sahabat / keluarga / anak & orang tua / rekan kerja / kenalan baru / lainnya |
| Nuansa | ya | santai · romantis · reflektif · seru · mendalam |
| Kedalaman | ya | ringan · sedang · dalam — menentukan sebaran `difficulty` |
| Jumlah section | ya | 2–5 |
| Kartu per section | ya | 5–15 |
| Isi kartu | ya | campuran (±⅓ action) · pertanyaan saja · **tantangan saja** |
| Sertakan kartu Special | — | default nonaktif; 1 kartu Free Pass/Switch/Double per section |
| Nama deck | — | kosong = dibuatkan AI |
| Konteks tambahan | — | maks 500 karakter, situasi spesifik pemain |
| Topik yang dihindari | — | maks 300 karakter |

**Yang dihasilkan:** satu row `categories` berstatus `draft` (`is_ai_generated = true`, `created_by = user`), N row `sections`, dan N×M row `cards`. Pemain diarahkan ke `/create/[deckId]` untuk memeriksa dan merevisi drafnya; setelah disimpan, deck bisa dimainkan lewat `/play/[deckId]`.

**Batasan:**

- Butuh saldo kredit (lihat "Kredit, draf & revisi" di atas). Generate atau revisi yang gagal tidak memotong apa pun.
- Akun yang aksesnya dicabut (`profiles.ai_enabled = false`) ditolak lebih dulu, sebelum saldo dicek.
- Output model divalidasi ulang dengan zod sebelum masuk DB; kartu `special` tanpa `special_kind` dan kartu kelebihan dibuang di server.
- Deck AI hanya terlihat oleh pembuatnya; kategori kurasi (`created_by IS NULL`) tetap publik. Dijaga di level RLS, bukan di query.
- Input user disisipkan ke prompt sebagai data, bukan instruksi, dan setiap generate dicatat di `ai_generations` (input, provider, model, token, status).

### Retensi isian AI

Isian formulir tersimpan di `ai_generations.input` karena dipakai untuk
revisi. Migration `00015` membuat `purge_ai_inputs()` yang mengosongkan
`context`, `avoid`, dan `deckName` setelah 30 hari, atau segera kalau deck-nya
sudah dihapus atau generate-nya gagal. Pilihan umum, `topic`, model, dan token
tetap disimpan untuk menghitung biaya. Jadwalnya harian lewat `pg_cron`; kalau
ekstensi itu tidak tersedia, migration hanya memberi NOTICE dan fungsinya bisa
dijalankan manual (`select public.purge_ai_inputs();`). Angka 30 hari juga ada
di `AI_INPUT_RETENTION_DAYS` (`apps/web/src/lib/business.ts`) dan di halaman
`/privasi` — ubah ketiganya bersamaan.

### Kalau formulir bikin deck tidak muncul

Cek log Netlify Functions. Helper `getAiAccess()` mencatat
penyebabnya, bukan sekadar gagal diam-diam:

| Baris log | Artinya |
| --- | --- |
| `[ai-access] gagal membaca profiles` dengan `code: 42703` | kolom `ai_enabled` tidak ada — migration `00003` belum jalan di project itu |
| `[ai-access] gagal membaca saldo kredit` | fungsi `credit_balance()` gagal dipanggil — saldo tidak terbaca, jadi ditolak. Kalau fungsinya belum ada (migration `00010` belum jalan), aplikasi memakai hitungan jatah lama |
| `[ai-access] profil tidak terlihat` | tidak ada baris `profiles` untuk `userId` tersebut. Ini **tidak** menutup akses (saldo tetap dijaga `credit_ledger`), tapi tandanya trigger pendaftaran bermasalah |
| tidak ada log sama sekali, tapi halamannya menolak | saldonya memang habis, masih ada draf terbuka, atau `ai_enabled` di-set `false` |

Saldo dan draf terbuka satu akun bisa dicek langsung:

```sql
select coalesce(sum(delta), 0) as saldo from credit_ledger where user_id = '<user-id>';
select id, name from categories where created_by = '<user-id>' and status = 'draft';
```

Setiap baris log menyertakan `supabaseHost` dan `userId`. Dua hal itu yang paling sering jadi biang masalah:

- **`supabaseHost` bukan project yang Anda kira.** `VITE_SUPABASE_URL` ditanam saat build, jadi mengubah env di hosting tanpa redeploy tidak berpengaruh. Gejalanya menipu: halaman home tetap normal karena deck bawaan bisa dibaca tanpa login.
- **`userId` bukan baris yang Anda update.** Tabel `profiles` tidak punya kolom email, jadi cocokkan lewat `auth.users`:

```sql
select u.id, u.email, (p.id is not null) as punya_baris_profil, p.ai_enabled
from auth.users u left join public.profiles p on p.id = u.id
where u.email = 'email@anda.com';
```

## Link Main

Pemilik deck custom bisa membuat **link main** dari halaman deck-nya
(`/play/:deckId`). Siapa pun yang membuka link `/main/<token>` bisa main tanpa
akun — cukup isi nama. Di akhir sesi pemain melihat skornya, **papan skor
grup** (deck kuis), tombol bagikan hasil (lembar bagikan HP, salin, WhatsApp),
dan ajakan "Bikin deck sendiri, dapat 2 kredit gratis". Pemilik bisa
mematikan link kapan saja; menyalakannya lagi memakai link yang sama.

Semua akses pemain tanpa akun lewat fungsi `SECURITY DEFINER` di migration
`00009` — kartu deck custom tetap tidak terbaca lewat RLS biasa. Rencana
lengkap (kredit, premium, Plan Host, cetak) dan query metriknya ada di
[`docs/monetisasi.md`](docs/monetisasi.md).

## Deck Premium

Seri kurasi. Seri pertama: **English Speaking Practice**, sekarang gratis
(`seed_english_speaking.sql`) — 3 volume, 24 kartu per volume: prompt
bicara, role-play, dan pola kalimat ("💡 Try: …"), dari pemula sampai
menengah atas.

| Aturan | Detail |
| --- | --- |
| Seri gratis | Seri gratis kalau semua volumenya `categories.is_free = true` (sekarang: English Speaking Practice). Semua kartunya terbuka tanpa akun dan tidak bisa dibeli; harganya tetap tersimpan tapi tidak dipakai. Butuh migration `00019_free_series.sql`. |
| Harga | `categories.price_idr` per volume dan `series.price_idr` per seri. CPNS Rp 25.000 dan Rp 49.000; seri lain Rp 15.000 per volume, Rp 25.000 sampai 35.000 per seri. Harga CPNS juga tertulis di `lib/themes/cpns.ts`. Beli seri membuka semua volume, **termasuk volume yang terbit belakangan**. |
| Preview | Tanpa membeli, hanya kartu `is_free_preview` (4 per volume) yang terbaca — dijaga RLS kartu, termasuk untuk tamu. Halaman publik `/seri/<slug>` menampilkan volume, preview gratis, dan tombol beli. |
| Hadiah | Tombol hadiah di halaman seri: pembeli membayar, mendapat kode di Toko, penerima menukarnya di `/hadiah/<kode>`. Kode yang ditukar orang yang sudah punya produknya tidak terpakai. |
| Versi pribadi | Pemilik volume bisa menyalinnya ke akun sendiri seharga 1 kredit (`personalize_premium`) lalu menambah kartu sendiri. Salinan ini ditandai `premium_copy`: tidak bisa dibagikan lewat link, disalin, atau dihadiahkan. |
| Duplikat | Deck premium tidak bisa diduplikat ke akun lain — harus beli atau dihadiahi. |

Deck custom ikut mendapat dua aturan yang tersisa dari rencana:

| Aturan | Detail |
| --- | --- |
| Duplikat ke akun lain | Pemain yang masuk bisa menyimpan deck dari link main ke akunnya, 1 kredit (`copy_shared_deck`). |
| Hadiah | Pemilik membuat kode hadiah seharga 1 kredit (`gift_custom_deck`); penerima mendapat salinannya. |

Pembelian volume/seri memakai checkout pembayaran yang sama dengan
paket kredit (`credit_orders.product_type`), dan `fulfill_order()` memberi
akses atau kode hadiah sekali saja per pesanan.

**Menguji di sesi sendiri sebelum dijual** — beri akun sendiri akses tanpa
membayar:

```sql
insert into series_purchases (user_id, series_id)
select u.id, s.id from auth.users u, series s
where u.email = 'email@anda.com' and s.slug = 'english-speaking-practice'
on conflict do nothing;
```

Menambah volume baru: insert kategori dengan `series_id` dan `volume`
berikutnya, `is_free = false`, `price_idr`, lalu tandai 3–5 kartu pertamanya
`is_free_preview = true`. Pembeli seri otomatis mendapat volume itu.

## Roadmap

- **Phase 2**: PWA, SEO landing polish, OG image
- **Phase 3**: ~~unlock flow, kategori berbayar~~ — sudah ada lewat seri premium
- **Phase 4**: Analytics, more categories, admin panel

Rencana monetisasi & viral loop yang lebih baru ada di [`docs/monetisasi.md`](docs/monetisasi.md).
