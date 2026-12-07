# 13 — Catatan Terbuka & Konsolidasi Menunggu Konfirmasi

> **Dokumen turunan PLAN.md.** Versi snapshot: 8 Desember 2026 · Tanggal sumber PLAN.md: final 7 Desember 2026, amendemen 8 Desember 2026 · Bagian PLAN.md asal: Bagian 12 + konsolidasi semua tanda menunggu konfirmasi di seluruh dokumen
> Dokumen terkait: [01-product.md](01-product.md) · [05-packages-pricing.md](05-packages-pricing.md) · [02-architecture.md](02-architecture.md)

## 12. Catatan terbuka

- Harga adalah harga awal untuk belajar pasar (bisa digeser untuk client baru tanpa mengganggu yang sudah beli; admin bisa ubah dari panel).
- Masa aktif & masa edit diatur di **Timeline masa aktif** (Bagian 6) dan **Glosarium Status** (Bagian 2b).
- **Syarat pendaftaran individu Midtrans: BELUM PASTI — konfirmasi saat registrasi.** Dokumen legalitas resmi Midtrans mencantumkan individu wajib KTP + NPWP, sedangkan halaman Passport resmi Midtrans menyatakan Starter Pack (bank transfer, GoPay, QRIS) untuk individu cukup KTP dan NPWP baru diperlukan untuk metode pembayaran lain. Kedua sumber resmi itu tidak sama; plan tidak memilih salah satu — buktikan saat registrasi produksi. Verifikasi produksi juga memerlukan website bisnis yang bisa ditinjau; halaman landing + legal sudah dimasukkan ke MVP untuk kebutuhan ini.
- **Keputusan terbuka:** spend cap Supabase (Bagian 3) dan butir-butir bertanda *(menunggu konfirmasi)*: komponen jasa Premium Rp100.000 (Bagian 6), Alamat Fisik semua paket (Bagian 6), add-on dibuatin Rp150.000 (Bagian 6), reschedule tidak melewati 18 bulan (Bagian 6), pengaman arsip Premium (Bagian 11).
- **Review khusus UI layout DITUNDA (keputusan Syamsul, 8 Des 2026):** fokus Milestone 1 dulu. UI layout adalah nilai jual utama produk, tetapi plan saat ini baru memuat arah visual template pertama (Bagian 9), belum spesifikasi layout per seksi, pengalaman tamu di HP, UX editor/dashboard, dan layout landing. Putaran review/spesifikasi UI layout **wajib dilakukan sebelum Milestone 2 dimulai** — M2 tidak boleh dibangun hanya dari arah visual satu kalimat.

## Konsolidasi tanda "menunggu konfirmasi" & verifikasi (ekstraksi, bukan keputusan baru)

Daftar di bawah ini mengumpulkan semua butir bertanda *(menunggu konfirmasi)* dan butir yang wajib diverifikasi, dari seluruh PLAN.md. Redaksi keputusan sementaranya tetap seperti tertulis di bagian asalnya masing-masing.

| # | Butir | Status di PLAN.md | Bagian asal |
|---|---|---|---|
| 1 | Spend cap Supabase Pro — dimatikan (rekomendasi penyusun) atau tetap aktif | Keputusan terbuka, menunggu konfirmasi Syamsul | Bagian 3, 12 |
| 2 | Komponen jasa dibuatin di dalam harga Premium = Rp100.000 | Usulan penyusun, menunggu konfirmasi | Bagian 6, 14.7 |
| 3 | Alamat Fisik (amplop) tersedia di semua paket | Keputusan sementara, menunggu konfirmasi | Bagian 6 |
| 4 | Add-on dibuatin Basic/Pro = Rp150.000 | Menunggu konfirmasi | Bagian 6, 14.7 |
| 5 | Reschedule tidak boleh melewati batas 18 bulan dari publish awal (melewati = wajib perpanjangan) | Keputusan sementara, menunggu konfirmasi | Bagian 6 |
| 6 | Pengaman arsip Premium: tanpa batas tambahan untuk sekarang, ditinjau ulang setelah data biaya nyata ≥ 6 bulan | Keputusan sementara, menunggu konfirmasi | Bagian 11 |

**Wajib diverifikasi saat registrasi produksi Midtrans (bukan keputusan produk):**

| # | Butir | Catatan di PLAN.md | Bagian asal |
|---|---|---|---|
| 1 | Syarat individu: KTP saja vs KTP + NPWP | BELUM PASTI — dua sumber resmi Midtrans tidak sama; konfirmasi saat registrasi | Bagian 12 |
| 2 | Penerapan MDR QRIS 0% BI di Midtrans | BELUM DIKONFIRMASI GATEWAY — pricing Midtrans masih menampilkan 0,7% rata | Bagian 13 |
| 3 | Posisi kategori merchant QRIS: UMI vs UKE/UME/UBE | Wajib ditanyakan saat registrasi; menentukan tier MDR 0% | Bagian 13 |
| 4 | Status PPN per metode pembayaran Midtrans | Konflik internal di halaman pricing resmi; hitungan plan memakai kasus konservatif ×1,11 | Bagian 13 |
| 5 | Biaya refund Midtrans (tidak ada biaya refund tambahan, potongan awal tidak kembali) | Perlu re-verifikasi sebelum dipakai di kebijakan refund publik | Bagian 13 |
| 6 | Tarif ShopeePay 2% (grid) vs 1,5% (teks artikel) | Plan memakai angka grid yang konservatif | Bagian 13 |

---
*Berasal dari PLAN.md — jangan diedit langsung di sini untuk keputusan produk. Jika ada konflik antara dokumen ini dan PLAN.md, PLAN.md yang menang.*
