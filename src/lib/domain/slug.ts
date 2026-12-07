import { isReservedSlug } from '../config/reserved-slugs';

export const SLUG_MIN_LENGTH = 4;
export const SLUG_MAX_LENGTH = 40;
export const GUEST_SLUG_MAX_LENGTH = 40;

const SLUG_PATTERN = /^[a-z0-9-]+$/;

export type SlugValidation = { ok: true; slug: string } | { ok: false; reason: string };

/**
 * Validasi slug undangan (PLAN.md Bagian 1 & 14.3):
 * huruf kecil, angka, tanda hubung; 4–40 karakter; tidak diawali/diakhiri tanda hubung;
 * tidak boleh slug terlarang. Karakter lain (termasuk '_' dan '.') otomatis tertolak.
 */
export function validateInvitationSlug(raw: string): SlugValidation {
	if (typeof raw !== 'string' || raw.length === 0) return { ok: false, reason: 'Slug kosong.' };
	if (raw.length < SLUG_MIN_LENGTH)
		return { ok: false, reason: `Slug minimal ${SLUG_MIN_LENGTH} karakter.` };
	if (raw.length > SLUG_MAX_LENGTH)
		return { ok: false, reason: `Slug maksimal ${SLUG_MAX_LENGTH} karakter.` };
	if (!SLUG_PATTERN.test(raw))
		return {
			ok: false,
			reason: 'Slug hanya boleh huruf kecil, angka, dan tanda hubung.'
		};
	if (raw.startsWith('-') || raw.endsWith('-'))
		return { ok: false, reason: 'Slug tidak boleh diawali atau diakhiri tanda hubung.' };
	if (isReservedSlug(raw)) return { ok: false, reason: 'Slug ini terlarang (dipakai sistem).' };
	return { ok: true, slug: raw };
}

/**
 * Normalisasi slug tamu — fungsi TERPISAH dari slug undangan (PLAN.md 14.8):
 * lowercase, tanda baca dibuang, spasi menjadi tanda hubung, maksimal 40 karakter.
 */
export function normalizeGuestSlug(nama: string): string {
	const cleaned = nama
		.toLowerCase()
		.replace(/[^a-z0-9\s-]/g, '')
		.trim()
		.replace(/[\s_]+/g, '-')
		.replace(/-+/g, '-')
		.replace(/^-+|-+$/g, '');
	return cleaned.slice(0, GUEST_SLUG_MAX_LENGTH).replace(/-+$/g, '');
}
