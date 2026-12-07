import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { validateInvitationSlug } from '$lib/domain/slug';
import { parseGuestParam, hashGuestToken } from '$lib/domain/guest-token';
import { getServiceClient } from '$lib/server/supabase';
import { hasValidAccessProof } from '$lib/server/access-proof';

/**
 * Halaman publik /{slug} (fondasi M1; rendering seksi lengkap di M2/M4).
 * - Slug tidak valid / terlarang → 404.
 * - ?to= tidak valid → cover umum TANPA nama tamu dan tanpa error yang membocorkan nama.
 * - Kode akses aktif → data seksi TIDAK dimuat sebelum verifikasi (satu-satunya pemblokir data).
 * - Soft lock TIDAK memblokir data di server — hanya UI (keputusan amendemen 8 Des 2026).
 */
export const load: PageServerLoad = async ({ params, url, request }) => {
	const validation = validateInvitationSlug(params.slug);
	if (!validation.ok) throw error(404, 'Undangan tidak ditemukan.');

	const supabase = getServiceClient();
	const { data: invitation } = await supabase
		.from('undangan')
		.select(
			'id, slug, judul_internal, status_publikasi, status_masa_aktif, privacy_mode, access_code_hash'
		)
		.eq('slug', params.slug)
		.single();

	// S4 (audit ulang): undangan NONAKTIF tidak tayang publik — 404 sama seperti
	// belum terbit. TENGGANG tetap tayang (glosarium PLAN.md Bagian 6).
	if (
		!invitation ||
		invitation.status_publikasi !== 'TERBIT' ||
		invitation.status_masa_aktif === 'NONAKTIF'
	) {
		throw error(404, 'Undangan tidak ditemukan.');
	}

	// Lookup tamu via token — rate limit sudah ditegakkan di hooks untuk parameter ?to=.
	let guestName: string | null = null;
	const parsed = parseGuestParam(url.searchParams.get('to'));
	if (parsed) {
		const tokenHash = await hashGuestToken(parsed.token);
		const { data: guest } = await supabase
			.from('tamu')
			.select('nama, sapaan')
			.eq('undangan_id', invitation.id)
			.eq('slug_tamu', parsed.guestSlug)
			.eq('token_hash', tokenHash)
			.maybeSingle();
		if (guest) guestName = guest.sapaan ? `${guest.sapaan} ${guest.nama}` : guest.nama;
	}

	const hasAccessCode = Boolean(invitation.access_code_hash);
	const accessGranted =
		!hasAccessCode || hasValidAccessProof(request.headers.get('cookie'), invitation.id);

	// Data seksi hanya dimuat bila tidak ada kode akses, atau bukti kode valid.
	let sections: unknown[] = [];
	if (accessGranted) {
		const { data } = await supabase
			.from('invitation_sections')
			.select('id, type, sort_order, variant, data')
			.eq('undangan_id', invitation.id)
			.eq('is_active', true)
			.order('sort_order', { ascending: true });
		sections = data ?? [];
	}

	return {
		slug: invitation.slug,
		title: invitation.judul_internal,
		guestName,
		privacyMode: invitation.privacy_mode,
		requiresAccessCode: hasAccessCode && !accessGranted,
		sections
	};
};
