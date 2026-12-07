/**
 * Cermin fallback dari seed `package_configs` (migration 0003, PLAN.md 14.7).
 * Nilai otoritatif tetap di database dan bisa diubah admin dari panel tanpa deploy;
 * konstanta ini hanya dipakai bila query DB gagal/belum tersedia.
 */
export type PackageKey = 'basic' | 'pro' | 'premium';

export interface PackageLimits {
	galeri_foto: number;
	video: number;
	sesi_maks: number | null;
	font: boolean;
	mp3: boolean;
	privasi: boolean;
	masa_aktif: string | null;
}

export interface PackageConfig {
	key: PackageKey;
	nama: string;
	harga: number;
	limits: PackageLimits;
}

export const PACKAGE_CONFIGS: Record<PackageKey, PackageConfig> = {
	basic: {
		key: 'basic',
		nama: 'Basic',
		harga: 99000,
		limits: {
			galeri_foto: 15,
			video: 0,
			sesi_maks: 2,
			font: false,
			mp3: false,
			privasi: false,
			masa_aktif: '12bln'
		}
	},
	pro: {
		key: 'pro',
		nama: 'Pro',
		harga: 149000,
		limits: {
			galeri_foto: 30,
			video: 1,
			sesi_maks: null,
			font: true,
			mp3: false,
			privasi: true,
			masa_aktif: '12bln'
		}
	},
	premium: {
		key: 'premium',
		nama: 'Premium',
		harga: 249000,
		limits: {
			galeri_foto: 100,
			video: 1,
			sesi_maks: null,
			font: true,
			mp3: true,
			privasi: true,
			masa_aktif: 'selamanya'
		}
	}
};

/** Batas undangan DRAF (belum punya paket) — cermin `app_config.draft_limits` (amendemen 8 Des 2026). */
export const DRAFT_LIMITS: PackageLimits = {
	galeri_foto: 15,
	video: 0,
	sesi_maks: 2,
	font: false,
	mp3: false,
	privasi: false,
	masa_aktif: null
};

/** Nilai awal yang menunggu konfirmasi / bisa diubah dari panel — jangan hardcode di logika. */
export const APP_CONFIG_DEFAULTS = {
	service_component_premium: 100000,
	addon_dibuatin_price: 150000,
	checkin_compensation: 50000,
	rsvp_default_max_persons: 5,
	refund_service_percent: { bahan_diterima: 100, draf_pertama: 50, revisi: 25, publish: 0 },
	// Perpanjangan: sengaja null — harga & durasi diisi admin via panel sebelum rilis Fase 1.5.
	extension_months: null,
	extension_price_basic: null,
	extension_price_pro: null
} as const;
