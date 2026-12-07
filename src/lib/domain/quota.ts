/**
 * Kuota upload dengan reservasi (PLAN.md Bagian 3).
 * Signed URL hanya diterbitkan setelah slot direservasi; reservasi kedaluwarsa 15 menit.
 * Toleransi kelebihan di luar reservasi: nol — rekonsiliasi mengarantina file
 * yang paling akhir selesai diunggah terlebih dulu.
 */
export const RESERVATION_TTL_MINUTES = 15;

export interface Reservation {
	id: string;
	kind: string;
	expiresAt: Date;
}

export function isReservationActive(reservation: Reservation, now: Date): boolean {
	return reservation.expiresAt > now;
}

/** Sisa slot untuk satu jenis media: limit − terpakai − reservasi aktif. */
export function remainingSlots(input: {
	limit: number | null; // null = tanpa batas
	committedCount: number;
	reservations: Reservation[];
	kind: string;
	now: Date;
}): number {
	if (input.limit === null) return Number.POSITIVE_INFINITY;
	const aktif = input.reservations.filter(
		(r) => r.kind === input.kind && isReservationActive(r, input.now)
	).length;
	return Math.max(0, input.limit - input.committedCount - aktif);
}

export function canReserve(input: {
	limit: number | null;
	committedCount: number;
	reservations: Reservation[];
	kind: string;
	now: Date;
}): boolean {
	return remainingSlots(input) >= 1;
}

export interface CompletedAsset {
	id: string;
	completedAt: Date;
}

/**
 * Rekonsiliasi: bila jumlah aset melebihi limit, kembalikan id yang harus dikarantina —
 * yang paling akhir selesai diunggah lebih dulu.
 */
export function pickExcessAssetIds(assets: CompletedAsset[], limit: number | null): string[] {
	if (limit === null) return [];
	if (assets.length <= limit) return [];
	const sorted = [...assets].sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime());
	return sorted.slice(0, assets.length - limit).map((a) => a.id);
}
