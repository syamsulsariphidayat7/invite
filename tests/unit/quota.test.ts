import { describe, expect, it } from 'vitest';
import {
	canReserve,
	isReservationActive,
	pickExcessAssetIds,
	remainingSlots
} from '$lib/domain/quota';

const now = new Date('2026-06-01T12:00:00Z');
const aktif = { id: 'r1', kind: 'foto', expiresAt: new Date('2026-06-01T12:10:00Z') };
const mati = { id: 'r2', kind: 'foto', expiresAt: new Date('2026-06-01T11:50:00Z') };

describe('reservasi kuota', () => {
	it('reservasi aktif mengurangi sisa slot; yang kedaluwarsa tidak', () => {
		expect(isReservationActive(aktif, now)).toBe(true);
		expect(isReservationActive(mati, now)).toBe(false);
		expect(
			remainingSlots({
				limit: 15,
				committedCount: 10,
				reservations: [aktif, mati],
				kind: 'foto',
				now
			})
		).toBe(4);
	});

	it('jenis media lain tidak mengurangi slot', () => {
		const video = { id: 'r3', kind: 'video', expiresAt: aktif.expiresAt };
		expect(
			remainingSlots({ limit: 15, committedCount: 10, reservations: [video], kind: 'foto', now })
		).toBe(5);
	});

	it('canReserve false saat kuota penuh (toleransi kelebihan nol)', () => {
		expect(canReserve({ limit: 2, committedCount: 2, reservations: [], kind: 'foto', now })).toBe(
			false
		);
		expect(
			canReserve({ limit: 2, committedCount: 1, reservations: [aktif], kind: 'foto', now })
		).toBe(false);
		expect(
			canReserve({ limit: null, committedCount: 9999, reservations: [], kind: 'foto', now })
		).toBe(true);
	});
});

describe('pickExcessAssetIds (rekonsiliasi)', () => {
	const aset = (id: string, menit: number) => ({
		id,
		completedAt: new Date(`2026-06-01T12:${String(menit).padStart(2, '0')}:00Z`)
	});

	it('tidak ada kelebihan → kosong', () => {
		expect(pickExcessAssetIds([aset('a', 1), aset('b', 2)], 15)).toEqual([]);
		expect(pickExcessAssetIds([aset('a', 1)], null)).toEqual([]);
	});

	it('kelebihan dikarantina dari yang PALING AKHIR selesai diunggah', () => {
		const ids = pickExcessAssetIds([aset('a', 1), aset('b', 5), aset('c', 3)], 2);
		expect(ids).toEqual(['b']);
		const ids2 = pickExcessAssetIds([aset('a', 1), aset('b', 5), aset('c', 3), aset('d', 9)], 2);
		expect(ids2).toEqual(['d', 'b']);
	});
});
