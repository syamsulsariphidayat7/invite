/**
 * Rate limit berbasis tabel DB `rate_limit_hits` (PLAN.md 14.6) — bukan memori proses,
 * agar konsisten di serverless. Jendela tetap 1 menit; penegakan atomik di fungsi SQL
 * `hit_rate_limit(key, limit)`. Modul ini hanya menyediakan kunci & jendela secara murni.
 */
export const RATE_LIMIT_WINDOW_MS = 60_000;

export type RateLimitScope = 'auth' | 'guest_lookup' | 'rsvp_public';

export const RATE_LIMITS: Record<RateLimitScope, number> = {
	auth: 10, // percobaan per menit per IP+email
	guest_lookup: 30, // pencarian ?to= per menit per IP
	rsvp_public: 10 // submit RSVP publik per menit per IP+undangan
};

export function rateLimitKey(scope: RateLimitScope, identifier: string): string {
	return `${scope}:${identifier}`;
}

/** Awal jendela 1 menit yang memuat `date` (selaras date_trunc('minute', ...) di SQL). */
export function windowStart(date: Date): Date {
	const d = new Date(date);
	d.setUTCSeconds(0, 0);
	return d;
}
