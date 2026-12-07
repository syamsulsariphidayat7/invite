import { describe, expect, it } from 'vitest';
import { validateInvitationSlug, normalizeGuestSlug } from '$lib/domain/slug';
import { RESERVED_SLUGS } from '$lib/config/reserved-slugs';

describe('validateInvitationSlug', () => {
	it('menerima slug yang sah', () => {
		expect(validateInvitationSlug('rina-dimas')).toEqual({ ok: true, slug: 'rina-dimas' });
		expect(validateInvitationSlug('a1b2').ok).toBe(true);
		expect(validateInvitationSlug('x'.repeat(40)).ok).toBe(true);
	});

	it('menolak slug terlalu pendek / panjang', () => {
		expect(validateInvitationSlug('abc').ok).toBe(false);
		expect(validateInvitationSlug('x'.repeat(41)).ok).toBe(false);
	});

	it('menolak huruf besar, underscore, titik, dan spasi', () => {
		for (const s of ['Rina-Dimas', 'rina_dimas', 'rina.dimas', 'rina dimas', 'rina/dimas']) {
			expect(validateInvitationSlug(s).ok).toBe(false);
		}
	});

	it('menolak tanda hubung di awal/akhir', () => {
		expect(validateInvitationSlug('-rina').ok).toBe(false);
		expect(validateInvitationSlug('rina-').ok).toBe(false);
	});

	it('menolak SEMUA slug terlarang yang terdaftar', () => {
		for (const slug of RESERVED_SLUGS) {
			// Entri berkarakter '.' memang tidak lolos pola — tetap harus tertolak.
			expect(validateInvitationSlug(slug).ok, `slug terlarang lolos: ${slug}`).toBe(false);
		}
	});

	it('daftar terlarang memuat rute aktual M1', () => {
		for (const slug of ['auth', 'callback', 'verifikasi-email', 'webhooks', 'og']) {
			expect(RESERVED_SLUGS).toContain(slug);
		}
	});
});

describe('normalizeGuestSlug', () => {
	it('lowercase, spasi jadi tanda hubung, tanda baca dibuang', () => {
		expect(normalizeGuestSlug('Budi Santoso')).toBe('budi-santoso');
		expect(normalizeGuestSlug('Dr. H. Ahmad, S.E.')).toBe('dr-h-ahmad-se');
		expect(normalizeGuestSlug('  Siti   Rahayu  ')).toBe('siti-rahayu');
	});

	it('dipotong maksimal 40 karakter tanpa tanda hubung menggantung', () => {
		const result = normalizeGuestSlug('a'.repeat(50));
		expect(result.length).toBe(40);
		expect(result.endsWith('-')).toBe(false);
	});

	it('fungsi terpisah dari aturan slug undangan: nama 2 karakter tetap bisa', () => {
		expect(normalizeGuestSlug('Ai')).toBe('ai');
	});
});
