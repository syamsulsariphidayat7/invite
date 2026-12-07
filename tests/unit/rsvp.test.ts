import { describe, expect, it } from 'vitest';
import { effectiveMaxPersons, validateRsvp, type RsvpContext } from '$lib/domain/rsvp';

const ctx: RsvpContext = {
	invitationSessionIds: new Set(['s1', 's2']),
	guestMaxPersons: null,
	ownerMaxPersons: null,
	defaultMaxPersons: 5
};

describe('validateRsvp', () => {
	it('submission sah: hadir dengan jumlah orang dalam batas + sesi milik undangan', () => {
		const result = validateRsvp(
			{ nama: 'Budi', attendance: 'hadir', personCount: 2, sessionIds: ['s1', 's2'] },
			ctx
		);
		expect(result.ok).toBe(true);
	});

	it('person_count wajib saat hadir', () => {
		const result = validateRsvp(
			{ nama: 'Budi', attendance: 'hadir', personCount: null, sessionIds: [] },
			ctx
		);
		expect(result.ok).toBe(false);
	});

	it('person_count tidak wajib saat tidak hadir / ragu', () => {
		expect(
			validateRsvp({ nama: 'Budi', attendance: 'tidak', personCount: null, sessionIds: [] }, ctx).ok
		).toBe(true);
		expect(
			validateRsvp({ nama: 'Budi', attendance: 'ragu', personCount: null, sessionIds: [] }, ctx).ok
		).toBe(true);
	});

	it('batas = min(tamu.max_persons, batas umum pemilik, bawaan 5)', () => {
		expect(effectiveMaxPersons(ctx)).toBe(5);
		expect(effectiveMaxPersons({ ...ctx, guestMaxPersons: 2 })).toBe(2);
		expect(effectiveMaxPersons({ ...ctx, guestMaxPersons: 9 })).toBe(5);
		expect(effectiveMaxPersons({ ...ctx, ownerMaxPersons: 3 })).toBe(3);
		expect(effectiveMaxPersons({ ...ctx, guestMaxPersons: 2, ownerMaxPersons: 3 })).toBe(2);

		const result = validateRsvp(
			{ nama: 'Budi', attendance: 'hadir', personCount: 3, sessionIds: [] },
			{ ...ctx, guestMaxPersons: 2 }
		);
		expect(result.ok).toBe(false);
	});

	it('sesi dari undangan lain ditolak (rsvp_sessions hanya sesi undangan yang sama)', () => {
		const result = validateRsvp(
			{ nama: 'Budi', attendance: 'hadir', personCount: 1, sessionIds: ['s1', 'sesi-asing'] },
			ctx
		);
		expect(result.ok).toBe(false);
	});

	it('nama kosong ditolak', () => {
		expect(
			validateRsvp({ nama: '  ', attendance: 'tidak', personCount: null, sessionIds: [] }, ctx).ok
		).toBe(false);
	});
});
