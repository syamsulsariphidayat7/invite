# Runbook Go-Live — Invite

> **Derived spec — sumber keputusan: PLAN.md Bagian 3, 6, 11, 12, 13.** Checklist operasional; item yang bergantung pada keputusan terbuka ditandai dan **tidak boleh** dianggap selesai sebelum keputusannya ada.

## Checklist go-live produksi

### Pembayaran (Midtrans)

- [ ] Registrasi produksi Midtrans selesai; website (landing + halaman legal) lolos peninjauan
- [ ] **Terverifikasi saat registrasi:** syarat individu — KTP saja vs KTP + NPWP (Bagian 12: BELUM PASTI, dua sumber resmi berbeda)
- [ ] **Terverifikasi:** posisi kategori merchant QRIS (UMI vs UKE/UME/UBE) dan penerapan MDR 0% di Midtrans (Bagian 13: BELUM DIKONFIRMASI GATEWAY)
- [ ] **Terverifikasi:** status PPN per metode pembayaran (konflik internal halaman pricing resmi, Bagian 13)
- [ ] **Re-verifikasi:** ketentuan biaya refund Midtrans sebelum teks kebijakan refund publik difinalkan (Bagian 13)
- [ ] Server key & client key produksi terpasang di env Vercel (env-vars.md); `PAYMENT_PROVIDER=midtrans`, `MIDTRANS_IS_PRODUCTION=true`
- [ ] Smoke test webhook di produksi: notifikasi dobel tidak mengubah status (idempotency), nominal salah ditolak

### Email

- [ ] SMTP kustom aktif (bukan SMTP bawaan Supabase) — provider: **Resend via SMTP**, sender `no-reply@mail.boundless.my.id` (ADR-009)
- [ ] Record **SPF & DKIM** terpasang dan terverifikasi di subdomain pengirim `mail.boundless.my.id` (plus DMARC bila mudah — ADR-009)
- [ ] Email verifikasi + notifikasi RSVP terkirim dan masuk inbox (bukan spam) pada uji nyata

### Platform & biaya

- [ ] Vercel Pro + Supabase Pro aktif (produksi komersial tidak boleh di tier gratis — Bagian 3)
- [ ] **Keputusan spend cap Supabase SUDAH dikonfirmasi Syamsul** (Bagian 3: keputusan terbuka — dimatikan + alarm berjenjang, atau tetap aktif; jangan go-live sebelum ini diputuskan)
- [ ] Alarm biaya/kuota berjenjang **50% / 75% / 90%** (egress & storage) aktif dan teruji bunyi — memakai **Vercel Spend Alerts + Supabase billing/usage alerts**, notifikasi ke **email akun utama pemilik akun billing** (ADR-010; forward ke Telegram pribadi opsional, bukan syarat go-live)
- [ ] Cache CDN agresif untuk aset statis & gambar aktif

### Keamanan

- [ ] Audit RLS: semua tabel ber-RLS, policy publik hanya TERBIT + `access_code_hash IS NULL` untuk seksi
- [ ] Service role key tidak ada di bundle client; tidak ada secret di repo
- [ ] Rate limit aktif: auth, `?to=`, RSVP publik

### Produk

- [ ] Kalimat standar check-in tampil persis di harga & checkout: "check-in hari-H menyusul, tanpa tanggal pasti" (Bagian 11)
- [ ] Nilai konfigurasi di panel terisi: harga paket, komponen jasa, add-on, kompensasi check-in Rp50.000 (nilai *(menunggu konfirmasi)* dicatat apa adanya sampai dikonfirmasi)
- [ ] Halaman legal tayang: S&K, kebijakan privasi (memuat Tabel Retensi Bagian 7), kebijakan refund

## Prosedur hari-H acara besar

1. Pantau manual dashboard Supabase/Vercel (egress, storage, error rate) selama jam acara.
2. Bila alarm 90% berbunyi: naikkan batas/kuota sesuai prosedur yang dipilih pada keputusan spend cap; jangan menunggu siklus berikutnya.
3. Layar sapa & check-in adalah Fase 1.5 — prosedur hari-H untuk check-in ditulis saat fase itu dibangun, bukan sekarang.

## Rollback migration

- Migration bersifat maju-saja: rollback = migration korektif baru, bukan mengedit/menurunkan migration yang sudah jalan di produksi.
- Sebelum deploy migration berisiko: backup/snapshot database diambil, dan migration korektifnya ditulis & diuji di lokal terlebih dahulu.
- Bila deploy aplikasi gagal tapi migration sudah jalan: aplikasi versi lama harus tetap kompatibel dengan skema baru (kontrak aditif, Bagian 2) — kembalikan versi aplikasi, bukan skemanya.

## Incident checklist

- [ ] Catat waktu, cakupan (semua undangan / satu undangan / satu fitur), dan status terakhir yang diketahui baik
- [ ] Cek status Supabase & Vercel (platform) sebelum menyentuh aplikasi
- [ ] Bila pembayaran: cek log webhook & `admin_audit_logs` sebelum mengubah status apa pun secara manual
- [ ] Perubahan status manual hanya dengan alasan tertulis (Bagian 6) — termasuk saat incident
- [ ] Komunikasikan ke pemilik undangan terdampak; catat resolusi di changelog operasional

## Keputusan terkait

Tool & kanal alarm sudah diputuskan di ADR-010 (alert bawaan platform, kanal email akun billing). Yang tetap terbuka dan **bukan** GAP dokumen ini: keputusan spend cap Supabase — itu keputusan produk terbuka di PLAN.md Bagian 3 dan tetap menjadi gerbang go-live di atas.
