import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Variabel lingkungan untuk chatbot.
 * Semua bersifat opsional agar aplikasi tetap bisa dijalankan tanpa API key;
 * chatbot akan menampilkan pesan panduan jika kunci belum diisi.
 */
export const variables = defineEnvVars({
	OPENROUTER_API_KEY: {
		description: 'Kunci API OpenRouter untuk asisten jadwal',
		schema: (value) => value ?? ''
	},
	OPENROUTER_MODEL: {
		description: 'Model OpenRouter yang digunakan asisten',
		schema: (value) => value ?? 'nvida/nemotron-3-ultra-550b-a55b:free'
	},
	OPENROUTER_SITE_URL: {
		description: 'URL situs yang dikirim sebagai referer ke OpenRouter',
		schema: (value) => value ?? 'http://localhost:5173'
	},
	OPENROUTER_SITE_TITLE: {
		description: 'Nama aplikasi yang dikirim ke OpenRouter',
		schema: (value) => value ?? 'Jadwalin'
	}
});
