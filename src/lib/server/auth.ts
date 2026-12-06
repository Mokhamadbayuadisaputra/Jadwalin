import 'dotenv/config';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from '#lib/prisma';

const secret = process.env.BETTER_AUTH_SECRET;
if (!secret) {
	throw new Error('BETTER_AUTH_SECRET belum diisi. Tambahkan di file .env.');
}

export const auth = betterAuth({
	appName: 'Jadwalin',
	baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:5173',
	secret,
	database: prismaAdapter(prisma, { provider: 'mysql' }),
	emailAndPassword: {
		enabled: true,
		// Pendaftaran publik ditutup: hanya akun admin dari seed yang bisa masuk.
		disableSignUp: true,
		minPasswordLength: 8
	},
	disabledPaths: ['/sign-up/email'],
	user: {
		additionalFields: {
			role: { type: 'string', defaultValue: 'user', input: false }
		},
		changeEmail: {
			enabled: true,
			// Akun admin sengaja dibuat belum terverifikasi agar email bisa
			// diganti langsung tanpa mengirim email verifikasi.
			updateEmailWithoutVerification: true
		}
	},
	session: {
		expiresIn: 60 * 60 * 24 * 7,
		updateAge: 60 * 60 * 24
	}
});
