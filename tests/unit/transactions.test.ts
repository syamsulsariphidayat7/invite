import { describe, expect, it } from 'vitest';
import {
	applyNotificationStatus,
	canTransitionTransaction,
	computeRefundAmount
} from '$lib/domain/transactions';

describe('status transaksi monoton', () => {
	it('dari MENUNGGU boleh ke status final mana pun', () => {
		expect(canTransitionTransaction('MENUNGGU', 'LUNAS')).toBe(true);
		expect(canTransitionTransaction('MENUNGGU', 'KEDALUWARSA')).toBe(true);
		expect(canTransitionTransaction('MENUNGGU', 'GAGAL')).toBe(true);
	});

	it('status final tidak pernah mundur atau berpindah', () => {
		expect(canTransitionTransaction('LUNAS', 'GAGAL')).toBe(false);
		expect(canTransitionTransaction('LUNAS', 'MENUNGGU')).toBe(false);
		expect(canTransitionTransaction('KEDALUWARSA', 'LUNAS')).toBe(false);
		expect(canTransitionTransaction('GAGAL', 'LUNAS')).toBe(false);
	});

	it('notifikasi berulang bersifat idempoten; notifikasi telat diabaikan', () => {
		expect(applyNotificationStatus('MENUNGGU', 'LUNAS')).toBe('LUNAS');
		expect(applyNotificationStatus('LUNAS', 'LUNAS')).toBe('LUNAS');
		expect(applyNotificationStatus('LUNAS', 'KEDALUWARSA')).toBe('LUNAS');
		expect(applyNotificationStatus('KEDALUWARSA', 'LUNAS')).toBe('KEDALUWARSA');
	});
});

describe('computeRefundAmount', () => {
	it('tanpa jasa, belum publish: komponen paket kembali penuh', () => {
		expect(
			computeRefundAmount({
				packageComponent: 99000,
				serviceComponent: 0,
				stage: null,
				published: false
			})
		).toBe(99000);
	});

	it('contoh PLAN.md — Premium 249rb = paket 149rb + jasa 100rb', () => {
		const base = { packageComponent: 149000, serviceComponent: 100000, published: false };
		expect(computeRefundAmount({ ...base, stage: 'bahan_diterima' })).toBe(249000);
		expect(computeRefundAmount({ ...base, stage: 'draf_pertama' })).toBe(199000);
		expect(computeRefundAmount({ ...base, stage: 'revisi' })).toBe(174000);
		expect(computeRefundAmount({ ...base, stage: 'publish' })).toBe(149000);
	});

	it('contoh PLAN.md — Basic + add-on di tahap draf pertama = 174rb', () => {
		expect(
			computeRefundAmount({
				packageComponent: 99000,
				serviceComponent: 150000,
				stage: 'draf_pertama',
				published: false
			})
		).toBe(174000);
	});

	it('sudah publish: 0 di luar pengecualian tertulis', () => {
		expect(
			computeRefundAmount({
				packageComponent: 149000,
				serviceComponent: 100000,
				stage: 'bahan_diterima',
				published: true
			})
		).toBe(0);
	});
});
