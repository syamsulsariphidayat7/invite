import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/**
 * Callback OAuth (Google) & verifikasi email.
 * Identity linking: Supabase Auth menautkan identitas Google ke akun yang sama
 * bila emailnya sama (pengaturan Auth "link identity" aktif di project Supabase).
 */
export const GET: RequestHandler = async ({ url, locals }) => {
	const code = url.searchParams.get('code');
	// R1: `next` hanya boleh path relatif — nilai lain (URL absolut, '//host',
	// atau yang mengandung backslash: browser menormalkan '/\evil.com' menjadi
	// '//evil.com') ditolak agar callback tidak jadi open redirect.
	const rawNext = url.searchParams.get('next') ?? '/dashboard';
	const next =
		rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.includes('\\')
			? rawNext
			: '/dashboard';
	if (code) {
		const { error } = await locals.supabase.auth.exchangeCodeForSession(code);
		if (!error) throw redirect(303, next);
	}
	throw redirect(303, '/auth/login');
};
