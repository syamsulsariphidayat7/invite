import { error } from '@sveltejs/kit';
import { getServiceClient } from './supabase';
import { RATE_LIMITS, rateLimitKey, type RateLimitScope } from '../domain/rate-limit';

/**
 * Penegakan rate limit lewat fungsi SQL atomik `hit_rate_limit` (migration 0001).
 * Store-nya tabel DB, bukan memori — konsisten antar instance serverless.
 */
export async function enforceRateLimit(scope: RateLimitScope, identifier: string): Promise<void> {
	const supabase = getServiceClient();
	const { data, error: rpcError } = await supabase.rpc('hit_rate_limit', {
		p_key: rateLimitKey(scope, identifier),
		p_limit: RATE_LIMITS[scope]
	});
	if (rpcError) {
		// Gagal menegakkan rate limit tidak boleh membuka celah diam-diam untuk scope auth;
		// untuk scope lain, catat dan lanjut (ketersediaan halaman publik lebih utama).
		if (scope === 'auth') throw error(503, 'Layanan sedang tidak tersedia, coba lagi sebentar.');
		console.error('hit_rate_limit gagal:', rpcError.message);
		return;
	}
	if (data === false) throw error(429, 'Terlalu banyak percobaan. Coba lagi dalam semenit.');
}

export function clientIp(request: Request): string {
	return (
		request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
		request.headers.get('x-real-ip') ??
		'unknown'
	);
}
