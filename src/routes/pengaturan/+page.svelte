<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { authClient } from '#lib/auth-client';
	import Icon from '#lib/components/Icon.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import type { PageProps } from './$types';

	type ToastData = { id: number; type: 'success' | 'info' | 'error'; message: string };

	let { data }: PageProps = $props();

	const session = authClient.useSession();
	const activeUser = $derived($session.data?.user ?? data.user);

	let name = $state('');
	let email = $state('');
	let profileBusy = $state(false);

	let currentPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let passwordBusy = $state(false);

	let toast = $state<ToastData | null>(null);

	// Jaga form tetap sinkron dengan data akun terbaru (termasuk setelah refresh).
	$effect(() => {
		if (profileBusy) return;
		name = activeUser.name;
		email = activeUser.email;
	});

	function notify(type: ToastData['type'], message: string): void {
		toast = { id: Date.now(), type, message };
	}

	function pesan(error: { message?: string } | null | undefined, fallback: string): string {
		return error?.message || fallback;
	}

	async function refreshSession() {
		const result = await authClient.getSession();
		await invalidateAll();
		return result.data;
	}

	async function simpanProfil(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		if (profileBusy) return;

		const nextName = name.trim();
		const nextEmail = email.trim().toLowerCase();

		if (!nextName) {
			notify('error', 'Nama tidak boleh kosong.');
			return;
		}
		if (!nextEmail || !nextEmail.includes('@')) {
			notify('error', 'Masukkan alamat email yang valid.');
			return;
		}

		profileBusy = true;
		try {
			const namaBerubah = nextName !== activeUser.name;
			const emailBerubah = nextEmail !== activeUser.email.toLowerCase();

			if (namaBerubah) {
				const result = await authClient.updateUser({ name: nextName });
				if (result.error) {
					throw new Error(pesan(result.error, 'Gagal memperbarui nama.'));
				}
			}

			if (emailBerubah) {
				const result = await authClient.changeEmail({ newEmail: nextEmail });
				if (result.error) {
					throw new Error(pesan(result.error, 'Gagal memperbarui email.'));
				}
			}

			if (!namaBerubah && !emailBerubah) {
				notify('info', 'Tidak ada perubahan yang disimpan.');
				return;
			}

			const terkini = await refreshSession();

			if (namaBerubah && terkini?.user?.name !== nextName) {
				throw new Error('Nama belum tersimpan. Coba lagi.');
			}
			if (emailBerubah && terkini?.user?.email?.toLowerCase() !== nextEmail) {
				throw new Error('Email baru tidak dapat dipakai (mungkin sudah terdaftar).');
			}

			const daftar: string[] = [];
			if (namaBerubah) daftar.push('Nama');
			if (emailBerubah) daftar.push('Email');
			notify('success', `${daftar.join(' dan ')} berhasil diperbarui.`);
		} catch (error) {
			await refreshSession().catch(() => undefined);
			notify('error', error instanceof Error ? error.message : 'Gagal menyimpan perubahan.');
		} finally {
			profileBusy = false;
		}
	}

	async function simpanPassword(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		if (passwordBusy) return;

		if (!currentPassword || !newPassword || !confirmPassword) {
			notify('error', 'Lengkapi semua kolom password.');
			return;
		}
		if (newPassword.length < 8) {
			notify('error', 'Password baru minimal 8 karakter.');
			return;
		}
		if (newPassword !== confirmPassword) {
			notify('error', 'Konfirmasi password baru tidak cocok.');
			return;
		}

		passwordBusy = true;
		try {
			const result = await authClient.changePassword({
				currentPassword,
				newPassword,
				revokeOtherSessions: true
			});

			if (result.error) {
				throw new Error(pesan(result.error, 'Gagal mengubah password.'));
			}

			currentPassword = '';
			newPassword = '';
			confirmPassword = '';
			await refreshSession();
			notify('success', 'Password berhasil diubah. Sesi login di perangkat lain telah dicabut.');
		} catch (error) {
			notify('error', error instanceof Error ? error.message : 'Gagal mengubah password.');
		} finally {
			passwordBusy = false;
		}
	}

	async function keluar(): Promise<void> {
		await authClient.signOut();
		await goto('/login', { invalidateAll: true });
	}
</script>

<svelte:head>
	<title>Pengaturan Akun — Jadwalin</title>
	<meta name="description" content="Ubah nama, email, dan password akun admin Jadwalin." />
</svelte:head>

<header class="topbar">
	<div class="topbar-inner">
		<div class="brand">
			<span class="brand-mark"><Icon name="calendar" size={21} stroke={2.1} /></span>
			<div>
				<strong>Jadwalin</strong>
				<span>Pengaturan akun</span>
			</div>
		</div>
		<div class="topbar-meta">
			<a class="btn btn-secondary" href="/"><Icon name="chevron-right" size={15} class="back-icon" /> Dashboard</a>
			<button class="btn btn-secondary" onclick={keluar}><Icon name="chevron-right" size={15} /> Keluar</button>
		</div>
	</div>
</header>

<main class="page">
	<div class="page-head">
		<div>
			<span class="eyebrow">Akun admin</span>
			<h1>Pengaturan Akun</h1>
			<p>Perbarui identitas dan kredensial login kamu. Perubahan langsung berlaku pada sesi ini.</p>
		</div>
		<div class="account-card">
			<span class="account-avatar"><Icon name="users" size={20} /></span>
			<div>
				<span class="account-label">Sedang login sebagai</span>
				<strong>{activeUser.name}</strong>
				<span class="account-email">{activeUser.email}</span>
			</div>
		</div>
	</div>

	<section class="panel form-panel">
		<div class="panel-header">
			<div>
				<h2 class="section-title">Ubah Nama &amp; Email</h2>
				<p class="muted small">Email baru langsung dipakai tanpa perlu verifikasi.</p>
			</div>
			<span class="panel-icon"><Icon name="users" size={18} /></span>
		</div>

		<form onsubmit={simpanProfil} novalidate>
			<div class="grid">
				<label class="field">
					<span>Nama</span>
					<input type="text" bind:value={name} autocomplete="name" disabled={profileBusy} />
				</label>
				<label class="field">
					<span>Email</span>
					<input type="email" bind:value={email} autocomplete="email" disabled={profileBusy} />
				</label>
			</div>
			<div class="actions">
				<button class="btn btn-primary" type="submit" disabled={profileBusy || !name.trim() || !email.trim()}>
					<Icon name="check" size={16} /> {profileBusy ? 'Menyimpan…' : 'Simpan Perubahan'}
				</button>
			</div>
		</form>
	</section>

	<section class="panel form-panel">
		<div class="panel-header">
			<div>
				<h2 class="section-title">Ubah Password</h2>
				<p class="muted small">Sesi di perangkat lain akan dicabut demi keamanan.</p>
			</div>
			<span class="panel-icon"><Icon name="shield" size={18} /></span>
		</div>

		<form onsubmit={simpanPassword} novalidate>
			<div class="grid">
				<label class="field">
					<span>Password lama</span>
					<input type="password" bind:value={currentPassword} autocomplete="current-password" disabled={passwordBusy} />
				</label>
				<label class="field">
					<span>Password baru</span>
					<input type="password" bind:value={newPassword} autocomplete="new-password" disabled={passwordBusy} />
				</label>
				<label class="field">
					<span>Konfirmasi password baru</span>
					<input type="password" bind:value={confirmPassword} autocomplete="new-password" disabled={passwordBusy} />
				</label>
			</div>
			<div class="actions">
				<button class="btn btn-primary" type="submit" disabled={passwordBusy}>
					<Icon name="shield" size={16} /> {passwordBusy ? 'Mengubah…' : 'Ubah Password'}
				</button>
				<span class="hint">Minimal 8 karakter.</span>
			</div>
		</form>
	</section>
</main>

<Toast {toast} onDismiss={() => (toast = null)} />

<style>
	.topbar { border-bottom: 1px solid var(--border); background: rgba(255, 255, 255, 0.82); backdrop-filter: blur(12px); position: sticky; top: 0; z-index: 50; }
	.topbar-inner { max-width: 1220px; margin: 0 auto; padding: 13px 24px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
	.brand { display: flex; align-items: center; gap: 11px; }
	.brand-mark { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 12px; color: #fff; background: linear-gradient(140deg, #7171ee, #4545b5); box-shadow: 0 8px 18px rgba(91, 91, 214, 0.25); }
	.brand strong { display: block; font-size: 0.98rem; letter-spacing: -0.02em; }
	.brand span:not(.brand-mark) { display: block; color: var(--muted); font-size: 0.7rem; margin-top: 1px; }
	.topbar-meta { display: flex; align-items: center; gap: 9px; }
	.topbar-meta .btn { padding: 7px 11px; font-size: 0.73rem; text-decoration: none; }
	:global(.back-icon) { transform: rotate(180deg); }

	.page { max-width: 920px; margin: 0 auto; padding: 34px 24px 56px; }
	.page-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 22px; margin-bottom: 24px; }
	.eyebrow { display: inline-block; margin-bottom: 8px; color: var(--primary); font-size: 0.74rem; font-weight: 750; letter-spacing: 0.04em; text-transform: uppercase; }
	h1 { margin: 0; font-size: clamp(1.5rem, 3vw, 2rem); letter-spacing: -0.035em; }
	.page-head p { margin: 9px 0 0; color: var(--muted); font-size: 0.86rem; line-height: 1.6; }

	.account-card { display: flex; align-items: center; gap: 12px; min-width: 260px; padding: 13px 16px; border: 1px solid var(--border); border-radius: 16px; background: var(--surface); box-shadow: var(--shadow-sm); }
	.account-avatar { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 12px; color: var(--primary); background: var(--primary-soft); flex-shrink: 0; }
	.account-label { display: block; color: var(--muted-2); font-size: 0.68rem; }
	.account-card strong { display: block; margin-top: 1px; font-size: 0.86rem; }
	.account-email { display: block; margin-top: 2px; color: var(--muted); font-size: 0.72rem; overflow-wrap: anywhere; }

	.form-panel { padding: 21px 23px 23px; margin-bottom: 18px; }
	.panel-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 18px; }
	.panel-header p { margin: 4px 0 0; }
	.panel-icon { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 11px; color: var(--primary); background: var(--primary-soft); flex-shrink: 0; }

	form { display: flex; flex-direction: column; gap: 16px; }
	.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
	.field { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
	.field > span { font-size: 0.76rem; font-weight: 700; }
	.field input { width: 100%; padding: 11px 13px; border: 1px solid var(--border-strong); border-radius: 11px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.85rem; outline: none; transition: border-color 0.18s ease, box-shadow 0.18s ease; }
	.field input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(91, 91, 214, 0.1); }
	.field input:disabled { opacity: 0.65; }
	.actions { display: flex; align-items: center; gap: 12px; }
	.actions .btn { padding: 10px 15px; }
	.actions .btn:disabled { opacity: 0.65; cursor: not-allowed; }
	.hint { color: var(--muted-2); font-size: 0.72rem; }

	@media (max-width: 720px) {
		.topbar-inner, .page { padding-left: 16px; padding-right: 16px; }
		.page-head { flex-direction: column; align-items: stretch; }
		.account-card { min-width: 0; }
		.grid { grid-template-columns: 1fr; }
	}
</style>
