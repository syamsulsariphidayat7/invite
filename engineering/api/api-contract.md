# API Contract — Invite

> **Derived spec — sumber keputusan: PLAN.md Bagian 3, 4, 5, 6, 7, 8.8, 14.** Bentuk path endpoint, envelope respons, dan error code di dokumen ini adalah **[KEPUTUSAN BARU]** (lihat ADR-001, ADR-002) — PLAN.md mengatur perilaku & aturannya, bukan bentuk URL API-nya.

## Konvensi umum

- [KEPUTUSAN BARU] Semua endpoint internal berbentuk resource di bawah `/api/` (ADR-001): `/api/invitations`, `/api/invitations/{id}/sections`, dst. Halaman publik undangan tetap di `/{slug}` (PLAN.md Bagian 1), bukan endpoint API.
- [KEPUTUSAN BARU] Envelope respons (ADR-002): sukses `{ "data": ... }`; gagal `{ "error": { "code": "ERR_<DOMAIN>_<REASON>", "message": "..." } }`. Kode HTTP mengikuti makna (400 validasi, 401 belum login, 403 bukan pemilik / kode akses salah, 404 tidak ditemukan, 409 konflik status, 429 rate limit).
- Autentikasi: sesi Supabase Auth. Level akses per endpoint: **publik** (tanpa sesi, tunduk RLS publik + guard kode akses), **owner** (sesi + kepemilikan terverifikasi di server), **admin** (sesi + `role = admin`).
- Setiap endpoint owner/admin wajib cek kepemilikan per request di server (PLAN.md Bagian 3) — RLS adalah lapis kedua, bukan satu-satunya.

## Endpoint

### Auth

| Method & path | Akses | Request | Response | Rate limit | Catatan |
|---|---|---|---|---|---|
| `POST /api/auth/signup` | publik | `{ email, password, nama }` | `{ data: { user_id } }` | rate_limit_hits, jendela 1 mnt (Bagian 14.6) | Akun email+password belum terverifikasi: hanya boleh draft teks (Bagian 4) |
| `POST /api/auth/login` | publik | `{ email, password }` | sesi Supabase | sama | — |
| `GET /api/auth/callback` | publik | query OAuth Google | redirect dashboard | — | Identity linking: email sama = akun sama (Bagian 4) |
| `POST /api/auth/logout` | owner | — | `{ data: { ok: true } }` | — | — |

Error: `ERR_AUTH_EMAIL_TAKEN`, `ERR_AUTH_INVALID_CREDENTIALS`, `ERR_AUTH_EMAIL_UNVERIFIED` (saat aksi upload/publish oleh akun belum terverifikasi).

### Undangan (CRUD) & seksi

| Method & path | Akses | Request | Response | Catatan |
|---|---|---|---|---|
| `POST /api/invitations` | owner | `{ judul_internal, jenis_acara, slug }` | undangan (status DRAF) | Validasi slug server (Bagian 14.3); maks 3 draft aktif per akun (Bagian 1); error `ERR_SLUG_RESERVED`, `ERR_SLUG_INVALID`, `ERR_DRAFT_LIMIT` |
| `GET /api/invitations` | owner | — | daftar milik sesi | RLS owner-only |
| `GET /api/invitations/{id}` | owner/admin | — | undangan + seksi | — |
| `PATCH /api/invitations/{id}` | owner | field pengaturan (Bagian 8.15) | undangan | Ditolak saat status masa aktif AKTIF-TERKUNCI/TENGGANG/NONAKTIF, kecuali aksi perpanjangan (Bagian 6) |
| `DELETE /api/invitations/{id}` | owner | — | `{ data: { ok: true } }` | Ikut aturan retensi/penghapusan (Bagian 7) |
| `PUT /api/invitations/{id}/sections` | owner | `{ sections: [{ type, sort_order, variant, is_active, schema_version, data }] }` | daftar seksi | Tipe sama boleh banyak (Bagian 14.5); tunggalnya cover/penutup/pengaturan dijaga aplikasi; error `ERR_SECTION_SINGLETON` |
| `POST /api/invitations/{id}/reschedule` | owner | `{ sesi_id, tanggal_baru }` | undangan | 1×, hanya AKTIF-EDIT & sebelum sesi pertama; batas 18 bulan (Bagian 6); error `ERR_RESCHEDULE_USED`, `ERR_RESCHEDULE_TOO_LATE` |
| `POST /api/invitations/{id}/publish` | owner | `{ package_key }` | transaksi pembayaran | Wajib email terverifikasi (Bagian 4); membuat transaksi tipe `publish` (Bagian 6) |

### Sesi, tokoh, amplop (anak undangan)

| Method & path | Akses | Catatan |
|---|---|---|
| `POST/PATCH/DELETE /api/invitations/{id}/sessions[/{sesiId}]` | owner | Setiap perubahan sesi memicu hitung ulang `expires_at` dari tabel sesi (Bagian 14.6) |
| `POST/PATCH/DELETE /api/invitations/{id}/figures[/{tokohId}]` | owner | Tokoh relasional generik (Bagian 8.3) |
| `POST/PATCH/DELETE /api/invitations/{id}/envelope-items[/{itemId}]` | owner | Tipe: bank/ewallet/qris/alamat_fisik (Bagian 8.7) |

### Upload (signed URL + reservasi)

Detail alur: [upload-flow.md](upload-flow.md).

| Method & path | Akses | Request | Response | Catatan |
|---|---|---|---|---|
| `POST /api/invitations/{id}/uploads/sign` | owner terverifikasi | `{ kind, declared_size, mime_claim }` | `{ data: { signed_url, reservation_id, expires_at } }` | Reservasi kuota dari `package_configs.limits` atau `draft_limits` untuk DRAF (Bagian 14.7); reservasi kedaluwarsa 15 menit; error `ERR_QUOTA_EXCEEDED`, `ERR_AUTH_EMAIL_UNVERIFIED` |
| `POST /api/invitations/{id}/uploads/confirm` | owner terverifikasi | `{ reservation_id, storage_path }` | `{ data: { asset_id, status } }` | [KEPUTUSAN BARU] bentuk endpoint konfirmasi (ADR-004): server verifikasi magic bytes + rekonsiliasi ukuran aktual; kelebihan kuota → file terakhir dikarantina (Bagian 3) |

### Tamu & link personal

| Method & path | Akses | Catatan |
|---|---|---|
| `POST /api/invitations/{id}/guests` | owner | Token dibuat saat tamu dibuat; hanya `token_hash` (SHA-256) yang disimpan (Bagian 14.8) |
| `POST /api/invitations/{id}/guests/bulk` | owner | Paste banyak nama / hasil import; deteksi nama dobel (Bagian 7) |
| `POST /api/invitations/{id}/guests/{guestId}/regenerate-link` | owner | Token lama mati seketika + status kirim reset ke Belum Dikirim (Bagian 7) |
| `PATCH /api/invitations/{id}/guests/{guestId}` | owner | Termasuk ubah status kirim manual |
| `GET /{slug}?to={slug-tamu}-{token}` | publik | Parsing token = 8 karakter setelah tanda hubung terakhir (Bagian 7); rate limit pencarian `?to=`; token tidak valid → cover umum tanpa nama, tanpa pesan error |

### RSVP publik

| Method & path | Akses | Request | Catatan |
|---|---|---|---|
| `POST /api/public/{slug}/rsvp` | publik | `{ nama, attendance, person_count, sesi_ids[], message, access_proof?, honeypot }` | Satu form RSVP+ucapan, disimpan ke `rsvp` + `rsvp_sessions` (Bagian 14.4); validasi `person_count` & sesi satu undangan di server; honeypot + rate limit per IP/undangan; **bila `access_code_hash` terisi: wajib `access_proof` valid, ditolak tanpa itu** (Bagian 8.8, 14.6); error `ERR_ACCESS_CODE_REQUIRED`, `ERR_RSVP_PERSON_LIMIT`, `ERR_RATE_LIMITED` |
| `POST /api/public/{slug}/verify-access` | publik | `{ code }` | Verifikasi kode akses di server; sukses → bukti sesi (ADR-003); data seksi tidak dikirim sebelum ini lolos (Bagian 5) |
| `DELETE/PATCH /api/invitations/{id}/rsvps/{rsvpId}` | owner | `{ is_hidden }` / hapus | Moderasi ucapan oleh pemilik (Bagian 8.8) |

### Pembayaran & webhook

| Method & path | Akses | Catatan |
|---|---|---|
| `POST /api/invitations/{id}/checkout` | owner | Membuat transaksi lewat adapter pembayaran (../adapter-midtrans.md); tipe: `publish` / `perpanjangan` / `addon_dibuatin` |
| `POST /api/webhooks/payments/{provider}` | publik (signature) | 4 syarat webhook Bagian 6: signature valid, order_id dikenal + nominal cocok, idempoten, status final tidak mundur. Respons 200 untuk notifikasi yang sudah pernah diproses (idempoten), tanpa mengubah apa pun |
| `POST /api/admin/transactions/{id}/status` | admin | Wajib `reason` tertulis; tercatat di `admin_audit_logs` (Bagian 10); refund dicatat sebagai transaksi baru bertipe `refund` |
| `POST /api/admin/service-orders/{id}/stage` | admin | Tahap: bahan_diterima/draf_pertama/revisi/publish (Bagian 14.2) — menentukan persen refund jasa |

## Aturan RLS terkait (ringkasan, sumber Bagian 14.1/14.6)

- Publik hanya membaca undangan `TERBIT`; baris `invitation_sections` publik hanya lolos bila `access_code_hash IS NULL`.
- `privacy_mode = soft_lock` tidak membatasi endpoint mana pun di level data (Bagian 5, amendemen 8 Des 2026).
- Semua tabel anak (sesi, tamu, rsvp, transaksi, dll.) mengikuti kepemilikan undangan induknya.

## Keputusan yang menutup GAP awal (8 Des 2026)

- Harga & durasi perpanjangan masa aktif: **di-seed null** di `0003_seed_config.sql` — diisi admin via panel sebelum rilis Fase 1.5, tidak ada angka awal di skema (PLAN.md Bagian 6 & 11; keputusan Syamsul 8 Des 2026).
- Masa berlaku bukti sesi kode akses: **session cookie tanpa max-age** — hilang saat browser ditutup (ADR-003).

Tidak ada GAP terbuka yang tersisa di dokumen ini.
