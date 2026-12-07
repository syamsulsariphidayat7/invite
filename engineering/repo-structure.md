# Repo Structure — Invite

> **Derived spec — sumber keputusan: rancangan Milestone 1 yang direview (PLAN.md Bagian 14) + PLAN.md Bagian 3.** Layout dasar berasal dari rancangan M1; konvensi penamaan rinci adalah **[KEPUTUSAN BARU]** (ADR-007).

## Layout final

```text
invite/
├─ README.md
├─ .env.example
├─ src/
│  ├─ app.html / app.css / app.d.ts
│  ├─ hooks.server.ts            # sesi Supabase, guard kepemilikan, rate limit
│  ├─ lib/
│  │  ├─ config/                 # packages fallback, reserved-slugs.ts, site
│  │  ├─ domain/                 # logika MURNI tanpa I/O (lihat aturan di bawah)
│  │  │  ├─ slug.ts  guest-token.ts  lifecycle.ts
│  │  │  ├─ transactions.ts  quota.ts  retention.ts  rsvp.ts
│  │  ├─ components/             # ui/ · sections/ · dashboard/
│  │  ├─ server/                 # supabase admin, auth, ownership, rate-limit,
│  │  │                          # payments/ (adapter), email/ (adapter)
│  │  └─ supabase.ts             # client browser (anon key, tunduk RLS)
│  └─ routes/
│     ├─ +page.svelte            # landing
│     ├─ harga/  syarat-ketentuan/  kebijakan-privasi/  kebijakan-refund/
│     ├─ auth/  dashboard/  admin/
│     ├─ api/                    # sesuai api/api-contract.md
│     └─ [slug]/                 # halaman publik undangan
├─ supabase/
│  ├─ migrations/                # 0001_… · 0002_… · 0003_… (nomor berurutan)
│  ├─ seed.sql
│  └─ config.toml
├─ tests/unit/                   # test lib/domain
└─ docs/  engineering/           # dokumen (folder ini)
```

## Aturan `lib/domain` — murni tanpa I/O

- Fungsi di `lib/domain` **tidak boleh** mengimpor Supabase, `fetch`, filesystem, atau `$env` — input masuk sebagai parameter, output sebagai nilai balik. Ini yang membuat unit test cepat tanpa DB hidup, dan fungsi SQL tipis pg_cron bisa mencerminkan logika yang sama (Bagian 14.6).
- Yang boleh masuk domain: validasi slug & token, hitung lifecycle & masa aktif, mesin status transaksi, hitung kuota/reservasi, jadwal retensi, validasi RSVP.
- Yang **tidak** boleh masuk domain: query DB, kirim email, panggil payment gateway, baca cookie — semua itu di `lib/server`.

## Konvensi penamaan [KEPUTUSAN BARU] (ADR-007)

- File TypeScript: `kebab-case.ts`; komponen Svelte: `PascalCase.svelte`; test: `<nama>.test.ts` di `tests/unit/` atau sejajar modulnya.
- Migration: `NNNN_nama_deskriptif.sql`, nomor tidak pernah dipakai ulang.
- Nama tabel & kolom: `snake_case` bahasa Inggris teknis (sesuai Bagian 14), enum seperti tertulis di Bagian 14.2.
- Rute baru di top-level **wajib** didaftarkan ke `lib/config/reserved-slugs.ts` sebelum rilis (Bagian 14.3) — ini aturan, bukan saran.

## Aturan folder lain

- `lib/server` tidak pernah diimpor dari kode client (pakai modul `$lib/server` bawaan SvelteKit agar build menolak kebocoran service key).
- Adapter (pembayaran, email) selalu di belakang interface di `lib/server/payments/` & `lib/server/email/`; kode aplikasi tidak memanggil provider langsung.
