-- 0004_audit_fixes.sql — Invite Milestone 1: perbaikan hasil audit eksternal
-- Menutup temuan audit (terverifikasi nyata):
--   C1  eskalasi privilege: user terautentikasi bisa mengubah kolom role-nya
--       sendiri (policy baris saja tidak membatasi kolom; grant 0002 terlalu lebar).
--   C2  publish gratis: owner bisa menulis kolom sistem undangannya sendiri
--       (status_publikasi, package_id, expires_at, ...) lewat REST langsung.
--   T2  policy publik undangan membuka SEMUA kolom ke anon, termasuk
--       access_code_hash (hash kode akses bocor → brute-force offline).
--   S1  transaksi.user_id NOT NULL tanpa ON DELETE → penghapusan akun yang
--       punya transaksi selalu gagal; retensi Bagian 7 tidak bisa jalan.
--   S2  hit_rate_limit SECURITY DEFINER bisa dieksekusi PUBLIC (anon bisa
--       membakar kuota rate limit korban / menumbuhkan tabel).
--   S3  rate_limit_hits tidak punya job pembersih (tumbuh selamanya).
--   S4  visibilitas publik hanya cek TERBIT — undangan NONAKTIF masih tayang.
--   S5  insert RSVP anon terbuka (with check true) melewati seluruh guard
--       server (honeypot, rate limit, kode akses, validasi sesi).
--   S7  job hapus draft 90 hari aktif sebelum email pemberitahuan bisa
--       terkirim — digerbang flag app_config draft_cleanup_enabled.
-- Pola perbaikan C1/C2: grant per-KOLOM untuk authenticated + trigger penjaga
-- kolom sistem sebagai lapis kedua. service_role & postgres (job pg_cron,
-- webhook, panel server-side) tidak dibatasi.
-- Migration forward-only: 0001–0003 tidak diedit; semua perubahan di sini.

-- ============================================================
-- C1 — users: authenticated hanya boleh menulis kolom profil aman
-- ============================================================
revoke insert, update on public.users from authenticated;
grant insert (id, email, nama) on public.users to authenticated;
grant update (email, nama) on public.users to authenticated;
-- role punya default 'user' (0001) dan tidak masuk grant insert di atas,
-- jadi baris baru tidak bisa lahir sebagai admin.

create or replace function public.guard_users_system_columns()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('service_role', 'postgres') then
    return new;
  end if;
  if new.role is distinct from old.role
     or new.account_mode is distinct from old.account_mode
     or new.email_verified_at is distinct from old.email_verified_at
     or new.is_active is distinct from old.is_active then
    raise exception 'Kolom sistem users hanya boleh diubah oleh service role.';
  end if;
  return new;
end $$;

drop trigger if exists users_guard_system_columns on public.users;
create trigger users_guard_system_columns
  before update on public.users
  for each row execute function public.guard_users_system_columns();

-- ============================================================
-- C2 — undangan: authenticated hanya boleh menulis kolom KONTEN.
-- Kolom sistem (status_publikasi, status_masa_aktif, package_id,
-- expires_at, published_at, publish_awal_at, edit_locked_at,
-- reschedule_used, owner_id, draft_last_active_at, created_at)
-- hanya lewat service role / job (current_user postgres).
-- ============================================================
revoke insert, update on public.undangan from authenticated;
grant insert (id, owner_id, slug, judul_internal, jenis_acara, theme_id,
              privacy_mode, access_code_hash, og_image_url)
  on public.undangan to authenticated;
grant update (slug, judul_internal, jenis_acara, theme_id,
              privacy_mode, access_code_hash, og_image_url)
  on public.undangan to authenticated;

create or replace function public.guard_undangan_system_columns()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('service_role', 'postgres') then
    return new;
  end if;
  if new.owner_id is distinct from old.owner_id
     or new.status_publikasi is distinct from old.status_publikasi
     or new.status_masa_aktif is distinct from old.status_masa_aktif
     or new.package_id is distinct from old.package_id
     or new.expires_at is distinct from old.expires_at
     or new.published_at is distinct from old.published_at
     or new.publish_awal_at is distinct from old.publish_awal_at
     or new.edit_locked_at is distinct from old.edit_locked_at
     or new.reschedule_used is distinct from old.reschedule_used
     or new.draft_last_active_at is distinct from old.draft_last_active_at
     or new.created_at is distinct from old.created_at then
    raise exception 'Kolom sistem undangan hanya boleh diubah oleh service role.';
  end if;
  return new;
end $$;

drop trigger if exists undangan_guard_system_columns on public.undangan;
create trigger undangan_guard_system_columns
  before update on public.undangan
  for each row execute function public.guard_undangan_system_columns();

-- ============================================================
-- T2 — anon tidak lagi membaca tabel undangan langsung.
-- Halaman publik membaca undangan lewat service client (server-side),
-- jadi policy ini tidak dipakai aplikasi; membukanya hanya membocorkan
-- access_code_hash & kolom internal lain ke anon.
-- ============================================================
drop policy if exists undangan_public_select_published on public.undangan;

-- ============================================================
-- S1 — transaksi: user_id nullable + ON DELETE SET NULL.
-- Catatan keuangan bertahan teranonimkan setelah akun dihapus
-- (janji retensi Bagian 7), sama seperti undangan_id.
-- ============================================================
alter table public.transaksi alter column user_id drop not null;
alter table public.transaksi
  drop constraint if exists transaksi_user_id_fkey;
alter table public.transaksi
  add constraint transaksi_user_id_fkey
  foreign key (user_id) references public.users (id) on delete set null;

-- ============================================================
-- S2 — hit_rate_limit: hanya service role yang boleh memanggil.
-- Pemanggil satu-satunya adalah src/lib/server/rate-limit.ts lewat
-- service client (terverifikasi) — anon/authenticated tidak perlu akses.
-- ============================================================
revoke execute on function public.hit_rate_limit(text, integer) from public;
grant execute on function public.hit_rate_limit(text, integer) to service_role;

-- ============================================================
-- S3 — pembersihan rate_limit_hits: baris jendela lama dibuang harian.
-- ============================================================
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('invite-cleanup-rate-limit-hits', '15 3 * * *',
      $job$delete from public.rate_limit_hits
            where window_start < now() - interval '7 days'$job$);
  else
    raise notice 'pg_cron tidak aktif: jadwal pembersihan rate_limit_hits dilewati.';
  end if;
exception when others then
  raise notice 'Gagal mendaftarkan jadwal pembersihan rate_limit_hits: %', sqlerrm;
end $$;

-- ============================================================
-- S4 — visibilitas publik: NONAKTIF tidak tayang.
-- Definisi sama seperti 0002 ditambah syarat status_masa_aktif:
-- undangan yang masa aktifnya habis (NONAKTIF) tidak lagi lolos,
-- walau status_publikasi masih TERBIT.
-- ============================================================
create or replace function public.invitation_sections_public(p_invitation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.undangan
     where id = p_invitation_id
       and status_publikasi = 'TERBIT'
       and status_masa_aktif is distinct from 'NONAKTIF'
       and access_code_hash is null
  );
$$;

-- ============================================================
-- S5 — insert RSVP publik ditutup. Submit RSVP/ucapan mulai sekarang
-- hanya lewat endpoint server (M4) yang memvalidasi (honeypot, rate
-- limit, kode akses, sesi milik undangan yang sama) lalu menulis
-- dengan service role. Sekalian: anon tidak bisa INSERT ke tabel
-- mana pun (grant selimut 0002 dicabut; SELECT anon tetap).
-- ============================================================
drop policy if exists rsvp_public_insert on public.rsvp;
drop policy if exists rsvp_sessions_public_insert on public.rsvp_sessions;
revoke insert on all tables in schema public from anon;

-- ============================================================
-- S7 — gerbang job hapus draft 90 hari. Job terjadwal tetap ada, tapi
-- fungsi tidak menghapus apa pun sampai flag dinyalakan admin —
-- flag baru boleh true setelah email pemberitahuan (Bagian 1) benar-
-- benar bisa terkirim (provider email produksi, bukan LogEmailProvider).
-- ============================================================
insert into public.app_config (key, value) values
  ('draft_cleanup_enabled', 'false'::jsonb)
on conflict (key) do nothing;

create or replace function public.cleanup_inactive_drafts()
returns void
language plpgsql
as $$
begin
  if coalesce(
       (select value::text from public.app_config where key = 'draft_cleanup_enabled'),
       'false'
     ) <> 'true' then
    return;
  end if;

  delete from public.undangan
   where status_publikasi = 'DRAF'
     and draft_last_active_at < now() - interval '90 days';
end $$;
