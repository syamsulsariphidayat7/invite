import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '$env/dynamic/private';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';

/**
 * Client service-role — HANYA server, melewati RLS.
 * Dipakai untuk: lookup tamu via token hash, rate limit, job/operasi sistem.
 * Jangan pernah diekspos ke browser.
 */
let serviceClient: SupabaseClient | null = null;

export function getServiceClient(): SupabaseClient {
	if (!serviceClient) {
		const key = env.SUPABASE_SERVICE_ROLE_KEY;
		if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY belum diatur.');
		serviceClient = createClient(PUBLIC_SUPABASE_URL, key, {
			auth: { persistSession: false, autoRefreshToken: false }
		});
	}
	return serviceClient;
}
