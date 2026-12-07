/**
 * Validasi RSVP (PLAN.md 14.4). RSVP + ucapan satu form, disimpan dua tabel
 * (rsvp + rsvp_sessions). Fungsi ini murni: pemanggil menyediakan konteks sesi & tamu.
 */
export type Attendance = 'hadir' | 'tidak' | 'ragu';

export interface RsvpInput {
	nama: string;
	attendance: Attendance;
	personCount: number | null;
	message?: string;
	sessionIds: string[];
}

export interface RsvpContext {
	/** Semua id sesi milik undangan yang sama. */
	invitationSessionIds: ReadonlySet<string>;
	/** tamu.max_persons bila tamu terhubung & mengaturnya. */
	guestMaxPersons: number | null;
	/** Batas umum dari pemilik; bawaan 5 (app_config.rsvp_default_max_persons). */
	ownerMaxPersons: number | null;
	defaultMaxPersons: number;
}

export function effectiveMaxPersons(ctx: RsvpContext): number {
	const batasUmum = ctx.ownerMaxPersons ?? ctx.defaultMaxPersons;
	return ctx.guestMaxPersons !== null ? Math.min(ctx.guestMaxPersons, batasUmum) : batasUmum;
}

export function validateRsvp(
	input: RsvpInput,
	ctx: RsvpContext
): { ok: boolean; errors: string[] } {
	const errors: string[] = [];
	if (!input.nama || input.nama.trim().length === 0) errors.push('Nama wajib diisi.');

	if (input.attendance === 'hadir') {
		if (input.personCount === null || input.personCount === undefined) {
			errors.push('Jumlah orang wajib diisi bila hadir.');
		} else if (!Number.isInteger(input.personCount) || input.personCount < 1) {
			errors.push('Jumlah orang minimal 1.');
		} else if (input.personCount > effectiveMaxPersons(ctx)) {
			errors.push(`Jumlah orang melebihi batas ${effectiveMaxPersons(ctx)}.`);
		}
	}

	for (const id of input.sessionIds) {
		if (!ctx.invitationSessionIds.has(id)) {
			errors.push('Ada sesi yang bukan milik undangan ini.');
			break;
		}
	}

	return { ok: errors.length === 0, errors };
}
