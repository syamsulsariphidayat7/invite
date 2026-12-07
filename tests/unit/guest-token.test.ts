import { describe, expect, it } from 'vitest';
import {
	TOKEN_ALPHABET,
	generateGuestToken,
	isValidTokenFormat,
	parseGuestParam,
	buildGuestParam,
	hashGuestToken
} from '$lib/domain/guest-token';

describe('generateGuestToken', () => {
	it('selalu 8 karakter dari alfabet 31 tanpa karakter ambigu', () => {
		expect(TOKEN_ALPHABET.length).toBe(31);
		for (const ambiguous of ['0', 'o', '1', 'l', 'i']) {
			expect(TOKEN_ALPHABET).not.toContain(ambiguous);
		}
		for (let i = 0; i < 200; i++) {
			const token = generateGuestToken();
			expect(token.length).toBe(8);
			expect(isValidTokenFormat(token)).toBe(true);
		}
	});
});

describe('parseGuestParam', () => {
	it('token = 8 karakter setelah tanda hubung TERAKHIR; slug tamu boleh bertanda hubung', () => {
		expect(parseGuestParam('budi-santoso-a3f9k2mz')).toEqual({
			guestSlug: 'budi-santoso',
			token: 'a3f9k2mz'
		});
		expect(parseGuestParam('ai-x7q2p9kd')).toEqual({ guestSlug: 'ai', token: 'x7q2p9kd' });
	});

	it('round-trip dengan buildGuestParam', () => {
		const param = buildGuestParam('siti-rahayu', 'm4k8q2xz');
		expect(parseGuestParam(param)).toEqual({ guestSlug: 'siti-rahayu', token: 'm4k8q2xz' });
	});

	it('format tidak valid → null (pemanggil jatuh ke cover umum, tanpa error)', () => {
		expect(parseGuestParam(null)).toBeNull();
		expect(parseGuestParam('')).toBeNull();
		expect(parseGuestParam('tanpatoken')).toBeNull();
		expect(parseGuestParam('budi-pendek')).toBeNull(); // token bukan 8 karakter
		expect(parseGuestParam('budi-a0o1lixx')).toBeNull(); // karakter ambigu tidak sah
		expect(parseGuestParam('-a3f9k2mz')).toBeNull(); // slug kosong
	});
});

describe('hashGuestToken', () => {
	it('menghasilkan SHA-256 hex 64 karakter, deterministik, dan bukan token mentah', async () => {
		const hash = await hashGuestToken('a3f9k2mz');
		expect(hash).toMatch(/^[0-9a-f]{64}$/);
		expect(hash).toBe(await hashGuestToken('a3f9k2mz'));
		expect(hash).not.toBe(await hashGuestToken('a3f9k2mx'));
		expect(hash).not.toContain('a3f9k2mz');
	});
});
