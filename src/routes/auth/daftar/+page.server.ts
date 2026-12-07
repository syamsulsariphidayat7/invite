import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user) throw redirect(303, '/dashboard');
	return {};
};

export const actions: Actions = {
	default: async ({ request, locals, url }) => {
		const form = await request.formData();
		const email = String(form.get('email') ?? '');
		const password = String(form.get('password') ?? '');
		if (password.length < 8) {
			return fail(400, { error: 'Kata sandi minimal 8 karakter.' });
		}
		const { data, error } = await locals.supabase.auth.signUp({
			email,
			password,
			options: { emailRedirectTo: `${url.origin}/auth/callback` }
		});
		if (error) return fail(400, { error: 'Pendaftaran gagal. Email mungkin sudah terdaftar.' });
		if (data.session) throw redirect(303, '/dashboard');
		return { sent: true };
	}
};
