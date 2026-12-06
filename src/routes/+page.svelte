<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import type { PageProps } from './$types';
	import { authClient } from '#lib/auth-client';
	import ChatWidget from '#lib/components/ChatWidget.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import NotificationPanel from '#lib/components/NotificationPanel.svelte';
	import ScheduleForm from '#lib/components/ScheduleForm.svelte';
	import ScheduleList from '#lib/components/ScheduleList.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import {
		buildConflictMap,
		categoryKey,
		formatHari,
		formatJam,
		formatTanggal,
		getStartTimestamp,
		todayISO
	} from '#lib/schedule';
	import { scheduleStore } from '#lib/stores/schedules.svelte';
	import type { FilterJadwal, Schedule, ScheduleInput } from '#lib/types';

	type ToastData = { id: number; type: 'success' | 'info' | 'error'; message: string };

	let { data }: PageProps = $props();

	// Sesi klien dipakai supaya nama/email di header langsung ikut berubah
	// setelah Pengaturan Akun menyimpan perubahan.
	const session = authClient.useSession();
	const activeUser = $derived($session.data?.user ?? data.user);

	let now = $state(new Date());
	let search = $state('');
	let filter = $state<FilterJadwal>('semua');
	let formOpen = $state(false);
	let editing = $state<Schedule | null>(null);
	let deleteTarget = $state<Schedule | null>(null);
	let toast = $state<ToastData | null>(null);

	onMount(() => {
		scheduleStore.init();
		const timer = setInterval(() => (now = new Date()), 30_000);
		return () => clearInterval(timer);
	});

	const items = $derived(scheduleStore.items);
	const todayKey = $derived(todayISO(now));
	const conflicts = $derived(buildConflictMap(items));
	const sorted = $derived([...items].sort((a, b) => getStartTimestamp(a) - getStartTimestamp(b)));

	const stats = $derived({
		total: items.length,
		hariIni: items.filter((item) => item.tanggal === todayKey).length,
		mendatang: items.filter((item) => getStartTimestamp(item) >= now.getTime()).length,
		bentrok: conflicts.size
	});

	const filters = $derived<{ key: FilterJadwal; label: string; count: number }[]>([
		{ key: 'semua', label: 'Semua', count: stats.total },
		{ key: 'hari-ini', label: 'Hari ini', count: stats.hariIni },
		{ key: 'mendatang', label: 'Mendatang', count: stats.mendatang },
		{ key: 'bentrok', label: 'Bentrok', count: stats.bentrok }
	]);

	const filtered = $derived(
		sorted.filter((item) => {
			if (filter === 'hari-ini' && item.tanggal !== todayKey) return false;
			if (filter === 'mendatang' && getStartTimestamp(item) < now.getTime()) return false;
			if (filter === 'bentrok' && !conflicts.has(item.id)) return false;
			const query = search.trim().toLowerCase();
			if (!query) return true;
			return [item.nama, item.kegiatan, item.lokasi, item.tanggal, item.kategori]
				.join(' ')
				.toLowerCase()
				.includes(query);
		})
	);

	const todayItems = $derived(sorted.filter((item) => item.tanggal === todayKey));

	const greeting = $derived(
		now.getHours() < 11
			? 'Selamat pagi'
			: now.getHours() < 15
				? 'Selamat siang'
				: now.getHours() < 18
					? 'Selamat sore'
					: 'Selamat malam'
	);

	function notify(type: ToastData['type'], message: string): void {
		toast = { id: Date.now(), type, message };
	}

	async function logout(): Promise<void> {
		await authClient.signOut();
		await goto('/login', { invalidateAll: true });
	}

	function openAdd(): void {
		editing = null;
		formOpen = true;
	}

	function openEdit(item: Schedule): void {
		editing = item;
		formOpen = true;
	}

	function closeForm(): void {
		formOpen = false;
		editing = null;
	}

	function save(input: ScheduleInput): void {
		const isEditing = Boolean(editing);
		if (editing) scheduleStore.update(editing.id, input);
		else scheduleStore.add(input);
		notify('success', isEditing ? 'Jadwal berhasil diperbarui.' : 'Jadwal berhasil ditambahkan.');
		closeForm();
	}

	function confirmDelete(): void {
		if (!deleteTarget) return;
		scheduleStore.remove(deleteTarget.id);
		notify('info', `Jadwal “${deleteTarget.nama}” dihapus.`);
		deleteTarget = null;
	}

	function seedExamples(): void {
		scheduleStore.seedExamples();
		notify('success', '3 jadwal contoh berhasil ditambahkan.');
	}
</script>

<svelte:head>
	<title>Jadwalin — Pengingat Jadwal Mahasiswa</title>
	<meta
		name="description"
		content="Kelola jadwal kuliah dan tugas, deteksi bentrok otomatis, dan dapatkan pengingat browser 15 menit sebelum jadwal."
	/>
</svelte:head>

<header class="topbar">
	<div class="topbar-inner">
		<div class="brand">
			<span class="brand-mark"><Icon name="calendar" size={21} stroke={2.1} /></span>
			<div>
				<strong>Jadwalin</strong>
				<span>Asisten jadwal mahasiswa</span>
			</div>
		</div>
		<div class="topbar-meta">
			<span class="date-pill"><Icon name="calendar" size={15} /> {formatTanggal(todayKey)}</span>
			<span class="saved-pill"><Icon name="shield" size={14} /> Tersimpan di browser</span>
			<a class="user-pill" href="/pengaturan" title="Buka Pengaturan Akun">{activeUser.email}</a>
			<a class="btn btn-secondary settings-btn" href="/pengaturan" title="Buka Pengaturan Akun">
				<Icon name="users" size={15} /> Pengaturan
			</a>
			<button class="btn btn-secondary logout-btn" onclick={logout} title="Keluar">
				<Icon name="chevron-right" size={15} /> Keluar
			</button>
		</div>
	</div>
</header>

<main class="page">
	<section class="hero">
		<div class="hero-copy">
			<span class="eyebrow">{greeting} Bayu</span>
			<h1>Semua jadwal kuliah &amp; tugas, <em>tertata dalam satu tempat.</em></h1>
			<p>
				Tambah jadwal, cek bentrok secara otomatis, dan biarkan browser mengingatkanmu 15 menit
				sebelum kegiatan dimulai.
			</p>
			<div class="hero-actions">
				<button class="btn btn-primary" onclick={openAdd}>
					<Icon name="plus" size={18} stroke={2.2} /> Tambah Jadwal
				</button>
				<a href="#daftar-jadwal" class="btn btn-secondary">Lihat Jadwal <Icon name="chevron-right" size={16} /></a>
			</div>
		</div>
		<div class="hero-graphic" aria-hidden="true">
			<div class="graphic-card graphic-back">
				<span class="graphic-line wide"></span>
				<span class="graphic-line"></span>
			</div>
			<div class="graphic-card graphic-front">
				<div class="graphic-head"><span></span><span></span></div>
				<div class="graphic-row"><i></i><span></span><b>08.00</b></div>
				<div class="graphic-row"><i></i><span></span><b>13.00</b></div>
				<div class="graphic-row warning"><i></i><span></span><b>09.30</b></div>
			</div>
			<div class="graphic-bell"><Icon name="bell" size={24} /></div>
		</div>
	</section>

	<section class="stats" aria-label="Ringkasan jadwal">
		<div class="stat-card">
			<span class="stat-icon stat-primary"><Icon name="calendar" size={19} /></span>
			<div><span class="stat-label">Total jadwal</span><strong>{stats.total}</strong></div>
		</div>
		<div class="stat-card">
			<span class="stat-icon stat-info"><Icon name="clock" size={19} /></span>
			<div><span class="stat-label">Hari ini</span><strong>{stats.hariIni}</strong></div>
		</div>
		<div class="stat-card">
			<span class="stat-icon stat-success"><Icon name="arrow-up-right" size={19} /></span>
			<div><span class="stat-label">Akan datang</span><strong>{stats.mendatang}</strong></div>
		</div>
		<div class="stat-card">
			<span class="stat-icon stat-danger"><Icon name="alert" size={19} /></span>
			<div><span class="stat-label">Jadwal bentrok</span><strong>{stats.bentrok}</strong></div>
		</div>
	</section>

	<div class="layout">
		<section class="panel schedule-panel" id="daftar-jadwal">
			<div class="panel-header">
				<div>
					<h2 class="section-title">Daftar Jadwal</h2>
					<p class="muted small">Kelola, edit, atau hapus jadwal kamu di sini.</p>
				</div>
				<button class="btn btn-secondary add-small" onclick={openAdd}>
					<Icon name="plus" size={16} /> Tambah
				</button>
			</div>

			<div class="toolbar">
				<label class="search-box">
					<Icon name="search" size={17} />
					<span class="sr-only">Cari jadwal</span>
					<input bind:value={search} placeholder="Cari nama, kegiatan, atau lokasi…" />
				</label>
				<div class="filters">
					{#each filters as option (option.key)}
						<button
							class="chip"
							class:active={filter === option.key}
							onclick={() => (filter = option.key)}
						>
							{option.label} <span class="filter-count">{option.count}</span>
						</button>
					{/each}
				</div>
			</div>

			<ScheduleList
				items={filtered}
				{conflicts}
				{todayKey}
				nowMs={now.getTime()}
				onEdit={openEdit}
				onDelete={(item) => (deleteTarget = item)}
				onSeed={seedExamples}
			/>
		</section>

		<aside class="sidebar">
			<NotificationPanel schedules={items} nowMs={now.getTime()} onToast={notify} />

			<section class="panel today-panel">
				<div class="today-head">
					<h2 class="section-title">Agenda Hari Ini</h2>
					<span class="badge badge-primary">{formatHari(todayKey)}</span>
				</div>

				{#if todayItems.length === 0}
					<p class="today-empty">Belum ada agenda hari ini. Nikmati waktu luangmu! 🌿</p>
				{:else}
					<div class="timeline">
						{#each todayItems as item (item.id)}
							<div class="timeline-item" data-category={categoryKey(item.kategori)}>
								<div class="timeline-time">{formatJam(item.jamMulai)}</div>
								<div class="timeline-track"><span></span></div>
								<div class="timeline-content">
									<strong>{item.nama}</strong>
									<span>{item.lokasi} • {formatJam(item.jamMulai)}–{formatJam(item.jamSelesai)}</span>
									{#if conflicts.has(item.id)}
										<span class="timeline-conflict"><Icon name="alert" size={11} /> Bentrok</span>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</section>

			<div class="tip-card">
				<Icon name="sparkles" size={17} />
				<p><strong>Tips:</strong> gunakan tombol chat di pojok kanan bawah untuk bertanya soal jadwalmu kepada asisten AI.</p>
			</div>
		</aside>
	</div>

	<footer class="page-footer">
		Jadwalin • Data jadwal hanya disimpan di perangkatmu melalui localStorage.
	</footer>
</main>

<ScheduleForm open={formOpen} {editing} schedules={items} onClose={closeForm} onSave={save} />
<ConfirmDialog schedule={deleteTarget} onCancel={() => (deleteTarget = null)} onConfirm={confirmDelete} />
<Toast {toast} onDismiss={() => (toast = null)} />
<ChatWidget />

<style>
	.topbar { border-bottom: 1px solid var(--border); background: rgba(255, 255, 255, 0.82); backdrop-filter: blur(12px); position: sticky; top: 0; z-index: 50; }
	.topbar-inner { max-width: 1220px; margin: 0 auto; padding: 13px 24px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
	.brand { display: flex; align-items: center; gap: 11px; }
	.brand-mark { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 12px; color: #fff; background: linear-gradient(140deg, #7171ee, #4545b5); box-shadow: 0 8px 18px rgba(91, 91, 214, 0.25); }
	.brand strong { display: block; font-size: 0.98rem; letter-spacing: -0.02em; }
	.brand span:not(.brand-mark) { display: block; color: var(--muted); font-size: 0.7rem; margin-top: 1px; }
	.topbar-meta { display: flex; align-items: center; gap: 10px; }
	.date-pill, .saved-pill { display: inline-flex; align-items: center; gap: 6px; padding: 7px 11px; border: 1px solid var(--border); border-radius: 999px; background: var(--surface); color: var(--muted); font-size: 0.73rem; font-weight: 600; }
	.saved-pill { color: var(--success); background: var(--success-soft); border-color: #d3efe9; }
	.user-pill { max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 7px 11px; border: 1px solid var(--border); border-radius: 999px; background: var(--surface-2); color: var(--muted); font-size: 0.72rem; font-weight: 600; text-decoration: none; transition: border-color 0.18s ease, color 0.18s ease; }
	.user-pill:hover { border-color: var(--primary); color: var(--primary); }
	.settings-btn { padding: 7px 11px; font-size: 0.73rem; }
	.logout-btn { padding: 7px 11px; font-size: 0.73rem; }
	.logout-btn :global(svg) { transform: rotate(180deg); }

	.page { max-width: 1220px; margin: 0 auto; padding: 34px 24px 48px; }

	.hero { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 30px; padding: 30px 34px; border: 1px solid #e1e2f6; border-radius: 26px; background: linear-gradient(120deg, #f7f7ff 0%, #fbfaff 55%, #f2f6ff 100%); overflow: hidden; box-shadow: var(--shadow-sm); }
	.hero::after { content: ''; position: absolute; width: 320px; height: 320px; right: -60px; top: -160px; border-radius: 50%; background: radial-gradient(circle, rgba(108, 108, 230, 0.16), transparent 70%); pointer-events: none; }
	.hero-copy { position: relative; z-index: 1; max-width: 620px; }
	.eyebrow { display: inline-block; margin-bottom: 10px; color: var(--primary); font-size: 0.76rem; font-weight: 750; letter-spacing: 0.04em; text-transform: uppercase; }
	h1 { margin: 0; font-size: clamp(1.55rem, 3vw, 2.25rem); line-height: 1.24; letter-spacing: -0.035em; font-weight: 800; }
	h1 em { font-style: normal; color: var(--primary); }
	.hero-copy > p { margin: 13px 0 20px; max-width: 540px; color: var(--muted); font-size: 0.89rem; line-height: 1.65; }
	.hero-actions { display: flex; flex-wrap: wrap; gap: 10px; }

	.hero-graphic { position: relative; width: 230px; height: 180px; flex-shrink: 0; }
	.graphic-card { position: absolute; border: 1px solid var(--border); border-radius: 16px; background: #fff; box-shadow: var(--shadow); }
	.graphic-back { width: 170px; height: 108px; right: 0; top: 8px; padding: 18px; transform: rotate(7deg); opacity: 0.75; }
	.graphic-front { width: 190px; left: 4px; top: 34px; padding: 15px; transform: rotate(-4deg); }
	.graphic-line { display: block; height: 8px; width: 65%; margin-bottom: 10px; border-radius: 4px; background: #e7e9f8; }
	.graphic-line.wide { width: 85%; background: #d9dbf6; }
	.graphic-head { display: flex; gap: 5px; margin-bottom: 13px; }
	.graphic-head span { width: 8px; height: 8px; border-radius: 50%; background: #e1e4f2; }
	.graphic-row { display: flex; align-items: center; gap: 9px; margin-bottom: 9px; }
	.graphic-row i { width: 8px; height: 8px; border-radius: 3px; background: #6366f1; }
	.graphic-row span { flex: 1; height: 7px; border-radius: 4px; background: #e9ebf5; }
	.graphic-row b { color: var(--muted); font-size: 0.63rem; }
	.graphic-row.warning i { background: var(--danger); }
	.graphic-row.warning b { color: var(--danger); }
	.graphic-bell { position: absolute; right: 14px; bottom: 10px; display: inline-flex; align-items: center; justify-content: center; width: 52px; height: 52px; border-radius: 16px; color: #fff; background: linear-gradient(140deg, #f7b955, #f08c1b); box-shadow: 0 12px 24px rgba(240, 140, 27, 0.32); }

	.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 13px; margin: 22px 0; }
	.stat-card { display: flex; align-items: center; gap: 12px; padding: 16px; border: 1px solid var(--border); border-radius: 16px; background: var(--surface); box-shadow: var(--shadow-sm); }
	.stat-icon { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 12px; flex-shrink: 0; }
	.stat-primary { background: var(--primary-soft); color: var(--primary); }
	.stat-info { background: var(--info-soft); color: var(--info); }
	.stat-success { background: var(--success-soft); color: var(--success); }
	.stat-danger { background: var(--danger-soft); color: var(--danger); }
	.stat-label { display: block; color: var(--muted); font-size: 0.73rem; font-weight: 600; }
	.stat-card strong { display: block; margin-top: 2px; font-size: 1.32rem; line-height: 1; letter-spacing: -0.03em; }

	.layout { display: grid; grid-template-columns: minmax(0, 1.75fr) minmax(280px, 1fr); gap: 20px; align-items: start; }
	.schedule-panel { padding: 20px; min-height: 420px; }
	.panel-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
	.panel-header p { margin: 4px 0 0; }
	.add-small { padding: 8px 12px; font-size: 0.78rem; }

	.toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin: 18px 0; }
	.search-box { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 220px; padding: 0 12px; border: 1px solid var(--border-strong); border-radius: 11px; background: var(--surface); color: var(--muted-2); transition: border-color 0.18s ease, box-shadow 0.18s ease; }
	.search-box:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(91, 91, 214, 0.1); }
	.search-box input { flex: 1; min-width: 0; border: none; outline: none; padding: 10px 0; font-size: 0.83rem; color: var(--text); background: transparent; }
	.search-box input::placeholder { color: var(--muted-2); }
	.filters { display: flex; flex-wrap: wrap; gap: 7px; }
	.filters .chip { padding: 7px 11px; font-size: 0.74rem; }
	.filter-count { display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; padding: 0 4px; border-radius: 999px; background: var(--surface-2); color: var(--muted); font-size: 0.65rem; }
	.filters .chip.active .filter-count { background: rgba(255, 255, 255, 0.22); color: #fff; }

	.sidebar { display: flex; flex-direction: column; gap: 16px; }
	.today-panel { padding: 19px 20px; }
	.today-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 15px; }
	.today-empty { margin: 0; padding: 16px; border-radius: 12px; background: var(--surface-2); color: var(--muted); font-size: 0.8rem; line-height: 1.5; }
	.timeline { display: flex; flex-direction: column; }
	.timeline-item { display: flex; gap: 10px; min-height: 66px; }
	.timeline-time { width: 42px; flex-shrink: 0; padding-top: 2px; color: var(--primary); font-size: 0.76rem; font-weight: 750; }
	.timeline-track { position: relative; width: 2px; flex-shrink: 0; background: var(--border); }
	.timeline-track::after { content: ''; position: absolute; inset: 0 auto 0 -3px; width: 8px; height: 8px; top: 4px; border-radius: 50%; background: var(--primary); box-shadow: 0 0 0 3px var(--surface); }
	.timeline-item[data-category='tugas'] .timeline-track::after { background: #f59e0b; }
	.timeline-item[data-category='ujian'] .timeline-track::after { background: #ec4899; }
	.timeline-item[data-category='organisasi'] .timeline-track::after { background: #10b981; }
	.timeline-content { padding: 0 0 15px 4px; min-width: 0; }
	.timeline-content strong { display: block; font-size: 0.79rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.timeline-content > span { display: block; margin-top: 3px; color: var(--muted); font-size: 0.71rem; line-height: 1.4; }
	.timeline-conflict { display: inline-flex !important; align-items: center; gap: 4px; margin-top: 5px !important; color: var(--danger) !important; font-weight: 700; }

	.tip-card { display: flex; align-items: flex-start; gap: 10px; padding: 14px 16px; border: 1px solid #e0dcf8; border-radius: 15px; background: linear-gradient(120deg, #f5f3ff, #faf9ff); color: var(--primary); }
	.tip-card :global(svg) { flex-shrink: 0; margin-top: 2px; }
	.tip-card p { margin: 0; color: #57507e; font-size: 0.76rem; line-height: 1.55; }

	.page-footer { margin-top: 28px; text-align: center; color: var(--muted-2); font-size: 0.72rem; }

	@media (max-width: 980px) {
		.layout { grid-template-columns: 1fr; }
		.sidebar { display: grid; grid-template-columns: 1fr 1fr; align-items: start; }
		.tip-card { grid-column: 1 / -1; }
		.hero-graphic { width: 180px; transform: scale(0.85); transform-origin: right center; }
	}

	@media (max-width: 720px) {
		.topbar-inner, .page { padding-left: 16px; padding-right: 16px; }
		.saved-pill { display: none; }
		.settings-btn { display: none; }
		.hero { padding: 24px; }
		.hero-graphic { display: none; }
		.stats { grid-template-columns: 1fr 1fr; }
		.sidebar { grid-template-columns: 1fr; }
		.tip-card { grid-column: auto; }
		.date-pill { font-size: 0.68rem; }
	}

	@media (max-width: 420px) {
		.brand span:not(.brand-mark) { display: none; }
		.hero-actions .btn { flex: 1; }
		.stat-card { padding: 12px; gap: 9px; }
	}
</style>
