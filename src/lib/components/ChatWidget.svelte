<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { detectConflicts, formatJam, formatTanggal, getStartTimestamp } from '#lib/schedule';
	import { scheduleStore } from '#lib/stores/schedules.svelte';
	import { createId } from '#lib/schedule';
	import type { Schedule } from '#lib/types';
	import Icon from './Icon.svelte';

	type ChatMessage = {
		id: string;
		role: 'user' | 'assistant';
		content: string;
		time: string;
	};

	const QUICK_PROMPTS = ['Jadwal apa besok?', 'Jadwal mana yang bentrok?', 'Ringkas tugas saya'];

	function clock(): string {
		return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
	}

	let open = $state(false);
	let input = $state('');
	let loading = $state(false);
	let configured = $state<boolean | null>(null);
	let scrollEl = $state<HTMLDivElement>();
	let messages = $state<ChatMessage[]>([
		{
			id: 'welcome',
			role: 'assistant',
			content:
				'Halo! 👋 Saya Jadwalin, asisten jadwal kamu. Tanya saja soal jadwal kuliah, tugas, atau bentrok — saya akan bantu cekkan dari data jadwalmu.',
			time: clock()
		}
	]);

	onMount(async () => {
		try {
			const response = await fetch('/api/chat');
			const data = await response.json();
			configured = data.configured === true;
		} catch {
			configured = false;
		}
	});

	$effect(() => {
		const count = messages.length;
		const busy = loading;
		void tick().then(() => {
			if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
		});
		void count;
		void busy;
	});

	function buildContext() {
		return [...scheduleStore.items]
			.sort((a, b) => getStartTimestamp(a) - getStartTimestamp(b))
			.slice(0, 40)
			.map((item: Schedule) => ({
				nama: item.nama,
				kegiatan: item.kegiatan,
				tanggal: formatTanggal(item.tanggal),
				jam: `${formatJam(item.jamMulai)} - ${formatJam(item.jamSelesai)}`,
				lokasi: item.lokasi,
				kategori: item.kategori,
				bentrok: detectConflicts(item, scheduleStore.items, item.id).length > 0
			}));
	}

	async function send(text?: string): Promise<void> {
		const content = (text ?? input).trim();
		if (!content || loading) return;

		const history = messages.slice(-10).map(({ role, content: value }) => ({ role, content: value }));
		input = '';
		loading = true;
		messages = [...messages, { id: createId(), role: 'user', content, time: clock() }];

		try {
			const response = await fetch('/api/chat', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ message: content, schedules: buildContext(), history })
			});
			const data = await response.json();
			if (!response.ok) throw new Error(data.error || 'Asisten belum bisa membalas.');
			messages = [
				...messages,
				{ id: createId(), role: 'assistant', content: String(data.reply), time: clock() }
			];
			configured = true;
		} catch (error) {
			const detail = error instanceof Error ? error.message : 'Terjadi kesalahan.';
			messages = [
				...messages,
				{
					id: createId(),
					role: 'assistant',
					content: `Maaf, saya belum bisa menjawab. ${detail}`,
					time: clock()
				}
			];
		} finally {
			loading = false;
		}
	}

	function clearChat(): void {
		messages = [
			{
				id: 'welcome',
				role: 'assistant',
				content: 'Chat dibersihkan. Ada yang bisa saya bantu tentang jadwal kamu?',
				time: clock()
			}
		];
	}
</script>

<div class="widget">
	{#if open}
		<section class="chat-panel" aria-label="Asisten Jadwal">
			<header class="chat-header">
				<div class="bot-avatar"><Icon name="sparkles" size={19} stroke={2} /></div>
				<div class="chat-heading">
					<strong>Asisten Jadwal</strong>
					<span>
						<span class="online-dot" class:offline={configured === false}></span>
						{configured === null ? 'Menghubungkan…' : configured ? 'Siap membantu' : 'Perlu API key'}
					</span>
				</div>
				<button class="icon-btn" onclick={() => (open = false)} aria-label="Tutup chat">
					<Icon name="close" size={17} />
				</button>
			</header>

			{#if configured === false}
				<div class="api-notice">
					<Icon name="alert" size={14} stroke={2.1} />
					<span>Tambahkan <code>OPENROUTER_API_KEY</code> ke file <code>.env</code> lalu restart server untuk mengaktifkan balasan AI.</span>
				</div>
			{/if}

			<div class="chat-messages" bind:this={scrollEl}>
				{#each messages as message (message.id)}
					<div class="message-row {message.role}">
						{#if message.role === 'assistant'}
							<span class="message-avatar"><Icon name="sparkles" size={14} stroke={2} /></span>
						{/if}
						<div class="message-bubble">
							<p>{message.content}</p>
							<span class="message-time">{message.time}</span>
						</div>
					</div>
				{/each}

				{#if loading}
					<div class="message-row assistant">
						<span class="message-avatar"><Icon name="sparkles" size={14} stroke={2} /></span>
						<div class="message-bubble typing">
							<span></span><span></span><span></span>
						</div>
					</div>
				{/if}
			</div>

			{#if messages.length === 1}
				<div class="quick-prompts">
					{#each QUICK_PROMPTS as prompt}
						<button onclick={() => send(prompt)} disabled={loading}>{prompt}</button>
					{/each}
				</div>
			{/if}

			<footer class="chat-input-area">
				<div class="input-wrap">
					<textarea
						rows="1"
						placeholder="Tanya tentang jadwalmu…"
						bind:value={input}
						onkeydown={(event) => {
							if (event.key === 'Enter' && !event.shiftKey) {
								event.preventDefault();
								void send();
							}
						}}
					></textarea>
					<button class="send-btn" onclick={() => send()} disabled={!input.trim() || loading} aria-label="Kirim pesan">
						<Icon name="send" size={17} />
					</button>
				</div>
				<button class="clear-btn" onclick={clearChat}>Bersihkan chat</button>
			</footer>
		</section>
	{/if}

	<button
		class="chat-launcher"
		class:is-open={open}
		onclick={() => (open = !open)}
		aria-label={open ? 'Tutup asisten jadwal' : 'Buka asisten jadwal'}
		aria-expanded={open}
	>
		{#if open}
			<Icon name="close" size={22} />
		{:else}
			<Icon name="chat" size={22} />
			<span class="launcher-ping"></span>
		{/if}
	</button>
</div>

<style>
	.widget { position: fixed; right: 22px; bottom: 22px; z-index: 100; display: flex; flex-direction: column; align-items: flex-end; gap: 14px; }

	.chat-launcher {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 58px;
		height: 58px;
		border: none;
		border-radius: 18px;
		background: linear-gradient(140deg, #7171ee, #4747bd);
		color: #fff;
		box-shadow: 0 14px 32px rgba(71, 71, 189, 0.38);
		transition: transform 0.2s ease, box-shadow 0.2s ease;
	}
	.chat-launcher:hover { transform: translateY(-3px); box-shadow: 0 18px 38px rgba(71, 71, 189, 0.45); }
	.launcher-ping { position: absolute; top: -2px; right: -2px; width: 12px; height: 12px; border: 2px solid #fff; border-radius: 50%; background: #22c55e; }
	.chat-launcher.is-open { background: var(--surface); color: var(--text); border: 1px solid var(--border); box-shadow: var(--shadow); }

	.chat-panel {
		width: min(380px, calc(100vw - 32px));
		height: min(560px, calc(100vh - 120px));
		display: flex;
		flex-direction: column;
		border: 1px solid var(--border);
		border-radius: 22px;
		background: var(--surface);
		box-shadow: var(--shadow-lg);
		overflow: hidden;
		transform-origin: bottom right;
		animation: pop-in 0.24s ease both;
	}

	.chat-header { display: flex; align-items: center; gap: 10px; padding: 14px 15px; color: #fff; background: linear-gradient(135deg, #6363df, #4545b5); }
	.bot-avatar { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 12px; background: rgba(255, 255, 255, 0.18); flex-shrink: 0; }
	.chat-heading { flex: 1; min-width: 0; }
	.chat-heading strong { display: block; font-size: 0.9rem; }
	.chat-heading span { display: flex; align-items: center; gap: 6px; margin-top: 2px; font-size: 0.71rem; color: rgba(255, 255, 255, 0.82); }
	.chat-header :global(.icon-btn) { color: #fff; }
	.chat-header :global(.icon-btn:hover) { background: rgba(255, 255, 255, 0.15); border-color: transparent; color: #fff; }
	.online-dot { width: 7px; height: 7px; border-radius: 50%; background: #6ee7b7; box-shadow: 0 0 0 3px rgba(110, 231, 183, 0.2); }
	.online-dot.offline { background: #fbbf24; box-shadow: 0 0 0 3px rgba(251, 191, 36, 0.2); }

	.api-notice { display: flex; align-items: flex-start; gap: 7px; padding: 9px 13px; background: var(--accent-soft); color: #9a6204; font-size: 0.71rem; line-height: 1.45; }
	.api-notice :global(svg) { flex-shrink: 0; margin-top: 1px; }
	.api-notice code { font-weight: 700; background: rgba(154, 98, 4, 0.1); padding: 1px 3px; border-radius: 4px; }

	.chat-messages { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 13px; display: flex; flex-direction: column; gap: 12px; background: linear-gradient(180deg, #fafbff, #fff); }

	.message-row { display: flex; align-items: flex-end; gap: 7px; max-width: 100%; }
	.message-row.user { justify-content: flex-end; }
	.message-avatar { display: inline-flex; align-items: center; justify-content: center; width: 25px; height: 25px; flex-shrink: 0; border-radius: 8px; background: var(--primary-soft); color: var(--primary); }
	.message-bubble { max-width: 82%; padding: 10px 12px 7px; border-radius: 14px 14px 14px 4px; background: var(--surface); border: 1px solid var(--border); box-shadow: var(--shadow-sm); }
	.message-row.user .message-bubble { background: var(--primary); border-color: var(--primary); color: #fff; border-radius: 14px 14px 4px 14px; box-shadow: 0 6px 16px rgba(91, 91, 214, 0.18); }
	.message-bubble p { margin: 0; font-size: 0.81rem; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
	.message-time { display: block; margin-top: 5px; text-align: right; font-size: 0.64rem; opacity: 0.62; }
	.message-row.user .message-time { color: rgba(255, 255, 255, 0.82); }

	.typing { display: flex; gap: 4px; align-items: center; padding: 13px; }
	.typing span { width: 6px; height: 6px; border-radius: 50%; background: var(--muted-2); animation: typing 1s infinite ease-in-out; }
	.typing span:nth-child(2) { animation-delay: 0.15s; }
	.typing span:nth-child(3) { animation-delay: 0.3s; }
	@keyframes typing { 0%, 60%, 100% { transform: translateY(0); opacity: 0.5; } 30% { transform: translateY(-4px); opacity: 1; } }

	.quick-prompts { display: flex; gap: 6px; padding: 0 13px 10px; flex-wrap: wrap; background: #fff; }
	.quick-prompts button { border: 1px solid var(--border-strong); border-radius: 999px; padding: 6px 10px; background: var(--surface); color: var(--primary); font-size: 0.7rem; font-weight: 600; }
	.quick-prompts button:hover { background: var(--primary-soft); border-color: #c9c9f5; }

	.chat-input-area { padding: 11px 13px 10px; border-top: 1px solid var(--border); background: var(--surface); }
	.input-wrap { display: flex; align-items: flex-end; gap: 8px; border: 1px solid var(--border-strong); border-radius: 13px; padding: 5px 5px 5px 11px; transition: border-color 0.18s ease, box-shadow 0.18s ease; }
	.input-wrap:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(91, 91, 214, 0.1); }
	textarea { flex: 1; min-height: 34px; max-height: 90px; border: none; outline: none; resize: none; padding: 7px 0; font-size: 0.81rem; color: var(--text); background: transparent; line-height: 1.4; }
	textarea::placeholder { color: var(--muted-2); }
	.send-btn { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; flex-shrink: 0; border: none; border-radius: 10px; background: var(--primary); color: #fff; }
	.send-btn:not(:disabled):hover { background: var(--primary-dark); }
	.clear-btn { display: block; margin: 7px auto 0; border: none; background: none; color: var(--muted-2); font-size: 0.68rem; }
	.clear-btn:hover { color: var(--danger); }

	@media (max-width: 600px) {
		.widget { right: 16px; bottom: 16px; }
		.chat-panel { height: min(600px, calc(100vh - 100px)); }
	}
</style>
