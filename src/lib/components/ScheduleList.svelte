<script lang="ts">
	import {
		categoryKey,
		formatHari,
		formatJam,
		formatTanggal,
		formatTanggalPendek,
		getStartTimestamp,
		statusJadwal
	} from '#lib/schedule';
	import type { Schedule } from '#lib/types';
	import Icon from './Icon.svelte';

	let {
		items,
		conflicts,
		todayKey,
		nowMs,
		onEdit,
		onDelete,
		onSeed
	}: {
		items: Schedule[];
		conflicts: Map<string, Schedule[]>;
		todayKey: string;
		nowMs: number;
		onEdit: (item: Schedule) => void;
		onDelete: (item: Schedule) => void;
		onSeed: () => void;
	} = $props();

	function statusLabel(item: Schedule): { text: string; tone: string } {
		const status = statusJadwal(item, new Date(nowMs));
		if (status === 'selesai') return { text: 'Selesai', tone: 'neutral' };
		if (status === 'berlangsung') return { text: 'Berlangsung', tone: 'success' };
		if (item.tanggal === todayKey) return { text: 'Hari ini', tone: 'primary' };
		return { text: 'Mendatang', tone: 'info' };
	}

	function countdown(item: Schedule): string {
		const diff = getStartTimestamp(item) - nowMs;
		if (diff <= 0) return '';
		const minutes = Math.round(diff / 60000);
		if (minutes < 60) return `${minutes} menit lagi`;
		const hours = Math.floor(minutes / 60);
		if (hours < 24) return `${hours} jam ${minutes % 60} menit lagi`;
		return `${Math.floor(hours / 24)} hari lagi`;
	}

	function conflictTitle(item: Schedule): string {
		return `Bertabrakan dengan: ${(conflicts.get(item.id) ?? []).map((other) => other.nama).join(', ')}`;
	}
</script>

{#if items.length === 0}
	<div class="empty">
		<div class="empty-illustration">
			<div class="empty-card">
				<span class="empty-line short"></span>
				<span class="empty-line"></span>
				<span class="empty-line medium"></span>
			</div>
			<span class="empty-badge"><Icon name="calendar" size={26} /></span>
		</div>
		<h3>Belum ada jadwal ditampilkan</h3>
		<p>Coba ubah filter atau tambahkan jadwal pertama kamu untuk mulai merencanakan.</p>
		<button class="btn btn-secondary" onclick={onSeed}>
			<Icon name="sparkles" size={16} /> Muat data contoh
		</button>
	</div>
{:else}
	<div class="list">
		{#each items as item (item.id)}
			{@const status = statusLabel(item)}
			{@const bentrok = conflicts.get(item.id) ?? []}
			<article class="card" data-category={categoryKey(item.kategori)}>
				<span class="card-strip"></span>

				<div class="card-main">
					<div class="card-top">
						<div class="title-group">
							<span class="category-icon"><Icon name={item.kategori === 'Tugas' ? 'clipboard' : item.kategori === 'Organisasi' ? 'users' : item.kategori === 'Ujian' ? 'book' : 'calendar'} size={16} /></span>
							<h3>{item.nama}</h3>
						</div>
						<div class="badges">
							<span class="badge badge-{status.tone}">{status.text}</span>
							{#if bentrok.length > 0}
								<span class="badge badge-danger" title={conflictTitle(item)}>
									<Icon name="alert" size={12} stroke={2.2} /> Bentrok
								</span>
							{/if}
						</div>
					</div>

					<p class="kegiatan">{item.kegiatan}</p>

					<div class="meta">
						<span class="meta-item"><Icon name="calendar" size={14} /> {item.tanggal === todayKey ? `Hari ini, ${formatTanggal(item.tanggal, { day: 'numeric', month: 'long' })}` : `${formatHari(item.tanggal)}, ${formatTanggalPendek(item.tanggal)}`}</span>
						<span class="meta-item"><Icon name="clock" size={14} /> {formatJam(item.jamMulai)} – {formatJam(item.jamSelesai)}</span>
						<span class="meta-item"><Icon name="pin" size={14} /> {item.lokasi}</span>
					</div>

					{#if countdown(item)}
						<div class="countdown"><span class="pulse"></span> Mulai {countdown(item)}</div>
					{/if}

					{#if bentrok.length > 0}
						<div class="conflict-note">
							<Icon name="alert" size={14} stroke={2.1} />
							<span>Bertabrakan dengan {bentrok.map((other) => other.nama).join(', ')}</span>
						</div>
					{/if}
				</div>

				<div class="card-actions">
					<button class="icon-btn" onclick={() => onEdit(item)} title="Edit jadwal" aria-label="Edit {item.nama}">
						<Icon name="edit" size={17} />
					</button>
					<button class="icon-btn danger" onclick={() => onDelete(item)} title="Hapus jadwal" aria-label="Hapus {item.nama}">
						<Icon name="trash" size={17} />
					</button>
				</div>
			</article>
		{/each}
	</div>
{/if}

<style>
	.list { display: flex; flex-direction: column; gap: 12px; }

	.card {
		position: relative;
		display: flex;
		gap: 12px;
		padding: 16px 16px 16px 0;
		border: 1px solid var(--border);
		border-radius: 16px;
		background: var(--surface);
		box-shadow: var(--shadow-sm);
		overflow: hidden;
		transition: border-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;
		animation: slide-up 0.25s ease both;
	}

	.card:hover {
		border-color: #cfd3e8;
		box-shadow: var(--shadow);
		transform: translateY(-1px);
	}

	.card-strip { width: 5px; flex-shrink: 0; background: var(--primary); }
	.card[data-category='kuliah'] .card-strip, .card[data-category='kuliah'] .category-icon { background-color: #eef0ff; color: #5b5bd6; }
	.card[data-category='kuliah'] .card-strip { background: #6366f1; }
	.card[data-category='tugas'] .card-strip { background: #f59e0b; }
	.card[data-category='tugas'] .category-icon { background-color: var(--accent-soft); color: #b47008; }
	.card[data-category='ujian'] .card-strip { background: #ec4899; }
	.card[data-category='ujian'] .category-icon { background-color: #fdf0f7; color: #db2777; }
	.card[data-category='organisasi'] .card-strip { background: #10b981; }
	.card[data-category='organisasi'] .category-icon { background-color: var(--success-soft); color: var(--success); }
	.card[data-category='lainnya'] .card-strip { background: #64748b; }
	.card[data-category='lainnya'] .category-icon { background-color: var(--surface-2); color: var(--muted); }

	.card-main { flex: 1; min-width: 0; }
	.card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
	.title-group { display: flex; align-items: center; gap: 9px; min-width: 0; }
	.category-icon { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 9px; flex-shrink: 0; background: var(--primary-soft); color: var(--primary); }
	h3 { margin: 0; font-size: 0.96rem; font-weight: 700; letter-spacing: -0.01em; overflow-wrap: anywhere; }
	.badges { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }

	.kegiatan { margin: 9px 0 12px; color: var(--muted); font-size: 0.82rem; line-height: 1.5; }

	.meta { display: flex; flex-wrap: wrap; gap: 8px 16px; }
	.meta-item { display: inline-flex; align-items: center; gap: 6px; color: #4b5370; font-size: 0.78rem; font-weight: 550; }
	.meta-item :global(svg) { color: var(--muted-2); flex-shrink: 0; }

	.countdown { display: inline-flex; align-items: center; gap: 7px; margin-top: 11px; color: var(--primary); font-size: 0.75rem; font-weight: 700; }
	.pulse { width: 7px; height: 7px; border-radius: 50%; background: var(--primary); animation: pulse-dot 2s infinite; }

	.conflict-note { display: flex; align-items: flex-start; gap: 7px; margin-top: 11px; padding: 8px 10px; border-radius: 9px; background: var(--danger-soft); color: var(--danger); font-size: 0.74rem; font-weight: 600; line-height: 1.4; }
	.conflict-note :global(svg) { flex-shrink: 0; margin-top: 1px; }

	.card-actions { display: flex; flex-direction: column; gap: 4px; align-items: center; justify-content: flex-start; }

	.empty { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 48px 24px; border: 1px dashed var(--border-strong); border-radius: var(--radius-lg); background: rgba(255, 255, 255, 0.6); }
	.empty-illustration { position: relative; width: 96px; height: 96px; margin-bottom: 18px; }
	.empty-card { position: absolute; inset: 10px 12px 12px 8px; display: flex; flex-direction: column; gap: 9px; padding: 20px 14px; border: 1px solid var(--border); border-radius: 14px; background: #fff; box-shadow: var(--shadow-sm); transform: rotate(-6deg); }
	.empty-line { height: 7px; border-radius: 4px; background: #e6e9f5; }
	.empty-line.short { width: 55%; background: #d9dcf5; }
	.empty-line.medium { width: 75%; }
	.empty-badge { position: absolute; right: 0; bottom: 2px; display: inline-flex; align-items: center; justify-content: center; width: 46px; height: 46px; border-radius: 14px; background: var(--primary); color: #fff; box-shadow: 0 10px 22px rgba(91, 91, 214, 0.3); }
	.empty h3 { margin: 0 0 7px; font-size: 1.02rem; }
	.empty p { max-width: 340px; margin: 0 0 18px; color: var(--muted); font-size: 0.84rem; line-height: 1.55; }

	@media (max-width: 560px) {
		.card { flex-wrap: wrap; }
		.card-actions { flex-direction: row; justify-content: flex-end; width: 100%; padding-left: 12px; }
		.badges { justify-content: flex-start; }
	}
</style>
