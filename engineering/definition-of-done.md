# Definition of Done — Invite

> **Derived spec — sumber keputusan: PLAN.md + check gate Milestone 1 pada prompt build.** Format checklist disengaja: milestone selesai hanya bila semua kotaknya tercentang.

## Milestone 1 — Fondasi & Auth

- [ ] Repo SvelteKit + Tailwind ter-setup dengan struktur folder repo-structure.md
- [ ] `supabase db reset` bersih: migration 0001 (skema + enum), 0002 (RLS), 0003 (seed) jalan tanpa error
- [ ] RLS aktif di **semua** tabel; test RLS per tabel hijau (testing-strategy.md)
- [ ] Auth email+password & Google OAuth bekerja; identity linking: email sama = satu akun
- [ ] Gerbang verifikasi email ditegakkan di server untuk upload & publish (draft teks bebas)
- [ ] `lib/domain` murni: slug, guest-token, lifecycle, transactions, quota, retention — semua unit test wajib hijau
- [ ] Rate limit `rate_limit_hits` aktif untuk endpoint auth & pencarian `?to=`
- [ ] `pnpm lint` + `pnpm check` lolos tanpa error
- [ ] Tidak ada secret di repo; `.env.example` lengkap sesuai env-vars.md
- [ ] README memuat setup lokal, seed, aturan slug terlarang, keputusan pg_cron & rate-limit store, catatan ALTER TYPE

## Milestone 2 — Editor & Undangan

- [ ] **Review UI layout selesai dan disetujui** (syarat keras: docs/14-ui-review-pending.md — M2 tidak mulai sebelum ini)
- [ ] Editor seksi modular lengkap sesuai audit field Bagian 8; field kosong tidak dirender
- [ ] Urutan & varian seksi bisa diatur; tipe seksi berulang didukung
- [ ] Multi-sesi + tokoh generik bekerja; `expires_at` terhitung ulang dari sesi
- [ ] Template pertama (nikah minimalis modern premium) terbangun di atas seksi modular

## Milestone 3 — Halaman Publik, Upload, Checkout, Landing

- [ ] Halaman publik lengkap: cover terkunci, semua seksi, galeri + lightbox, musik, amplop + salin nomor
- [ ] Upload: kompresi WebP client, signed URL, reservasi kuota, magic bytes, karantina file terakhir — edge case upload-flow.md lolos test
- [ ] Kunci privasi dua lapis sesuai privacy-access-flow.md (soft lock UI-only; kode akses server-verified)
- [ ] RSVP + anti-spam + guard kode akses bekerja; notifikasi email pemilik terkirim
- [ ] Checkout Midtrans (sandbox) + webhook 4 syarat lolos test idempotency
- [ ] Landing + harga + S&K + kebijakan privasi + kebijakan refund tayang (syarat aktivasi Midtrans produksi)

## Kriteria rilis produksi (umum, semua milestone)

- [ ] Semua test wajib hijau; tidak ada check gate yang "ditunda"
- [ ] Tidak ada keputusan *(menunggu konfirmasi)* yang terlanjur di-hardcode — semua dari `app_config`/`package_configs`
- [ ] Audit RLS ulang lolos; tidak ada tabel tanpa policy
- [ ] Checklist runbook.md dijalankan dan ditandatangani tanggalnya
- [ ] Rollback plan untuk migration rilis ini tertulis sebelum deploy

## Jadwal DoD milestone lanjutan (DIPUTUSKAN 8 Des 2026)

DoD rinci untuk milestone lanjutan (tamu/RSVP, panel admin & dibuatin) dan Fase 1.5 **memang ditunda secara keputusan**: checklist-nya **disusun sebelum milestone terkait dimulai** — bukan saat milestone mendekat saja, dan bukan di tengah jalan — mengikuti pola yang sama seperti review UI layout yang wajib selesai sebelum M2. Ini status terjadwal, bukan GAP terbuka yang memblokir milestone mana pun.
