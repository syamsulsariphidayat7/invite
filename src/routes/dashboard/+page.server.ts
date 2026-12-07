import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { isEmailVerified } from '$lib/server/ownership';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) throw redirect(303, '/auth/login');

	// Sinkronkan baris profil public.users (idempoten) — profil adalah ekstensi auth.users.
	await locals.supabase.from('users').upsert(
		{
			id: locals.user.id,
			email: locals.user.email ?? '',
			email_verified_at: locals.user.email_confirmed_at ?? null
		},
		{ onConflict: 'id', ignoreDuplicates: false }
	);

	const { data: invitations } = await locals.supabase
		.from('undangan')
		.select('id, slug, judul_internal, status_publikasi, status_masa_aktif, created_at')
		.eq('owner_id', locals.user.id)
		.order('created_at', { ascending: false });

	return {
		email: locals.user.email,
		emailVerified: isEmailVerified(locals.user),
		invitations: invitations ?? []
	};
};
