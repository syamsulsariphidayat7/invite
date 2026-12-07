# 05 — Paket & Harga

> **Dokumen turunan PLAN.md.** Versi snapshot: 8 Desember 2026 · Tanggal sumber PLAN.md: final 7 Desember 2026, amendemen 8 Desember 2026 · Bagian PLAN.md asal: Bagian 6 (tabel paket, psikologi harga, definisi selamanya, timeline masa aktif, reschedule)
> Dokumen terkait: [06-payments.md](06-payments.md) · [13-open-items.md](13-open-items.md)

## 6. Paket & Harga (Nomor 10–12)

Sekali bayar per undangan. Harga bisa diubah admin dari panel tanpa deploy (angka di bawah = harga awal).

| | Basic | Pro | Premium ⭐ |
|---|---|---|---|
| Harga | Rp99.000 | Rp149.000 | Rp249.000 |
| Masa aktif | min. 12 bulan | min. 12 bulan | **Selamanya** |
| Galeri | 15 foto | 30 foto + video | 100 foto + video |
| Musik | Library | Library + YouTube | + Upload MP3 |
| Sesi | Maks 2 | Tanpa batas | Tanpa batas |
| Kustomisasi | Warna | Warna + font, atur urutan seksi | Semua |
| Amplop | Bank & e-wallet | + QRIS | + QRIS |
| Alamat fisik (kado) | ✓ | ✓ | ✓ |
| Kunci privasi | — | ✓ | ✓ |
| QR check-in + layar sapa | — | — | **Menyusul** (Fase 1.5, Bagian 11) |
| Jasa dibuatin | Add-on +Rp150rb | Add-on +Rp150rb | **Termasuk** |
| Support | Standar | Standar | Prioritas |

Catatan tabel: baris pembeda **tema** (Standar vs Semua) sengaja **belum ditampilkan** selama katalog hanya berisi 1 template — baris itu aktif lagi saat tema ke-2 rilis, tanpa mengubah struktur paket. *(Dua keputusan sementara menunggu konfirmasi: Alamat Fisik tersedia di semua paket, dan harga add-on dibuatin Rp150.000 — lihat catatan psikologi harga dan Bagian 14.)*

**Psikologi harga (disengaja):** semua angka berakhiran 9; Basic nempel di bawah ambang Rp100rb. Tetap 3 paket — efek umpannya dimainkan lewat fitur: **Pro sengaja "nanggung"** (masa aktif terbatas, tanpa upload MP3, tanpa jasa dibuatin), sehingga Premium terasa sebagai pilihan yang rugi dilewatkan ("tambah Rp100rb, undangan hidup selamanya + dibuatkan admin + musik upload bebas"). Premium adalah paket yang direkomendasikan. QR check-in **tidak** dipakai sebagai bahan psikologi harga selama Fase 1.5 belum rilis; di halaman harga ia hanya muncul dengan kalimat standar "check-in hari-H menyusul, tanpa tanggal pasti" (lihat Bagian 11). Dengan add-on dibuatin Rp150.000: Basic + dibuatin = Rp249.000 (sama dengan Premium, tapi tanpa selamanya/MP3/galeri 100) dan Pro + dibuatin = Rp299.000 (**lebih mahal dari Premium**) — siapa pun yang butuh dibuatin selalu lebih untung mengambil Premium, jadi add-on resmi berfungsi sebagai **corong upsell**, bukan jalur pendapatan yang berdiri sendiri.

**Definisi "selamanya":** halaman tayang tanpa tanggal kedaluwarsa **selama layanan Invite beroperasi**. Batasnya: (1) bila layanan tutup, ada pemberitahuan jauh-jauh hari + masa ekspor data; (2) kuota paket (foto/storage) tetap berlaku — selamanya soal waktu tayang, bukan jumlah; (3) akun/undangan dihapus = ikut terhapus; (4) konten melanggar bisa diturunkan. Setelah kunci edit, halaman Premium tetap tayang (status AKTIF-TERKUNCI, lihat timeline di bawah).

**Timeline masa aktif** — berlaku Basic & Pro; Premium berhenti di AKTIF-TERKUNCI (selamanya):
1. **AKTIF-EDIT** — sejak publish sampai 30 hari setelah sesi terakhir: tayang penuh, edit bebas. Masa aktif keseluruhan: **12 bulan dari publish awal ATAU 30 hari setelah sesi terakhir, mana yang lebih lama**, dengan batas atas **tanggal sesi terakhir maksimal 18 bulan dari tanggal publish awal**.
2. **AKTIF-TERKUNCI** — setelah kunci edit (30 hari pasca sesi terakhir) sampai masa aktif berakhir: tayang penuh, **tidak bisa diedit sama sekali**; satu-satunya aksi pemilik adalah membeli perpanjangan.
3. **TENGGANG** — 30 hari setelah masa aktif berakhir: halaman masih tayang, tidak bisa diedit, pemilik bisa memperpanjang.
4. **NONAKTIF** — setelah TENGGANG: halaman tidak tayang publik kecuali diperpanjang; data tersimpan mengikuti Tabel Retensi (Bagian 7).

**Kasus tepi transisi:** Bila masa aktif berakhir tepat pada saat fase AKTIF-TERKUNCI dimulai (kasus masa aktif = 30 hari setelah sesi terakhir dan berakhir bersamaan), undangan dapat langsung beralih dari AKTIF-EDIT ke TENGGANG tanpa masa AKTIF-TERKUNCI — ini kasus tepi yang sah, bukan bug. Implementasi transisi lifecycle (Bagian 14.6) wajib menerimanya sebagai transisi yang valid dan mengujinya, bukan memaksakan urutan AKTIF-EDIT → AKTIF-TERKUNCI → TENGGANG dalam semua kasus.

**Reschedule 1×:** hanya boleh dipakai di fase AKTIF-EDIT dan **hanya sebelum sesi pertama berlangsung**; tanggal baru **tidak boleh melewati batas 18 bulan dari publish awal** — melewati batas itu wajib perpanjangan *(keputusan sementara, menunggu konfirmasi)*.

**Harga & durasi perpanjangan masa aktif (Fase 1.5) — BELUM ditetapkan:** kunci konfigurasi perpanjangan di-seed **null** (`0003_seed_config.sql`) dan **tidak ada angka yang dikarang di skema**. Nilai harga & durasi diisi admin lewat panel **sebelum rilis Fase 1.5**; fitur perpanjangan tidak bisa dijual sebelum nilai itu terisi.

---
*Berasal dari PLAN.md — jangan diedit langsung di sini untuk keputusan produk. Jika ada konflik antara dokumen ini dan PLAN.md, PLAN.md yang menang.*
