import { browser } from '$app/env';
import { createId, emptyDraft, getStartTimestamp } from '#lib/schedule';
import type { Kategori, Schedule, ScheduleInput } from '#lib/types';

const STORAGE_KEY = 'jadwalin:schedules:v1';

function isSchedule(value: unknown): value is Schedule {
	if (typeof value !== 'object' || value === null) return false;
	const item = value as Record<string, unknown>;
	return (
		typeof item.id === 'string' &&
		typeof item.nama === 'string' &&
		typeof item.kegiatan === 'string' &&
		typeof item.tanggal === 'string' &&
		typeof item.jamMulai === 'string' &&
		typeof item.jamSelesai === 'string' &&
		typeof item.lokasi === 'string' &&
		typeof item.kategori === 'string' &&
		typeof item.createdAt === 'string'
	);
}

function urutkan(items: Schedule[]): Schedule[] {
	return [...items].sort((a, b) => getStartTimestamp(a) - getStartTimestamp(b));
}

class ScheduleStore {
	items = $state<Schedule[]>([]);
	ready = $state(false);

	init(): void {
		if (!browser || this.ready) return;
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed: unknown = JSON.parse(raw);
				if (Array.isArray(parsed)) {
					this.items = urutkan(parsed.filter(isSchedule));
				}
			}
		} catch (error) {
			console.warn('Gagal memuat jadwal dari penyimpanan lokal.', error);
		}
		this.ready = true;
	}

	private persist(): void {
		if (!browser) return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items));
		} catch (error) {
			console.warn('Gagal menyimpan jadwal ke penyimpanan lokal.', error);
		}
	}

	add(input: ScheduleInput): Schedule {
		const item: Schedule = {
			...input,
			id: createId(),
			createdAt: new Date().toISOString()
		};
		this.items = urutkan([...this.items, item]);
		this.persist();
		return item;
	}

	update(id: string, input: ScheduleInput): boolean {
		const index = this.items.findIndex((item) => item.id === id);
		if (index === -1) return false;
		const updated: Schedule = { ...this.items[index], ...input };
		const next = [...this.items];
		next[index] = updated;
		this.items = urutkan(next);
		this.persist();
		return true;
	}

	remove(id: string): void {
		this.items = this.items.filter((item) => item.id !== id);
		this.persist();
	}

	seedExamples(): void {
		const base = emptyDraft();
		const kategori: Kategori[] = ['Kuliah', 'Tugas', 'Organisasi'];
		const contoh: ScheduleInput[] = [
			{
				...base,
				nama: 'Algoritma & Struktur Data',
				kegiatan: 'Kuliah tatap muka minggu ke-6',
				tanggal: base.tanggal,
				jamMulai: '08:00',
				jamSelesai: '09:40',
				lokasi: 'Gedung A, Ruang 301',
				kategori: kategori[0]
			},
			{
				...base,
				nama: 'Tugas Basis Data',
				kegiatan: 'Diskusi dan pengumpulan tugas kelompok',
				tanggal: base.tanggal,
				jamMulai: '09:30',
				jamSelesai: '11:00',
				lokasi: 'Perpustakaan Pusat',
				kategori: kategori[1]
			},
			{
				...base,
				nama: 'Rapat Himpunan',
				kegiatan: 'Persiapan acara semester',
				tanggal: base.tanggal,
				jamMulai: '13:00',
				jamSelesai: '14:30',
				lokasi: 'Ruang B-12',
				kategori: kategori[2]
			}
		];
		for (const item of contoh) this.add(item);
	}
}

export const scheduleStore = new ScheduleStore();
