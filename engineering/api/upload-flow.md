# Upload Flow — Invite

> **Derived spec — sumber keputusan: PLAN.md Bagian 3, 14.6, 14.7.** Bentuk endpoint konfirmasi adalah **[KEPUTUSAN BARU]** (ADR-004); seluruh aturan kuota, reservasi, dan karantina berasal dari PLAN.md.

## Prinsip (dari PLAN.md Bagian 3)

File **tidak lewat server** (body request serverless terbatas ±4,5 MB): client mengompresi di browser (resize + WebP), lalu upload langsung ke Supabase Storage via signed URL. Validasi tidak percaya client: batas tipe & ukuran diset di bucket, ada verifikasi magic bytes, reservasi kuota, dan job pembersihan file yatim.

## Sequence diagram

```text
Client (browser)            Server (SvelteKit)              Supabase Storage / DB
       |                            |                                |
       | 1. kompres: resize+WebP    |                                |
       |--------------------------->|                                |
       | 2. POST uploads/sign       |                                |
       |    {kind, declared_size}   |                                |
       |                            | 3. hitung sisa kuota:          |
       |                            |    package_configs.limits,     |
       |                            |    atau draft_limits utk DRAF  |
       |                            | 4. INSERT upload_reservations  |
       |                            |    (reserved, +15 menit)       |
       |                            | 5. buat signed URL ----------->|
       |<---------------------------|                                |
       | 6. PUT file ke signed URL (langsung ke Storage)             |
       |----------------------------------------------------------->|
       | 7. POST uploads/confirm    |                                |
       |    {reservation_id, path}  |                                |
       |--------------------------->|                                |
       |                            | 8. baca objek: ukuran aktual,  |
       |                            |    verifikasi magic bytes      |
       |                            | 9. rekonsiliasi:               |
       |                            |    - cocok -> media_assets     |
       |                            |      (aktif), reservasi        |
       |                            |      completed                 |
       |                            |    - magic bytes gagal /       |
       |                            |      melebihi kuota -> file    |
       |                            |      TERAKHIR selesai di-      |
       |                            |      karantina & dihapus,      |
       |                            |      notifikasi dashboard      |
       |<---------------------------|                                |
```

## Aturan (PLAN.md)

- **Reservasi:** ukuran yang dideklarasikan client direservasi dari sisa kuota saat signed URL diterbitkan; reservasi kedaluwarsa **15 menit** bila upload tidak selesai (kedaluwarsa dijalankan pg_cron, Bagian 14.6). Toleransi kelebihan di luar reservasi = **nol**.
- **Kuota yang dipakai:** undangan TERBIT/punya paket → `package_configs.limits` paketnya; undangan DRAF → `app_config.draft_limits` (Bagian 14.7, amendemen 8 Des 2026).
- **Bucket:** foto = image only, maks 5 MB per file; MP3 = audio only, maks 10 MB (Bagian 3).
- **Magic bytes:** isi file harus cocok dengan tipenya; ekstensi/MIME laporan client tidak dipercaya.
- **Rekonsiliasi:** bila ukuran aktual melebihi reservasi/kuota, file yang **paling akhir selesai diunggah** yang dikarantina dan dihapus lebih dulu; pemilik diberi notifikasi di dashboard.
- **File yatim:** file terupload tanpa catatan DB dibersihkan job berkala pg_cron.

## Edge case

| Kasus | Perilaku |
|---|---|
| Reservasi kedaluwarsa sebelum confirm | Reservasi berstatus `expired`, kuota kembali bebas; confirm atas reservasi itu ditolak, client harus minta signed URL baru |
| Upload paralel dari satu akun | Masing-masing memegang reservasinya sendiri; total reservasi aktif tidak boleh melebihi sisa kuota — permintaan sign baru ditolak `ERR_QUOTA_EXCEEDED` bila sisa (kuota − terpakai − reservasi aktif) tidak cukup |
| Ukuran aktual > dideklarasikan tapi masih dalam kuota | Rekonsiliasi memakai ukuran aktual; selisih reservasi disesuaikan, file diterima |
| Ukuran aktual mendorong total melebihi kuota | File terakhir selesai dikarantina & dihapus (bukan file yang lebih dulu aman), notifikasi dashboard ke pemilik |
| Magic bytes tidak cocok tipe | File dikarantina & dihapus, reservasi ditutup, error dikembalikan ke client |
| Client tidak pernah memanggil confirm | File menjadi yatim; dibersihkan job berkala; reservasi kedaluwarsa otomatis |

## Gambar OG override dari pemilik (DIPUTUSKAN 8 Des 2026)

[KEPUTUSAN BARU] — dicatat sebagai penerapan ADR-004 pada jenis media `og_image`: gambar OG override (Bagian 8.15) mengikuti **aturan yang sama persis dengan foto** — bucket image only, maks **5 MB** per file, format **JPEG/PNG/WebP**, magic bytes diverifikasi di `uploads/confirm`, dan lewat jalur upload + reservasi kuota yang sama (bukan jalur khusus). Rasio **1200×630 (1.91:1) disarankan** ke pemilik di UI, tetapi **bukan** syarat penolakan — gambar dengan rasio lain tetap diterima. Tidak ada GAP terbuka di dokumen ini.
