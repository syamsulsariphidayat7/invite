import { describe, expect, it } from 'vitest';
import {
	accountDeletionDeadline,
	guestContactDeletionAt,
	isPurgeable,
	nonactivePurgeAt,
	purgeNoticeAt
} from '$lib/domain/retention';
import { rateLimitKey, windowStart, RATE_LIMITS } from '$lib/domain/rate-limit';

describe('retensi', () => {
	it('nomor WA & kode check-in dihapus 12 bulan setelah sesi terakhir', () => {
		expect(guestContactDeletionAt(new Date('2026-06-20T00:00:00Z')).toISOString()).toBe(
			'2027-06-20T00:00:00.000Z'
		);
	});

	it('data NONAKTIF dihapus permanen 12 bulan sejak NONAKTIF; pemberitahuan 30 hari sebelumnya', () => {
		const nonaktif = new Date('2027-02-01T00:00:00Z');
		expect(nonactivePurgeAt(nonaktif).toISOString()).toBe('2028-02-01T00:00:00.000Z');
		expect(purgeNoticeAt(nonaktif).toISOString()).toBe('2028-01-02T00:00:00.000Z');
	});

	it('akun dihapus: data hilang ≤ 30 hari', () => {
		expect(accountDeletionDeadline(new Date('2026-06-01T00:00:00Z')).toISOString()).toBe(
			'2026-07-01T00:00:00.000Z'
		);
	});

	it('Premium tidak pernah purgeable', () => {
		expect(isPurgeable('NONAKTIF', false)).toBe(true);
		expect(isPurgeable('NONAKTIF', true)).toBe(false);
		expect(isPurgeable('TENGGANG', false)).toBe(false);
	});
});

describe('rate-limit (domain)', () => {
	it('kunci berbentuk scope:identifier dan jendela dipotong ke menit', () => {
		expect(rateLimitKey('auth', '1.2.3.4')).toBe('auth:1.2.3.4');
		expect(rateLimitKey('guest_lookup', '1.2.3.4')).toBe('guest_lookup:1.2.3.4');
		expect(windowStart(new Date('2026-06-01T12:34:56.789Z')).toISOString()).toBe(
			'2026-06-01T12:34:00.000Z'
		);
	});

	it('ketiga scope wajib PLAN.md terdaftar: auth, pencarian ?to=, RSVP publik', () => {
		expect(Object.keys(RATE_LIMITS).sort()).toEqual(['auth', 'guest_lookup', 'rsvp_public']);
	});
});
