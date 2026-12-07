# Invite — Undangan Digital

Web app undangan digital untuk semua jenis acara (pernikahan, ulang tahun, aqiqah, wisuda,
kantor, reuni, dan lainnya): dashboard pemilik, halaman undangan publik, kelola tamu,
link personal bertoken, dan RSVP.

**Sumber keputusan produk: `PLAN.md`** (dokumen master di repo ini). Dokumen turunan ada di
`docs/`, spesifikasi teknis turunan di `engineering/` — bila ada konflik, PLAN.md yang menang.

> Status: **Milestone 1 (Fondasi & Auth)**. Milestone berikutnya tidak dimulai sebelum
> check gate milestone berjalan lolos dan disetujui.

## Stack

SvelteKit + Tailwind CSS · Supabase (PostgreSQL, Auth, Storage) · Deploy Vercel.

## Setup lokal

Prasyarat: Node 20+, pnpm, Docker (untuk Supabase lokal). Supabase CLI sudah termasuk sebagai devDependency repo — panggil lewat `pnpm exec supabase ...`, tidak perlu install global.

```bash
pnpm install
cp .env.example .env   # isi nilai dari `pnpm exec supabase start`
pnpm exec supabase start
pnpm exec supabase db reset   # menjalankan migration 0001 → 0002 → 0003 (termasuk seed)
pnpm dev
```

## Migration (forward-only)

- Folder `supabase/migrations/`, dijalankan berurutan oleh `pnpm exec supabase db reset` / `db push`.
- **Forward-only:** migration yang sudah terpasang tidak pernah diedit atau dihapus;
  perubahan skema selalu lewat migration baru bernomor berikutnya.
- `0001_core_schema.sql` — ekstensi, enum, tabel, index, trigger, fungsi job pg_cron,
  fungsi `hit_rate_limit`.
- `0002_rls.sql` — RLS untuk semua tabel + policy.
- `0003_seed_config.sql` — seed `package_configs`, `app_config`, tema pertama, musik dev.
- Menambah nilai enum di masa depan: migration baru berisi
  `ALTER TYPE <nama_enum> ADD VALUE '<nilai>';` — jangan membuat ulang enum.

## Aturan penting yang ditegakkan kode

- **Slug terlarang:** daftar terpusat di `src/lib/config/reserved-slugs.ts`. Setiap rute
  top-level baru wajib didaftarkan di sana **sebelum rilis** dan ditambah unit test-nya.
- **Rate limit:** tabel DB `rate_limit_hits` + fungsi SQL atomik `hit_rate_limit`
  (jendela 1 menit) — bukan memori proses. Scope: `auth`, `guest_lookup` (pencarian `?to=` ),
  `rsvp_public`.
- **Job berkala (pg_cron):** transisi lifecycle masa aktif, kedaluwarsa reservasi upload
  (15 menit), pembersihan draft tidak aktif (90 hari), file yatim, dan retensi data.
  pg_cron hanya memanggil fungsi SQL tipis yang mencerminkan logika di `src/lib/domain/`.
- **Kunci privasi dua lapis:** soft lock hanya UI/UX (data tetap dikirim); kode akses adalah
  satu-satunya pemblokir data seksi di RLS (`access_code_hash IS NOT NULL`). Bukti verifikasi
  kode berupa cookie httpOnly bertanda tangan, berbentuk session cookie (ADR-003).
- **Pembayaran:** `PAYMENT_PROVIDER=mock` selama pengembangan. **Tidak ada transaksi nyata
  tanpa izin eksplisit.** Provider produksi (Midtrans) masuk lewat adapter yang sama di M5.
- **Email:** Resend via SMTP, pengirim `no-reply@mail.boundless.my.id` (ADR-009).

## Perintah

```bash
pnpm dev        # server pengembangan
pnpm check      # svelte-check (typecheck)
pnpm lint       # eslint + prettier --check
pnpm test       # unit test domain (Vitest) di tests/unit/
pnpm build      # build produksi
```

## Struktur repo

Lihat `engineering/repo-structure.md`. Inti: logika bisnis murni di `src/lib/domain/`
(tanpa I/O — wajib unit test), akses server di `src/lib/server/`, konfigurasi di
`src/lib/config/`, rute di `src/routes/`.
