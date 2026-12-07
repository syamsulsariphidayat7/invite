-- 0006 — Cabut EXECUTE fungsi job berkala dari anon/authenticated (lanjutan S2).
-- Pola yang sama dengan 0005: default privileges Supabase memberi grant EXECUTE
-- langsung ke anon & authenticated untuk semua fungsi baru, jadi fungsi job
-- berkala pun bisa dipicu publik lewat RPC PostgREST bila tidak dicabut.
-- pg_cron berjalan sebagai postgres sehingga penjadwalan tidak terpengaruh.
-- Helper RLS (is_admin, owns_invitation, invitation_sections_public, owns_rsvp)
-- SENGAJA tidak dicabut — policy RLS membutuhkannya tetap executable.

revoke execute on function public.transition_lifecycles() from anon, authenticated;
revoke execute on function public.expire_upload_reservations() from anon, authenticated;
revoke execute on function public.cleanup_orphan_media() from anon, authenticated;
revoke execute on function public.cleanup_inactive_drafts() from anon, authenticated;
revoke execute on function public.apply_retention() from anon, authenticated;
