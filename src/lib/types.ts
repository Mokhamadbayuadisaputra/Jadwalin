export type Kategori = 'Kuliah' | 'Tugas' | 'Ujian' | 'Organisasi' | 'Lainnya';

export interface Schedule {
	id: string;
	nama: string;
	kegiatan: string;
	tanggal: string; // YYYY-MM-DD
	jamMulai: string; // HH:mm
	jamSelesai: string; // HH:mm
	lokasi: string;
	kategori: Kategori;
	createdAt: string;
}

export type ScheduleInput = Omit<Schedule, 'id' | 'createdAt'>;

export interface ConflictInfo {
	other: Schedule;
}

export type FilterJadwal = 'semua' | 'hari-ini' | 'mendatang' | 'bentrok';
