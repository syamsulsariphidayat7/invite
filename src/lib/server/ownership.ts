import { error } from '@sveltejs/kit';
import type { SupabaseClient, User } from '@supabase/supabase-js';

/**
 * Penegakan kepemilikan & gerbang verifikasi email di server (PLAN.md Bagian 3 & 4).
 * RLS adalah lapis pertama; fungsi ini adalah lapis aplikasi yang eksplisit.
 */

/** User dianggap terverifikasi bila email_confirmed_at terisi (termasuk akun Google). */
export function isEmailVerified(user: User): boolean {
	return Boolean(user.email_confirmed_at);
}

/**
 * Gerbang bertahap: draft teks boleh langsung, tetapi upload & publish
 * mewajibkan email terverifikasi. Panggil di setiap endpoint upload/publish.
 */
export function requireVerifiedEmail(user: User | null): asserts user is User {
	if (!user) throw error(401, 'Wajib masuk dulu.');
	if (!isEmailVerified(user)) {
		throw error(403, 'Verifikasi email dulu sebelum upload atau publish.');
	}
}

export function requireUser(user: User | null): asserts user is User {
	if (!user) throw error(401, 'Wajib masuk dulu.');
}

/** Pastikan undangan `invitationId` milik `user` (atau user admin). */
export async function assertOwnership(
	supabase: SupabaseClient,
	invitationId: string,
	user: User
): Promise<void> {
	const { data, error: queryError } = await supabase
		.from('undangan')
		.select('id, owner_id')
		.eq('id', invitationId)
		.single();
	if (queryError || !data) throw error(404, 'Undangan tidak ditemukan.');

	const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single();
	const isAdmin = profile?.role === 'admin';

	if (data.owner_id !== user.id && !isAdmin) {
		throw error(403, 'Undangan ini bukan milikmu.');
	}
}
