# 07 — Kelola Tamu & Retensi Data

> **Dokumen turunan PLAN.md.** Versi snapshot: 8 Desember 2026 · Tanggal sumber PLAN.md: final 7 Desember 2026, amendemen 8 Desember 2026 · Bagian PLAN.md asal: Bagian 7
> Dokumen terkait: [04-public-page.md](04-public-page.md) · [11-milestone1-spec.md](11-milestone1-spec.md)

## 7. Kelola Tamu (Nomor 5, 5b, 14)

- Tambah tamu: manual satu-satu, paste banyak nama (satu baris satu tamu), import CSV/Excel dengan deteksi nama dobel.
- Nomor WhatsApp opsional per tamu untuk tombol kirim wa.me; kategori/grup tamu kustom.
- Kirim manual per tamu via wa.me dengan teks template + link personal (MVP). Broadcast WhatsApp API = fase 2.
- **Tracking lengkap per tamu** dalam satu tabel: status kirim (Belum/Sudah — ditandai saat tombol wa.me diklik, bisa diubah manual), status RSVP, jumlah orang konfirmasi hadir.
- Field tamu: nama (wajib), sapaan (Bapak/Ibu/Saudara/i/kustom — tampil di cover), nomor WA (opsional), kategori/grup (opsional), jatah jumlah orang (opsional; kosong = ikut batas umum RSVP), kode check-in (dibuat sistem, Premium), status kirim & RSVP (sistem, bisa diubah manual).
- **Token link tamu:** nilai `?to=` berformat `{slug-tamu}-{token}`. **Aturan parsing: token = 8 karakter setelah tanda hubung TERAKHIR**; sisanya adalah slug tamu (slug boleh mengandung tanda hubung). Alfabet token berisi **31 karakter** tak ambigu — `abcdefghjkmnpqrstuvwxyz23456789` (tanpa `0, o, 1, l, i`) — sehingga ada 31⁸ ≈ **8,5 × 10¹¹ kombinasi**. Token dibuat **saat tamu dibuat, bersifat tetap**, agar nama tamu tidak bisa dienumerasi orang luar. Pemilik punya opsi **"buat ulang link"** (token lama langsung tidak berlaku **dan status kirim tamu itu kembali ke Belum Dikirim**). Pencarian `?to=` wajib **rate limit**; **token tidak valid jatuh ke cover umum tanpa menampilkan nama tamu apa pun** (tidak ada pesan error yang membocorkan keberadaan nama). Slug undangan dicek terhadap aturan & daftar terlarang di Bagian 1.
- **Kode check-in per tamu tetap disiapkan di skema data sejak MVP** (dibuat sistem per tamu), walaupun fitur check-in-nya sendiri baru dibangun di Fase 1.5 — datanya tidak perlu migrasi nanti.
- **Check-in Premium — definisi minimal (berlaku saat Fase 1.5 dibangun):** kode QR per tamu dipindai dari **browser HP panitia** (tanpa aplikasi native); layar sapa memakai **polling sederhana**, bukan realtime penuh; mode online-first dengan toleransi antre saat sinyal putus (scan tersimpan lokal lalu sinkron).

**Tabel Retensi Data** (satu-satunya acuan retensi; kebijakan privasi di Bagian 11 mengikuti tabel ini):

| Jenis data | AKTIF (EDIT/TERKUNCI) | TENGGANG | NONAKTIF | Premium AKTIF-TERKUNCI (arsip) | Akun dihapus |
|---|---|---|---|---|---|
| Nama tamu + sapaan | Disimpan, tampil via link | Disimpan, tampil | Disimpan, tidak tampil | Disimpan, tampil | Dihapus ≤30 hari |
| Nomor WA | Disimpan, tidak tampil publik | Disimpan | Dihapus ≤12 bln pasca sesi terakhir | Dihapus 12 bln pasca sesi terakhir | Dihapus ≤30 hari |
| Kode check-in | Disimpan, tidak tampil | Disimpan | Dihapus ≤12 bln pasca sesi terakhir | Dihapus 12 bln pasca sesi terakhir | Dihapus ≤30 hari |
| RSVP | Disimpan, tampil di dashboard | Disimpan | Disimpan, tidak tampil | Disimpan | Dihapus ≤30 hari |
| Ucapan | Disimpan, tampil publik | Tampil publik | Disimpan, tidak tampil | Tampil publik (keputusan privasi, Bagian 11) | Dihapus ≤30 hari |
| File upload | Disimpan, tampil | Tampil | Disimpan, tidak tampil | Disimpan, tampil | Dihapus ≤30 hari |

Aturan pengikat: seluruh data undangan NONAKTIF dihapus permanen **12 bulan sejak NONAKTIF**, dengan **email pemberitahuan 30 hari sebelumnya**. Pengecualian satu-satunya: catatan transaksi keuangan disimpan teranonimkan (tanpa data tamu) untuk kebutuhan pembukuan setelah akun dihapus.

---
*Berasal dari PLAN.md — jangan diedit langsung di sini untuk keputusan produk. Jika ada konflik antara dokumen ini dan PLAN.md, PLAN.md yang menang.*
