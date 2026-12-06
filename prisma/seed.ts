import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { inspect } from 'node:util';
import { hashPassword } from 'better-auth/crypto';
import { prisma } from '#lib/prisma';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!email || !password) {
	throw new Error('Isi ADMIN_EMAIL dan ADMIN_PASSWORD di file .env sebelum menjalankan seed.');
}
if (password.length < 8) {
	throw new Error('ADMIN_PASSWORD minimal 8 karakter.');
}

async function main(): Promise<void> {
	const hashedPassword = await hashPassword(password);
	const existing = await prisma.user.findUnique({ where: { email } });
	const userId = existing?.id ?? randomUUID();

	// Upsert supaya seed bisa dijalankan ulang setelah reset maupun ganti password.
	await prisma.user.upsert({
		where: { email },
		update: {
			name: 'Admin',
			role: 'admin',
			// Email sengaja tidak diverifikasi agar changeEmail bisa langsung
			// diproses lewat updateEmailWithoutVerification.
			emailVerified: false
		},
		create: {
			id: userId,
			name: 'Admin',
			email,
			role: 'admin',
			emailVerified: false
		}
	});

	const credential = await prisma.account.findFirst({
		where: { userId, providerId: 'credential' }
	});

	if (credential) {
		await prisma.account.update({
			where: { id: credential.id },
			data: { password: hashedPassword }
		});
	} else {
		await prisma.account.create({
			data: {
				id: randomUUID(),
				userId,
				accountId: userId,
				providerId: 'credential',
				password: hashedPassword
			}
		});
	}

	console.log(`Akun admin siap dipakai: ${email}`);
	console.log('Password diambil dari ADMIN_PASSWORD di file .env.');
}

main()
	.catch((error) => {
		// `inspect` dengan depth tinggi agar penyebab asli error koneksi
		// (mis. ETIMEDOUT/ECONNREFUSED/ER_ACCESS_DENIED) ikut tercetak di log Vercel.
		console.error('Gagal membuat akun admin:', inspect(error, { depth: 10 }));
		process.exitCode = 1;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
