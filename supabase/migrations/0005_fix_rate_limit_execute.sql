-- ============================================================
-- 0005 — Perbaikan lanjutan S2 (audit M1)
-- ------------------------------------------------------------
-- 0004 mencabut EXECUTE hit_rate_limit dari PUBLIC, tetapi cek
-- RLS nomor 7 di laptop membuktikan anon masih bisa execute:
-- environment Supabase memberi grant EXECUTE langsung ke role
-- anon & authenticated (default privileges), bukan hanya lewat
-- PUBLIC. Cabut juga dari kedua role itu; service_role penahan
-- satu-satunya grant (pemanggil sah: src/lib/server/rate-limit.ts).
-- ============================================================

revoke execute on function public.hit_rate_limit(text, integer) from anon, authenticated;
