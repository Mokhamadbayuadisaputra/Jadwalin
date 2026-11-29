import type { ConflictInfo, Kategori, Schedule, ScheduleInput } from './types';

export const DAFTAR_KATEGORI: Kategori[] = [
	'Kuliah',
	'Tugas',
	'Ujian',
	'Organisasi',
	'Lainnya'
];

const BULAN_PENDEK = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'Mei',
	'Jun',
	'Jul',
	'Agu',
	'Sep',
	'Okt',
	'Nov',
	'Des'
];

export function createId(): string {
	if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
		return crypto.randomUUID();
	}
	return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function pad(value: number): string {
	return String(value).padStart(2, '0');
}

function toMinutes(time: string): number {
	const parts = time.split(':').map((part) => Number(part));
	if (parts.length !== 2 || parts.some((part) => !Number.isFinite(part))) return NaN;
	return parts[0] * 60 + parts[1];
}

export function isValidTimeRange(value: Pick<ScheduleInput, 'jamMulai' | 'jamSelesai'>): boolean {
	const mulai = toMinutes(value.jamMulai);
	const selesai = toMinutes(value.jamSelesai);
	return Number.isFinite(mulai) && Number.isFinite(selesai) && selesai > mulai;
}

/** Mengembalikan jadwal lain yang rentang waktunya bertabrakan pada tanggal yang sama. */
export function detectConflicts(
	candidate: ScheduleInput | Schedule,
	others: Schedule[],
	excludeId?: string
): ConflictInfo[] {
	if (!isValidTimeRange(candidate)) return [];

	const mulai = toMinutes(candidate.jamMulai);
	const selesai = toMinutes(candidate.jamSelesai);

	return others
		.filter((other) => {
			if (excludeId && other.id === excludeId) return false;
			if (other.tanggal !== candidate.tanggal || !isValidTimeRange(other)) return false;
			const otherMulai = toMinutes(other.jamMulai);
			const otherSelesai = toMinutes(other.jamSelesai);
			return mulai < otherSelesai && otherMulai < selesai;
		})
		.map((other) => ({ other }));
}

/** Peta id jadwal -> daftar jadwal yang bertabrakan dengannya. */
export function buildConflictMap(items: Schedule[]): Map<string, Schedule[]> {
	const result = new Map<string, Schedule[]>();
	for (const item of items) {
		const conflicts = detectConflicts(item, items, item.id).map((entry) => entry.other);
		if (conflicts.length > 0) result.set(item.id, conflicts);
	}
	return result;
}

export function getStartTimestamp(item: Pick<Schedule, 'tanggal' | 'jamMulai'>): number {
	return new Date(`${item.tanggal}T${item.jamMulai}:00`).getTime();
}

export function getEndTimestamp(item: Pick<Schedule, 'tanggal' | 'jamSelesai'>): number {
	return new Date(`${item.tanggal}T${item.jamSelesai}:00`).getTime();
}

export function todayISO(reference: Date = new Date()): string {
	return `${reference.getFullYear()}-${pad(reference.getMonth() + 1)}-${pad(reference.getDate())}`;
}

export function addDaysISO(days: number, reference: Date = new Date()): string {
	const copy = new Date(reference);
	copy.setDate(copy.getDate() + days);
	return todayISO(copy);
}

export function formatTanggal(
	value: string,
	options: Intl.DateTimeFormatOptions = {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	}
): string {
	const date = new Date(`${value}T00:00:00`);
	if (Number.isNaN(date.getTime())) return value;
	return date.toLocaleDateString('id-ID', options);
}

export function formatHari(value: string): string {
	return formatTanggal(value, { weekday: 'long' });
}

export function formatJam(value: string): string {
	return value.replace(':', '.');
}

export function formatRentang(item: Pick<Schedule, 'jamMulai' | 'jamSelesai'>): string {
	return `${formatJam(item.jamMulai)} – ${formatJam(item.jamSelesai)}`;
}

export function formatTanggalPendek(value: string): string {
	const date = new Date(`${value}T00:00:00`);
	if (Number.isNaN(date.getTime())) return value;
	return `${date.getDate()} ${BULAN_PENDEK[date.getMonth()]} ${date.getFullYear()}`;
}

export function statusJadwal(item: Schedule, reference: Date = new Date()): 'selesai' | 'berlangsung' | 'mendatang' {
	const now = reference.getTime();
	const start = getStartTimestamp(item);
	const end = getEndTimestamp(item);
	if (now > end) return 'selesai';
	if (now >= start) return 'berlangsung';
	return 'mendatang';
}

export function categoryKey(kategori: Kategori): string {
	return kategori.toLowerCase().replace(/\s+/g, '-');
}

export function emptyDraft(): ScheduleInput {
	return {
		nama: '',
		kegiatan: '',
		tanggal: todayISO(),
		jamMulai: '08:00',
		jamSelesai: '09:00',
		lokasi: '',
		kategori: 'Kuliah'
	};
}
