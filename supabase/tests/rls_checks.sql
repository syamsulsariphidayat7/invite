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

-- 4) Policy publik invitation_sections memakai helper invitation_sections_public(),
--    dan isi helper itu harus memeriksa access_code_hash IS NULL (satu-satunya
--    pemblokir data seksi). Cek ke badan fungsi, bukan ke teks policy.
select prosrc ilike '%access_code_hash is null%' as policy_seksi_menyebut_access_code
from pg_proc
where proname = 'invitation_sections_public';

-- 5) rate_limit_hits tidak punya policy untuk anon/authenticated.
--    Kurung wajib: AND mengikat lebih kuat dari OR.
select count(*) = 0 as rate_limit_tanpa_policy_publik
from pg_policies
where tablename = 'rate_limit_hits'
  and ('anon' = any(roles) or 'authenticated' = any(roles));

-- 6) Setelah T2 (migration 0004): tabel undangan tidak punya policy untuk
--    anon sama sekali — halaman publik membaca lewat service role.
select count(*) = 0 as undangan_tanpa_policy_anon
from pg_policies
where tablename = 'undangan' and 'anon' = any(roles);

-- 7) Setelah S2 (migration 0004 + 0005): RPC hit_rate_limit tidak boleh bisa
--    dieksekusi anon/authenticated — hanya service role. (0005 mencabut grant
--    langsung ke anon/authenticated dari default privileges Supabase; revoke
--    PUBLIC di 0004 saja terbukti tidak cukup.)
select has_function_privilege('anon', 'public.hit_rate_limit(text, integer)', 'execute') = false
  and has_function_privilege('authenticated', 'public.hit_rate_limit(text, integer)', 'execute') = false
  as rate_limit_rpc_tidak_publik;

-- 8) Setelah 0006: fungsi job berkala tidak boleh bisa dieksekusi
--    anon/authenticated — hanya pg_cron (postgres) yang memicunya. Helper RLS
--    (is_admin, owns_invitation, invitation_sections_public, owns_rsvp) TIDAK
--    termasuk cek ini karena policy memang membutuhkannya executable.
select has_function_privilege('anon', 'public.transition_lifecycles()', 'execute') = false
  and has_function_privilege('authenticated', 'public.transition_lifecycles()', 'execute') = false
  and has_function_privilege('anon', 'public.expire_upload_reservations()', 'execute') = false
  and has_function_privilege('authenticated', 'public.expire_upload_reservations()', 'execute') = false
  and has_function_privilege('anon', 'public.cleanup_orphan_media()', 'execute') = false
  and has_function_privilege('authenticated', 'public.cleanup_orphan_media()', 'execute') = false
  and has_function_privilege('anon', 'public.cleanup_inactive_drafts()', 'execute') = false
  and has_function_privilege('authenticated', 'public.cleanup_inactive_drafts()', 'execute') = false
  and has_function_privilege('anon', 'public.apply_retention()', 'execute') = false
  and has_function_privilege('authenticated', 'public.apply_retention()', 'execute') = false
  as job_functions_tidak_publik;
