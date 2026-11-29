<script lang="ts">
	import { onMount } from 'svelte';
	import {
		getPermission,
		playAlertSound,
		requestPermission,
		showScheduleNotification,
		unlockAudio
	} from '#lib/notifications';
	import { createId, formatJam, formatTanggal, getStartTimestamp } from '#lib/schedule';
	import type { Schedule } from '#lib/types';
	import Icon from './Icon.svelte';

	let {
		schedules,
		nowMs,
		onToast
	}: {
		schedules: Schedule[];
		nowMs: number;
		onToast: (type: 'success' | 'info' | 'error', message: string) => void;
	} = $props();

	const NOTIFIED_KEY = 'jadwalin:notified:v1';
	const SOUND_KEY = 'jadwalin:sound:v1';

	let permission = $state<NotificationPermission | 'unsupported'>('default');
	let soundOn = $state(true);
	let lastCheck = $state<Date | null>(null);
	let notifiedKeys = new Set<string>();
	let checker: ReturnType<typeof setInterval>;

	const status = $derived(
		permission === 'granted'
			? { text: 'Aktif', tone: 'success' }
			: permission === 'denied'
				? { text: 'Diblokir', tone: 'danger' }
				: permission === 'unsupported'
					? { text: 'Tidak didukung', tone: 'neutral' }
					: { text: 'Belum aktif', tone: 'warning' }
	);

	const upcoming = $derived(
		schedules
			.filter((item) => getStartTimestamp(item) > nowMs)
			.slice(0, 3)
	);

	onMount(() => {
		permission = getPermission();
		try {
			soundOn = localStorage.getItem(SOUND_KEY) !== 'off';
			const raw = sessionStorage.getItem(NOTIFIED_KEY);
			if (raw) {
				const parsed: unknown = JSON.parse(raw);
				if (Array.isArray(parsed)) notifiedKeys = new Set(parsed.filter((key): key is string => typeof key === 'string'));
			}
		} catch {
			// Abaikan penyimpanan yang tidak tersedia.
		}

		checkNow();
		checker = setInterval(checkNow, 15_000);

		return () => clearInterval(checker);
	});

	function persistNotified(): void {
		try {
			sessionStorage.setItem(NOTIFIED_KEY, JSON.stringify([...notifiedKeys].slice(-120)));
		} catch {
			// Abaikan penyimpanan yang tidak tersedia.
		}
	}

	function checkNow(): void {
		lastCheck = new Date();
		const current = getPermission();
		permission = current;
		if (current !== 'granted') return;

		const now = Date.now();
		for (const key of notifiedKeys) {
			const timestamp = Number(key.split('|')[1]);
			if (Number.isFinite(timestamp) && timestamp < now - 60 * 60 * 1000) notifiedKeys.delete(key);
		}

		for (const item of schedules) {
			const diff = (getStartTimestamp(item) - now) / 60_000;
			const key = `${item.id}|${getStartTimestamp(item)}`;
			if (diff > 0 && diff <= 15.5 && !notifiedKeys.has(key)) {
				notifiedKeys.add(key);
				persistNotified();
				const shown = showScheduleNotification(item, 15);
				if (shown && soundOn) playAlertSound();
				if (shown) onToast('info', `Pengingat dikirim untuk ${item.nama}`);
			}
		}
	}

	async function activate(): Promise<void> {
		// Siapkan audio lebih dulu agar masih berada dalam gesture klik pengguna.
		await unlockAudio();
		const result = await requestPermission();
		permission = result;
		if (result === 'granted') {
			if (soundOn) playAlertSound();
			onToast('success', 'Notifikasi aktif. Kamu akan diingatkan 15 menit sebelum jadwal.');
			checkNow();
		} else if (result === 'denied') {
			onToast('error', 'Izin notifikasi ditolak. Aktifkan kembali lewat pengaturan browser.');
		}
	}

	function toggleSound(): void {
		soundOn = !soundOn;
		try {
			localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off');
		} catch {
			// Abaikan penyimpanan yang tidak tersedia.
		}
	}

	async function testNotification(): Promise<void> {
		if (permission !== 'granted') {
			onToast('error', 'Aktifkan notifikasi terlebih dahulu.');
			return;
		}
		await unlockAudio();
		const dummy: Schedule = {
			id: createId(),
			nama: 'Contoh Pengingat',
			kegiatan: 'Ini adalah notifikasi uji coba',
			tanggal: new Date().toISOString().slice(0, 10),
			jamMulai: '23:59',
			jamSelesai: '23:59',
			lokasi: 'Kampus',
			kategori: 'Lainnya',
			createdAt: new Date().toISOString()
		};
		const shown = showScheduleNotification(dummy, 15);
		if (shown && soundOn) playAlertSound();
		onToast(shown ? 'success' : 'error', shown ? 'Notifikasi uji coba dikirim.' : 'Notifikasi gagal ditampilkan.');
	}

	function sisaWaktu(timestamp: number): string {
		const menit = Math.max(0, Math.round((timestamp - nowMs) / 60_000));
		if (menit < 60) return `${menit} mnt`;
		const jam = Math.floor(menit / 60);
		if (jam < 24) return `${jam} jam`;
		return `${Math.floor(jam / 24)} hari`;
	}
</script>

<section class="panel notification-panel">
	<div class="panel-head">
		<div class="panel-icon"><Icon name="bell" size={19} /></div>
		<div>
			<h2 class="section-title">Pengingat Notifikasi</h2>
			<p class="muted small">Ingat 15 menit sebelum jadwal dimulai</p>
		</div>
	</div>

	<div class="status-row">
		<span class="badge badge-{status.tone}"><span class="status-dot"></span> {status.text}</span>
		<span class="muted small">Cek terakhir: {lastCheck ? lastCheck.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '—'}</span>
	</div>

	{#if permission === 'granted'}
		<div class="granted-box">
			<Icon name="check" size={17} stroke={2.2} />
			<span>Browser izin diberikan. Pengingat aktif selama halaman terbuka.</span>
		</div>
	{:else if permission === 'denied'}
		<p class="help denied">
			Akses notifikasi diblokir. Buka ikon gembok di address bar browser, lalu izinkan notifikasi untuk situs ini.
		</p>
	{:else if permission === 'unsupported'}
		<p class="help">Browser ini tidak mendukung notifikasi. Gunakan Chrome, Edge, atau Firefox versi terbaru.</p>
	{:else}
		<p class="help">Aktifkan izin agar pengingat muncul otomatis, lengkap dengan suara peringatan.</p>
	{/if}

	<button
		class="btn btn-block"
		class:btn-primary={permission !== 'granted'}
		class:btn-secondary={permission === 'granted'}
		disabled={permission === 'granted' || permission === 'unsupported'}
		onclick={activate}
	>
		{#if permission === 'granted'}
			<Icon name="check" size={17} /> Notifikasi Aktif
		{:else}
			<Icon name="bell" size={17} /> {permission === 'denied' ? 'Coba Aktifkan Lagi' : 'Aktifkan Notifikasi'}
		{/if}
	</button>

	<div class="sound-row">
		<div class="sound-label">
			<Icon name={soundOn ? 'volume' : 'volume-off'} size={17} />
			<div>
				<strong>Suara peringatan</strong>
				<span>Bunyi saat notifikasi muncul</span>
			</div>
		</div>
		<label class="switch">
			<span class="sr-only">Aktifkan suara peringatan</span>
			<input type="checkbox" checked={soundOn} onchange={toggleSound} />
			<span class="switch-track"></span>
		</label>
	</div>

	<button class="btn btn-ghost btn-block test-btn" disabled={permission !== 'granted'} onclick={testNotification}>
		<Icon name="refresh" size={15} /> Kirim notifikasi uji coba
	</button>

	{#if upcoming.length > 0}
		<div class="next-up">
			<div class="next-up-title"><Icon name="clock" size={14} /> Jadwal terdekat</div>
			{#each upcoming as item (item.id)}
				<div class="next-up-item">
					<span class="next-time">{formatJam(item.jamMulai)}</span>
					<div class="next-copy">
						<strong>{item.nama}</strong>
						<span>{formatTanggal(item.tanggal, { weekday: 'short', day: 'numeric', month: 'short' })} • {item.lokasi}</span>
					</div>
					<span class="next-remaining">{sisaWaktu(getStartTimestamp(item))}</span>
				</div>
			{/each}
		</div>
	{/if}
</section>

<style>
	.notification-panel { padding: 20px; display: flex; flex-direction: column; gap: 14px; }
	.panel-head { display: flex; align-items: center; gap: 11px; }
	.panel-head p { margin: 3px 0 0; }
	.panel-icon { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 11px; background: var(--accent-soft); color: #c77d0a; flex-shrink: 0; }

	.status-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
	.status-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
	.status-row .badge-success .status-dot { animation: pulse-dot 2s infinite; }

	.help { margin: 0; color: var(--muted); font-size: 0.79rem; line-height: 1.55; }
	.help.denied { color: #a85055; }

	.granted-box { display: flex; align-items: flex-start; gap: 8px; padding: 10px 12px; border-radius: 10px; background: var(--success-soft); color: var(--success); font-size: 0.77rem; font-weight: 600; line-height: 1.45; }
	.granted-box :global(svg) { flex-shrink: 0; margin-top: 1px; }

	.sound-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
	.sound-label { display: flex; align-items: center; gap: 10px; color: var(--primary); }
	.sound-label strong { display: block; color: var(--text); font-size: 0.8rem; }
	.sound-label span { display: block; margin-top: 2px; color: var(--muted); font-size: 0.72rem; }

	.test-btn { font-size: 0.76rem; padding: 8px; }

	.next-up { display: flex; flex-direction: column; gap: 10px; padding-top: 2px; }
	.next-up-title { display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: 0.74rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
	.next-up-item { display: flex; align-items: center; gap: 9px; }
	.next-time { display: inline-flex; align-items: center; justify-content: center; min-width: 46px; height: 34px; padding: 0 6px; border-radius: 9px; background: var(--primary-soft); color: var(--primary-dark); font-size: 0.76rem; font-weight: 750; }
	.next-copy { flex: 1; min-width: 0; }
	.next-copy strong { display: block; font-size: 0.78rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.next-copy span { display: block; margin-top: 2px; color: var(--muted); font-size: 0.7rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.next-remaining { color: var(--muted-2); font-size: 0.7rem; font-weight: 650; white-space: nowrap; }
</style>
