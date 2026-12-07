-- 0003_seed_config.sql — Invite Milestone 1: seed konfigurasi
-- Sumber: PLAN.md Bagian 14.7 (package_configs.limits & app_config,
-- termasuk draft_limits) dan Bagian 6 (harga & durasi perpanjangan
-- di-seed NULL — diisi admin via panel sebelum rilis Fase 1.5,
-- keputusan Syamsul 8 Des 2026).
-- Semua nilai di file ini adalah KONFIGURASI AWAL yang bisa diubah admin
-- dari panel tanpa deploy — bukan harga mati. Idempoten (ON CONFLICT).
-- Migration forward-only: tanpa DROP.

-- ============================================================
-- package_configs (limits PERSIS Bagian 14.7)
-- ============================================================
insert into public.package_configs (key, nama, harga, limits) values
  ('basic', 'Basic', 99000,
   '{"galeri_foto": 15, "video": 0, "sesi_maks": 2, "font": false, "mp3": false, "privasi": false, "masa_aktif": "12bln"}'::jsonb),
  ('pro', 'Pro', 149000,
   '{"galeri_foto": 30, "video": 1, "sesi_maks": null, "font": true, "mp3": false, "privasi": true, "masa_aktif": "12bln"}'::jsonb),
  ('premium', 'Premium', 249000,
   '{"galeri_foto": 100, "video": 1, "sesi_maks": null, "font": true, "mp3": true, "privasi": true, "masa_aktif": "selamanya"}'::jsonb)
on conflict (key) do update
  set nama = excluded.nama,
      harga = excluded.harga,
      limits = excluded.limits;

-- ============================================================
-- app_config
-- Catatan status: service_component_premium (100000) dan
-- addon_dibuatin_price (150000) adalah nilai sementara
-- *(menunggu konfirmasi)* di PLAN.md Bagian 6/14.7 — disimpan sebagai
-- konfigurasi justru agar bisa diganti tanpa deploy begitu diputuskan.
-- ============================================================
insert into public.app_config (key, value) values
  ('service_component_premium', '100000'::jsonb),
  ('addon_dibuatin_price', '150000'::jsonb),
  ('checkin_compensation', '50000'::jsonb),
  ('rsvp_default_max_persons', '5'::jsonb),
  ('refund_service_percent',
   '{"bahan_diterima": 100, "draf_pertama": 50, "revisi": 25, "publish": 0}'::jsonb),
  -- batas upload undangan DRAF (belum punya package) — cermin Basic (14.7)
  ('draft_limits',
   '{"galeri_foto": 15, "video": 0, "sesi_maks": 2, "font": false, "mp3": false, "privasi": false, "masa_aktif": null}'::jsonb),
  -- perpanjangan masa aktif (Bagian 6): SENGAJA null — harga & durasi
  -- diisi admin via panel sebelum rilis Fase 1.5; jangan karang angka di skema
  ('extension_months', 'null'::jsonb),
  ('extension_price_basic', 'null'::jsonb),
  ('extension_price_pro', 'null'::jsonb)
on conflict (key) do update
  set value = excluded.value;

-- ============================================================
-- Theme pertama: nikah minimalis modern premium (Bagian 9/14.1)
-- ============================================================
insert into public.themes (nama, slug, is_active, config) values
  ('Nikah Minimalis Modern Premium', 'nikah-minimalis-modern-premium', true, '{}'::jsonb)
on conflict (slug) do update
  set nama = excluded.nama,
      is_active = excluded.is_active;

-- ============================================================
-- music_library: data contoh DEVELOPMENT saja (judul bertanda "(dev)") —
-- lagu library produksi wajib bebas lisensi/komisi/buatan sendiri
-- (Bagian 8.14) dan diisi lewat panel admin, bukan seed ini.
-- ============================================================
insert into public.music_library (id, judul, artist, file_url, durasi_detik, is_active) values
  ('00000000-0000-0000-0000-000000000101', 'Contoh Instrumental (dev)', 'Invite Dev', 'https://example.invalid/dev/contoh-instrumental.mp3', 180, true),
  ('00000000-0000-0000-0000-000000000102', 'Contoh Akustik (dev)', 'Invite Dev', 'https://example.invalid/dev/contoh-akustik.mp3', 200, true)
on conflict (id) do nothing;
