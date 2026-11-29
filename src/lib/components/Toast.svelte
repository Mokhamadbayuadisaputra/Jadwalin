<script lang="ts">
	import Icon from './Icon.svelte';

	type ToastData = { id: number; type: 'success' | 'info' | 'error'; message: string };

	let { toast, onDismiss }: { toast: ToastData | null; onDismiss: () => void } = $props();

	$effect(() => {
		if (!toast) return;
		const timer = setTimeout(onDismiss, 3800);
		return () => clearTimeout(timer);
	});
</script>

{#if toast}
	<div class="toast {toast.type}" role="status" aria-live="polite">
		<span class="toast-icon">
			<Icon name={toast.type === 'success' ? 'check' : toast.type === 'error' ? 'alert' : 'bell'} size={17} stroke={2.2} />
		</span>
		<span class="toast-message">{toast.message}</span>
		<button class="icon-btn toast-close" onclick={onDismiss} aria-label="Tutup pemberitahuan">
			<Icon name="close" size={15} />
		</button>
	</div>
{/if}

<style>
	.toast {
		position: fixed;
		top: 22px;
		right: 22px;
		z-index: 200;
		display: flex;
		align-items: center;
		gap: 11px;
		min-width: 270px;
		max-width: min(420px, calc(100vw - 32px));
		padding: 12px 12px 12px 14px;
		border: 1px solid var(--border);
		border-radius: 14px;
		background: var(--surface);
		box-shadow: var(--shadow-lg);
		animation: slide-up 0.25s ease both;
		font-size: 0.85rem;
		font-weight: 600;
	}

	.toast-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border-radius: 9px;
		flex-shrink: 0;
	}

	.toast.success .toast-icon { background: var(--success-soft); color: var(--success); }
	.toast.info .toast-icon { background: var(--info-soft); color: var(--info); }
	.toast.error .toast-icon { background: var(--danger-soft); color: var(--danger); }

	.toast-message { flex: 1; line-height: 1.4; }
	.toast-close { width: 26px; height: 26px; }

	@media (max-width: 600px) {
		.toast { top: 14px; right: 16px; left: 16px; min-width: 0; }
	}
</style>
