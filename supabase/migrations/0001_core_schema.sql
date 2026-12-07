-- 0001_core_schema.sql — Invite Milestone 1: skema inti
-- Sumber: PLAN.md Bagian 14 (14.1, 14.2, 14.4, 14.5, 14.6, 14.7, 14.8),
--         Bagian 2b (glosarium status), Bagian 6 (timeline masa aktif),
--         Bagian 7 (tabel retensi).
-- Migration forward-only: file ini tidak pernah diedit setelah dipakai;
-- perubahan berikutnya lewat migration baru.

-- ============================================================
-- Ekstensi
-- ============================================================
create extension if not exists pgcrypto;

-- pg_cron dibungkus DO agar migration tidak gagal total di environment
-- yang tidak menyediakan pg_cron (di Supabase tersedia).
do $$
begin
  create extension if not exists pg_cron;
exception when others then
  raise notice 'pg_cron tidak tersedia: % (jadwal job dilewati, lihat akhir file)', sqlerrm;
end $$;

-- ============================================================
-- Enum (PERSIS PLAN.md Bagian 14.2)
-- ============================================================
create type public.user_role as enum ('user', 'admin');
create type public.account_mode as enum ('mandiri', 'kirim_saja');
create type public.publication_status as enum ('DRAF', 'TERBIT', 'DITARIK');
create type public.lifecycle_status as enum ('AKTIF-EDIT', 'AKTIF-TERKUNCI', 'TENGGANG', 'NONAKTIF');
create type public.transaction_status as enum ('MENUNGGU', 'LUNAS', 'KEDALUWARSA', 'GAGAL');
create type public.transaction_type as enum ('publish', 'perpanjangan', 'refund', 'addon_dibuatin');
create type public.service_order_stage as enum ('bahan_diterima', 'draf_pertama', 'revisi', 'publish');
create type public.attendance_status as enum ('hadir', 'tidak', 'ragu');
create type public.guest_sent_status as enum ('belum', 'sudah');
create type public.privacy_mode as enum ('none', 'soft_lock');
create type public.section_type as enum (
  'cover', 'pembuka', 'profil', 'sesi', 'galeri', 'timeline', 'amplop',
  'rsvp', 'live_streaming', 'dresscode', 'turut_mengundang',
  'info_tambahan', 'penutup', 'musik', 'pengaturan'
);
create type public.envelope_item_type as enum ('bank', 'ewallet', 'qris', 'alamat_fisik');
create type public.music_source as enum ('library', 'youtube', 'mp3_upload');
create type public.media_kind as enum ('foto', 'audio', 'qris_image', 'og_image');
create type public.media_status as enum ('aktif', 'karantina', 'dihapus');
create type public.reservation_status as enum ('reserved', 'completed', 'expired', 'quarantined');
create type public.package_key as enum ('basic', 'pro', 'premium');

-- ============================================================
-- Trigger generik updated_at
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ============================================================
-- Tabel: users (profil, ekstensi auth.users — bukan penyimpan kredensial)
-- ============================================================
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  nama text,
  role public.user_role not null default 'user',
  account_mode public.account_mode not null default 'mandiri',
  email_verified_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger users_set_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

-- ============================================================
-- Tabel konfigurasi: themes, package_configs, app_config, music_library
-- ============================================================
create table public.themes (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  slug text not null unique,
  is_active boolean not null default true,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger themes_set_updated_at
  before update on public.themes
  for each row execute function public.set_updated_at();

create table public.package_configs (
  key public.package_key primary key,
  nama text not null,
  harga integer not null,
  limits jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger package_configs_set_updated_at
  before update on public.package_configs
  for each row execute function public.set_updated_at();

create table public.app_config (
  key text primary key,
  value jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger app_config_set_updated_at
  before update on public.app_config
  for each row execute function public.set_updated_at();

create table public.music_library (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  artist text,
  file_url text,
  durasi_detik integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger music_library_set_updated_at
  before update on public.music_library
  for each row execute function public.set_updated_at();

-- ============================================================
-- Tabel: undangan
-- ============================================================
create table public.undangan (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  slug text not null unique,
  judul_internal text not null,
  jenis_acara text not null,
  theme_id uuid references public.themes (id) on delete set null,
  package_id public.package_key references public.package_configs (key) on delete set null,
  status_publikasi public.publication_status not null default 'DRAF',
  -- status masa aktif hanya berlaku setelah TERBIT; null selama DRAF/DITARIK awal
  status_masa_aktif public.lifecycle_status,
  -- dua dimensi privasi yang independen (Bagian 14.6):
  privacy_mode public.privacy_mode not null default 'none',
  access_code_hash text,
  published_at timestamptz,
  publish_awal_at timestamptz,
  expires_at timestamptz,
  edit_locked_at timestamptz,
  reschedule_used boolean not null default false,
  og_image_url text,
  draft_last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger undangan_set_updated_at
  before update on public.undangan
  for each row execute function public.set_updated_at();
create index undangan_owner_id_idx on public.undangan (owner_id);
create index undangan_status_publikasi_idx on public.undangan (status_publikasi);
create index undangan_status_masa_aktif_idx on public.undangan (status_masa_aktif);
create index undangan_draft_last_active_idx on public.undangan (draft_last_active_at)
  where status_publikasi = 'DRAF';

-- ============================================================
-- Tabel anak undangan
-- ============================================================
-- TANPA unique (undangan_id, type) — Bagian 14.5: tipe boleh berulang.
create table public.invitation_sections (
  id uuid primary key default gen_random_uuid(),
  undangan_id uuid not null references public.undangan (id) on delete cascade,
  type public.section_type not null,
  sort_order integer not null default 0,
  variant text,
  is_active boolean not null default true,
  schema_version integer not null default 1,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger invitation_sections_set_updated_at
  before update on public.invitation_sections
  for each row execute function public.set_updated_at();
create index invitation_sections_undangan_idx
  on public.invitation_sections (undangan_id, sort_order);

create table public.sesi (
  id uuid primary key default gen_random_uuid(),
  undangan_id uuid not null references public.undangan (id) on delete cascade,
  nama text not null,
  tanggal date not null,
  jam_mulai time not null,
  jam_selesai time,
  timezone text not null default 'Asia/Jakarta',
  tempat text not null,
  alamat text not null,
  maps_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger sesi_set_updated_at
  before update on public.sesi
  for each row execute function public.set_updated_at();
create index sesi_undangan_idx on public.sesi (undangan_id, tanggal);

create table public.tokoh (
  id uuid primary key default gen_random_uuid(),
  undangan_id uuid not null references public.undangan (id) on delete cascade,
  peran text,
  nama text not null,
  nama_panggilan text,
  foto_url text,
  orang_tua jsonb,
  instagram text,
  deskripsi text,
  keterangan text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger tokoh_set_updated_at
  before update on public.tokoh
  for each row execute function public.set_updated_at();
create index tokoh_undangan_idx on public.tokoh (undangan_id, sort_order);

create table public.tamu (
  id uuid primary key default gen_random_uuid(),
  undangan_id uuid not null references public.undangan (id) on delete cascade,
  nama text not null,
  slug_tamu text not null,
  -- hanya SHA-256 token yang disimpan; token mentah tidak pernah disimpan (14.8)
  token_hash text not null,
  sapaan text,
  nomor_wa text,
  kategori text,
  max_persons integer,
  checkin_code text,
  sent_status public.guest_sent_status not null default 'belum',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (undangan_id, slug_tamu)
);
create trigger tamu_set_updated_at
  before update on public.tamu
  for each row execute function public.set_updated_at();
create index tamu_undangan_idx on public.tamu (undangan_id);

-- RSVP dua tabel (Bagian 14.4): 1 baris per submission + junction sesi.
create table public.rsvp (
  id uuid primary key default gen_random_uuid(),
  undangan_id uuid not null references public.undangan (id) on delete cascade,
  tamu_id uuid references public.tamu (id) on delete set null,
  nama text not null,
  attendance public.attendance_status not null,
  person_count integer,
  message text,
  is_hidden boolean not null default false,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index rsvp_undangan_idx on public.rsvp (undangan_id, created_at desc);
create index rsvp_tamu_idx on public.rsvp (tamu_id);

create table public.rsvp_sessions (
  id uuid primary key default gen_random_uuid(),
  rsvp_id uuid not null references public.rsvp (id) on delete cascade,
  sesi_id uuid not null references public.sesi (id) on delete cascade,
  unique (rsvp_id, sesi_id)
);
create index rsvp_sessions_sesi_idx on public.rsvp_sessions (sesi_id);

create table public.amplop_item (
  id uuid primary key default gen_random_uuid(),
  undangan_id uuid not null references public.undangan (id) on delete cascade,
  type public.envelope_item_type not null,
  label text,
  account_name text,
  account_number text,
  image_url text,
  alamat jsonb,
  catatan text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger amplop_item_set_updated_at
  before update on public.amplop_item
  for each row execute function public.set_updated_at();
create index amplop_item_undangan_idx on public.amplop_item (undangan_id, sort_order);

-- ============================================================
-- Transaksi, service_orders, audit
-- ============================================================
create table public.transaksi (
  id uuid primary key default gen_random_uuid(),
  -- nullable: catatan keuangan dipertahankan (teranonimkan) setelah undangan dihapus
  undangan_id uuid references public.undangan (id) on delete set null,
  user_id uuid not null references public.users (id),
  type public.transaction_type not null,
  provider text not null,
  provider_order_id text not null unique,
  amount integer not null,
  package_component integer not null default 0,
  service_component integer not null default 0,
  status public.transaction_status not null default 'MENUNGGU',
  -- refund = baris terpisah bertipe 'refund'; transaksi asal tetap LUNAS (Bagian 6)
  refund_of_id uuid references public.transaksi (id) on delete set null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger transaksi_set_updated_at
  before update on public.transaksi
  for each row execute function public.set_updated_at();
create index transaksi_undangan_idx on public.transaksi (undangan_id);
create index transaksi_user_idx on public.transaksi (user_id);
create index transaksi_refund_of_idx on public.transaksi (refund_of_id);

create table public.service_orders (
  id uuid primary key default gen_random_uuid(),
  transaksi_id uuid not null references public.transaksi (id) on delete cascade,
  undangan_id uuid not null references public.undangan (id) on delete cascade,
  stage public.service_order_stage not null default 'bahan_diterima',
  admin_id uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger service_orders_set_updated_at
  before update on public.service_orders
  for each row execute function public.set_updated_at();
create index service_orders_undangan_idx on public.service_orders (undangan_id);
create index service_orders_transaksi_idx on public.service_orders (transaksi_id);

create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.users (id) on delete set null,
  target_type text not null,
  target_id uuid not null,
  before jsonb,
  after jsonb,
  reason text not null,
  created_at timestamptz not null default now()
);
create index admin_audit_logs_target_idx on public.admin_audit_logs (target_id);
create index admin_audit_logs_admin_idx on public.admin_audit_logs (admin_id);

-- ============================================================
-- Media & reservasi upload, rate limit
-- ============================================================
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  undangan_id uuid not null references public.undangan (id) on delete cascade,
  kind public.media_kind not null,
  storage_path text not null,
  size_bytes bigint not null default 0,
  status public.media_status not null default 'aktif',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger media_assets_set_updated_at
  before update on public.media_assets
  for each row execute function public.set_updated_at();
create index media_assets_undangan_idx on public.media_assets (undangan_id, status);

create table public.upload_reservations (
  id uuid primary key default gen_random_uuid(),
  undangan_id uuid not null references public.undangan (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  declared_size bigint not null,
  kind public.media_kind not null,
  status public.reservation_status not null default 'reserved',
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger upload_reservations_set_updated_at
  before update on public.upload_reservations
  for each row execute function public.set_updated_at();
create index upload_reservations_undangan_idx
  on public.upload_reservations (undangan_id, status);
create index upload_reservations_expires_idx
  on public.upload_reservations (expires_at) where status = 'reserved';

create table public.rate_limit_hits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

-- ============================================================
-- Fungsi: rate limit atomik (Bagian 14.6)
-- Jendela 1 menit. SECURITY DEFINER karena rate_limit_hits tidak punya
-- policy untuk anon/authenticated (hanya service role, lihat 0002);
-- fungsi ini satu-satunya jalur tulis yang terkontrol.
-- ============================================================
create or replace function public.hit_rate_limit(p_key text, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into public.rate_limit_hits (key, window_start, count)
  values (p_key, date_trunc('minute', now()), 1)
  on conflict (key, window_start)
  do update set count = public.rate_limit_hits.count + 1
  returning count into v_count;
  return v_count <= p_limit;
end $$;

-- ============================================================
-- Fungsi job berkala (dipanggil pg_cron; logika TS di lib/domain
-- tetap sumber kebenaran — fungsi SQL ini mencerminkannya, Bagian 14.6)
-- ============================================================

-- Transisi lifecycle masa aktif (Bagian 6 & 2b).
-- Premium (expires_at null / masa aktif "selamanya") berhenti di
-- AKTIF-TERKUNCI dan tidak pernah masuk TENGGANG/NONAKTIF dari job ini.
create or replace function public.transition_lifecycles()
returns void
language plpgsql
as $$
begin
  -- 1) NONAKTIF: masa tenggang (30 hari setelah expires_at) sudah lewat.
  --    Berlaku juga sebagai jalan pintas dari AKTIF-EDIT/AKTIF-TERKUNCI.
  update public.undangan
     set status_masa_aktif = 'NONAKTIF'
   where status_publikasi = 'TERBIT'
     and status_masa_aktif in ('AKTIF-EDIT', 'AKTIF-TERKUNCI', 'TENGGANG')
     and expires_at is not null
     and now() > expires_at + interval '30 days';

  -- 2) TENGGANG: masa aktif berakhir. Termasuk kasus tepi Bagian 6 —
  --    transisi langsung AKTIF-EDIT -> TENGGANG tanpa AKTIF-TERKUNCI
  --    adalah sah dan ditangani di sini.
  update public.undangan
     set status_masa_aktif = 'TENGGANG'
   where status_publikasi = 'TERBIT'
     and status_masa_aktif in ('AKTIF-EDIT', 'AKTIF-TERKUNCI')
     and expires_at is not null
     and now() > expires_at;

  -- 3) AKTIF-TERKUNCI: kunci edit tercapai (30 hari setelah sesi terakhir)
  --    dan masa aktif belum berakhir.
  update public.undangan u
     set status_masa_aktif = 'AKTIF-TERKUNCI',
         edit_locked_at = coalesce(u.edit_locked_at, now())
   where u.status_publikasi = 'TERBIT'
     and u.status_masa_aktif = 'AKTIF-EDIT'
     and (u.expires_at is null or now() <= u.expires_at)
     and exists (
       select 1 from public.sesi s
        where s.undangan_id = u.id
        group by s.undangan_id
       having max(s.tanggal) + interval '30 days' < now()
     );
end $$;

-- Reservasi upload kedaluwarsa (15 menit, Bagian 14.6).
create or replace function public.expire_upload_reservations()
returns void
language plpgsql
as $$
begin
  update public.upload_reservations
     set status = 'expired'
   where status = 'reserved'
     and expires_at < now();
end $$;

-- Draft tidak aktif 90 hari dihapus (Bagian 1: setelah pemberitahuan email —
-- pengiriman email adalah tanggung jawab aplikasi dan harus terjadi SEBELUM
-- fungsi ini dijalankan pada data produksi; fungsi ini hanya menghapus).
create or replace function public.cleanup_inactive_drafts()
returns void
language plpgsql
as $$
begin
  delete from public.undangan
   where status_publikasi = 'DRAF'
     and draft_last_active_at < now() - interval '90 days';
end $$;

-- Pembersihan file yatim — CATATAN JUJUR: file yatim yang sebenarnya
-- (objek di Supabase Storage tanpa baris DB) TIDAK bisa dideteksi dari SQL
-- murni; itu pekerjaan job aplikasi/edge yang membandingkan listing Storage
-- dengan media_assets. Fungsi SQL ini hanya menyelesaikan sisa sisi-DB:
-- aset yang terkarantina > 24 jam difinalkan menjadi 'dihapus'
-- (barisnya dipertahankan sebagai jejak; penghapusan objek Storage-nya
-- dilakukan job aplikasi berdasarkan daftar ini).
create or replace function public.cleanup_orphan_media()
returns void
language plpgsql
as $$
begin
  update public.media_assets
     set status = 'dihapus'
   where status = 'karantina'
     and updated_at < now() - interval '24 hours';
end $$;

-- Retensi data (Bagian 7):
-- - nomor WA & kode check-in tamu dihapus 12 bulan setelah sesi terakhir.
-- - seluruh data undangan NONAKTIF dihapus permanen 12 bulan sejak NONAKTIF.
--   Tanggal NONAKTIF tidak disimpan sebagai kolom; dipakai pendekatan
--   expires_at + 30 hari (akhir TENGGANG) + 12 bulan sebagai penanda waktunya.
-- - baris transaksi TIDAK ikut terhapus: undangan_id-nya menjadi null
--   (ON DELETE SET NULL) sehingga catatan keuangan bertahan teranonimkan.
--   Email pemberitahuan 30 hari sebelum penghapusan adalah tanggung jawab
--   aplikasi, bukan fungsi ini.
create or replace function public.apply_retention()
returns void
language plpgsql
as $$
begin
  update public.tamu t
     set nomor_wa = null,
         checkin_code = null
   where (t.nomor_wa is not null or t.checkin_code is not null)
     and exists (
       select 1 from public.sesi s
        where s.undangan_id = t.undangan_id
        group by s.undangan_id
       having max(s.tanggal) < (now() - interval '12 months')::date
     );

  delete from public.undangan
   where status_masa_aktif = 'NONAKTIF'
     and expires_at is not null
     and now() > expires_at + interval '30 days' + interval '12 months';
end $$;

-- ============================================================
-- Jadwal pg_cron (dibungkus DO tahan error: bila pg_cron tidak
-- tersedia, migration tetap berhasil dan hanya memberi notice)
-- ============================================================
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('invite-transition-lifecycles', '0 * * * *',
      'select public.transition_lifecycles()');
    perform cron.schedule('invite-expire-upload-reservations', '*/5 * * * *',
      'select public.expire_upload_reservations()');
    perform cron.schedule('invite-cleanup-inactive-drafts', '30 3 * * *',
      'select public.cleanup_inactive_drafts()');
    perform cron.schedule('invite-cleanup-orphan-media', '45 3 * * *',
      'select public.cleanup_orphan_media()');
    perform cron.schedule('invite-apply-retention', '0 4 * * *',
      'select public.apply_retention()');
  else
    raise notice 'pg_cron tidak aktif: jadwal job Invite tidak didaftarkan.';
  end if;
exception when others then
  raise notice 'Gagal mendaftarkan jadwal pg_cron: %', sqlerrm;
end $$;
