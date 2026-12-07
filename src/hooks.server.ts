import { createServerClient } from '@supabase/ssr';
import { type Handle, redirect } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';
import { enforceRateLimit, clientIp } from '$lib/server/rate-limit';

const supabaseHandle: Handle = async ({ event, resolve }) => {
	event.locals.supabase = createServerClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY, {
		cookies: {
			getAll: () => event.cookies.getAll(),
			setAll: (cookiesToSet) => {
				cookiesToSet.forEach(({ name, value, options }) =>
					event.cookies.set(name, value, { ...options, path: '/' })
				);
			}
		}
	});

	event.locals.safeGetSession = async () => {
		const {
			data: { session }
		} = await event.locals.supabase.auth.getSession();
		if (!session) return { session: null, user: null };

		const {
			data: { user },
			error
		} = await event.locals.supabase.auth.getUser();
		if (error) return { session: null, user: null };

		return { session, user };
	};

	const { session, user } = await event.locals.safeGetSession();
	event.locals.session = session;
	event.locals.user = user;

	return resolve(event, {
		filterSerializedResponseHeaders(name) {
			return name === 'content-range' || name === 'x-supabase-api-version';
		}
	});
};

/**
 * Rate limit di tepi (PLAN.md 14.6): auth & pencarian ?to=.
 * Scope rsvp_public ditegakkan di endpoint RSVP (M4), bukan di sini.
 */
const rateLimitHandle: Handle = async ({ event, resolve }) => {
	const { pathname, searchParams } = event.url;
	const ip = clientIp(event.request);

	// R6: scope auth hanya untuk POST (aksi login/daftar/dll) — navigasi GET
	// ke halaman auth tidak dihitung, refresh halaman tidak boleh memblokir user.
	if (pathname.startsWith('/auth/') && event.request.method === 'POST') {
		await enforceRateLimit('auth', ip);
	}
	if (searchParams.has('to')) {
		await enforceRateLimit('guest_lookup', ip);
	}

	return resolve(event);
};

const authGuardHandle: Handle = async ({ event, resolve }) => {
	const { pathname } = event.url;
	if (pathname.startsWith('/dashboard') && !event.locals.user) {
		throw redirect(303, '/auth/login');
	}
	return resolve(event);
};

export const handle = sequence(supabaseHandle, rateLimitHandle, authGuardHandle);
