/**
 * Token link personal tamu (PLAN.md 14.8).
 * Format ?to={slug-tamu}-{token}; token = 8 karakter SETELAH tanda hubung terakhir.
 * Alfabet 31 karakter tanpa karakter ambigu (0, o, 1, l, i): 31^8 ≈ 8,5×10^11 kombinasi.
 * Yang disimpan di DB hanya SHA-256 token (tamu.token_hash); token mentah tidak pernah disimpan.
 */
export const TOKEN_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export const TOKEN_LENGTH = 8;

export function generateGuestToken(
	random: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32
): string {
	let token = '';
	for (let i = 0; i < TOKEN_LENGTH; i++) {
		token += TOKEN_ALPHABET[Math.floor(random() * TOKEN_ALPHABET.length)];
	}
	return token;
}

export function isValidTokenFormat(token: string): boolean {
	return token.length === TOKEN_LENGTH && [...token].every((ch) => TOKEN_ALPHABET.includes(ch));
}

export interface ParsedGuestParam {
	guestSlug: string;
	token: string;
}

/**
 * Parsing ?to= : token adalah 8 karakter setelah tanda hubung TERAKHIR;
 * sisanya adalah slug tamu (boleh mengandung tanda hubung).
 * Mengembalikan null bila format tidak valid — pemanggil jatuh ke cover umum tanpa error.
 */
export function parseGuestParam(to: string | null | undefined): ParsedGuestParam | null {
	if (!to) return null;
	const lastHyphen = to.lastIndexOf('-');
	if (lastHyphen <= 0) return null;
	const token = to.slice(lastHyphen + 1);
	const guestSlug = to.slice(0, lastHyphen);
	if (!guestSlug || !isValidTokenFormat(token)) return null;
	return { guestSlug, token };
}

export function buildGuestParam(guestSlug: string, token: string): string {
	return `${guestSlug}-${token}`;
}

/** SHA-256 hex dari token — satu-satunya bentuk token yang boleh disimpan/dibandingkan. */
export async function hashGuestToken(token: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
