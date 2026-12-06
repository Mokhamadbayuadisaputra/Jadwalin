<script lang="ts">
	import { goto } from '$app/navigation';
	import { authClient } from '#lib/auth-client';
	import Icon from '#lib/components/Icon.svelte';

	let email = $state('');
	let password = $state('');
	let showPassword = $state(false);
	let loading = $state(false);
	let error = $state('');

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (loading) return;

		error = '';
		loading = true;

		const result = await authClient.signIn.email({
			email: email.trim(),
			password
		});

		loading = false;

		if (result.error) {
			error = result.error.message || 'Email atau password salah.';
			return;
		}

		await goto('/', { invalidateAll: true });
	}
</script>

<svelte:head>
	<title>Masuk — Jadwalin</title>
	<meta name="description" content="Masuk ke panel Jadwalin." />
</svelte:head>

<main class="login-page">
	<div class="login-card">
		<div class="login-brand">
			<span class="brand-mark"><Icon name="calendar" size={24} stroke={2.1} /></span>
			<div>
				<strong>Jadwalin</strong>
				<span>Panel admin</span>
			</div>
		</div>

		<div class="login-copy">
			<h1>Selamat datang kembali</h1>
			<p>Masuk dengan akun admin untuk mengelola jadwal dan pengingat.</p>
		</div>

		<form onsubmit={submit} novalidate>
			<label class="field">
				<span>Email</span>
				<input
					type="email"
					name="email"
					autocomplete="username"
					placeholder="admin@contoh.com"
					bind:value={email}
					required
					disabled={loading}
				/>
			</label>

			<label class="field">
				<span>Password</span>
				<div class="password-box">
					<input
						type={showPassword ? 'text' : 'password'}
						name="password"
						autocomplete="current-password"
						placeholder="Masukkan password"
						bind:value={password}
						required
						disabled={loading}
					/>
					<button
						type="button"
						class="toggle-password"
						onclick={() => (showPassword = !showPassword)}
						aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
					>
						{showPassword ? 'Sembunyikan' : 'Lihat'}
					</button>
				</div>
			</label>

			{#if error}
				<p class="login-error" role="alert"><Icon name="alert" size={15} /> {error}</p>
			{/if}

			<button class="btn btn-primary login-submit" type="submit" disabled={loading || !email || !password}>
				<Icon name="shield" size={17} />
				{loading ? 'Memeriksa…' : 'Masuk'}
			</button>
		</form>

		<p class="login-footer">Akses panel ini hanya untuk akun admin yang telah terdaftar.</p>
	</div>
</main>

<style>
	.login-page {
		min-height: 100vh;
		display: grid;
		place-items: center;
		padding: 28px 18px;
		background:
			radial-gradient(circle at 12% 18%, rgba(108, 108, 230, 0.14), transparent 38%),
			radial-gradient(circle at 88% 82%, rgba(59, 130, 246, 0.12), transparent 40%),
			var(--bg);
	}

	.login-card {
		width: min(100%, 420px);
		padding: 30px;
		border: 1px solid var(--border);
		border-radius: 22px;
		background: var(--surface);
		box-shadow: var(--shadow);
	}

	.login-brand { display: flex; align-items: center; gap: 11px; margin-bottom: 24px; }
	.brand-mark { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 13px; color: #fff; background: linear-gradient(140deg, #7171ee, #4545b5); box-shadow: 0 8px 18px rgba(91, 91, 214, 0.25); }
	.login-brand strong { display: block; font-size: 1rem; letter-spacing: -0.02em; }
	.login-brand span:not(.brand-mark) { display: block; margin-top: 2px; color: var(--muted); font-size: 0.72rem; }

	.login-copy { margin-bottom: 22px; }
	.login-copy h1 { margin: 0; font-size: 1.45rem; letter-spacing: -0.035em; }
	.login-copy p { margin: 8px 0 0; color: var(--muted); font-size: 0.82rem; line-height: 1.55; }

	form { display: flex; flex-direction: column; gap: 15px; }
	.field { display: flex; flex-direction: column; gap: 7px; }
	.field > span { color: var(--text); font-size: 0.76rem; font-weight: 700; }
	.field input { width: 100%; padding: 12px 13px; border: 1px solid var(--border-strong); border-radius: 11px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.86rem; outline: none; transition: border-color 0.18s ease, box-shadow 0.18s ease; }
	.field input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(91, 91, 214, 0.1); }
	.field input:disabled { opacity: 0.65; }
	.password-box { position: relative; }
	.password-box input { padding-right: 76px; }
	.toggle-password { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); padding: 6px 8px; border: 0; border-radius: 7px; background: transparent; color: var(--primary); font-size: 0.72rem; font-weight: 700; cursor: pointer; }
	.toggle-password:hover { background: var(--primary-soft); }

	.login-error { display: flex; align-items: center; gap: 7px; margin: 0; padding: 10px 12px; border: 1px solid #f7cdcd; border-radius: 10px; background: var(--danger-soft); color: var(--danger); font-size: 0.78rem; }
	.login-submit { width: 100%; justify-content: center; padding: 12px; }
	.login-submit:disabled { opacity: 0.65; cursor: not-allowed; }
	.login-footer { margin: 20px 0 0; text-align: center; color: var(--muted-2); font-size: 0.7rem; line-height: 1.5; }
</style>
