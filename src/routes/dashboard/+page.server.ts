import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { isEmailVerified } from '$lib/server/ownership';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) throw redirect(303, '/auth/login');

	// Sinkronkan baris profil public.users (idempoten) — profil adalah ekstensi auth.users.
	// Sejak 0004 (C1) client terautentikasi hanya boleh menulis kolom (id, email, nama);
	// kolom sistem (role, email_verified_at, ...) khusus service role. Status verifikasi
	// dibaca langsung dari auth (email_confirmed_at) lewat isEmailVerified.
	// R5: nama diambil dari metadata signUp; hanya dikirim bila terisi agar
	// tidak menimpa nama yang sudah tersimpan (mis. akun Google tanpa metadata nama).
	const namaMetadata =
		typeof locals.user.user_metadata?.nama === 'string'
			? locals.user.user_metadata.nama.trim()
			: '';
	await locals.supabase.from('users').upsert(
		{
			id: locals.user.id,
			email: locals.user.email ?? '',
			...(namaMetadata ? { nama: namaMetadata } : {})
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
