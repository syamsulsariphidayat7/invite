import { describe, expect, it } from 'vitest';
import {
	addMonths,
	canTransitionLifecycle,
	computeExpiresAt,
	determineLifecycle,
	editLockedAt,
	validateReschedule
} from '$lib/domain/lifecycle';

const publish = new Date('2026-01-10T00:00:00Z');
const sesiTerakhir = new Date('2026-06-20T00:00:00Z');

describe('computeExpiresAt', () => {
	it('Basic/Pro: maks(publish + 12 bulan, sesi terakhir + 30 hari)', () => {
		// publish + 12 bln = 2027-01-10; sesi + 30 hari = 2026-07-20 → yang lebih lama menang
		expect(computeExpiresAt(publish, sesiTerakhir, false)?.toISOString()).toBe(
			'2027-01-10T00:00:00.000Z'
		);
		const sesiDekat = new Date('2027-01-05T00:00:00Z');
		expect(computeExpiresAt(publish, sesiDekat, false)?.toISOString()).toBe(
			'2027-02-04T00:00:00.000Z'
		);
	});

	it('Premium: null (selamanya)', () => {
		expect(computeExpiresAt(publish, sesiTerakhir, true)).toBeNull();
	});

	it('R3 — tanpa sesi (lastSession null): jatuh ke publish + 12 bulan', () => {
		expect(computeExpiresAt(publish, null, false)?.toISOString()).toBe('2027-01-10T00:00:00.000Z');
		expect(computeExpiresAt(publish, null, true)).toBeNull();
	});
});

describe('determineLifecycle', () => {
	const expires = computeExpiresAt(publish, sesiTerakhir, false)!;

	it('AKTIF-EDIT sampai 30 hari setelah sesi terakhir', () => {
		expect(
			determineLifecycle({
				now: editLockedAt(sesiTerakhir),
				publishedAt: publish,
				lastSession: sesiTerakhir,
				expiresAt: expires
			})
		).toBe('AKTIF-EDIT');
	});

	it('AKTIF-TERKUNCI setelah kunci edit, sebelum masa aktif berakhir', () => {
		const now = new Date('2026-08-01T00:00:00Z');
		expect(
			determineLifecycle({
				now,
				publishedAt: publish,
				lastSession: sesiTerakhir,
				expiresAt: expires
			})
		).toBe('AKTIF-TERKUNCI');
	});

	it('TENGGANG 30 hari setelah masa aktif berakhir, lalu NONAKTIF', () => {
		const tenggang = new Date(expires.getTime() + 24 * 3600 * 1000);
		expect(
			determineLifecycle({
				now: tenggang,
				publishedAt: publish,
				lastSession: sesiTerakhir,
				expiresAt: expires
			})
		).toBe('TENGGANG');
		const nonaktif = new Date(expires.getTime() + 31 * 24 * 3600 * 1000);
		expect(
			determineLifecycle({
				now: nonaktif,
				publishedAt: publish,
				lastSession: sesiTerakhir,
				expiresAt: expires
			})
		).toBe('NONAKTIF');
	});

	it('Premium berhenti di AKTIF-TERKUNCI selamanya', () => {
		const now = new Date('2040-01-01T00:00:00Z');
		expect(
			determineLifecycle({ now, publishedAt: publish, lastSession: sesiTerakhir, expiresAt: null })
		).toBe('AKTIF-TERKUNCI');
	});

	it('R3 — tanpa sesi (lastSession null): tidak pernah AKTIF-TERKUNCI, alur murni dari expiresAt', () => {
		const expiresTanpaSesi = computeExpiresAt(publish, null, false)!;
		// Jauh sebelum kedaluwarsa: tetap AKTIF-EDIT (tidak ada sesi → tidak ada kunci edit).
		expect(
			determineLifecycle({
				now: new Date('2026-08-01T00:00:00Z'),
				publishedAt: publish,
				lastSession: null,
				expiresAt: expiresTanpaSesi
			})
		).toBe('AKTIF-EDIT');
		// Lewat expiresAt → TENGGANG; lewat masa tenggang → NONAKTIF.
		expect(
			determineLifecycle({
				now: new Date(expiresTanpaSesi.getTime() + 24 * 3600 * 1000),
				publishedAt: publish,
				lastSession: null,
				expiresAt: expiresTanpaSesi
			})
		).toBe('TENGGANG');
		expect(
			determineLifecycle({
				now: new Date(expiresTanpaSesi.getTime() + 31 * 24 * 3600 * 1000),
				publishedAt: publish,
				lastSession: null,
				expiresAt: expiresTanpaSesi
			})
		).toBe('NONAKTIF');
		// Premium tanpa sesi: selamanya AKTIF-EDIT.
		expect(
			determineLifecycle({
				now: new Date('2040-01-01T00:00:00Z'),
				publishedAt: publish,
				lastSession: null,
				expiresAt: null
			})
		).toBe('AKTIF-EDIT');
	});

	it('KASUS TEPI amendemen 8 Des: masa aktif berakhir tepat saat terkunci dimulai → langsung TENGGANG', () => {
		// expires_at == editLockedAt(sesi terakhir): tidak ada masa AKTIF-TERKUNCI.
		const sesi = new Date('2026-06-20T00:00:00Z');
		const expiresTepi = editLockedAt(sesi);
		const sehariSetelah = new Date(expiresTepi.getTime() + 24 * 3600 * 1000);
		expect(
			determineLifecycle({
				now: sehariSetelah,
				publishedAt: publish,
				lastSession: sesi,
				expiresAt: expiresTepi
			})
		).toBe('TENGGANG');
	});
});

describe('canTransitionLifecycle', () => {
	it('mengizinkan rantai normal dan kasus tepi AKTIF-EDIT → TENGGANG', () => {
		expect(canTransitionLifecycle('AKTIF-EDIT', 'AKTIF-TERKUNCI')).toBe(true);
		expect(canTransitionLifecycle('AKTIF-EDIT', 'TENGGANG')).toBe(true); // kasus tepi sah, bukan bug
		expect(canTransitionLifecycle('AKTIF-TERKUNCI', 'TENGGANG')).toBe(true);
		expect(canTransitionLifecycle('TENGGANG', 'NONAKTIF')).toBe(true);
	});

	it('menolak loncatan mundur / tidak sah', () => {
		expect(canTransitionLifecycle('AKTIF-EDIT', 'NONAKTIF')).toBe(false);
		expect(canTransitionLifecycle('NONAKTIF', 'AKTIF-EDIT')).toBe(false);
		expect(canTransitionLifecycle('AKTIF-TERKUNCI', 'AKTIF-EDIT')).toBe(false);
	});

	it('perpanjangan bisa menghidupkan TENGGANG/NONAKTIF ke AKTIF-TERKUNCI', () => {
		expect(canTransitionLifecycle('TENGGANG', 'AKTIF-TERKUNCI')).toBe(true);
		expect(canTransitionLifecycle('NONAKTIF', 'AKTIF-TERKUNCI')).toBe(true);
	});
});

describe('validateReschedule', () => {
	const base = {
		currentStatus: 'AKTIF-EDIT' as const,
		now: new Date('2026-02-01T00:00:00Z'),
		firstSessionAt: new Date('2026-06-18T00:00:00Z'),
		publishedAt: publish,
		newLastSession: new Date('2026-07-01T00:00:00Z'),
		alreadyUsed: false
	};

	it('sah: 1×, di AKTIF-EDIT, sebelum sesi pertama, dalam batas 18 bulan', () => {
		expect(validateReschedule(base).ok).toBe(true);
	});

	it('ditolak bila sudah pernah dipakai / bukan AKTIF-EDIT / sesi pertama sudah lewat', () => {
		expect(validateReschedule({ ...base, alreadyUsed: true }).ok).toBe(false);
		expect(validateReschedule({ ...base, currentStatus: 'AKTIF-TERKUNCI' }).ok).toBe(false);
		expect(validateReschedule({ ...base, now: new Date('2026-06-19T00:00:00Z') }).ok).toBe(false);
	});

	it('ditolak bila tanggal baru melewati publish + 18 bulan', () => {
		const lewat = addMonths(publish, 18);
		lewat.setUTCDate(lewat.getUTCDate() + 1);
		expect(validateReschedule({ ...base, newLastSession: lewat }).ok).toBe(false);
	});
});
