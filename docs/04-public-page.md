# 04 — Halaman Publik & Audit Field Seksi

> **Dokumen turunan PLAN.md.** Versi snapshot: 8 Desember 2026 · Tanggal sumber PLAN.md: final 7 Desember 2026, amendemen 8 Desember 2026 · Bagian PLAN.md asal: Bagian 5, 8 (8.1–8.15)
> Dokumen terkait: [07-guests-retention.md](07-guests-retention.md) · [08-template.md](08-template.md) · [14-ui-review-pending.md](14-ui-review-pending.md)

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

---
*Berasal dari PLAN.md — jangan diedit langsung di sini untuk keputusan produk. Jika ada konflik antara dokumen ini dan PLAN.md, PLAN.md yang menang.*
