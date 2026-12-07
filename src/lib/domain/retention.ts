import { addDays, addMonths, type LifecycleStatus } from './lifecycle';

/**
 * Jadwal retensi data (PLAN.md Bagian 7 — Tabel Retensi Data adalah acuan tunggal).
 * Fungsi ini hanya menghitung tanggal; penghapusan dijalankan job (pg_cron `apply_retention`).
 */
export const GUEST_CONTACT_RETENTION_MONTHS = 12;
export const NONACTIVE_PURGE_MONTHS = 12;
export const PURGE_NOTICE_DAYS = 30;
export const ACCOUNT_DELETION_DAYS = 30;

/** Nomor WA & kode check-in tamu dihapus 12 bulan setelah sesi terakhir — termasuk Premium. */
export function guestContactDeletionAt(lastSession: Date): Date {
	return addMonths(lastSession, GUEST_CONTACT_RETENTION_MONTHS);
}

/** Seluruh data undangan NONAKTIF dihapus permanen 12 bulan sejak NONAKTIF. */
export function nonactivePurgeAt(nonactiveSince: Date): Date {
	return addMonths(nonactiveSince, NONACTIVE_PURGE_MONTHS);
}

/** Email pemberitahuan penghapusan dikirim 30 hari sebelum purge. */
export function purgeNoticeAt(nonactiveSince: Date): Date {
	return addDays(nonactivePurgeAt(nonactiveSince), -PURGE_NOTICE_DAYS);
}

/** Data akun yang dihapus pemilik hilang ≤ 30 hari sejak permintaan. */
export function accountDeletionDeadline(requestedAt: Date): Date {
	return addDays(requestedAt, ACCOUNT_DELETION_DAYS);
}

/** Premium tidak pernah NONAKTIF, jadi tidak masuk jadwal purge. */
export function isPurgeable(status: LifecycleStatus, isPremium: boolean): boolean {
	return status === 'NONAKTIF' && !isPremium;
}
