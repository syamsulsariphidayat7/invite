# 01 — Produk, Prinsip & Glosarium Status

> **Dokumen turunan PLAN.md.** Versi snapshot: 8 Desember 2026 · Tanggal sumber PLAN.md: final 7 Desember 2026, amendemen 8 Desember 2026 · Bagian PLAN.md asal: Bagian 1, 2, 2b
> Dokumen terkait: [02-architecture.md](02-architecture.md) · [10-mvp-scope.md](10-mvp-scope.md) · [13-open-items.md](13-open-items.md)

## 1. Produk

- **Invite** — platform undangan digital untuk **semua jenis acara sejak awal**: pernikahan, ulang tahun, aqiqah, wisuda, kantor, reuni, dan lainnya.
- **Dua model produk, satu mesin undangan:**
  - **Mandiri** — client daftar, buat draft gratis, bayar saat publish, edit sendiri. **Batas anti-abuse draft:** maks 3 draft aktif per akun, kuota upload draft dibatasi (foto draft ikut kuota paket terendah), draft yang tidak aktif 90 hari dihapus setelah pemberitahuan email — draft gratis tidak boleh jadi storage gratis tanpa batas.
  - **Dibuatin** — client order manual, admin yang menginputkan. Client jalur dibuatin hanya dapat **dashboard kirim saja**: kelola daftar tamu, ambil link personal per tamu, kirim undangan, lihat RSVP. Edit isi undangan tetap lewat admin.
- **Posisi pasar: premium & terdepan.** Yang di kompetitor dijual terpisah atau dikunci di paket atas, di Invite jadi standar pengalaman premiumnya. Patokan riset kompetitor (12 layanan, 7 Des 2026): halaman artifact `riset-kompetitor-undangan-digital`. *(Hasil riset dan skor perbandingan di dokumen ini adalah penilaian subjektif penyusun plan, bukan data terverifikasi — lihat Bagian 3.)*
- **Domain:** subdomain lama dipakai lagi — `invite.boundless.my.id`, URL undangan **langsung slug**: `invite.boundless.my.id/{slug}?to={slug-tamu}-{token}` (format & aturan parsing token di Bagian 7).
- **Aturan slug undangan:** hanya huruf kecil, angka, dan tanda hubung (karakter lain — termasuk `_` dan `.` — otomatis tertolak oleh aturan karakter ini); panjang 4–40 karakter; tidak diawali/diakhiri tanda hubung. **Daftar slug terlarang** wajib dijaga dan luas, karena URL langsung `/{slug}`: rute app (`dashboard`, `login`, `admin`, `api`, `masuk`, `daftar`, `checkout`, `bantuan`), halaman publik & legal (`harga`, `syarat-ketentuan`, `kebijakan-privasi`, `refund`, `faq`, `kontak`, `blog`, `tentang`, `undangan`), aset & sistem (`static`, `assets`, `preview`, `well-known`, `favicon.ico`, `robots.txt`, `sitemap.xml`). Setiap rute baru yang ditambahkan aplikasi wajib didaftarkan ke daftar ini sebelum rilis.

## 2. Prinsip yang mengikat

1. **Fleksibel & reusable** — jangan sampai di tengah produksi harus menambah field yang terlewat. Struktur seksi generik-modular, field opsional, kontrak data **aditif** (field baru ditambah sebagai opsional, tidak mengubah/menghapus yang lama).
2. **Stack dipilih dari kecocokan projek**, bukan tren atau kebiasaan.
3. **Tema beda struktur, bukan reskin** — kompetitor terkuat (Syahdu, 146 desain) pada dasarnya satu kerangka berganti motif. Keunggulan Invite: tiap tema beda komposisi/urutan/tata letak secara struktural, dimungkinkan oleh seksi modular yang bisa diatur urutan & variannya.
4. **Keputusan hari ini tidak mengunci selamanya** — pembayaran dibungkus adapter; backend berat bisa ditambah sebagai adapter di seam yang sudah disiapkan.
5. **Plan dulu sampai matang** — build hanya atas perintah eksplisit.

## 2b. Glosarium Status

Satu kata, satu arti. Tiga keluarga status yang tidak boleh dicampur:

| Keluarga | Nilai | Arti |
|---|---|---|
| **Status publikasi** (isi undangan) | DRAF · TERBIT · DITARIK | Belum publish · live · ditarik manual dari publik oleh pemilik/admin |
| **Status masa aktif** (umur undangan TERBIT) | AKTIF-EDIT · AKTIF-TERKUNCI · TENGGANG · NONAKTIF | Edit bebas · tayang tapi terkunci · tenggang 30 hari · tidak tayang publik. Premium berhenti di AKTIF-TERKUNCI selamanya |
| **Status transaksi** | MENUNGGU · LUNAS · KEDALUWARSA · GAGAL, plus transaksi REFUND sebagai catatan terpisah | Refund tidak pernah mengubah status transaksi asal (lihat Bagian 6) |

Kata "arsip" hanya sebutan umum untuk halaman Premium berstatus AKTIF-TERKUNCI jangka panjang — bukan nama status.

---
*Berasal dari PLAN.md — jangan diedit langsung di sini untuk keputusan produk. Jika ada konflik antara dokumen ini dan PLAN.md, PLAN.md yang menang.*
