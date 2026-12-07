# Adapter Pembayaran — Kontrak & Implementasi Midtrans

> **Derived spec — sumber keputusan: PLAN.md Bagian 6, 13, 14.2.** Bentuk interface TypeScript di dokumen ini adalah **[KEPUTUSAN BARU]** (dicatat di ADR-008 bersama pola adapter lain); seluruh aturan perilaku (4 syarat webhook, status monoton, refund terpisah) dari PLAN.md.

## Prinsip (Bagian 6)

Aplikasi hanya mengenal tiga operasi: buat transaksi, cek status, terima notifikasi. Transaksi menyimpan nama provider + ID generik, supaya ganti provider = menulis adapter baru, bukan membongkar aplikasi.

## Interface

```ts
// [KEPUTUSAN BARU] bentuk interface — ADR-008
export interface PaymentAdapter {
  readonly provider: string; // "midtrans" | "mock" | ...
  createTransaction(input: {
    orderId: string;          // ID generik kita, unik per transaksi
    amount: number;           // rupiah, integer, harus sama dengan DB
    type: TransactionType;    // publish | perpanjangan | refund | addon_dibuatin
    customer: { name: string; email: string };
  }): Promise<{ providerOrderId: string; paymentUrl: string }>;
  checkStatus(providerOrderId: string): Promise<TransactionStatus>;
  handleNotification(raw: unknown, headers: Record<string, string>):
    Promise<{ orderId: string; status: TransactionStatus; amount: number }>;
}

export type TransactionType = 'publish' | 'perpanjangan' | 'refund' | 'addon_dibuatin';
export type TransactionStatus = 'MENUNGGU' | 'LUNAS' | 'KEDALUWARSA' | 'GAGAL';
```

Provider `mock` wajib ada untuk development — tidak ada transaksi nyata sebelum izin eksplisit (aturan build M1).

## Mapping status Midtrans → enum kita

| Midtrans (`transaction_status`) | Enum `transaction_status` kita |
|---|---|
| `pending` | MENUNGGU |
| `settlement`, `capture` (fraud `accept`) | LUNAS |
| `expire` | KEDALUWARSA |
| `deny`, `cancel`, `failure`, `capture` (fraud `deny`) | GAGAL |
| `refund`, `partial_refund` | **Bukan** perubahan status transaksi asal — dicatat sebagai transaksi baru bertipe `refund` yang terhubung ke transaksi asal (Bagian 6) |

## Webhook — 4 syarat wajib (Bagian 6)

1. **Verifikasi signature** notifikasi terhadap server key Midtrans; gagal = tolak, tidak ada perubahan data.
2. **order_id dikenal & nominal cocok** dengan transaksi di DB; tidak dikenal / nominal beda = tolak.
3. **Idempoten:** notifikasi yang sama datang berkali-kali tidak mengubah apa pun — pemrosesan kedua dan seterusnya berhenti setelah pencocokan status tercatat.
4. **Status monoton:** status final (LUNAS/KEDALUWARSA/GAGAL) tidak bisa mundur oleh notifikasi apa pun; transisi yang mundur ditolak dan dicatat di log.

Perubahan status manual oleh admin adalah pengecualian eksplisit di luar adapter: hanya dari panel admin, wajib alasan tertulis, tercatat di `admin_audit_logs`, dan tidak menghapus catatan webhook (Bagian 6, 10).

## Refund & komponen (Bagian 6)

- Refund = baris `transaksi` baru bertipe `refund` dengan `refund_of_id` ke transaksi asal; transaksi asal tetap LUNAS.
- Pembelian berisi jasa dibuatin dipecah `package_component` + `service_component` saat transaksi dibuat (Premium: jasa Rp100.000 *(menunggu konfirmasi)*; add-on: jasa = harga add-on Rp150.000 *(menunggu konfirmasi)*).
- Refund komponen jasa mengikuti tahap `service_orders.stage`: bahan_diterima 100% · draf_pertama 50% · revisi 25% · publish 0%.

## Catatan tarif (Bagian 13)

Potongan per transaksi sukses saja, tanpa biaya setup/bulanan. Status PPN & penerapan MDR QRIS 0% di Midtrans **belum dikonfirmasi gateway** — lihat runbook untuk daftar verifikasi produksi. Adapter tidak boleh mengasumsikan tarif; tarif adalah urusan pencatatan/laporan, bukan logika adapter.
