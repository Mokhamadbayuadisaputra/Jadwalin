import {
	OPENROUTER_API_KEY,
	OPENROUTER_MODEL,
	OPENROUTER_SITE_TITLE,
	OPENROUTER_SITE_URL
} from '$app/env/private';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

const MODEL = OPENROUTER_MODEL;

type ChatHistory = { role: 'user' | 'assistant'; content: string }[];

type ScheduleContext = {
	nama?: unknown;
	kegiatan?: unknown;
	tanggal?: unknown;
	jam?: unknown;
	lokasi?: unknown;
	kategori?: unknown;
	bentrok?: unknown;
};

function text(value: unknown, max = 300): string {
	return typeof value === 'string' ? value.slice(0, max) : '';
}

function buildSystemPrompt(schedules: ScheduleContext[]): string {
	const ringkasan = schedules.length
		? schedules
				.map(
					(item, index) =>
						`${index + 1}. ${text(item.nama, 120)} | ${text(item.kegiatan, 200)} | ${text(item.tanggal, 80)} | ${text(item.jam, 40)} | ${text(item.lokasi, 120)} | ${text(item.kategori, 40)} | bentrok: ${item.bentrok ? 'ya' : 'tidak'}`
				)
				.join('\n')
		: 'Belum ada jadwal yang tersimpan.';

	return `Kamu adalah "Jadwalin", asisten pribadi untuk mahasiswa yang membantu mengatur jadwal kuliah dan tugas.
Jawab SELALU dalam bahasa Indonesia yang ramah, singkat, dan konkret. Gunakan data jadwal pengguna di bawah ini sebagai satu-satunya sumber kebenaran.
Jika pengguna menanyakan jadwal, sebutkan nama kegiatan, hari/tanggal, jam, dan lokasi. Jika ada jadwal bertanda "bentrok: ya", jelaskan bahwa jadwal tersebut bertabrakan dengan jadwal lain dan sarankan penyesuaian waktu.
Jika data tidak cukup untuk menjawab, katakan dengan jujur dan tanyakan detail yang dibutuhkan. Jangan mengarang jadwal.

DATA JADWAL PENGGUNA:
${ringkasan}`;
}

export const GET: RequestHandler = ({ locals }) => {
	if (locals.user?.role !== 'admin') {
		return json({ error: 'Anda belum login sebagai admin.' }, { status: 401 });
	}
	return json({ configured: Boolean(OPENROUTER_API_KEY), model: MODEL });
};

export const POST: RequestHandler = async ({ request, locals }) => {
	if (locals.user?.role !== 'admin') {
		return json({ error: 'Anda belum login sebagai admin.' }, { status: 401 });
	}

	const apiKey = OPENROUTER_API_KEY;

	if (!apiKey) {
		return json(
			{
				error:
					'OPENROUTER_API_KEY belum dikonfigurasi. Tambahkan kunci di file .env lalu jalankan ulang server.'
			},
			{ status: 503 }
		);
	}

	let payload: Record<string, unknown>;
	try {
		payload = await request.json();
	} catch {
		return json({ error: 'Format permintaan tidak valid.' }, { status: 400 });
	}

	const message = text(payload.message, 4000).trim();
	if (!message) {
		return json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 });
	}

	const rawSchedules = Array.isArray(payload.schedules) ? payload.schedules.slice(0, 60) : [];
	const schedules: ScheduleContext[] = rawSchedules
		.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
		.map((item) => ({
			nama: item.nama,
			kegiatan: item.kegiatan,
			tanggal: item.tanggal,
			jam: item.jam,
			lokasi: item.lokasi,
			kategori: item.kategori,
			bentrok: item.bentrok === true
		}));

	const rawHistory = Array.isArray(payload.history) ? payload.history.slice(-10) : [];
	const history: ChatHistory = rawHistory
		.filter(
			(item): item is Record<string, unknown> =>
				typeof item === 'object' &&
				item !== null &&
				(item.role === 'user' || item.role === 'assistant')
		)
		.map((item) => ({
			role: item.role as 'user' | 'assistant',
			content: text(item.content, 2000)
		}))
		.filter((item) => item.content.length > 0);

	try {
		const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${apiKey}`,
				'Content-Type': 'application/json',
				'HTTP-Referer': OPENROUTER_SITE_URL,
				'X-Title': OPENROUTER_SITE_TITLE
			},
			body: JSON.stringify({
				model: MODEL,
				messages: [
					{ role: 'system', content: buildSystemPrompt(schedules) },
					...history,
					{ role: 'user', content: message }
				],
				temperature: 0.6,
				max_tokens: 700
			})
		});

		if (!response.ok) {
			const detail = await response.text();
			return json(
				{
					error: `OpenRouter menolak permintaan (${response.status}). Periksa API key dan model. ${detail.slice(0, 300)}`
				},
				{ status: 502 }
			);
		}

		const data = await response.json();
		const reply = data?.choices?.[0]?.message?.content;
		if (typeof reply !== 'string' || !reply.trim()) {
			return json({ error: 'Asisten belum bisa membalas. Coba lagi sebentar.' }, { status: 502 });
		}

		return json({ reply: reply.trim() });
	} catch (error) {
		console.error('Gagal menghubungi OpenRouter:', error);
		return json({ error: 'Koneksi ke layanan AI gagal. Periksa jaringan lalu coba lagi.' }, { status: 502 });
	}
};
