# Privacy & Access Flow — Invite

> **Derived spec — sumber keputusan: PLAN.md Bagian 5, 7, 8.8, 14.6 (termasuk amendemen 8 Des 2026).** Mekanisme bukti sesi kode akses adalah **[KEPUTUSAN BARU]** (ADR-003); seluruh aturan perilakunya dari PLAN.md.

## Tiga keadaan halaman publik

| Keadaan | Data seksi dikirim? | Yang dilihat pengunjung |
|---|---|---|
| Terbuka (`privacy_mode = none`, tanpa kode akses) | Ya | Cover terkunci → klik "Buka Undangan" → seluruh isi |
| Soft lock (`privacy_mode = soft_lock`, tanpa kode akses) | **Ya — tetap dikirim** (amendemen koreksi 4, Bagian 5) | Cover menampilkan nama tamu bila link personal valid; tanpa link valid tampil cover umum. Ini pembatas kesopanan di UI/UX saja, **bukan** pengaman data |
| Kode akses (`access_code_hash` terisi, dengan/tanpa soft lock) | **Tidak** — sebelum verifikasi server lolos | Hanya cover + form kode akses. Data seksi baru dikirim setelah kode terbukti benar |

## Alur

```text
GET /{slug}?to={slug-tamu}-{token}
  |
  |-- parsing ?to=: token = 8 char setelah tanda hubung TERAKHIR,
  |   sisanya slug tamu (Bagian 7). Pencarian ?to= kena rate limit
  |   (rate_limit_hits, Bagian 14.6).
  |-- token valid   -> cover menampilkan sapaan + nama tamu itu.
  |-- token invalid -> cover UMUM, tanpa nama, TANPA pesan error
  |   (tidak membocorkan keberadaan nama tamu).
  |
  |-- access_code_hash terisi?
        |-- ya -> server menahan SEMUA data seksi (RLS publik
        |         invitation_sections mensyaratkan access_code_hash
        |         IS NULL, Bagian 14.6). Tamu submit kode ke
        |         POST /api/public/{slug}/verify-access.
        |         - benar -> bukti sesi diterbitkan [KEPUTUSAN BARU:
        |           cookie httpOnly bertanda tangan, ADR-003]; server
        |           mengirim data seksi; bukti yang sama dipakai
        |           untuk submit RSVP.
        |         - salah -> tetap tertahan; percobaan ikut rate limit.
        |-- tidak -> data seksi dikirim (termasuk bila soft lock
                  aktif — soft lock tidak menahan data).
```

## RSVP pada undangan berkode akses (Bagian 8.8, 14.6)

- Submit RSVP/ucapan **wajib** membawa bukti kode valid: kode disertakan pada submit, atau bukti sesi dari verifikasi pertama.
- Endpoint RSVP menolak submit tanpa bukti valid (`ERR_ACCESS_CODE_REQUIRED`) dan ikut rate limit per IP/undangan.
- Pada undangan soft lock saja (tanpa kode akses), RSVP berjalan seperti undangan terbuka — tidak ada syarat tambahan.

## Yang tidak boleh terjadi (anti-pattern)

- Mengandalkan overlay client untuk menyembunyikan data seksi pada undangan berkode akses — data memang tidak dikirim, bukan disembunyikan.
- Menampilkan pesan berbeda untuk "token tamu tidak ada" vs "token salah" — keduanya jatuh ke cover umum yang sama.
- Memblokir data atas dasar `privacy_mode` — satu-satunya pemblokir adalah `access_code_hash` (Bagian 14.1, 14.6).

## Keputusan masa berlaku bukti (8 Des 2026)

Bukti sesi kode akses adalah **session cookie tanpa max-age** — berlaku selama sesi browser dan hilang saat browser ditutup (ADR-003). Tamu yang kembali setelah menutup browser memasukkan ulang kodenya. Tidak ada GAP terbuka di dokumen ini.
