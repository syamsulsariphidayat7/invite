import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '$env/dynamic/private';

/**
 * Bukti verifikasi kode akses (ADR-003 + amendemen 8 Des 2026):
 * cookie httpOnly bertanda tangan HMAC, terikat per undangan, berbentuk
 * SESSION cookie (tanpa max-age) — hilang saat browser ditutup.
 * Kode akses mentah tidak pernah disimpan di cookie.
 */
export function accessProofCookieName(invitationId: string): string {
	return `invite_access_${invitationId}`;
}

function sign(invitationId: string): string {
	const secret = env.ACCESS_CODE_SESSION_SECRET;
	if (!secret) throw new Error('ACCESS_CODE_SESSION_SECRET belum diatur.');
	return createHmac('sha256', secret).update(invitationId).digest('hex');
}

export function buildAccessProofCookie(invitationId: string): string {
	const name = accessProofCookieName(invitationId);
	// Tanpa Max-Age/Expires secara sengaja: session cookie (keputusan 8 Des 2026).
	return `${name}=${sign(invitationId)}; Path=/; HttpOnly; SameSite=Lax; Secure`;
}

export function hasValidAccessProof(cookieHeader: string | null, invitationId: string): boolean {
	if (!cookieHeader) return false;
	const name = accessProofCookieName(invitationId);
	const pair = cookieHeader
		.split(';')
		.map((part) => part.trim())
		.find((part) => part.startsWith(`${name}=`));
	if (!pair) return false;
	const value = pair.slice(name.length + 1);
	const expected = sign(invitationId);
	if (value.length !== expected.length) return false;
	return timingSafeEqual(Buffer.from(value), Buffer.from(expected));
}
