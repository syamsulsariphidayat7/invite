-- 0002_rls.sql — Invite Milestone 1: Row Level Security untuk SEMUA tabel
-- Sumber: PLAN.md Bagian 14.1 & 14.6.
-- Prinsip: RLS aktif sejak migration pertama dipakai (file ini adalah
-- bagian dari set migration awal); policy default owner-only; publik hanya
-- membaca undangan TERBIT; satu-satunya pemblokir data seksi adalah
-- access_code_hash — privacy_mode (soft lock) TIDAK PERNAH menjadi syarat
-- penolakan di policy mana pun (keputusan Bagian 5 & 14.6).
-- Migration forward-only: tanpa DROP.

-- ============================================================
-- Helper (SECURITY DEFINER agar tidak rekursif terhadap RLS tabel asal)
-- ============================================================
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
     where id = auth.uid()
       and role = 'admin'
       and is_active
  );
$$;

create or replace function public.owns_invitation(p_invitation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.undangan
     where id = p_invitation_id
       and owner_id = auth.uid()
  );
$$;

-- Undangan tampil publik penuh (data seksi boleh dibaca anon):
-- TERBIT dan TIDAK memasang kode akses.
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
       and access_code_hash is null
  );
$$;

-- Kepemilikan undangan induk dari sebuah baris rsvp (untuk rsvp_sessions).
create or replace function public.owns_rsvp(p_rsvp_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.rsvp r
      join public.undangan u on u.id = r.undangan_id
     where r.id = p_rsvp_id
       and u.owner_id = auth.uid()
  );
$$;

-- ============================================================
-- Aktifkan RLS di SEMUA tabel
-- ============================================================
alter table public.users enable row level security;
alter table public.themes enable row level security;
alter table public.package_configs enable row level security;
alter table public.app_config enable row level security;
alter table public.music_library enable row level security;
alter table public.undangan enable row level security;
alter table public.invitation_sections enable row level security;
alter table public.sesi enable row level security;
alter table public.tokoh enable row level security;
alter table public.tamu enable row level security;
alter table public.rsvp enable row level security;
alter table public.rsvp_sessions enable row level security;
alter table public.amplop_item enable row level security;
alter table public.transaksi enable row level security;
alter table public.service_orders enable row level security;
alter table public.media_assets enable row level security;
alter table public.upload_reservations enable row level security;
alter table public.rate_limit_hits enable row level security;
alter table public.admin_audit_logs enable row level security;

-- ============================================================
-- Grants dasar (RLS tetap yang membatasi baris; service_role melewati RLS)
-- ============================================================
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select, insert on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to service_role;

-- ============================================================
-- users: baris sendiri; admin semua
-- ============================================================
create policy users_select_own on public.users
  for select to authenticated
  using (id = auth.uid());
create policy users_insert_own on public.users
  for insert to authenticated
  with check (id = auth.uid());
create policy users_update_own on public.users
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
create policy users_admin_all on public.users
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- Tabel referensi publik: themes, package_configs, music_library
-- (select publik; tulis admin)
-- ============================================================
create policy themes_select_public on public.themes
  for select to anon, authenticated
  using (true);
create policy themes_admin_write on public.themes
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy package_configs_select_public on public.package_configs
  for select to anon, authenticated
  using (true);
create policy package_configs_admin_write on public.package_configs
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy music_library_select_public on public.music_library
  for select to anon, authenticated
  using (true);
create policy music_library_admin_write on public.music_library
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- app_config: baca untuk authenticated (tidak memuat secret — secret hidup
-- di env, bukan tabel ini); tulis admin saja
-- ============================================================
create policy app_config_select_authenticated on public.app_config
  for select to authenticated
  using (true);
create policy app_config_admin_write on public.app_config
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- undangan: owner semua; admin semua; publik hanya TERBIT
-- ============================================================
create policy undangan_owner_all on public.undangan
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());
create policy undangan_admin_all on public.undangan
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy undangan_public_select_published on public.undangan
  for select to anon, authenticated
  using (status_publikasi = 'TERBIT');

-- ============================================================
-- invitation_sections: owner lewat undangan; admin semua;
-- publik hanya bila undangan TERBIT dan access_code_hash IS NULL.
-- privacy_mode TIDAK menjadi syarat (soft lock = UI saja, Bagian 14.6).
-- ============================================================
create policy invitation_sections_owner_all on public.invitation_sections
  for all to authenticated
  using (public.owns_invitation(undangan_id))
  with check (public.owns_invitation(undangan_id));
create policy invitation_sections_admin_all on public.invitation_sections
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy invitation_sections_public_select on public.invitation_sections
  for select to anon, authenticated
  using (public.invitation_sections_public(undangan_id));

-- ============================================================
-- sesi, tokoh, amplop_item: pola sama seperti invitation_sections
-- ============================================================
create policy sesi_owner_all on public.sesi
  for all to authenticated
  using (public.owns_invitation(undangan_id))
  with check (public.owns_invitation(undangan_id));
create policy sesi_admin_all on public.sesi
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy sesi_public_select on public.sesi
  for select to anon, authenticated
  using (public.invitation_sections_public(undangan_id));

create policy tokoh_owner_all on public.tokoh
  for all to authenticated
  using (public.owns_invitation(undangan_id))
  with check (public.owns_invitation(undangan_id));
create policy tokoh_admin_all on public.tokoh
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy tokoh_public_select on public.tokoh
  for select to anon, authenticated
  using (public.invitation_sections_public(undangan_id));

create policy amplop_item_owner_all on public.amplop_item
  for all to authenticated
  using (public.owns_invitation(undangan_id))
  with check (public.owns_invitation(undangan_id));
create policy amplop_item_admin_all on public.amplop_item
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy amplop_item_public_select on public.amplop_item
  for select to anon, authenticated
  using (public.invitation_sections_public(undangan_id));

-- ============================================================
-- tamu: data pribadi — owner & admin saja, anon TIDAK ada akses sama sekali
-- ============================================================
create policy tamu_owner_all on public.tamu
  for all to authenticated
  using (public.owns_invitation(undangan_id))
  with check (public.owns_invitation(undangan_id));
create policy tamu_admin_all on public.tamu
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- rsvp: owner kelola lewat undangan; admin semua; anon INSERT saja.
-- Guard kode akses untuk submit RSVP ditegakkan di server (endpoint),
-- bukan di RLS (Bagian 14.6) — RLS di sini hanya membuka insert publik.
-- ============================================================
create policy rsvp_owner_select on public.rsvp
  for select to authenticated
  using (public.owns_invitation(undangan_id));
create policy rsvp_owner_update on public.rsvp
  for update to authenticated
  using (public.owns_invitation(undangan_id))
  with check (public.owns_invitation(undangan_id));
create policy rsvp_owner_delete on public.rsvp
  for delete to authenticated
  using (public.owns_invitation(undangan_id));
create policy rsvp_admin_all on public.rsvp
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy rsvp_public_insert on public.rsvp
  for insert to anon
  with check (true);

create policy rsvp_sessions_owner_select on public.rsvp_sessions
  for select to authenticated
  using (public.owns_rsvp(rsvp_id));
create policy rsvp_sessions_admin_all on public.rsvp_sessions
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
create policy rsvp_sessions_public_insert on public.rsvp_sessions
  for insert to anon
  with check (true);

-- ============================================================
-- transaksi: owner hanya membaca miliknya; admin semua.
-- TIDAK ada policy tulis untuk anon/authenticated — insert/update hanya
-- lewat service role (webhook/adapter pembayaran & panel server-side).
-- ============================================================
create policy transaksi_owner_select on public.transaksi
  for select to authenticated
  using (user_id = auth.uid());
create policy transaksi_admin_all on public.transaksi
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- service_orders: owner membaca lewat undangan; admin semua
-- ============================================================
create policy service_orders_owner_select on public.service_orders
  for select to authenticated
  using (public.owns_invitation(undangan_id));
create policy service_orders_admin_all on public.service_orders
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- media_assets & upload_reservations: owner lewat undangan; admin semua
-- ============================================================
create policy media_assets_owner_all on public.media_assets
  for all to authenticated
  using (public.owns_invitation(undangan_id))
  with check (public.owns_invitation(undangan_id));
create policy media_assets_admin_all on public.media_assets
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy upload_reservations_owner_all on public.upload_reservations
  for all to authenticated
  using (public.owns_invitation(undangan_id))
  with check (public.owns_invitation(undangan_id));
create policy upload_reservations_admin_all on public.upload_reservations
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- rate_limit_hits: RLS aktif TANPA policy publik — hanya service role
-- (yang melewati RLS) dan fungsi SECURITY DEFINER hit_rate_limit (0001)
-- yang boleh menyentuhnya.
-- ============================================================
-- (sengaja tidak ada create policy di sini)

-- ============================================================
-- admin_audit_logs: admin saja (baca & tulis)
-- ============================================================
create policy admin_audit_logs_admin_all on public.admin_audit_logs
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
