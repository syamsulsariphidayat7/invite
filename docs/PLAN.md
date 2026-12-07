# Plan Final — Invite (Undangan Digital)

> **DOKUMEN MASTER — SINGLE SOURCE OF TRUTH.** Dokumen ini adalah acuan tertinggi untuk seluruh keputusan produk Invite. Dokumen turunan di `docs/` (01–14 + changelog) dan dokumen engineering di `engineering/` adalah ekstraksi dan turunan teknis dari dokumen ini. **Jika ada konflik antara dokumen ini dan dokumen turunan/engineering mana pun, dokumen inilah yang menang.** Setiap perubahan pada dokumen ini **wajib dipropagasikan** ke dokumen turunannya pada kesempatan yang sama; dokumen turunan tidak boleh diedit untuk mengubah keputusan produk — ubah di sini dulu, lalu turunkan.

Dokumen acuan build. Semua keputusan di dokumen ini diputuskan Syamsul dalam sesi planning 7 Desember 2026 (17 nomor + audit field per seksi), ditambah hasil review berlapis yang sudah disepakati. Butir yang masih bertanda **(menunggu konfirmasi)** adalah keputusan sementara yang berlaku sampai Syamsul mengonfirmasi. Build hanya dimulai atas perintah eksplisit "gas".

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

## 3. Stack (Nomor 8)

- **SvelteKit + Tailwind CSS** (frontend + server), **Supabase** (PostgreSQL + Auth + Storage), deploy **Vercel**.
- Dipilih lewat matriks kecocokan projek (halaman publik ringan untuk HP & tahan spike hari-H 30%, dashboard CRUD/auth/storage 30%, skalabilitas 20%, biaya & operasi solo 20%): SvelteKit+Supabase 8,8 · Next.js+Supabase 8,5 (close call) · SvelteKit+Rust 7,5. **Skor ini penilaian subjektif penyusun plan, bukan data terverifikasi** — alat bantu keputusan internal, bukan dasar keputusan keras.
- **Rust tidak dipakai sebagai backend utama**: beban kerja Invite adalah CRUD I/O-bound, bukan compute-bound. Rust dicadangkan untuk fase 2 bila ada job yang terbukti berat (proses gambar massal, antrean broadcast).
- Syarat keamanan dari hari pertama: **RLS aktif di semua tabel** (client hanya melihat undangannya sendiri), cek kepemilikan di tiap request, rate limit di endpoint auth, validasi input di boundary, upload divalidasi tipe & ukuran.
- **Biaya operasional:** produksi komersial tidak bisa di tier gratis — Vercel Hobby dilarang untuk penggunaan komersial (TERVERIFIKASI, Fair Use Guidelines Vercel) dan storage Supabase Free hanya 1 GB (TERVERIFIKASI, halaman pricing Supabase), sementara produk ini berat di foto. Baseline produksi = Vercel Pro (US$20/bulan, TERVERIFIKASI) + Supabase Pro (US$25/bulan, TERVERIFIKASI). Konsekuensi wajib di MVP: **foto dikompresi otomatis saat upload** (resize ke batas wajar + format WebP) agar storage dan bandwidth terkendali; tanpa ini margin paket habis oleh biaya simpan.
- **Arsitektur upload:** body request serverless Vercel terbatas (±4,5 MB), jadi file **tidak lewat server kita**: client mengompresi di browser (resize + WebP) lalu **upload langsung ke Supabase Storage via signed URL**. Validasi tidak percaya client: **batas tipe & ukuran file diset di bucket Storage** (foto: image saja, maks 5 MB per file sebagai pengaman; MP3: audio saja, maks 10 MB). Sesudah upload ada **verifikasi magic bytes** (isi file harus cocok dengan tipenya, bukan hanya ekstensi/MIME laporan client) dan **job bersih-bersih berkala untuk file yatim** (file terupload tanpa catatan database, mis. dari upload yang ditinggalkan).
- **Penegakan kuota upload (reservasi):** saat signed URL diterbitkan, ukuran file yang dideklarasikan client **direservasi** dari sisa kuota paket (reservasi kedaluwarsa 15 menit bila upload tidak selesai), sehingga upload paralel tidak bisa sama-sama lolos melebihi kuota. Toleransi kelebihan = **nol di luar reservasi**. Saat rekonsiliasi setelah upload, bila ukuran aktual melebihi reservasi/kuota, **file yang paling akhir selesai diunggah yang dikarantina dan dihapus lebih dulu** (yang lebih dulu aman), dan pemilik diberi notifikasi di dashboard.
- **Spend cap Supabase — KEPUTUSAN TERBUKA (menunggu konfirmasi Syamsul):** Supabase Pro memasang spend cap aktif secara default; bila kuota (termasuk egress) terlampaui, layanan di atas kuota **diblokir sampai siklus berikutnya**. Untuk produk undangan, risiko terburuknya adalah undangan mati di tengah hari-H. **Rekomendasi penyusun: spend cap DIMATIKAN**, diganti pengaman berlapis: (a) alarm biaya/kuota berjenjang (notifikasi pada 50%, 75%, 90% pemakaian egress & storage), (b) aset statis & gambar dilayani dengan cache CDN agresif agar egress Storage minimal, (c) pemantauan manual di hari-H acara besar, (d) prosedur manual menaikkan batas saat alarm berbunyi. Alternatifnya: spend cap tetap aktif (tagihan terkendali, tapi menerima risiko undangan tidak bisa dibuka saat kuota habis).
- **Email produksi:** SMTP bawaan Supabase hanya untuk development (rate limit kecil). Produksi wajib **SMTP kustom** (mis. Resend — Free 3.000 email/bulan, Pro US$20/bulan untuk 50.000 email, TERVERIFIKASI dari halaman pricing Resend; provider bisa diganti, diperlakukan seperti adapter) untuk email verifikasi, notifikasi RSVP, dan email sistem lain, lengkap dengan **SPF/DKIM** pada domain pengirim — biayanya masuk hitungan operasional (lihat Bagian 14).
- **Arah skema data:** hybrid — entitas inti sebagai tabel relasional (user, undangan, sesi, tokoh, tamu, RSVP, item amplop, transaksi), sedangkan **konten seksi yang fleksibel disimpan sebagai JSONB terversikan per undangan** (tiap seksi: tipe, urutan, varian, aktif, data). Ini yang membuat urutan/varian seksi dan penambahan field aditif murah, tanpa migrasi tabel per seksi.

## 4. Auth (Nomor 9)

- Dua metode alternatif dalam satu akun: **email + password** atau **OAuth Google** (Supabase Auth).
- Login Google dengan email yang sama harus tersambung ke akun yang sama (identity linking) — tidak boleh jadi akun dobel.
- **Verifikasi email:** akun email+password wajib verifikasi email **sebelum bisa upload file & publish** (draft teks boleh langsung, untuk menahan abuse multi-akun tanpa membebani awal pengalaman). Akun Google dianggap sudah terverifikasi oleh Google, aturan ini tidak berlaku untuk mereka.
- Login OTP WhatsApp: parkir fase 2.

## 5. Halaman Undangan Publik

- **Cover terkunci** — isi tidak bisa diakses sebelum klik "Buka Undangan"; musik mulai dari klik tersebut; tombol musik on/off mengambang.
- **Multi-sesi** — bebas tambah sesi; tiap sesi punya tombol Google Maps + Simpan Tanggal (Google Calendar); countdown otomatis ke sesi paling awal.
- **Profil modular per jenis acara**; field opsional yang kosong tidak ditampilkan.
- **Galeri** foto grid + lightbox + 1 video YouTube opsional.
- **Musik 3 sumber**: library bawaan, link YouTube, upload MP3 (akses per paket).
- **RSVP + ucapan satu form**; ucapan langsung tampil, owner bisa hapus/sembunyikan. Pada undangan berkode akses, submit RSVP/ucapan ikut terkunci oleh verifikasi kode (aturan lengkap di Bagian 8.8 dan 14.6).
- **Amplop digital lengkap**: bank, e-wallet, QRIS, alamat kado fisik; tombol Salin Nomor.
- **Kunci privasi** (Pro ke atas), dua lapis yang independen — pemilik bisa mengaktifkan salah satu atau keduanya:
  1. **Soft lock** — mode "hanya tamu terdaftar". **Keputusan eksplisit: soft lock adalah pembatas kesopanan, jadi data seksi TETAP DIKIRIM ke browser** — link personal memang bisa diteruskan, dan itu diterima sebagai perilaku by design, bukan celah. Soft lock hanya bekerja di lapisan UI/UX (cover menampilkan nama tamu dari link personal; pengunjung tanpa link personal melihat cover umum), **bukan** pengaman data dan **tidak** memblokir apa pun di server/RLS.
  2. **Kode akses opsional** yang dibuat pemilik (4–6 karakter) — tamu memasukkannya sekali untuk membuka; inilah lapis yang benar-benar mengunci. **Syarat implementasi: kode akses wajib diverifikasi di server — data seksi undangan tidak dikirim ke browser sama sekali sebelum kode terbukti benar; overlay di client hanya tampilan, bukan pengaman.**
  
  Perbedaan perlakuan keduanya disengaja dan tidak boleh disamakan saat implementasi: yang memblokir data hanyalah kode akses; soft lock tidak (spesifikasi policy-nya di Bagian 14.6).
- Seksi bisa **diatur urutannya** dan punya **varian tampilan**; client bisa ganti **warna aksen** (semua paket) dan **font** (Pro ke atas).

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

## 8. Audit Field (Nomor 13) — hasil audit per seksi

Prinsip semua seksi: field opsional yang kosong = seksi/elemen tidak tampil. Judul seksi hampir selalu bisa dikustom.

### 8.1 Cover
Judul acara (wajib) · label pembuka kustom (opsional) · foto cover (opsional) · nama tamu + sapaan otomatis dari link personal (wajib) · tanggal ringkas sesi pertama (opsional) · monogram/inisial otomatis atau logo upload (opsional) · teks tombol kustom, bawaan "Buka Undangan" (opsional).

### 8.2 Pembuka
Salam pembuka, ada bawaan per jenis acara/agama (wajib, bisa diedit) · ayat suci/kutipan + sumbernya (opsional) · kata pengantar (wajib, bisa diedit) · foto pembuka kecil (opsional).

### 8.3 Profil / Tokoh (banyak tokoh, urutan bisa diatur)
Nama lengkap (wajib) · nama panggilan (opsional) · foto (opsional) · peran/label kustom (opsional) · nama ayah & ibu (opsional) · Instagram (opsional) · deskripsi singkat (opsional) · keterangan bebas khas jenis acara (opsional, jaring pengaman fleksibilitas).

### 8.4 Sesi (banyak sesi) + Countdown
Per sesi: nama sesi kustom (wajib) · tanggal (wajib) · jam mulai (wajib) · jam selesai / "s/d selesai" (opsional) · zona waktu WIB/WITA/WIT (bawaan ikut undangan) · nama tempat (wajib) · alamat lengkap (wajib) · tautan Google Maps (opsional) · catatan sesi (opsional). Countdown: aktif/nonaktif, target otomatis sesi paling awal, label kustom (opsional).

### 8.5 Galeri
Per foto: file (wajib) · caption (opsional) · urutan (bisa diatur). Video: tautan YouTube, maks 1 (opsional) · judul video (opsional). Judul seksi kustom (opsional).

### 8.6 Timeline / Cerita
Per momen: label waktu teks bebas (opsional) · judul momen (wajib) · cerita (wajib) · foto momen (opsional) · urutan (bisa diatur). Judul seksi kustom dengan bawaan per jenis acara (opsional).

### 8.7 Amplop Digital (daftar item, urutan bisa diatur)
Per item: jenis (Bank / E-Wallet / QRIS / Alamat Fisik) · nama bank/e-wallet · nomor rekening/e-wallet · nama pemilik · gambar QRIS (untuk jenis QRIS) · alamat kado fisik (nama penerima + alamat + no. HP, untuk jenis Alamat Fisik) · catatan per item (opsional). Teks pengantar (opsional) · judul seksi kustom (opsional). Tombol Salin Nomor otomatis di tiap item.

### 8.8 RSVP & Ucapan
Form: nama (otomatis dari link personal; manual bila tanpa link) · status kehadiran Hadir/Tidak Hadir/Masih Ragu (wajib) · jumlah orang (wajib saat hadir) · pilihan sesi yang dihadiri (tampil bila sesi > 1, multi-select) · ucapan (opsional). Pengaturan pemilik: RSVP dan ucapan bisa dimatikan terpisah · batas maks jumlah orang per RSVP (bawaan 5). Tersimpan per respons: nama, status, jumlah, sesi dipilih, ucapan, waktu kirim, kaitan ke data tamu. **Anti-spam:** form publik wajib honeypot + rate limit per IP/undangan + filter kata dasar untuk ucapan; moderasi hapus/sembunyikan oleh pemilik tetap berlaku. **Notifikasi pemilik:** RSVP/ucapan masuk memicu notifikasi email ke pemilik (langsung atau ringkasan, bisa diatur) — pemilik tidak harus membuka dashboard untuk tahu. **RSVP pada undangan berkode akses:** bila undangan memasang kode akses (`access_code_hash` terisi), submit RSVP/ucapan **wajib lolos verifikasi kode di server terlebih dulu** — kode disertakan pada submit, atau dibuktikan sekali lalu diingat per sesi tamu setelah verifikasi pertama; endpoint RSVP menolak submit tanpa bukti kode yang valid, dan endpoint RSVP publik ikut rate limit (penegakan server-nya di Bagian 14.6). Aturan ini tidak berlaku untuk soft lock: undangan yang hanya memakai soft lock (tanpa kode akses) menerima RSVP seperti undangan terbuka, konsisten dengan keputusan perilaku soft lock di Bagian 5.

### 8.9 Live Streaming (daftar tautan)
Per item: label platform kustom (wajib) · tautan streaming (wajib) · sesi terkait (opsional; kosong = semua sesi) · keterangan (opsional). Judul seksi kustom (opsional).

### 8.10 Dresscode (daftar warna)
Per item: nama warna (wajib) · contoh warna visual dari pemilih warna (opsional) · untuk siapa (opsional) · catatan gaya (opsional). Teks pengantar (opsional) · judul seksi kustom (opsional).

### 8.11 Turut Mengundang (daftar nama)
Per item: nama (wajib) · keterangan gelar/jabatan/relasi (opsional) · label kelompok — nama berlabel sama tampil berkelompok (opsional) · urutan (bisa diatur). Judul seksi kustom, bawaan "Turut Mengundang" (opsional).

### 8.12 Info Tambahan (blok bebas, bisa banyak)
Per blok: judul blok (wajib) · isi teks (wajib) · ikon dari set bawaan (opsional) · gambar pendukung (opsional) · urutan (bisa diatur). Seksi ini jaring pengaman utama: kebutuhan baru (protokol, parkir, aturan anak, dll) masuk sini tanpa field/seksi baru.

### 8.13 Penutup
Teks terima kasih, ada bawaan per jenis acara (wajib, bisa diedit) · salam penutup (opsional) · nama yang berbahagia — bawaan dari nama tokoh + keluarga, bisa diedit bebas (wajib) · foto penutup (opsional) · kutipan penutup (opsional).

### 8.14 Musik (pengaturan global)
Musik aktif/nonaktif · sumber (Library / YouTube / Upload MP3) · lagu library terpilih · tautan YouTube · file MP3. Mulai saat klik Buka Undangan; tombol on/off mengambang. **Lisensi:** lagu library wajib bebas lisensi atau hasil komisi/buatan sendiri — tidak boleh lagu komersial populer; MP3 upload adalah tanggung jawab hukum pengunggah (klausul di S&K).

### 8.15 Pengaturan Undangan (global)
Judul internal untuk dashboard (wajib) · jenis acara, pilihan bawaan + "Lainnya" kustom (wajib) · slug unik, bawaan dari nama, bisa dikustom (wajib) · tema (wajib) · warna aksen (semua paket) + font (Pro ke atas) · zona waktu bawaan (wajib, bawaan WIB) · kunci privasi Terbuka/Hanya tamu terdaftar (Pro ke atas) · gambar pratinjau tautan/OG (opsional, bawaan foto cover — **digenerate otomatis server-side saat publish ke 1200×630**: foto cover di-crop/di-compose dengan judul acara menjadi satu gambar OG; **di-generate ulang setiap cover/judul/tanggal diedit**, dengan URL berversi agar cache pratinjau WhatsApp tidak menayangkan gambar lama; bisa di-override dengan upload gambar sendiri) · status publikasi DRAF/TERBIT/DITARIK (lihat Glosarium) · kode akses privasi (opsional, lihat kunci privasi dua lapis di Bagian 5).

## 9. Template (Nomor 6 & 15)

- Strategi **bertahap**: yang dimatangkan dulu **strukturnya** (model data generik, seksi modular, multi-sesi, profil per jenis acara), bukan templatenya.
- Template produksi pertama: **pernikahan, gaya minimalis modern premium** — bersih, tipografi serif elegan, ruang kosong berani, foto full-bleed; paling menonjolkan craft layout dan aset produksinya paling ringan.
- Tema adat (kekuatan Syahdu) jadi tema berikutnya; tema jenis acara lain menyusul bertahap di atas struktur yang sama.
- Target kualitas (bar riset): tema-tema berikutnya harus beda struktur secara nyata; QR check-in & layar sapa termasuk paket Premium (bukan add-on) mulai Fase 1.5; tanpa watermark di semua paket; galeri besar; masa aktif ≥ 12 bulan.

## 10. Panel Admin (Nomor 16)

Ringkasan (user, undangan, transaksi, pendapatan) · order dibuatin (daftar, status pengerjaan, input atas nama client, buatkan akun kirim-saja) · kelola user (lihat, nonaktifkan, bantu akses) · transaksi (status pembayaran; **perubahan status manual hanya dengan alasan tertulis wajib dan tercatat di audit log** — lihat Bagian 6; catat refund sebagai transaksi terpisah) · kelola tema (tambah/edit, aktif/nonaktif) · kelola library musik · kelola paket & harga (ubah harga/batas fitur/nilai kompensasi tanpa deploy).

## 11. Batas MVP vs Fase 2 (Nomor 17)

**MVP:** auth email/Google (+ verifikasi email untuk email+password sebelum upload/publish) · draft gratis (dengan batas anti-abuse) → bayar publish via Midtrans (adapter + webhook aman & idempoten) · editor lengkap hasil audit field · **kompresi foto di browser + upload langsung ke Storage via signed URL dengan reservasi kuota** · 1 template nikah minimalis modern premium · kelola tamu + import + link personal bertoken acak + kirim wa.me + tracking · halaman publik lengkap (cover terkunci, semua seksi, amplop, RSVP/ucapan + anti-spam, kunci privasi dua lapis dengan verifikasi kode di server) · notifikasi email RSVP ke pemilik via SMTP kustom · Premium: upload MP3, selamanya, termasuk dibuatin · jalur dibuatin + akun kirim-saja · panel admin (Bagian 10) · RLS & hardening dasar · **halaman landing + harga publik + S&K + kebijakan privasi + kebijakan refund** (syarat aktivasi produksi Midtrans sekaligus etalase penjualan; kebijakan privasi wajib memuat data pribadi tamu: tujuan pemakaian hanya untuk undangan, **retensi mengikuti Tabel Retensi Data di Bagian 7**, penghapusan data tamu saat undangan/akun dihapus, dan tanggung jawab pemilik atas data tamu yang diunggahnya). Komunikasi launch fokus ke pernikahan dulu (template pertama), tanpa klaim berlebihan soal acara lain — editornya generik, temanya menyusul. **Skema data MVP tetap menyiapkan kode check-in per tamu dan tipe transaksi "perpanjangan"** untuk Fase 1.5.

**Keputusan privasi yang disengaja (arsip Premium):** undangan Premium berstatus AKTIF-TERKUNCI tetap menayangkan **nama tamu (via link personal) dan ucapan untuk selamanya** selama layanan beroperasi — ini bagian dari janji produk "selamanya" dan dinyatakan terbuka di kebijakan privasi. Tamu berhak meminta **penghapusan nama dan/atau ucapannya**: permintaan diajukan ke pemilik undangan atau ke admin Invite, diproses oleh pemilik (atau admin bila pemilik tidak merespons), dalam **maksimal 30 hari** sejak permintaan diterima. Nomor WA & kode check-in tidak termasuk yang ditayangkan dan tetap dihapus sesuai Tabel Retensi.

**Fase 1.5 — Peluncuran Premium penuh (QR check-in + layar sapa + perpanjangan masa aktif):**
- **Syarat mulai:** MVP sudah live & stabil — core, panel admin, dan jalur dibuatin selesai, pembayaran produksi Midtrans jalan.
- **Kalimat standar check-in (menyamakan semua teks):** selama 1.5 belum rilis, halaman harga & checkout menulis check-in sebagai **"check-in hari-H menyusul, tanpa tanggal pasti"** — bukan janji, bukan disembunyikan. Pembeli Premium **otomatis dapat** fitur ini begitu rilis, tanpa biaya tambahan.
- **Kompensasi bila acara keburu selesai sebelum 1.5 rilis:** pembeli Premium berhak memilih **refund sebagian atau kredit layanan senilai nilai kompensasi check-in**. Dasar angka awal **Rp50.000** (±20% harga Premium, mewakili bobot satu fitur pembeda utama), dan **nilainya bisa diubah admin dari panel** (bukan angka mati di kode). Pengecualian ini tertulis eksplisit di kebijakan refund & S&K (Bagian 6) dan berlaku sama untuk Premium jalur mandiri maupun dibuatin.
- **Syarat rilis check-in:** pindai QR dari browser HP panitia, layar sapa polling, toleransi antre offline, dan lolos uji beban dasar skenario hari-H.
- **Perpanjangan masa aktif ikut Fase 1.5** dan **wajib selesai sebelum undangan pertama memasuki fase TENGGANG** — pemilik harus sudah bisa membeli perpanjangan sebelum ada yang membutuhkannya. Skema transaksi menyiapkan **tipe "perpanjangan" sejak MVP** (harga & durasi perpanjang diatur dari panel admin). **Harga & durasi perpanjangan di-seed null** — diisi admin via panel sebelum rilis Fase 1.5, tidak ada angka awal di skema (lihat Bagian 6).
- **Pengaman arsip Premium: tanpa batas tambahan untuk sekarang** *(keputusan sementara, menunggu konfirmasi)*, dengan butir tinjau wajib: **ditinjau ulang setelah ada data biaya nyata** (storage & egress arsip terukur minimal 6 bulan berjalan).

**Fase 2 (fondasi disiapkan, tidak dibangun):** broadcast WhatsApp API · login OTP WhatsApp · tema adat & tema acara lain bertahap · domain kustom client · undangan Bahasa Inggris · ucapan suara & foto dari tamu · Rust untuk job berat bila terbukti perlu · editor canvas bebas (ditolak untuk MVP — kustomisasi terstruktur lebih aman untuk user awam).

## 12. Catatan terbuka

- Harga adalah harga awal untuk belajar pasar (bisa digeser untuk client baru tanpa mengganggu yang sudah beli; admin bisa ubah dari panel).
- Masa aktif & masa edit diatur di **Timeline masa aktif** (Bagian 6) dan **Glosarium Status** (Bagian 2b).
- **Syarat pendaftaran individu Midtrans: BELUM PASTI — konfirmasi saat registrasi.** Dokumen legalitas resmi Midtrans mencantumkan individu wajib KTP + NPWP, sedangkan halaman Passport resmi Midtrans menyatakan Starter Pack (bank transfer, GoPay, QRIS) untuk individu cukup KTP dan NPWP baru diperlukan untuk metode pembayaran lain. Kedua sumber resmi itu tidak sama; plan tidak memilih salah satu — buktikan saat registrasi produksi. Verifikasi produksi juga memerlukan website bisnis yang bisa ditinjau; halaman landing + legal sudah dimasukkan ke MVP untuk kebutuhan ini.
- **Keputusan terbuka:** spend cap Supabase (Bagian 3) dan butir-butir bertanda *(menunggu konfirmasi)*: komponen jasa Premium Rp100.000 (Bagian 6), Alamat Fisik semua paket (Bagian 6), add-on dibuatin Rp150.000 (Bagian 6), reschedule tidak melewati 18 bulan (Bagian 6), pengaman arsip Premium (Bagian 11).
- **Review khusus UI layout DITUNDA (keputusan Syamsul, 8 Des 2026):** fokus Milestone 1 dulu. UI layout adalah nilai jual utama produk, tetapi plan saat ini baru memuat arah visual template pertama (Bagian 9), belum spesifikasi layout per seksi, pengalaman tamu di HP, UX editor/dashboard, dan layout landing. Putaran review/spesifikasi UI layout **wajib dilakukan sebelum Milestone 2 dimulai** — M2 tidak boleh dibangun hanya dari arah visual satu kalimat.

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

## 14. Lampiran Teknis Milestone 1 — Fondasi, Skema & RLS

Bagian ini adalah spesifikasi teknis yang mengikat untuk Milestone 1 (fondasi, auth, skema, RLS). Bila ada konflik redaksional dengan bagian lain di dokumen ini, ketentuan teknis di bagian ini yang dipakai untuk implementasi M1, tanpa mengubah keputusan produk di Bagian 1–13.

### 14.1 File migration

```text
supabase/migrations/
├─ 0001_core_schema.sql   # ekstensi (pgcrypto, pg_cron) + semua enum + semua tabel + index + trigger updated_at
├─ 0002_rls.sql           # RLS aktif di SEMUA tabel + policy owner-only + policy publik bersyarat kode akses
└─ 0003_seed_config.sql   # package_configs + app_config + 1 theme + music_library dev seed
```

- **0001** — tabel: `users, undangan, invitation_sections, sesi, tokoh, tamu, rsvp, rsvp_sessions, amplop_item, transaksi, service_orders, package_configs, app_config, themes, music_library, media_assets, upload_reservations, rate_limit_hits, admin_audit_logs`. Termasuk sejak M1 (tanpa UI): `tamu.checkin_code`, `tamu.token_hash`, `undangan.access_code_hash`, `upload_reservations.expires_at`, `admin_audit_logs.reason NOT NULL`, dan tipe transaksi `perpanjangan`.
- **0002** — policy default owner-only: owner hanya baris miliknya (`owner_id = auth.uid()`, atau lewat relasi undangan untuk tabel anak), admin akses penuh. Publik hanya membaca undangan berstatus `TERBIT`. Satu-satunya pemblokir data seksi di RLS adalah kode akses: policy publik `invitation_sections` mensyaratkan `access_code_hash IS NULL` (14.6); `privacy_mode = soft_lock` **tidak** menjadi syarat penolakan di policy mana pun, sesuai keputusan perilaku soft lock di Bagian 5.
- **0003** — seed konfigurasi paket & aplikasi (14.7), satu tema pertama, dan data `music_library` untuk development saja.

### 14.2 Enum Postgres lengkap

| Enum | Nilai |
|---|---|
| `user_role` | `user` · `admin` |
| `account_mode` | `mandiri` · `kirim_saja` |
| `publication_status` | `DRAF` · `TERBIT` · `DITARIK` |
| `lifecycle_status` | `AKTIF-EDIT` · `AKTIF-TERKUNCI` · `TENGGANG` · `NONAKTIF` |
| `transaction_status` | `MENUNGGU` · `LUNAS` · `KEDALUWARSA` · `GAGAL` |
| `transaction_type` | `publish` · `perpanjangan` · `refund` · `addon_dibuatin` |
| `service_order_stage` | `bahan_diterima` · `draf_pertama` · `revisi` · `publish` — persis Tabel Tahap Refund di Bagian 6 (refund jasa 100/50/25/0%) |
| `attendance_status` | `hadir` · `tidak` · `ragu` |
| `guest_sent_status` | `belum` · `sudah` |
| `privacy_mode` | `none` · `soft_lock` — independen dari `access_code_hash` (lihat 14.6) |
| `section_type` | `cover` · `pembuka` · `profil` · `sesi` · `galeri` · `timeline` · `amplop` · `rsvp` · `live_streaming` · `dresscode` · `turut_mengundang` · `info_tambahan` · `penutup` · `musik` · `pengaturan` |
| `envelope_item_type` | `bank` · `ewallet` · `qris` · `alamat_fisik` |
| `music_source` | `library` · `youtube` · `mp3_upload` |
| `media_kind` | `foto` · `audio` · `qris_image` · `og_image` |
| `media_status` | `aktif` · `karantina` · `dihapus` |
| `reservation_status` | `reserved` · `completed` · `expired` · `quarantined` |
| `package_key` | `basic` · `pro` · `premium` |

Sengaja **bukan** enum: `jenis_acara` (teks, pilihan bawaan + nilai kustom "Lainnya") dan tema — keduanya harus bisa ditambah tanpa migration. Menambah nilai enum di masa depan dilakukan lewat migration `ALTER TYPE ... ADD VALUE`; catatan ini wajib ada di README repo.

### 14.3 Slug terlarang — `src/lib/config/reserved-slugs.ts`

Daftar di Bagian 1 disimpan sebagai satu konstanta terpusat. Setiap rute top-level baru wajib didaftarkan di sini sebelum rilis, dan ditambah unit test-nya.

```ts
/**
 * Slug terlarang untuk undangan publik di /{slug}.
 * Aturan: setiap rute top-level baru WAJIB didaftarkan di sini sebelum rilis,
 * dan ditambah unit test-nya di tests/unit/slug.test.ts.
 * Entri berkarakter '.' (favicon.ico dll.) tidak akan lolos validasi slug,
 * tapi tetap dicatat sebagai pengaman rute file statis.
 */
export const RESERVED_SLUGS = [
  // Rute app
  'dashboard', 'login', 'admin', 'api', 'masuk', 'daftar', 'checkout', 'bantuan',
  'auth', 'callback', 'verifikasi-email', 'webhooks', 'og', // tambahan rute aktual M1
  // Halaman publik & legal
  'harga', 'syarat-ketentuan', 'kebijakan-privasi', 'refund', 'faq',
  'kontak', 'blog', 'tentang', 'undangan',
  // Aset & sistem
  'static', 'assets', 'preview', 'well-known',
  'favicon.ico', 'robots.txt', 'sitemap.xml',
] as const;

export const RESERVED_SLUG_SET: ReadonlySet<string> = new Set(RESERVED_SLUGS);

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUG_SET.has(slug);
}
```

### 14.4 RSVP dua tabel & validasi

RSVP + ucapan tetap satu form (Bagian 8.8), tetapi penyimpanannya dipecah dua tabel:

- **`rsvp`** — 1 baris per submission: `id · undangan_id · tamu_id (nullable) · nama · attendance (hadir/tidak/ragu) · person_count · message · is_hidden · ip_hash · created_at`.
- **`rsvp_sessions`** — junction 1 submission : banyak sesi: `id · rsvp_id → rsvp · sesi_id → sesi`. Pilihan sesi bersifat multi-select bila sesi undangan lebih dari satu.

Validasi server: `person_count` wajib saat `attendance = hadir` dan tidak boleh melebihi `min(tamu.max_persons bila ada, batas umum pemilik, bawaan 5)`; setiap baris `rsvp_sessions` hanya boleh merujuk sesi milik undangan yang sama dengan RSVP-nya.

### 14.5 Seksi modular tanpa keunikan tipe

`invitation_sections` **tidak** memakai `UNIQUE(undangan_id, type)` — tipe yang sama boleh muncul banyak kali (mis. dua blok galeri / info tambahan), dengan urutan global lewat `sort_order`. Keunikan tipe yang memang tunggal (`cover`, `penutup`, `pengaturan`) dijaga di level aplikasi, bukan constraint database.

### 14.6 Executor job berkala, rate limit, masa aktif, dan kunci privasi

- **Executor job berkala = `pg_cron`** (ekstensi Supabase), diputuskan di M1 dan ditulis di README repo. pg_cron menjalankan: transisi lifecycle masa aktif, kedaluwarsa reservasi upload (15 menit), penghapusan draft tidak aktif 90 hari, pembersihan file yatim, dan retensi data. Fungsi logika di `lib/domain` tetap murni; pg_cron hanya memanggil fungsi SQL tipis yang mencerminkannya.
- **Rate-limit store = tabel database `rate_limit_hits`** (`key, window_start, count`) dengan jendela 1 menit — bukan memori in-proses, karena serverless tidak berbagi memori. Diterapkan di `hooks.server.ts` untuk: endpoint auth, pencarian `?to=`, **dan endpoint RSVP publik** (per IP/undangan, melengkapi anti-spam di Bagian 8.8). Cukup untuk M1; jalur upgrade ke Upstash dicatat untuk nanti.
- **Masa aktif dihitung dari `sesi`:** tabel `sesi` adalah sumber kebenaran tanggal. `expires_at` dihitung ulang dari tabel sesi saat publish dan saat reschedule dengan rumus Bagian 6: masa aktif = `max(12 bulan sejak publish awal, 30 hari setelah sesi terakhir)`, dengan batas tanggal sesi terakhir ≤ 18 bulan dari publish awal. Logika di `lib/domain/lifecycle.ts`, ter-unit-test, termasuk kasus sesi kosong **dan kasus tepi Bagian 6: transisi langsung AKTIF-EDIT → TENGGANG (tanpa AKTIF-TERKUNCI) adalah transisi yang sah dan wajib lolos test, bukan ditolak mesin status**.
- **Kunci privasi dua dimensi independen, dengan perlakuan data yang berbeda tegas:**
  - `privacy_mode = soft_lock` **tidak memblokir data sama sekali.** Sesuai keputusan di Bagian 5, soft lock adalah pembatas kesopanan: data seksi **tetap dikirim** ke browser, dan perlakuannya hanya di UI/UX. Karena itu `privacy_mode` **tidak** muncul sebagai syarat penolakan di policy RLS mana pun.
  - `access_code_hash` (nullable) adalah satu-satunya pemblokir data. RLS publik atas `invitation_sections` **menolak seluruh data seksi** bila `access_code_hash` terpasang: baris seksi hanya lolos ke publik bila undangan `TERBIT` **dan** `access_code_hash IS NULL`; selebihnya data hanya dibuka lewat server setelah kode terverifikasi.
  - Keduanya independen: kode akses bisa aktif bersamaan dengan soft lock, dan yang menentukan pemblokiran data selalu `access_code_hash`, tidak pernah `privacy_mode`. Policy ini ditulis eksplisit di `0002_rls.sql`, bukan hanya guard aplikasi.
- **Guard submit RSVP pada undangan berkode akses:** endpoint RSVP adalah endpoint tulis publik, jadi pemblokiran data seksi saja tidak cukup. Bila `access_code_hash` terisi, server **menolak submit RSVP/ucapan tanpa bukti kode yang valid** — bukti berupa kode yang disertakan pada submit, atau penanda sesi tamu yang terverifikasi dari verifikasi kode pertama. Pemeriksaan ini guard server di endpoint RSVP (bukan RLS baca), dan submit-nya ikut dihitung rate limit di atas. Bila hanya soft lock yang aktif (tanpa kode akses), endpoint RSVP tidak menambah syarat apa pun.

### 14.7 Konfigurasi paket & aplikasi sejak seed M1

`package_configs.limits` (JSONB) di-seed sejak M1 agar M2/M3 tidak menambah field. Bentuk seed aktual — satu objek `limits` per baris paket:

```json
// package_configs — key: "basic", harga: 99000
{ "galeri_foto": 15, "video": 0, "sesi_maks": 2,    "font": false, "mp3": false, "privasi": false, "masa_aktif": "12bln" }
// package_configs — key: "pro", harga: 149000
{ "galeri_foto": 30, "video": 1, "sesi_maks": null, "font": true,  "mp3": false, "privasi": true,  "masa_aktif": "12bln" }
// package_configs — key: "premium", harga: 249000
{ "galeri_foto": 100, "video": 1, "sesi_maks": null, "font": true,  "mp3": true,  "privasi": true,  "masa_aktif": "selamanya" }
```

**Batas draft terpisah — `draft_limits`:** undangan berstatus `DRAF` belum memiliki `package_key` (paket baru dipilih/dibayar saat publish), jadi kuota upload draft di Bagian 1 ("ikut kuota paket terendah") tidak bisa dibaca dari `package_configs`. Rumahnya adalah kunci terpisah `draft_limits` (JSONB) di `app_config`, yang mencerminkan batas paket terendah (Basic) dan berlaku untuk **semua** undangan DRAF tanpa kecuali. Aplikasi membaca batas draft hanya dari kunci ini — tidak di-hardcode, dan admin bisa mengubahnya dari panel seperti konfigurasi lain. Bentuk seed aktual:

```json
// app_config — key: "draft_limits"
{ "galeri_foto": 15, "video": 0, "sesi_maks": 2, "font": false, "mp3": false, "privasi": false, "masa_aktif": null }
```

(`masa_aktif: null` karena draft belum punya masa aktif; batas lain persis Basic. Saat undangan publish dan `package_key` terisi, batas yang berlaku beralih ke `package_configs.limits` paketnya.)

`app_config` selebihnya memuat — semua dibaca dari database, tidak di-hardcode: komponen jasa Premium `Rp100.000` *(menunggu konfirmasi)*, add-on dibuatin `Rp150.000` *(menunggu konfirmasi)*, kompensasi check-in `Rp50.000`, batas RSVP bawaan `5`, dan peta refund jasa `{bahan_diterima: 100, draf_pertama: 50, revisi: 25, publish: 0}` persen.

### 14.8 Slug tamu & token

Dua fungsi terpisah di `lib/domain/slug.ts` / `lib/domain/guest-token.ts`:

- **Normalisasi slug tamu** — lowercase, tanda baca dibuang, spasi menjadi tanda hubung, maks 40 karakter. Ini fungsi normalisasi nama, bukan aturan slug undangan.
- **Token tamu** — 8 karakter dari alfabet 31 karakter `abcdefghjkmnpqrstuvwxyz23456789`; parsing mengambil 8 karakter setelah tanda hubung **terakhir**, sisanya slug tamu. Yang disimpan hanya `tamu.token_hash` = SHA-256 token; token mentah tidak pernah disimpan.

Unit test parsing wajib mencakup slug tamu mengandung banyak tanda hubung dan slug tamu pendek 4 karakter.

## 15. Changelog Dokumen

- **7 Des 2026 (awal):** plan disusun dari 17 keputusan planning + audit field 13 seksi; harga final Basic Rp99rb / Pro Rp149rb / Premium Rp249rb; stack SvelteKit + Supabase + Vercel; pembayaran Midtrans via adapter.
- **7 Des 2026 (review internal):** ditambahkan bab biaya operasional & kompresi foto wajib, batas anti-abuse draft, halaman landing & legal ke MVP, definisi minimal check-in, kunci privasi dua lapis, anti-spam RSVP, arah skema hybrid, ruang lingkup dibuatin terukur, notifikasi email pemilik, kebijakan refund, lisensi musik, masa edit 30 hari + 1× reschedule, gambar OG 1200×630, fokus launch pernikahan.
- **7 Des 2026 (review eksternal):** diluruskan kustomisasi Basic (warna saja), baris tema disembunyikan sampai tema ke-2, timeline masa aktif disatukan dengan batas sesi 18 bulan, slug tamu diganti token acak 8 karakter dari 31 alfabet tak ambigu + aturan parsing tanda hubung terakhir, daftar slug terlarang diperluas menjadi aturan pola + daftar, kode akses diverifikasi server, SMTP kustom + SPF/DKIM, upload signed URL dengan validasi bucket + reservasi kuota + magic bytes + pembersihan file yatim, webhook empat syarat, verifikasi email bertahap, retensi data tamu, check-in & perpanjangan dipindah ke Fase 1.5 dengan kalimat standar dan kompensasi, glosarium status (AKTIF-EDIT/AKTIF-TERKUNCI/TENGGANG/NONAKTIF), tabel retensi data, status transaksi & refund dipisah, tabel tahap refund dibuatin + komponen jasa Premium + contoh hitungan, model biaya dengan tenaga admin & tabel sensitivitas break-even, label penilaian subjektif untuk skor stack & riset kompetitor, status verifikasi fakta diperbarui (Midtrans, Vercel, Supabase, Resend, kebijakan QRIS BI terverifikasi; penerapan QRIS 0% di Midtrans belum dikonfirmasi gateway; syarat individu Midtrans belum pasti), dan keputusan terbuka spend cap Supabase dicatat di Bagian 3.
- **7 Des 2026 (lampiran teknis M1):** ditambahkan Bagian 14 — pembagian migration 0001/0002/0003, enum Postgres lengkap, isi `reserved-slugs.ts` (termasuk tambahan rute aktual M1), RSVP dipecah menjadi `rsvp` + `rsvp_sessions` dengan validasi server, penghapusan `UNIQUE(undangan_id, type)` di `invitation_sections`, keputusan `pg_cron` sebagai executor job berkala, rate limit berbasis tabel `rate_limit_hits`, perhitungan masa aktif dari tabel `sesi`, policy RLS eksplisit untuk kode akses, format seed `package_configs.limits` + kunci `app_config`, serta pemisahan normalisasi slug tamu dari parsing token dan penyimpanan token sebagai hash SHA-256.
- **8 Des 2026 (koreksi keputusan GAP — perpanjangan):** Syamsul memutuskan butir perpanjangan dari entri keputusan GAP di bawah **dibalikkan**: harga & durasi perpanjangan **di-seed null**, diisi admin via panel sebelum rilis Fase 1.5 — tidak ada angka yang dikarang di skema (Bagian 6 & 11 sudah disesuaikan). Tujuh butir GAP lainnya tidak berubah.
- **8 Des 2026 (keputusan GAP engineering):** delapan GAP dari dokumen engineering diputuskan — yang bersifat produk hanya satu: **nilai awal perpanjangan masa aktif = harga paket masing-masing, durasi +12 bulan**, di-seed ke konfigurasi dan tetap bisa diubah admin dari panel (Bagian 6 & 11) **[Butir perpanjangan ini DIBATALKAN oleh entri koreksi di atas — nilai akhir: harga & durasi perpanjangan di-seed null.]**. Sisanya teknis dan dicatat di dokumen engineering: provider email Resend via SMTP + subdomain pengirim `mail.boundless.my.id` (ADR-009), bukti sesi kode akses berbentuk session cookie tanpa max-age (ADR-003), batas gambar OG override mengikuti aturan foto (ADR-004/upload-flow), alarm biaya memakai alert bawaan Vercel + Supabase ke email akun billing (ADR-010/runbook), dan DoD milestone lanjutan dijadwalkan disusun sebelum milestone-nya dimulai. Keenam item *(menunggu konfirmasi)* di Bagian 12/13 **tidak** termasuk keputusan ini dan statusnya tidak berubah.
- **8 Des 2026 (amendemen M1):** empat koreksi diterapkan tanpa mengubah keputusan produk lain — (1) Bagian 6: kasus tepi transisi lifecycle ditegaskan, undangan boleh langsung beralih AKTIF-EDIT → TENGGANG tanpa AKTIF-TERKUNCI bila masa aktif berakhir tepat saat fase terkunci dimulai, dan ini sah bukan bug; (2) Bagian 14.7: ditambahkan kunci terpisah `draft_limits` (JSONB) di `app_config` sebagai rumah kuota upload draft (mencerminkan Basic), karena undangan DRAF belum punya `package_key`, lengkap dengan bentuk JSON seed aktual dan `limits` per paket ditulis sebagai objek JSON per paket; (3) Bagian 8.8 & 14.6: submit RSVP/ucapan pada undangan berkode akses wajib lolos verifikasi kode di server (kode disertakan saat submit atau diingat per sesi setelah verifikasi pertama), endpoint RSVP menolak submit tanpa bukti kode valid dan ikut rate limit; (4) Bagian 5 & 14.6: perilaku soft lock diputuskan eksplisit — soft lock adalah pembatas kesopanan, data seksi tetap dikirim ke browser dan hanya bekerja di UI/UX; satu-satunya pemblokir data seksi di RLS `0002_rls.sql` adalah `access_code_hash IS NOT NULL`, dan `privacy_mode` tidak menjadi syarat penolakan di policy mana pun (selaras di Bagian 14.1).
- **8 Des 2026 (koreksi Bagian 14.7):** nilai `font` paket Pro di tabel limits Bagian 14.7 dikoreksi dari `false` menjadi `true` — Pro adalah paket pertama yang membuka pilihan font (tabel paket Bagian 6); seed `0003_seed_config.sql` dan konfigurasi kode sudah selaras dengan nilai ini. Koreksi ini sebelumnya tidak tercatat di changelog; dicatat atas temuan audit changelog 8 Des 2026 dan dikonfirmasi Syamsul.
