# 03 — Auth

> **Dokumen turunan PLAN.md.** Versi snapshot: 8 Desember 2026 · Tanggal sumber PLAN.md: final 7 Desember 2026, amendemen 8 Desember 2026 · Bagian PLAN.md asal: Bagian 4
> Dokumen terkait: [02-architecture.md](02-architecture.md) · [09-admin-panel.md](09-admin-panel.md)

## 4. Auth (Nomor 9)

- Dua metode alternatif dalam satu akun: **email + password** atau **OAuth Google** (Supabase Auth).
- Login Google dengan email yang sama harus tersambung ke akun yang sama (identity linking) — tidak boleh jadi akun dobel.
- **Verifikasi email:** akun email+password wajib verifikasi email **sebelum bisa upload file & publish** (draft teks boleh langsung, untuk menahan abuse multi-akun tanpa membebani awal pengalaman). Akun Google dianggap sudah terverifikasi oleh Google, aturan ini tidak berlaku untuk mereka.
- Login OTP WhatsApp: parkir fase 2.

---
*Berasal dari PLAN.md — jangan diedit langsung di sini untuk keputusan produk. Jika ada konflik antara dokumen ini dan PLAN.md, PLAN.md yang menang.*
