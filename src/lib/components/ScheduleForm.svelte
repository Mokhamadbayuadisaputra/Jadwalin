<script lang="ts">
	import {
		DAFTAR_KATEGORI,
		categoryKey,
		emptyDraft,
		formatHari,
		formatJam,
		formatTanggal,
		isValidTimeRange,
		detectConflicts
	} from '#lib/schedule';
	import type { Schedule, ScheduleInput } from '#lib/types';
	import Icon from './Icon.svelte';

	let {
		open,
		editing,
		schedules,
		onClose,
		onSave
	}: {
		open: boolean;
		editing: Schedule | null;
		schedules: Schedule[];
		onClose: () => void;
		onSave: (input: ScheduleInput) => void;
	} = $props();

	let draft = $state<ScheduleInput>(emptyDraft());
	let errors = $state<Record<string, string>>({});
	let acknowledged = $state(false);

	$effect(() => {
		if (!open) return;
		draft = editing
			? {
					nama: editing.nama,
					kegiatan: editing.kegiatan,
					tanggal: editing.tanggal,
					jamMulai: editing.jamMulai,
					jamSelesai: editing.jamSelesai,
					lokasi: editing.lokasi,
					kategori: editing.kategori
				}
			: emptyDraft();
		errors = {};
		acknowledged = false;
	});

	const konflik = $derived(
		open ? detectConflicts(draft, schedules, editing?.id).map((entry) => entry.other) : []
	);
	const waktuValid = $derived(isValidTimeRange(draft));

	$effect(() => {
		const signature = konflik.map((item) => `${item.id}@${item.jamMulai}`).join('|');
		if (signature) acknowledged = false;
	});

	function submit(): void {
		const nextErrors: Record<string, string> = {};

		if (!draft.nama.trim()) nextErrors.nama = 'Nama jadwal wajib diisi.';
		if (!draft.kegiatan.trim()) nextErrors.kegiatan = 'Detail kegiatan wajib diisi.';
		if (!draft.tanggal) nextErrors.tanggal = 'Tanggal wajib dipilih.';
		if (!waktuValid) nextErrors.jam = 'Jam selesai harus lebih akhir dari jam mulai.';
		if (!draft.lokasi.trim()) nextErrors.lokasi = 'Lokasi / ruangan wajib diisi.';

		errors = nextErrors;
		if (Object.keys(nextErrors).length > 0) return;

		if (konflik.length > 0 && !acknowledged) {
			errors.conflict = 'Centang konfirmasi untuk menyimpan jadwal yang tetap bertabrakan.';
			return;
		}

		onSave({
			...draft,
			nama: draft.nama.trim(),
			kegiatan: draft.kegiatan.trim(),
			lokasi: draft.lokasi.trim()
		});
	}
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape' && open) onClose();
	}}
/>

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<div class="overlay" role="presentation" onclick={onClose}>
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<div
			class="modal"
			role="dialog"
			tabindex="-1"
			aria-modal="true"
			aria-labelledby="form-title"
			onclick={(event) => event.stopPropagation()}
		>
			<header class="modal-header">
				<div class="header-icon">
					<Icon name={editing ? 'edit' : 'calendar'} size={21} />
				</div>
				<div class="header-copy">
					<h2 id="form-title">{editing ? 'Edit Jadwal' : 'Tambah Jadwal Baru'}</h2>
					<p>{editing ? 'Perubahan akan dicek bentrok kembali.' : 'Isi detail jadwal atau tugas kamu.'}</p>
				</div>
				<button class="icon-btn" onclick={onClose} aria-label="Tutup form">
					<Icon name="close" size={19} />
				</button>
			</header>

			<form onsubmit={(event) => { event.preventDefault(); submit(); }} novalidate>
				<div class="modal-body">
					<div class="field">
						<label class="label" for="nama">Nama Jadwal / Mata Kuliah <span class="required">*</span></label>
						<input
							id="nama"
							class="input"
							class:field-error={errors.nama}
							bind:value={draft.nama}
							placeholder="Contoh: Algoritma & Struktur Data"
							autocomplete="off"
						/>
						{#if errors.nama}<span class="error-text">{errors.nama}</span>{/if}
					</div>

					<div class="field">
						<label class="label" for="kegiatan">Kegiatan <span class="required">*</span></label>
						<textarea
							id="kegiatan"
							class="textarea"
							class:field-error={errors.kegiatan}
							bind:value={draft.kegiatan}
							placeholder="Contoh: Kuliah tatap muka / mengumpulkan tugas"
						></textarea>
						{#if errors.kegiatan}<span class="error-text">{errors.kegiatan}</span>{/if}
					</div>

					<div class="grid-2">
						<div class="field">
							<label class="label" for="kategori">Kategori</label>
							<select id="kategori" class="select" bind:value={draft.kategori}>
								{#each DAFTAR_KATEGORI as kategori}
									<option value={kategori}>{kategori}</option>
								{/each}
							</select>
						</div>

						<div class="field">
							<label class="label" for="tanggal">Hari / Tanggal <span class="required">*</span></label>
							<input
								id="tanggal"
								type="date"
								class="input"
								class:field-error={errors.tanggal}
								bind:value={draft.tanggal}
							/>
							{#if errors.tanggal}
								<span class="error-text">{errors.tanggal}</span>
							{:else if draft.tanggal}
								<span class="hint"><Icon name="calendar" size={12} /> {formatHari(draft.tanggal)}, {formatTanggal(draft.tanggal, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
							{/if}
						</div>
					</div>

					<div class="grid-2">
						<div class="field">
							<label class="label" for="jam-mulai">Jam Mulai <span class="required">*</span></label>
							<input
								id="jam-mulai"
								type="time"
								class="input"
								class:field-error={errors.jam}
								bind:value={draft.jamMulai}
							/>
						</div>
						<div class="field">
							<label class="label" for="jam-selesai">Jam Selesai <span class="required">*</span></label>
							<input
								id="jam-selesai"
								type="time"
								class="input"
								class:field-error={errors.jam}
								bind:value={draft.jamSelesai}
							/>
						</div>
					</div>
					{#if errors.jam}<span class="error-text">{errors.jam}</span>{/if}

					<div class="field">
						<label class="label" for="lokasi">Lokasi / Ruangan <span class="required">*</span></label>
						<input
							id="lokasi"
							class="input"
							class:field-error={errors.lokasi}
							bind:value={draft.lokasi}
							placeholder="Contoh: Gedung A, Ruang 301"
							autocomplete="off"
						/>
						{#if errors.lokasi}<span class="error-text">{errors.lokasi}</span>{/if}
					</div>

					{#if konflik.length > 0}
						<div class="conflict-box" role="alert">
							<div class="conflict-heading">
								<span class="conflict-icon"><Icon name="alert" size={18} stroke={2.1} /></span>
								<div>
									<strong>Jadwal bentrok terdeteksi</strong>
									<span>{konflik.length} jadwal lain memiliki waktu yang bertabrakan dengan jadwal ini.</span>
								</div>
							</div>

							<div class="conflict-list">
								{#each konflik as item (item.id)}
									<div class="conflict-item" data-category={categoryKey(item.kategori)}>
										<span class="conflict-strip"></span>
										<div class="conflict-detail">
											<strong>{item.nama}</strong>
											<span>
												{formatTanggal(item.tanggal, { weekday: 'long', day: 'numeric', month: 'short' })}
												• {formatJam(item.jamMulai)} – {formatJam(item.jamSelesai)}
											</span>
											<span class="conflict-location"><Icon name="pin" size={12} /> {item.lokasi}</span>
										</div>
										<span class="badge badge-danger">Bentrok</span>
									</div>
								{/each}
							</div>

							<label class="acknowledge">
								<input type="checkbox" bind:checked={acknowledged} />
								<span>Saya mengerti dan tetap ingin menyimpan jadwal ini</span>
							</label>
							{#if errors.conflict}<span class="error-text">{errors.conflict}</span>{/if}
						</div>
					{:else if waktuValid && draft.tanggal && draft.nama.trim()}
						<div class="ok-box">
							<Icon name="check" size={16} stroke={2.3} />
							<span>Tidak ada jadwal yang bertabrakan pada waktu ini.</span>
						</div>
					{/if}
				</div>

				<footer class="modal-footer">
					<button type="button" class="btn btn-secondary" onclick={onClose}>Batal</button>
					<button type="submit" class="btn" class:btn-warning={konflik.length > 0} class:btn-primary={konflik.length === 0}>
						<Icon name={editing ? 'check' : 'plus'} size={17} />
						{editing ? 'Simpan Perubahan' : konflik.length > 0 ? 'Simpan Meski Bentrok' : 'Tambah Jadwal'}
					</button>
				</footer>
			</form>
		</div>
	</div>
{/if}

<style>
	.overlay {
		position: fixed;
		inset: 0;
		z-index: 110;
		display: grid;
		place-items: center;
		padding: 20px;
		background: rgba(19, 24, 48, 0.55);
		backdrop-filter: blur(5px);
		animation: fade-in 0.18s ease both;
	}

	.modal {
		width: min(100%, 640px);
		max-height: min(92vh, 900px);
		display: flex;
		flex-direction: column;
		border-radius: var(--radius-lg);
		background: var(--surface);
		box-shadow: var(--shadow-lg);
		overflow: hidden;
		animation: pop-in 0.24s ease both;
	}

	.modal-header {
		display: flex;
		align-items: center;
		gap: 13px;
		padding: 20px 24px;
		border-bottom: 1px solid var(--border);
	}

	.header-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 42px;
		height: 42px;
		flex-shrink: 0;
		border-radius: 12px;
		background: var(--primary-soft);
		color: var(--primary);
	}

	.header-copy { flex: 1; }
	.header-copy h2 { margin: 0; font-size: 1.08rem; letter-spacing: -0.02em; }
	.header-copy p { margin: 3px 0 0; color: var(--muted); font-size: 0.78rem; }

	form { display: flex; flex-direction: column; min-height: 0; }

	.modal-body {
		display: flex;
		flex-direction: column;
		gap: 17px;
		padding: 22px 24px;
		overflow-y: auto;
	}

	.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

	.hint { display: inline-flex; align-items: center; gap: 4px; }

	.ok-box {
		display: flex;
		align-items: center;
		gap: 9px;
		padding: 11px 13px;
		border: 1px solid #cceee7;
		border-radius: 11px;
		background: var(--success-soft);
		color: var(--success);
		font-size: 0.8rem;
		font-weight: 600;
	}

	.conflict-box {
		padding: 14px;
		border: 1px solid #f4c7c9;
		border-radius: 13px;
		background: var(--danger-soft);
		animation: slide-up 0.22s ease both;
	}

	.conflict-heading { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 12px; }
	.conflict-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 30px;
		height: 30px;
		flex-shrink: 0;
		border-radius: 9px;
		background: #fff;
		color: var(--danger);
	}
	.conflict-heading strong { display: block; color: #b7353d; font-size: 0.86rem; }
	.conflict-heading span:not(.conflict-icon) { display: block; margin-top: 2px; color: #a85055; font-size: 0.76rem; line-height: 1.4; }

	.conflict-list { display: flex; flex-direction: column; gap: 8px; }

	.conflict-item {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px 11px;
		border: 1px solid #f3d2d4;
		border-radius: 10px;
		background: #fff;
	}

	.conflict-strip { width: 4px; align-self: stretch; min-height: 42px; border-radius: 4px; background: var(--primary); }
	.conflict-item[data-category='kuliah'] .conflict-strip { background: #6366f1; }
	.conflict-item[data-category='tugas'] .conflict-strip { background: #f59e0b; }
	.conflict-item[data-category='ujian'] .conflict-strip { background: #ec4899; }
	.conflict-item[data-category='organisasi'] .conflict-strip { background: #10b981; }

	.conflict-detail { flex: 1; min-width: 0; }
	.conflict-detail strong { display: block; font-size: 0.82rem; }
	.conflict-detail span { display: block; margin-top: 2px; color: var(--muted); font-size: 0.73rem; }
	.conflict-location { display: inline-flex !important; align-items: center; gap: 4px; }

	.acknowledge {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 12px;
		color: #a85055;
		font-size: 0.78rem;
		font-weight: 600;
		cursor: pointer;
	}
	.acknowledge input { accent-color: var(--danger); width: 15px; height: 15px; }
	.conflict-box .error-text { display: block; margin-top: 6px; }

	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
		padding: 16px 24px;
		border-top: 1px solid var(--border);
		background: var(--surface-2);
	}

	@media (max-width: 600px) {
		.overlay { padding: 10px; align-items: end; }
		.modal { max-height: 95vh; border-radius: 20px 20px 0 0; }
		.modal-header, .modal-body, .modal-footer { padding-left: 18px; padding-right: 18px; }
		.grid-2 { grid-template-columns: 1fr; gap: 15px; }
	}
</style>
