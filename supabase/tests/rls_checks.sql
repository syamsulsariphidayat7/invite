-- Cek RLS manual setelah `supabase db reset` (jalankan sebagai postgres/service role).
-- Setiap baris harus menghasilkan 't' (true). Ini pelengkap baca-manual 0002_rls.sql,
-- bukan pengganti uji perilaku per peran di aplikasi.

-- 1) RLS aktif di SEMUA tabel public — hasil harus 19/19 (sesuaikan bila tabel bertambah).
select count(*) = count(*) filter (where relrowsecurity) as semua_tabel_rls_aktif
from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r';

-- 2) Tabel tanpa policy sama sekali harus hanya yang memang service-role-only.
select relname as tabel_tanpa_policy
from pg_class c
where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
  and not exists (select 1 from pg_policies p where p.tablename = c.relname);

-- 3) privacy_mode TIDAK boleh muncul di definisi policy mana pun (amendemen 8 Des 2026:
--    soft lock tidak memblokir data; satu-satunya pemblokir adalah access_code_hash).
select count(*) = 0 as privacy_mode_absen_dari_policy
from pg_policies
where coalesce(qual, '') ilike '%privacy_mode%' or coalesce(with_check, '') ilike '%privacy_mode%';

-- 4) Policy publik invitation_sections harus menyebut access_code_hash.
select count(*) > 0 as policy_seksi_menyebut_access_code
from pg_policies
where tablename = 'invitation_sections'
  and coalesce(qual, '') ilike '%access_code_hash%';

-- 5) rate_limit_hits tidak punya policy untuk anon/authenticated.
select count(*) = 0 as rate_limit_tanpa_policy_publik
from pg_policies
where tablename = 'rate_limit_hits' and 'anon' = any(roles) or 'authenticated' = any(roles);
