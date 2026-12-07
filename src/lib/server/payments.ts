/**
 * Adapter pembayaran generik (ADR-008, PLAN.md Bagian 6).
 * Provider pertama Midtrans; logika bisnis hanya bicara lewat interface ini.
 * M1: PAYMENT_PROVIDER=mock — TIDAK ada transaksi nyata tanpa izin eksplisit.
 */
export interface CreateTransactionInput {
	orderId: string;
	amount: number;
	description: string;
	customerEmail: string;
}

export interface CreateTransactionResult {
	provider: string;
	providerOrderId: string;
	paymentUrl: string | null;
}

export type ProviderNotificationStatus = 'MENUNGGU' | 'LUNAS' | 'KEDALUWARSA' | 'GAGAL';

export interface PaymentProvider {
	readonly name: string;
	createTransaction(input: CreateTransactionInput): Promise<CreateTransactionResult>;
	checkStatus(providerOrderId: string): Promise<ProviderNotificationStatus>;
	/** Verifikasi signature + parse notifikasi webhook. Lempar error bila signature tidak sah. */
	parseNotification(
		payload: unknown,
		signature: string | null
	): Promise<{
		providerOrderId: string;
		status: ProviderNotificationStatus;
		amount: number;
	}>;
}

/** Mock provider untuk M1 & pengujian: semua transaksi langsung dianggap MENUNGGU. */
export class MockPaymentProvider implements PaymentProvider {
	readonly name = 'mock';

	async createTransaction(input: CreateTransactionInput): Promise<CreateTransactionResult> {
		return {
			provider: this.name,
			providerOrderId: input.orderId,
			paymentUrl: null
		};
	}

	async checkStatus(): Promise<ProviderNotificationStatus> {
		return 'MENUNGGU';
	}

	/**
	 * R7 — PERINGATAN: mock ini SENGAJA melewati verifikasi signature
	 * (parameter signature diabaikan, payload dipercaya mentah) karena tidak
	 * ada provider nyata di M1. Adapter Midtrans (M5) WAJIB memverifikasi
	 * signature notifikasi dan melempar error bila tidak sah, sesuai kontrak
	 * interface PaymentProvider di atas — JANGAN meniru perilaku mock ini.
	 */
	async parseNotification(payload: unknown): Promise<{
		providerOrderId: string;
		status: ProviderNotificationStatus;
		amount: number;
	}> {
		const p = payload as {
			order_id?: string;
			status?: ProviderNotificationStatus;
			amount?: number;
		};
		if (!p.order_id) throw new Error('Payload notifikasi mock tidak valid.');
		return {
			providerOrderId: p.order_id,
			status: p.status ?? 'MENUNGGU',
			amount: p.amount ?? 0
		};
	}
}

export function getPaymentProvider(): PaymentProvider {
	const provider = process.env.PAYMENT_PROVIDER ?? 'mock';
	switch (provider) {
		case 'mock':
			return new MockPaymentProvider();
		case 'midtrans':
			// Diimplementasikan di M5 di belakang interface yang sama.
			throw new Error(
				'Provider Midtrans belum diimplementasikan (M5). Gunakan PAYMENT_PROVIDER=mock.'
			);
		default:
			throw new Error(`PAYMENT_PROVIDER tidak dikenal: ${provider}`);
	}
}
