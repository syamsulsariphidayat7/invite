# Environment Variables — Invite

> **Derived spec — sumber keputusan: PLAN.md Bagian 3, 4, 6.** Penamaan variabel di dokumen ini adalah **[KEPUTUSAN BARU]** (ADR-005). Tidak ada nilai asli di dokumen ini — nilai diisi lewat `.env.local` (dev) dan Environment Variables Vercel (production). Service key Supabase **khusus server**, tidak pernah terekspos ke browser.

## Supabase

| Variabel | Sisi | Wajib | Catatan |
|---|---|---|---|
| `PUBLIC_SUPABASE_URL` | publik | semua env | URL project Supabase |
| `PUBLIC_SUPABASE_ANON_KEY` | publik | semua env | Tunduk pada RLS; aman di browser |
| `SUPABASE_SERVICE_ROLE_KEY` | **server saja** | semua env | Melewati RLS — hanya dipakai di `lib/server`; jangan pernah diberi prefix `PUBLIC_` |
| `SUPABASE_DB_URL` | server/CLI | dev & migration | Untuk `supabase db` / pg_cron setup lokal |

## SMTP / Email (produksi wajib SMTP kustom — Bagian 3)

| Variabel | Sisi | Wajib | Catatan |
|---|---|---|---|
| `SMTP_HOST` | server | production | `smtp.resend.com` (Resend — ADR-009) |
| `SMTP_PORT` | server | production | `587` |
| `SMTP_USER` | server | production | `resend` |
| `SMTP_PASS` | server | production | API key Resend (secret) |
| `SMTP_FROM` | server | production | `no-reply@mail.boundless.my.id` (ADR-009) |

Record DNS yang wajib menyertai (bukan env var, tapi syarat aktif): **SPF + DKIM** pada subdomain pengirim `mail.boundless.my.id`, terverifikasi sebelum go-live, plus **DMARC** bila pengaturannya mudah (ADR-009; lihat runbook.md).

## Midtrans (Bagian 6)

| Variabel | Sisi | Wajib | Catatan |
|---|---|---|---|
| `MIDTRANS_SERVER_KEY` | **server saja** | production | Untuk verifikasi signature webhook & API |
| `MIDTRANS_CLIENT_KEY` | publik | production | Untuk halaman pembayaran |
| `MIDTRANS_IS_PRODUCTION` | server | semua env | `false` = sandbox/mock di dev; tidak ada transaksi nyata sebelum izin eksplisit |
| `PAYMENT_PROVIDER` | server | semua env | `mock` (dev) atau `midtrans` — memilih adapter (adapter-midtrans.md) |

Catatan: PLAN.md tidak menyebut "webhook secret" terpisah untuk Midtrans — verifikasi webhook Midtrans memakai signature dari server key. Variabel webhook secret tersendiri **tidak** dibuat; bila provider lain kelak membutuhkannya, ditambah saat adapter-nya ditulis.

## OAuth Google (Bagian 4)

| Variabel | Sisi | Wajib | Catatan |
|---|---|---|---|
| `GOOGLE_CLIENT_ID` | server (Supabase Auth) | production | Dikonfigurasi di dashboard Supabase Auth, dicatat di sini sebagai inventaris |
| `GOOGLE_CLIENT_SECRET` | server (Supabase Auth) | production | Secret; hanya di dashboard Supabase, tidak di repo |

## Aplikasi

| Variabel | Sisi | Wajib | Catatan |
|---|---|---|---|
| `PUBLIC_SITE_URL` | publik | semua env | `https://invite.boundless.my.id` di production |
| `ACCESS_CODE_SESSION_SECRET` | **server saja** | production | [KEPUTUSAN BARU] kunci tanda tangan bukti sesi kode akses (ADR-003) |
| `CRON_SECRET` | server | production | Pengaman pemicu job bila ada job yang dipanggil lewat HTTP (job utama tetap pg_cron) |

## Ringkasan wajib Vercel production

`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION=true`, `PAYMENT_PROVIDER=midtrans`, `PUBLIC_SITE_URL`, `ACCESS_CODE_SESSION_SECRET`, `CRON_SECRET`. Google OAuth dikonfigurasi di Supabase, bukan Vercel.

## Keputusan terkait

Domain pengirim sudah diputuskan: subdomain khusus `mail.boundless.my.id` (ADR-009). Tidak ada GAP terbuka di dokumen ini.
