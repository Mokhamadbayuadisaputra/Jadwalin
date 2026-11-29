import { formatJam } from '#lib/schedule';
import type { Schedule } from '#lib/types';

let audioContext: AudioContext | null = null;

export function isNotificationSupported(): boolean {
	return typeof window !== 'undefined' && 'Notification' in window;
}

export function getPermission(): NotificationPermission | 'unsupported' {
	return isNotificationSupported() ? Notification.permission : 'unsupported';
}

export async function requestPermission(): Promise<NotificationPermission | 'unsupported'> {
	if (!isNotificationSupported()) return 'unsupported';
	try {
		return await Notification.requestPermission();
	} catch (error) {
		console.warn('Gagal meminta izin notifikasi.', error);
		return Notification.permission;
	}
}

/** Dipanggil dari klik pengguna agar AudioContext diizinkan berbunyi kemudian hari. */
export async function unlockAudio(): Promise<void> {
	if (typeof window === 'undefined') return;
	const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
	if (!Ctor) return;
	try {
		if (!audioContext) audioContext = new Ctor();
		if (audioContext.state === 'suspended') await audioContext.resume();
	} catch (error) {
		console.warn('Gagal menyiapkan audio peringatan.', error);
	}
}

function playTone(context: AudioContext, frequency: number, start: number, duration: number): void {
	const oscillator = context.createOscillator();
	const gain = context.createGain();
	oscillator.type = 'sine';
	oscillator.frequency.setValueAtTime(frequency, start);
	gain.gain.setValueAtTime(0.0001, start);
	gain.gain.exponentialRampToValueAtTime(0.2, start + 0.03);
	gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
	oscillator.connect(gain);
	gain.connect(context.destination);
	oscillator.start(start);
	oscillator.stop(start + duration + 0.02);
}

export function playAlertSound(): void {
	if (!audioContext) return;
	try {
		void audioContext.resume();
		const now = audioContext.currentTime + 0.02;
		playTone(audioContext, 880, now, 0.18);
		playTone(audioContext, 1174, now + 0.22, 0.18);
		playTone(audioContext, 880, now + 0.44, 0.3);
	} catch (error) {
		console.warn('Gagal memutar suara peringatan.', error);
	}
}

export function showScheduleNotification(schedule: Schedule, leadMinutes = 15): boolean {
	if (getPermission() !== 'granted') return false;

	try {
		const notification = new Notification(`Jadwal dimulai dalam ${leadMinutes} menit`, {
			body: `${schedule.nama}\n${schedule.kegiatan || 'Jadwal terjadwal'}\nMulai ${formatJam(schedule.jamMulai)} • ${schedule.lokasi}`,
			icon: '/icon.svg',
			badge: '/icon.svg',
			tag: `jadwalin-${schedule.id}-${schedule.tanggal}-${schedule.jamMulai}`,
			requireInteraction: true,
			silent: false
		});
		notification.onclick = () => {
			window.focus();
			notification.close();
		};
		return true;
	} catch (error) {
		console.warn('Gagal menampilkan notifikasi.', error);
		return false;
	}
}
