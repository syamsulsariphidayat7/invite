/**
 * Siklus masa aktif undangan (PLAN.md Bagian 6 & 2b).
 * AKTIF-EDIT → AKTIF-TERKUNCI → TENGGANG → NONAKTIF.
 * Kasus tepi yang SAH (amendemen 8 Des 2026): bila masa aktif berakhir tepat saat
 * AKTIF-TERKUNCI dimulai, undangan boleh langsung AKTIF-EDIT → TENGGANG.
 */
export type LifecycleStatus = 'AKTIF-EDIT' | 'AKTIF-TERKUNCI' | 'TENGGANG' | 'NONAKTIF';

export const EDIT_WINDOW_DAYS = 30;
export const GRACE_DAYS = 30;
export const BASE_ACTIVE_MONTHS = 12;
export const MAX_LAST_SESSION_MONTHS = 18;

export function addDays(date: Date, days: number): Date {
	const d = new Date(date);
	d.setUTCDate(d.getUTCDate() + days);
	return d;
}

export function addMonths(date: Date, months: number): Date {
	const d = new Date(date);
	d.setUTCMonth(d.getUTCMonth() + months);
	return d;
}

export function lastSessionDate(sessionDates: Date[]): Date | null {
	if (sessionDates.length === 0) return null;
	return new Date(Math.max(...sessionDates.map((d) => d.getTime())));
}

/** Batas akhir edit = 30 hari setelah sesi terakhir. */
export function editLockedAt(lastSession: Date): Date {
	return addDays(lastSession, EDIT_WINDOW_DAYS);
}

/**
 * expires_at = maks(publish awal + 12 bulan, sesi terakhir + 30 hari).
 * Premium: null (selamanya selama layanan beroperasi).
 */
export function computeExpiresAt(
	publishedAt: Date,
	lastSession: Date | null,
	isPremium: boolean
): Date | null {
	if (isPremium) return null;
	const base = addMonths(publishedAt, BASE_ACTIVE_MONTHS);
	if (!lastSession) return base;
	const fromSession = addDays(lastSession, EDIT_WINDOW_DAYS);
	return fromSession > base ? fromSession : base;
}

export interface LifecycleInput {
	now: Date;
	publishedAt: Date;
	lastSession: Date | null;
	expiresAt: Date | null; // null = Premium (selamanya)
}

/** Status masa aktif yang seharusnya berlaku pada waktu `now`. */
export function determineLifecycle(input: LifecycleInput): LifecycleStatus {
	const { now, lastSession, expiresAt } = input;
	if (expiresAt) {
		if (now > addDays(expiresAt, GRACE_DAYS)) return 'NONAKTIF';
		if (now > expiresAt) return 'TENGGANG';
	}
	if (lastSession && now > editLockedAt(lastSession)) return 'AKTIF-TERKUNCI';
	return 'AKTIF-EDIT';
}

const ALLOWED_TRANSITIONS: Record<LifecycleStatus, LifecycleStatus[]> = {
	'AKTIF-EDIT': ['AKTIF-TERKUNCI', 'TENGGANG'], // TENGGANG langsung = kasus tepi amendemen 8 Des 2026
	'AKTIF-TERKUNCI': ['TENGGANG'],
	TENGGANG: ['NONAKTIF', 'AKTIF-TERKUNCI'], // AKTIF-TERKUNCI kembali = hasil perpanjangan
	NONAKTIF: ['AKTIF-TERKUNCI'] // perpanjangan menghidupkan lagi (edit tetap terkunci)
};

export function canTransitionLifecycle(from: LifecycleStatus, to: LifecycleStatus): boolean {
	if (from === to) return true;
	return ALLOWED_TRANSITIONS[from].includes(to);
}

export interface RescheduleInput {
	currentStatus: LifecycleStatus;
	now: Date;
	firstSessionAt: Date | null;
	publishedAt: Date;
	newLastSession: Date;
	alreadyUsed: boolean;
}

/**
 * Reschedule 1×: hanya di AKTIF-EDIT, hanya sebelum sesi pertama berlangsung,
 * tanggal baru tidak boleh melewati publish awal + 18 bulan (keputusan sementara).
 */
export function validateReschedule(input: RescheduleInput): { ok: boolean; reason?: string } {
	if (input.alreadyUsed) return { ok: false, reason: 'Reschedule gratis sudah pernah dipakai.' };
	if (input.currentStatus !== 'AKTIF-EDIT')
		return { ok: false, reason: 'Reschedule hanya bisa di fase AKTIF-EDIT.' };
	if (input.firstSessionAt && input.now >= input.firstSessionAt)
		return { ok: false, reason: 'Reschedule hanya bisa sebelum sesi pertama berlangsung.' };
	const batas = addMonths(input.publishedAt, MAX_LAST_SESSION_MONTHS);
	if (input.newLastSession > batas)
		return { ok: false, reason: 'Tanggal baru melewati batas 18 bulan — wajib perpanjangan.' };
	return { ok: true };
}
