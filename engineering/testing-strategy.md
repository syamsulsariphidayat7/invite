# Testing Strategy — Invite

> **Derived spec — sumber keputusan: PLAN.md Bagian 14 + check gate Milestone 1.** Pilihan tooling test adalah **[KEPUTUSAN BARU]** (ADR-006).

## Unit test — `lib/domain` (wajib, tanpa DB)

Tooling: [KEPUTUSAN BARU] Vitest (ADR-006).

| Modul | Kasus wajib |
|---|---|
| `slug.ts` | Slug undangan valid/invalid; **setiap** entri daftar terlarang ditolak (Bagian 14.3); slug diawali/diakhiri tanda hubung ditolak; panjang 4–40 |
| `guest-token.ts` (Bagian 14.8) | Parsing token = 8 karakter setelah tanda hubung **terakhir**; slug tamu banyak tanda hubung; slug tamu pendek 4 karakter; token dari alfabet 31 karakter; hash SHA-256 cocok |
| `lifecycle.ts` | Masa aktif = max(12 bulan dari publish awal, 30 hari setelah sesi terakhir); batas sesi terakhir 18 bulan; kasus sesi kosong; **kasus tepi: transisi langsung AKTIF-EDIT → TENGGANG tanpa AKTIF-TERKUNCI adalah sah** (Bagian 6, amendemen 8 Des 2026); Premium berhenti di AKTIF-TERKUNCI |
| `transactions.ts` | Status monoton: notifikasi dobel tidak mengubah apa pun; transisi mundur dari status final ditolak; refund adalah baris terpisah, transaksi asal tetap LUNAS; hitung refund jasa per tahap 100/50/25/0% |
| `quota.ts` | Reservasi mengurangi sisa kuota; reservasi kedaluwarsa 15 menit membebaskan kuota; upload paralel tidak bisa sama-sama lolos melebihi kuota; DRAF memakai `draft_limits` |
| `rsvp.ts` | `person_count` wajib saat hadir; batas = min(jatah tamu, batas umum, bawaan 5); `rsvp_sessions` menolak sesi dari undangan lain |
| `retention.ts` | Jadwal hapus per Tabel Retensi (Bagian 7): WA & kode check-in 12 bulan pasca sesi terakhir; data NONAKTIF dihapus 12 bulan sejak NONAKTIF + email pemberitahuan 30 hari sebelumnya |

## Integration test

- **RLS per tabel:** untuk setiap tabel di `0001`, test membuktikan: (a) owner membaca/menulis barisnya sendiri, (b) user lain ditolak, (c) anon hanya membaca undangan TERBIT, (d) anon **ditolak total** dari `invitation_sections` bila `access_code_hash` terisi, (e) anon tetap bisa membaca seksi undangan soft lock (tanpa kode akses) — sesuai keputusan Bagian 5/14.6, (f) admin akses penuh. Dijalankan terhadap Supabase lokal (`supabase db reset` bersih harus hijau).
- **Webhook idempotency:** kirim notifikasi yang sama 2× → status & saldo catatan tidak berubah; notifikasi nominal salah & signature salah ditolak; notifikasi mundur dari LUNAS ditolak.
- **Reservasi kuota:** dua permintaan sign paralel yang gabungannya melebihi kuota → yang kedua ditolak; confirm dengan magic bytes salah → file karantina.
- **Guard RSVP berkode akses:** submit tanpa bukti kode → ditolak; dengan bukti valid → diterima.

## Smoke test go-live (manual, checklist di runbook)

Login email & Google · buat draft · publish sandbox · buka halaman publik dari HP · RSVP masuk · webhook sandbox idempoten · email verifikasi & notifikasi RSVP terkirim dari SMTP produksi.

## Aturan

- Check gate milestone tidak lolos bila ada test wajib di atas yang merah — bukan "diperbaiki milestone depan".
- Test untuk perilaku baru ditulis bersama fiturnya; menambah nilai enum/migration baru wajib disertai test RLS untuk tabel yang disentuh.
