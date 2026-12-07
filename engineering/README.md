# Engineering — Invite

> **Derived spec — sumber keputusan: PLAN.md (dokumen master).** Dokumen-dokumen di folder ini adalah turunan teknis dari PLAN.md, bukan sumber keputusan produk. Jika ada konflik, PLAN.md menang. Setiap keputusan teknis BARU yang tidak ada di PLAN.md diberi label **[KEPUTUSAN BARU]** dan dicatat di `decisions/ADR-xxx.md`. Yang tidak ada dasarnya di PLAN.md ditulis sebagai **GAP: perlu keputusan Syamsul**.

## Setup dev

1. Prasyarat: Node LTS + pnpm, Supabase CLI, akun Supabase lokal (Docker via `supabase start`).
2. Salin `.env.example` menjadi `.env.local` dan isi nilainya (daftar lengkap: [env-vars.md](env-vars.md)). Tidak ada secret asli yang boleh masuk repo.
3. Jalankan database lokal: `supabase start`, lalu `supabase db reset` — perintah ini menjalankan migration `0001_core_schema.sql`, `0002_rls.sql`, `0003_seed_config.sql` dan seed secara berurutan (PLAN.md Bagian 14.1).
4. Jalankan aplikasi: `pnpm install && pnpm dev`.
5. Verifikasi sebelum commit: `pnpm lint`, `pnpm check`, `pnpm test` (lihat [testing-strategy.md](testing-strategy.md)).

## Cara menjalankan migration & seed

- Migration bersifat maju-saja (forward-only). Perubahan skema = migration baru bernomor berikutnya, tidak mengedit migration yang sudah terpakai.
- Seed `0003_seed_config.sql` memuat `package_configs` (termasuk `limits` per paket), `app_config` (termasuk `draft_limits`), satu tema pertama, dan data `music_library` khusus development (PLAN.md Bagian 14.7).
- **Catatan ALTER TYPE:** menambah nilai enum Postgres dilakukan lewat migration berisi `ALTER TYPE ... ADD VALUE` — nilai enum tidak bisa diubah/dihapus dengan aman, dan `ADD VALUE` tidak boleh berada di transaksi yang sama dengan pemakaian nilainya (PLAN.md Bagian 14.2).

## Keputusan infrastruktur yang sudah dikunci di PLAN.md

- **pg_cron** adalah executor job berkala: transisi lifecycle, kedaluwarsa reservasi upload 15 menit, draft tidak aktif 90 hari, pembersihan file yatim, retensi data (Bagian 14.6). pg_cron hanya memanggil fungsi SQL tipis; logika murni tetap di `lib/domain`.
- **Rate limit** memakai tabel `rate_limit_hits` (jendela 1 menit), bukan memori in-proses (Bagian 14.6).
- Upload tidak lewat server: kompresi client → signed URL → Supabase Storage (Bagian 3; detail [api/upload-flow.md](api/upload-flow.md)).

## Asumsi implementasi M1

- Semua nilai yang bertanda *(menunggu konfirmasi)* di PLAN.md dibaca dari `app_config`/`package_configs`, tidak di-hardcode (Bagian 14.7).
- RLS aktif di semua tabel sejak migration pertama; tidak ada tabel yang menunggu "RLS nanti" (Bagian 14.1).
- Auth memakai Supabase Auth (email+password & Google, identity linking aktif); gerbang verifikasi email ditegakkan di server (Bagian 4, 14.6).

## Keputusan yang menutup GAP awal (8 Des 2026)

- Provider email produksi = **Resend via SMTP**, sender `no-reply@mail.boundless.my.id` — ADR-009.
- Alarm biaya/kuota 50/75/90% = **alert bawaan Vercel + Supabase**, notifikasi ke email akun billing — ADR-010.

Tidak ada GAP terbuka yang tersisa di dokumen ini.
