/**
 * Status transaksi monoton + refund (PLAN.md Bagian 6 & 13).
 * Status final tidak pernah mundur; notifikasi webhook yang mengulang status
 * yang sama bersifat idempoten (diterima, tanpa efek).
 */
export type TransactionStatus = 'MENUNGGU' | 'LUNAS' | 'KEDALUWARSA' | 'GAGAL';
export type ServiceOrderStage = 'bahan_diterima' | 'draf_pertama' | 'revisi' | 'publish';

export const FINAL_STATUSES: ReadonlySet<TransactionStatus> = new Set([
	'LUNAS',
	'KEDALUWARSA',
	'GAGAL'
]);

export function isFinalStatus(status: TransactionStatus): boolean {
	return FINAL_STATUSES.has(status);
}

/** Transisi sah: hanya dari MENUNGGU ke status final mana pun. Status final tidak bergerak lagi. */
export function canTransitionTransaction(from: TransactionStatus, to: TransactionStatus): boolean {
	if (from === to) return true; // idempoten
	return from === 'MENUNGGU' && FINAL_STATUSES.has(to);
}

/** Terapkan status dari notifikasi: kembalikan status baru, atau status lama bila transisi tidak sah. */
export function applyNotificationStatus(
	current: TransactionStatus,
	incoming: TransactionStatus
): TransactionStatus {
	return canTransitionTransaction(current, incoming) ? incoming : current;
}

export const REFUND_SERVICE_PERCENT: Record<ServiceOrderStage, number> = {
	bahan_diterima: 100,
	draf_pertama: 50,
	revisi: 25,
	publish: 0
};

export interface RefundInput {
	packageComponent: number;
	serviceComponent: number;
	/** null = transaksi tanpa jasa dibuatin. */
	stage: ServiceOrderStage | null;
	published: boolean;
	/** Pengecualian: kegagalan teknis Invite / kompensasi check-in Fase 1.5 — ditangani admin, bukan fungsi ini. */
}

/**
 * Refund sebelum publish: komponen paket kembali penuh; komponen jasa mengikuti tahap pengerjaan.
 * Setelah publish: 0 (di luar pengecualian tertulis di kebijakan refund).
 * Refund dicatat sebagai transaksi terpisah; transaksi asal tetap LUNAS.
 */
export function computeRefundAmount(input: RefundInput): number {
	if (input.published) return 0;
	const paket = input.packageComponent;
	const jasa =
		input.stage === null
			? input.serviceComponent
			: Math.floor((input.serviceComponent * REFUND_SERVICE_PERCENT[input.stage]) / 100);
	return paket + jasa;
}
