# 06 — Pembayaran, Refund & Model Biaya Transaksi

> **Dokumen turunan PLAN.md.** Versi snapshot: 8 Desember 2026 · Tanggal sumber PLAN.md: final 7 Desember 2026, amendemen 8 Desember 2026 · Bagian PLAN.md asal: Bagian 6 (bagian transaksi) + Bagian 13
> Dokumen terkait: [05-packages-pricing.md](05-packages-pricing.md) · [12-cost-model.md](12-cost-model.md) · [09-admin-panel.md](09-admin-panel.md)
> **Catatan duplikasi:** Bagian 13 juga ada di [12-cost-model.md](12-cost-model.md) — ubah di PLAN.md dulu, lalu sinkronkan keduanya.

## 6. Paket & Harga (Nomor 10–12) — bagian transaksi

**Pembayaran (Nomor 11):** **Midtrans** — gratis pendaftaran, tanpa biaya bulanan, potongan hanya per transaksi sukses (tarif terverifikasi di Bagian 14). Wajib dibungkus **lapisan adapter pembayaran** (aplikasi hanya kenal: buat transaksi, cek status, terima notifikasi) dan transaksi menyimpan nama provider + ID generik, supaya ganti provider = tulis adapter baru, bukan bongkar aplikasi. **Syarat webhook:** notifikasi wajib (1) lolos **verifikasi signature**, (2) **order_id dikenal & nominal cocok** dengan pesanan di database, (3) diproses **idempoten** (notifikasi dobel tidak mengubah apa pun), dan (4) **status final tidak bisa mundur** (transaksi yang sudah lunas tidak bisa kembali ke status sebelumnya oleh notifikasi apa pun).

**Status transaksi & refund:** status yang digerakkan sistem (webhook/adapter) bersifat monoton — status final tidak bisa mundur. **Refund bukan kemunduran status**: refund dicatat sebagai **transaksi terpisah bertipe "refund"** yang terhubung ke transaksi asal (transaksi asal tetap LUNAS). **Pengecualian perubahan manual admin** (Bagian 10): admin boleh mengubah status secara manual hanya dengan **alasan tertulis wajib**, dan setiap perubahan tercatat di **audit log** (siapa, kapan, status sebelum → sesudah, alasan); perubahan manual tidak menghapus catatan webhook.

**Jasa dibuatin (Nomor 12):** termasuk di Premium; add-on Rp150.000 untuk Basic/Pro *(menunggu konfirmasi)*. Ruang lingkup terukur: admin menginputkan dari bahan yang dikirim client, **bahan wajib lengkap di awal**, termasuk **maks 2× revisi minor** (teks/foto, bukan ganti tema/struktur) — bukan desain custom. Di luar itu dikenai biaya tambahan atau diarahkan edit sendiri lewat dashboard kirim-saja setelah akun dibuatkan.
**Komponen jasa di dalam harga:** agar refund bisa dihitung, setiap pembelian yang memuat jasa dibuatin dipecah menjadi komponen paket + komponen jasa. Untuk **Premium, komponen jasa ditetapkan Rp100.000** *(usulan penyusun, menunggu konfirmasi)* — alasannya: setara patokan harga jasa input di pasar dan ±40% harga Premium; sisa Rp149.000 adalah komponen paket (setara harga Pro). Untuk pembelian add-on, komponen jasa = harga add-on (Rp150.000).

**Kebijakan refund:** undangan yang **belum publish** bisa refund penuh **untuk komponen paket**; yang **sudah publish tidak bisa refund**. Pengecualian: (a) kegagalan teknis dari sisi Invite yang tidak bisa diperbaiki; (b) **kompensasi check-in Fase 1.5** (Bagian 11); (c) **komponen jasa dibuatin mengikuti Tabel Tahap Refund di bawah ini** — aturan refund penuh sebelum publish **tidak berlaku untuk komponen jasa**, karena tenaga admin sudah keluar sebelum publish. Refund ke pembeli sebesar nominal sesuai perhitungan; **biaya payment yang sudah terpotong gateway tidak kembali ke Invite** (TERVERIFIKASI dari Midtrans: tidak ada biaya refund tambahan, tetapi merchant tetap dikenakan biaya transaksi awal) dan menjadi beban Invite. Kebijakan ini tampil di halaman harga & S&K (syarat aktivasi Midtrans).

**Tabel Tahap Refund Dibuatin** (persentase = porsi komponen jasa yang masih bisa direfund; komponen paket mengikuti aturan umum di atas):

| Tahap pengerjaan | Refund komponen jasa |
|---|---|
| Bahan diterima, belum dikerjakan | 100% |
| Draf pertama selesai | 50% |
| Revisi berjalan / selesai, belum publish | 25% |
| Sudah publish | 0% |

**Contoh hitungan refund Premium (Rp249.000 = paket Rp149.000 + jasa Rp100.000):**
- Bahan diterima, belum dikerjakan: Rp149.000 + 100% × Rp100.000 = **Rp249.000** (penuh).
- Draf pertama selesai: Rp149.000 + 50% × Rp100.000 = **Rp199.000**.
- Revisi berjalan/selesai, belum publish: Rp149.000 + 25% × Rp100.000 = **Rp174.000**.
- Sudah publish: **Rp0** (di luar pengecualian teknis & kompensasi check-in).
Contoh add-on (Basic Rp99.000 + add-on Rp150.000), tahap draf pertama: Rp99.000 + 50% × Rp150.000 = **Rp174.000**.

## 13. Model Biaya & Break-Even

**Tarif payment (TERVERIFIKASI, halaman pricing resmi Midtrans, diakses 7 Des 2026):** VA Rp4.000/transaksi · QRIS 0,7% · GoPay 2% · ShopeePay 2% (grid harga; teks artikel di halaman yang sama menulis 1,5% — dipakai angka grid yang konservatif) · DANA 1,5% · OVO 1,5% · kartu 2,9% + Rp2.000 · tanpa biaya setup/bulanan. **Status PPN terbagi dua (TERVERIFIKASI, halaman pricing Midtrans):** VA, DANA, OVO, dan kartu **belum termasuk PPN** (efektif = tarif × 1,11); QRIS, GoPay, dan ShopeePay **sudah termasuk PPN** menurut note grid — namun teks artikel di halaman yang sama masih menulis semua tarif belum termasuk PPN, jadi ada **konflik internal di sumber resmi**. Hitungan dokumen ini memakai × 1,11 untuk semua metode sebagai **kasus konservatif**; kasus terbaik (PPN sudah termasuk) menghasilkan penerimaan bersih QRIS: Basic Rp98.307 · Pro Rp147.957 · Premium Rp247.257 (selisih +Rp76…+Rp192 per penjualan, arah memperbaiki margin; menggeser break-even < 2% dan tidak mengubah kesimpulan tabel sensitivitas). Konfirmasi final ke Midtrans sebelum angka dipakai di materi publik. Biaya refund: tidak ada biaya refund tambahan, tetapi potongan transaksi awal tidak kembali (blog resmi Midtrans; **perlu re-verifikasi sebelum angka dipakai di kebijakan refund publik** — halaman docs refund tidak dapat diakses saat verifikasi ulang 7 Des 2026).

**Kebijakan QRIS Bank Indonesia (TERVERIFIKASI, halaman MDR BI + Siaran Pers No. 28/159/DKom, 17 Agustus 2026, efektif 1 Oktober 2026):** MDR 0% berjenjang per kategori merchant — **Reguler UMI: 0% s.d. Rp500.000, di atasnya 0,3%**; **Reguler UKE/UME/UBE: 0% s.d. Rp100.000, di atasnya 0,7%**; Pendidikan 0,6%; SPBU 0,4%; BLU/G2P/P2G/donasi nirlaba 0% semua nominal. Implikasi bila akun Midtrans tergolong **UMI**: seluruh paket (harga ≤ Rp299.000) berpotensi MDR 0% — peluang margin yang belum diperhitungkan. Namun penerapan di Midtrans **BELUM DIKONFIRMASI GATEWAY** — halaman pricing Midtrans masih menampilkan QRIS 0,7% rata tanpa tier 0%. Karena itu margin Basic tetap dihitung dua versi, dan posisi kategori merchant (UMI vs UKE) wajib ditanyakan saat registrasi produksi.

**Penerimaan bersih per penjualan (setelah potongan + PPN atas potongan):**

| Paket | QRIS 0,7% | QRIS 0% (khusus ≤Rp100rb) | VA | E-wallet 2% |
|---|---|---|---|---|
| Basic Rp99.000 | Rp98.231 | **Rp99.000** | Rp94.560 | Rp96.802 |
| Pro Rp149.000 | Rp147.842 | — | Rp144.560 | Rp145.692 |
| Premium Rp249.000 | Rp247.065 | — | Rp244.560 | Rp243.472 |

**Biaya admin jasa dibuatin per order (asumsi eksplisit):** waktu — input bahan 1,5–3 jam, revisi ≤2× minor 0,5–1 jam, support prioritas ±0,5 jam. Nilai jam — rendah Rp25.000, sedang Rp50.000, tinggi Rp75.000. Hasilnya: **rendah Rp50.000 · sedang Rp175.000 · tinggi Rp375.000** per order dibuatin.

**Margin Premium (termasuk dibuatin), basis penerimaan bersih QRIS ±Rp247.000, dikurangi biaya infra seumur arsip ±Rp20.000 (storage ±45 MB + egress, asumsi Bagian 14 versi ringkas di bawah) dan biaya admin:**

| Skenario admin | Margin Premium |
|---|---|
| Rendah (Rp50.000) | **+Rp177.000** |
| Sedang (Rp175.000) | **+Rp52.000** |
| Tinggi (Rp375.000) | **−Rp148.000** |

Kesimpulan: Premium sehat di skenario rendah–sedang, negatif di tinggi. Penekannya adalah efisiensi proses (formulir bahan terstruktur wajib, batas revisi ditegakkan), bukan harga.

**Koreksi klaim add-on:** biaya admin skenario sedang (Rp175.000) **melebihi** harga add-on (Rp150.000) — add-on tidak menutup biaya admin sendirian; **yang menutup selisihnya adalah margin paket** yang dibeli bersamaan. Margin gabungan (basis QRIS; basis VA ±Rp7.000 lebih rendah):

| Kombinasi | Admin rendah | Admin sedang | Admin tinggi |
|---|---|---|---|
| Basic + add-on (Rp249.000) | +Rp177.000 | +Rp52.000 | −Rp148.000 |
| Pro + add-on (Rp299.000) | +Rp227.000 | +Rp102.000 | −Rp98.000 |

**Break-even biaya platform tetap.** Biaya tetap: Vercel Pro US$20 + Supabase Pro US$25 + email US$0–20 per bulan; kurs Rp16.000 → **Rp8,64 juta/tahun (rendah) s.d. Rp12,48 juta/tahun (tinggi)**. Asumsi pemakaian dibuatin untuk kolom admin: Basic 10% order, Pro 20%, Premium 100%. Kolom "platform saja" **hanya** menutup biaya platform tetap dan belum memotong biaya admin sama sekali; kolom berikutnya sudah memotongnya.

| Komposisi (Basic/Pro/Premium) | Metode | Bersih rata-rata | BE platform saja /thn | BE setelah admin rendah | BE setelah admin sedang | BE setelah admin tinggi |
|---|---|---|---|---|---|---|
| 60/25/15 | QRIS | Rp132.960 | 65–94 | 73–105 | 99–143 | 244–352 |
| 60/25/15 | VA | Rp129.560 | 67–97 | 75–108 | 103–149 | 270–390 |
| 40/35/25 | QRIS | Rp152.803 | 57–82 | 65–93 | 97–139 | 486–701 |
| 40/35/25 | VA | Rp149.560 | 58–84 | 66–95 | 100–145 | 594–858 |
| 0/0/100 | QRIS | Rp247.065 | 35–51 | 44–64 | 120–174 | tidak tercapai (margin negatif) |
| 0/0/100 | VA | Rp244.560 | 36–52 | 45–65 | 125–180 | tidak tercapai (margin negatif) |

**Biaya marjinal arsip Premium (dasar angka infra ±Rp20.000 di atas):** storage 45 MB ≈ Rp185/tahun di atas kuota platform; egress tahun acara (300 tamu × ±10 MB) ±Rp4.500 sekali; egress arsip ±12 kunjungan/tahun < Rp200/tahun; email marjinal ±Rp0. Total 20 tahun arsip ±Rp15.000–25.000 per undangan. Risiko "selamanya" bukan di biaya per undangan, melainkan di biaya platform tetap yang harus ditutup penjualan baru — katup pengamannya adalah definisi "selamanya = selama layanan beroperasi" (Bagian 6), yang tidak boleh dilemahkan di materi jualan.

---
*Berasal dari PLAN.md — jangan diedit langsung di sini untuk keputusan produk. Jika ada konflik antara dokumen ini dan PLAN.md, PLAN.md yang menang.*
