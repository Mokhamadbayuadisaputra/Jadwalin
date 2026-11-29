<script lang="ts">
	import { categoryKey, formatJam, formatTanggal } from '#lib/schedule';
	import type { Schedule } from '#lib/types';
	import Icon from './Icon.svelte';

	let {
		schedule,
		onCancel,
		onConfirm
	}: {
		schedule: Schedule | null;
		onCancel: () => void;
		onConfirm: () => void;
	} = $props();
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape' && schedule) onCancel();
	}}
/>

{#if schedule}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<div class="overlay" role="presentation" onclick={onCancel}>
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<div class="dialog" role="alertdialog" tabindex="-1" aria-modal="true" aria-labelledby="confirm-title" onclick={(event) => event.stopPropagation()}>
			<div class="dialog-icon"><Icon name="trash" size={24} /></div>
			<h2 id="confirm-title">Hapus jadwal ini?</h2>
			<p>Jadwal yang dihapus tidak dapat dikembalikan.</p>

			<div class="preview" data-category={categoryKey(schedule.kategori)}>
				<div class="preview-bar"></div>
				<div>
					<strong>{schedule.nama}</strong>
					<span>{formatTanggal(schedule.tanggal, { weekday: 'long', day: 'numeric', month: 'short' })} • {formatJam(schedule.jamMulai)} – {formatJam(schedule.jamSelesai)}</span>
				</div>
			</div>

			<div class="dialog-actions">
				<button class="btn btn-secondary" onclick={onCancel}>Batal</button>
				<button class="btn btn-danger" onclick={onConfirm}>
					<Icon name="trash" size={16} /> Ya, hapus
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.overlay {
		position: fixed;
		inset: 0;
		z-index: 120;
		display: grid;
		place-items: center;
		padding: 20px;
		background: rgba(19, 24, 48, 0.5);
		backdrop-filter: blur(4px);
		animation: fade-in 0.18s ease both;
	}

	.dialog {
		width: min(100%, 410px);
		padding: 28px;
		border-radius: var(--radius-lg);
		background: var(--surface);
		box-shadow: var(--shadow-lg);
		animation: pop-in 0.22s ease both;
	}

	.dialog-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 48px;
		margin-bottom: 16px;
		border-radius: 14px;
		background: var(--danger-soft);
		color: var(--danger);
	}

	h2 { margin: 0 0 8px; font-size: 1.2rem; letter-spacing: -0.02em; }
	p { margin: 0 0 18px; color: var(--muted); font-size: 0.88rem; line-height: 1.5; }

	.preview {
		position: relative;
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 14px;
		margin-bottom: 22px;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface-2);
		overflow: hidden;
	}

	.preview-bar { width: 4px; align-self: stretch; border-radius: 4px; background: var(--primary); }
	.preview[data-category='kuliah'] .preview-bar { background: #6366f1; }
	.preview[data-category='tugas'] .preview-bar { background: #f59e0b; }
	.preview[data-category='ujian'] .preview-bar { background: #ec4899; }
	.preview[data-category='organisasi'] .preview-bar { background: #10b981; }
	.preview strong { display: block; font-size: 0.86rem; }
	.preview span { display: block; margin-top: 3px; color: var(--muted); font-size: 0.76rem; }

	.dialog-actions { display: flex; justify-content: flex-end; gap: 10px; }
</style>
