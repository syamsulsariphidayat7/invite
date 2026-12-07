import { env } from '$env/dynamic/private';

/**
 * Adapter email (ADR-008 + ADR-009). Provider produksi: Resend via SMTP.
 * Interface ini yang dipanggil logika aplikasi; implementasi SMTP dihubungkan
 * saat kredensial tersedia. Di M1 implementasi default hanya mencatat ke log
 * (tidak mengirim email ke siapa pun).
 */
export interface SendEmailInput {
	to: string;
	subject: string;
	html: string;
	text?: string;
}

export interface EmailProvider {
	readonly name: string;
	send(input: SendEmailInput): Promise<void>;
}

class LogEmailProvider implements EmailProvider {
	readonly name = 'log';
	async send(input: SendEmailInput): Promise<void> {
		console.info(
			`[email:log] ke=${input.to} subjek="${input.subject}" dari=${env.SMTP_FROM ?? '-'}`
		);
	}
}

export function getEmailProvider(): EmailProvider {
	// Implementasi SMTP (Resend) menyusul saat API key dipasang lewat env;
	// sampai saat itu jangan kirim email nyata dari kode M1.
	return new LogEmailProvider();
}
