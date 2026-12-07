# 11 — Spesifikasi Teknis Milestone 1 (VERBATIM)

> **Dokumen turunan PLAN.md.** Versi snapshot: 8 Desember 2026 · Tanggal sumber PLAN.md: final 7 Desember 2026, amendemen 8 Desember 2026 · Bagian PLAN.md asal: Bagian 14 — LENGKAP, verbatim, tidak diringkas
> Dokumen terkait: [02-architecture.md](02-architecture.md) · [07-guests-retention.md](07-guests-retention.md)

## 14. Lampiran Teknis Milestone 1 — Fondasi, Skema & RLS

Bagian ini adalah spesifikasi teknis yang mengikat untuk Milestone 1 (fondasi, auth, skema, RLS). Bila ada konflik redaksional dengan bagian lain di dokumen ini, ketentuan teknis di bagian ini yang dipakai untuk implementasi M1, tanpa mengubah keputusan produk di Bagian 1–13.

### 14.1 File migration

```text
supabase/migrations/
├─ 0001_core_schema.sql   # ekstensi (pgcrypto, pg_cron) + semua enum + semua tabel + index + trigger updated_at
├─ 0002_rls.sql           # RLS aktif di SEMUA tabel + policy owner-only + policy publik bersyarat kode akses
└─ 0003_seed_config.sql   # package_configs + app_config + 1 theme + music_library dev seed
```

- **0001** — tabel: `users, undangan, invitation_sections, sesi, tokoh, tamu, rsvp, rsvp_sessions, amplop_item, transaksi, service_orders, package_configs, app_config, themes, music_library, media_assets, upload_reservations, rate_limit_hits, admin_audit_logs`. Termasuk sejak M1 (tanpa UI): `tamu.checkin_code`, `tamu.token_hash`, `undangan.access_code_hash`, `upload_reservations.expires_at`, `admin_audit_logs.reason NOT NULL`, dan tipe transaksi `perpanjangan`.
- **0002** — policy default owner-only: owner hanya baris miliknya (`owner_id = auth.uid()`, atau lewat relasi undangan untuk tabel anak), admin akses penuh. Publik hanya membaca undangan berstatus `TERBIT`. Satu-satunya pemblokir data seksi di RLS adalah kode akses: policy publik `invitation_sections` mensyaratkan `access_code_hash IS NULL` (14.6); `privacy_mode = soft_lock` **tidak** menjadi syarat penolakan di policy mana pun, sesuai keputusan perilaku soft lock di Bagian 5.
- **0003** — seed konfigurasi paket & aplikasi (14.7), satu tema pertama, dan data `music_library` untuk development saja.

### 14.2 Enum Postgres lengkap

| Enum | Nilai |
|---|---|
| `user_role` | `user` · `admin` |
| `account_mode` | `mandiri` · `kirim_saja` |
| `publication_status` | `DRAF` · `TERBIT` · `DITARIK` |
| `lifecycle_status` | `AKTIF-EDIT` · `AKTIF-TERKUNCI` · `TENGGANG` · `NONAKTIF` |
| `transaction_status` | `MENUNGGU` · `LUNAS` · `KEDALUWARSA` · `GAGAL` |
| `transaction_type` | `publish` · `perpanjangan` · `refund` · `addon_dibuatin` |
| `service_order_stage` | `bahan_diterima` · `draf_pertama` · `revisi` · `publish` — persis Tabel Tahap Refund di Bagian 6 (refund jasa 100/50/25/0%) |
| `attendance_status` | `hadir` · `tidak` · `ragu` |
| `guest_sent_status` | `belum` · `sudah` |
| `privacy_mode` | `none` · `soft_lock` — independen dari `access_code_hash` (lihat 14.6) |
| `section_type` | `cover` · `pembuka` · `profil` · `sesi` · `galeri` · `timeline` · `amplop` · `rsvp` · `live_streaming` · `dresscode` · `turut_mengundang` · `info_tambahan` · `penutup` · `musik` · `pengaturan` |
| `envelope_item_type` | `bank` · `ewallet` · `qris` · `alamat_fisik` |
| `music_source` | `library` · `youtube` · `mp3_upload` |
| `media_kind` | `foto` · `audio` · `qris_image` · `og_image` |
| `media_status` | `aktif` · `karantina` · `dihapus` |
| `reservation_status` | `reserved` · `completed` · `expired` · `quarantined` |
| `package_key` | `basic` · `pro` · `premium` |

Sengaja **bukan** enum: `jenis_acara` (teks, pilihan bawaan + nilai kustom "Lainnya") dan tema — keduanya harus bisa ditambah tanpa migration. Menambah nilai enum di masa depan dilakukan lewat migration `ALTER TYPE ... ADD VALUE`; catatan ini wajib ada di README repo.

### 14.3 Slug terlarang — `src/lib/config/reserved-slugs.ts`

Daftar di Bagian 1 disimpan sebagai satu konstanta terpusat. Setiap rute top-level baru wajib didaftarkan di sini sebelum rilis, dan ditambah unit test-nya.

```ts
/**
 * Slug terlarang untuk undangan publik di /{slug}.
 * Aturan: setiap rute top-level baru WAJIB didaftarkan di sini sebelum rilis,
 * dan ditambah unit test-nya di tests/unit/slug.test.ts.
 * Entri berkarakter '.' (favicon.ico dll.) tidak akan lolos validasi slug,
 * tapi tetap dicatat sebagai pengaman rute file statis.
 */
export const RESERVED_SLUGS = [
  // Rute app
  'dashboard', 'login', 'admin', 'api', 'masuk', 'daftar', 'checkout', 'bantuan',
  'auth', 'callback', 'verifikasi-email', 'webhooks', 'og', // tambahan rute aktual M1
  // Halaman publik & legal
  'harga', 'syarat-ketentuan', 'kebijakan-privasi', 'refund', 'faq',
  'kontak', 'blog', 'tentang', 'undangan',
  // Aset & sistem
  'static', 'assets', 'preview', 'well-known',
  'favicon.ico', 'robots.txt', 'sitemap.xml',
] as const;

export const RESERVED_SLUG_SET: ReadonlySet<string> = new Set(RESERVED_SLUGS);

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUG_SET.has(slug);
}
```

### 14.4 RSVP dua tabel & validasi

RSVP + ucapan tetap satu form (Bagian 8.8), tetapi penyimpanannya dipecah dua tabel:

- **`rsvp`** — 1 baris per submission: `id · undangan_id · tamu_id (nullable) · nama · attendance (hadir/tidak/ragu) · person_count · message · is_hidden · ip_hash · created_at`.
- **`rsvp_sessions`** — junction 1 submission : banyak sesi: `id · rsvp_id → rsvp · sesi_id → sesi`. Pilihan sesi bersifat multi-select bila sesi undangan lebih dari satu.

Validasi server: `person_count` wajib saat `attendance = hadir` dan tidak boleh melebihi `min(tamu.max_persons bila ada, batas umum pemilik, bawaan 5)`; setiap baris `rsvp_sessions` hanya boleh merujuk sesi milik undangan yang sama dengan RSVP-nya.

### 14.5 Seksi modular tanpa keunikan tipe

`invitation_sections` **tidak** memakai `UNIQUE(undangan_id, type)` — tipe yang sama boleh muncul banyak kali (mis. dua blok galeri / info tambahan), dengan urutan global lewat `sort_order`. Keunikan tipe yang memang tunggal (`cover`, `penutup`, `pengaturan`) dijaga di level aplikasi, bukan constraint database.

### 14.6 Executor job berkala, rate limit, masa aktif, dan kunci privasi

- **Executor job berkala = `pg_cron`** (ekstensi Supabase), diputuskan di M1 dan ditulis di README repo. pg_cron menjalankan: transisi lifecycle masa aktif, kedaluwarsa reservasi upload (15 menit), penghapusan draft tidak aktif 90 hari, pembersihan file yatim, dan retensi data. Fungsi logika di `lib/domain` tetap murni; pg_cron hanya memanggil fungsi SQL tipis yang mencerminkannya.
- **Rate-limit store = tabel database `rate_limit_hits`** (`key, window_start, count`) dengan jendela 1 menit — bukan memori in-proses, karena serverless tidak berbagi memori. Diterapkan di `hooks.server.ts` untuk: endpoint auth, pencarian `?to=`, **dan endpoint RSVP publik** (per IP/undangan, melengkapi anti-spam di Bagian 8.8). Cukup untuk M1; jalur upgrade ke Upstash dicatat untuk nanti.
- **Masa aktif dihitung dari `sesi`:** tabel `sesi` adalah sumber kebenaran tanggal. `expires_at` dihitung ulang dari tabel sesi saat publish dan saat reschedule dengan rumus Bagian 6: masa aktif = `max(12 bulan sejak publish awal, 30 hari setelah sesi terakhir)`, dengan batas tanggal sesi terakhir ≤ 18 bulan dari publish awal. Logika di `lib/domain/lifecycle.ts`, ter-unit-test, termasuk kasus sesi kosong **dan kasus tepi Bagian 6: transisi langsung AKTIF-EDIT → TENGGANG (tanpa AKTIF-TERKUNCI) adalah transisi yang sah dan wajib lolos test, bukan ditolak mesin status**.
- **Kunci privasi dua dimensi independen, dengan perlakuan data yang berbeda tegas:**
  - `privacy_mode = soft_lock` **tidak memblokir data sama sekali.** Sesuai keputusan di Bagian 5, soft lock adalah pembatas kesopanan: data seksi **tetap dikirim** ke browser, dan perlakuannya hanya di UI/UX. Karena itu `privacy_mode` **tidak** muncul sebagai syarat penolakan di policy RLS mana pun.
  - `access_code_hash` (nullable) adalah satu-satunya pemblokir data. RLS publik atas `invitation_sections` **menolak seluruh data seksi** bila `access_code_hash` terpasang: baris seksi hanya lolos ke publik bila undangan `TERBIT` **dan** `access_code_hash IS NULL`; selebihnya data hanya dibuka lewat server setelah kode terverifikasi.
  - Keduanya independen: kode akses bisa aktif bersamaan dengan soft lock, dan yang menentukan pemblokiran data selalu `access_code_hash`, tidak pernah `privacy_mode`. Policy ini ditulis eksplisit di `0002_rls.sql`, bukan hanya guard aplikasi.
- **Guard submit RSVP pada undangan berkode akses:** endpoint RSVP adalah endpoint tulis publik, jadi pemblokiran data seksi saja tidak cukup. Bila `access_code_hash` terisi, server **menolak submit RSVP/ucapan tanpa bukti kode yang valid** — bukti berupa kode yang disertakan pada submit, atau penanda sesi tamu yang terverifikasi dari verifikasi kode pertama. Pemeriksaan ini guard server di endpoint RSVP (bukan RLS baca), dan submit-nya ikut dihitung rate limit di atas. Bila hanya soft lock yang aktif (tanpa kode akses), endpoint RSVP tidak menambah syarat apa pun.

### 14.7 Konfigurasi paket & aplikasi sejak seed M1

`package_configs.limits` (JSONB) di-seed sejak M1 agar M2/M3 tidak menambah field. Bentuk seed aktual — satu objek `limits` per baris paket:

```json
// package_configs — key: "basic", harga: 99000
{ "galeri_foto": 15, "video": 0, "sesi_maks": 2,    "font": false, "mp3": false, "privasi": false, "masa_aktif": "12bln" }
// package_configs — key: "pro", harga: 149000
{ "galeri_foto": 30, "video": 1, "sesi_maks": null, "font": true,  "mp3": false, "privasi": true,  "masa_aktif": "12bln" }
// package_configs — key: "premium", harga: 249000
{ "galeri_foto": 100, "video": 1, "sesi_maks": null, "font": true,  "mp3": true,  "privasi": true,  "masa_aktif": "selamanya" }
```

**Batas draft terpisah — `draft_limits`:** undangan berstatus `DRAF` belum memiliki `package_key` (paket baru dipilih/dibayar saat publish), jadi kuota upload draft di Bagian 1 ("ikut kuota paket terendah") tidak bisa dibaca dari `package_configs`. Rumahnya adalah kunci terpisah `draft_limits` (JSONB) di `app_config`, yang mencerminkan batas paket terendah (Basic) dan berlaku untuk **semua** undangan DRAF tanpa kecuali. Aplikasi membaca batas draft hanya dari kunci ini — tidak di-hardcode, dan admin bisa mengubahnya dari panel seperti konfigurasi lain. Bentuk seed aktual:

```json
// app_config — key: "draft_limits"
{ "galeri_foto": 15, "video": 0, "sesi_maks": 2, "font": false, "mp3": false, "privasi": false, "masa_aktif": null }
```

(`masa_aktif: null` karena draft belum punya masa aktif; batas lain persis Basic. Saat undangan publish dan `package_key` terisi, batas yang berlaku beralih ke `package_configs.limits` paketnya.)

`app_config` selebihnya memuat — semua dibaca dari database, tidak di-hardcode: komponen jasa Premium `Rp100.000` *(menunggu konfirmasi)*, add-on dibuatin `Rp150.000` *(menunggu konfirmasi)*, kompensasi check-in `Rp50.000`, batas RSVP bawaan `5`, dan peta refund jasa `{bahan_diterima: 100, draf_pertama: 50, revisi: 25, publish: 0}` persen.

### 14.8 Slug tamu & token

Dua fungsi terpisah di `lib/domain/slug.ts` / `lib/domain/guest-token.ts`:

- **Normalisasi slug tamu** — lowercase, tanda baca dibuang, spasi menjadi tanda hubung, maks 40 karakter. Ini fungsi normalisasi nama, bukan aturan slug undangan.
- **Token tamu** — 8 karakter dari alfabet 31 karakter `abcdefghjkmnpqrstuvwxyz23456789`; parsing mengambil 8 karakter setelah tanda hubung **terakhir**, sisanya slug tamu. Yang disimpan hanya `tamu.token_hash` = SHA-256 token; token mentah tidak pernah disimpan.

Unit test parsing wajib mencakup slug tamu mengandung banyak tanda hubung dan slug tamu pendek 4 karakter.

---
*Berasal dari PLAN.md — jangan diedit langsung di sini untuk keputusan produk. Jika ada konflik antara dokumen ini dan PLAN.md, PLAN.md yang menang.*
