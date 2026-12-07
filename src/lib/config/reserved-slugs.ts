/**
 * Slug terlarang untuk undangan publik di /{slug}.
 * Aturan: setiap rute top-level baru WAJIB didaftarkan di sini sebelum rilis,
 * dan ditambah unit test-nya di tests/unit/slug.test.ts.
 * Entri berkarakter '.' (favicon.ico dll.) tidak akan lolos validasi slug,
 * tapi tetap dicatat sebagai pengaman rute file statis.
 */
export const RESERVED_SLUGS = [
	// Rute app
	'dashboard',
	'login',
	'admin',
	'api',
	'masuk',
	'daftar',
	'checkout',
	'bantuan',
	'auth',
	'callback',
	'verifikasi-email',
	'webhooks',
	'og', // tambahan rute aktual M1
	// Halaman publik & legal
	'harga',
	'syarat-ketentuan',
	'kebijakan-privasi',
	'refund',
	'faq',
	'kontak',
	'blog',
	'tentang',
	'undangan',
	// Aset & sistem
	'static',
	'assets',
	'preview',
	'well-known',
	'favicon.ico',
	'robots.txt',
	'sitemap.xml'
] as const;

export const RESERVED_SLUG_SET: ReadonlySet<string> = new Set(RESERVED_SLUGS);

export function isReservedSlug(slug: string): boolean {
	return RESERVED_SLUG_SET.has(slug);
}
