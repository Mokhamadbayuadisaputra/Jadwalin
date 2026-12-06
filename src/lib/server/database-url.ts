// Menyusun URL koneksi MySQL/MariaDB yang dipakai oleh Prisma CLI (migrate,
// studio) dan driver adapter di runtime.
//
// Urutan prioritas:
// 1. DB_HOST diisi  -> susun URL dari DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME.
// 2. DATABASE_URL   -> pakai connection string lengkap apa adanya.
// 3. Tidak ada      -> lempar error dengan petunjuk pengisian .env.

function read(name: string): string {
	return (process.env[name] ?? '').trim();
}

function isTrue(value: string): boolean {
	return /^(1|true|yes|on)$/i.test(value);
}

// Terima host polos ("db.host.com") maupun URL ("https://db.host.com/")
// agar nilai dari panel penyedia database tetap bisa dipakai.
function normalizeHost(value: string): string {
	const trimmed = value.trim();
	if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) {
		try {
			return new URL(trimmed).hostname;
		} catch {
			// jatuh ke pembersihan manual di bawah
		}
	}
	return trimmed.replace(/\/.*$/, '').trim();
}

export function resolveDatabaseUrl(): string {
	const host = normalizeHost(read('DB_HOST'));

	if (host) {
		const user = read('DB_USER');
		const database = read('DB_NAME');

		if (!user || !database) {
			throw new Error(
				'DB_HOST sudah diisi, tetapi DB_USER dan DB_NAME belum lengkap. Isi juga DB_USER, DB_PASSWORD, dan DB_NAME di .env.'
			);
		}

		const port = read('DB_PORT') || '3306';
		const password = read('DB_PASSWORD');
		const auth = password
			? `${encodeURIComponent(user)}:${encodeURIComponent(password)}`
			: encodeURIComponent(user);

		// `ssl=true` dibaca driver MariaDB, `sslaccept=strict` dibaca Prisma CLI.
		// Keduanya aman dikirim bersamaan.
		const params = new URLSearchParams();

		if (isTrue(read('DB_SSL'))) {
			params.set('ssl', 'true');
			params.set('sslaccept', 'strict');
		}

		// Driver MariaDB default-nya hanya menunggu 1 detik saat connect.
		// Dari build server Vercel (region berbeda) itu terlalu singkat, jadi
		// naikkan dan biarkan bisa di-override lewat DB_CONNECT_TIMEOUT (ms).
		const connectTimeout = read('DB_CONNECT_TIMEOUT') || '15000';
		params.set('connectTimeout', connectTimeout);

		return `mysql://${auth}@${host}:${port}/${encodeURIComponent(database)}?${params.toString()}`;
	}

	const explicit = read('DATABASE_URL');
	if (explicit) return explicit;

	throw new Error(
		'Koneksi database belum diisi. Isi DB_HOST (beserta DB_USER, DB_PASSWORD, DB_NAME) ' +
			'atau DATABASE_URL di file .env.'
	);
}
