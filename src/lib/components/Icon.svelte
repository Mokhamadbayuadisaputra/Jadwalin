<script lang="ts">
	type IconName =
		| 'calendar'
		| 'plus'
		| 'bell'
		| 'chat'
		| 'edit'
		| 'trash'
		| 'close'
		| 'search'
		| 'clock'
		| 'pin'
		| 'check'
		| 'alert'
		| 'sparkles'
		| 'send'
		| 'volume'
		| 'volume-off'
		| 'chevron-right'
		| 'inbox'
		| 'refresh'
		| 'shield'
		| 'book'
		| 'clipboard'
		| 'users'
		| 'arrow-up-right';

	let {
		name,
		size = 20,
		stroke = 1.8,
		class: className = ''
	}: {
		name: IconName;
		size?: number;
		stroke?: number;
		class?: string;
	} = $props();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width={stroke}
	stroke-linecap="round"
	stroke-linejoin="round"
	class={className}
	aria-hidden="true"
>
	{#if name === 'calendar'}
		<rect x="3" y="4.5" width="18" height="16.5" rx="2.5" />
		<path d="M16 2.5v4M8 2.5v4M3 9.5h18" />
	{:else if name === 'plus'}
		<path d="M12 5v14M5 12h14" />
	{:else if name === 'bell'}
		<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
		<path d="M13.7 21a2 2 0 0 1-3.4 0" />
	{:else if name === 'chat'}
		<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.7 9.7 0 0 1-4-.9L3 21l1.8-4.6A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z" />
		<path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" />
	{:else if name === 'edit'}
		<path d="M12 20h9" />
		<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
	{:else if name === 'trash'}
		<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
		<path d="M10 11v5M14 11v5" />
	{:else if name === 'close'}
		<path d="M18 6 6 18M6 6l12 12" />
	{:else if name === 'search'}
		<circle cx="11" cy="11" r="7" />
		<path d="m20 20-3.5-3.5" />
	{:else if name === 'clock'}
		<circle cx="12" cy="12" r="9" />
		<path d="M12 7v5l3.5 2" />
	{:else if name === 'pin'}
		<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
		<circle cx="12" cy="10" r="2.5" />
	{:else if name === 'check'}
		<path d="m5 12 4.5 4.5L19 7" />
	{:else if name === 'alert'}
		<path d="M10.3 3.9 2.5 17.2A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z" />
		<path d="M12 9v4.5M12 17h.01" />
	{:else if name === 'sparkles'}
		<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
		<path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16ZM5 15l.6 1.4L7 17l-1.4.6L5 19l-.6-1.4L3 17l1.4-.6L5 15Z" />
	{:else if name === 'send'}
		<path d="M21 3 3 10.5l7 2.5 2.5 7L21 3Z" />
		<path d="m10 13 4-4" />
	{:else if name === 'volume'}
		<path d="M11 5 6 9H3v6h3l5 4V5Z" />
		<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
	{:else if name === 'volume-off'}
		<path d="M11 5 6 9H3v6h3l5 4V5Z" />
		<path d="m16 9 5 6M21 9l-5 6" />
	{:else if name === 'chevron-right'}
		<path d="m9 6 6 6-6 6" />
	{:else if name === 'inbox'}
		<path d="M4 4h16l2 11v5H2v-5L4 4Z" />
		<path d="M2 15h5l1.5 3h7L17 15h5" />
	{:else if name === 'refresh'}
		<path d="M21 12a9 9 0 1 1-2.6-6.4" />
		<path d="M21 3v6h-6" />
	{:else if name === 'shield'}
		<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
		<path d="m9 12 2 2 4-4" />
	{:else if name === 'book'}
		<path d="M4 19V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14H6a2 2 0 0 0-2 2Z" />
		<path d="M4 17h14" />
	{:else if name === 'clipboard'}
		<rect x="7" y="4" width="10" height="17" rx="2" />
		<path d="M9 4V2.5h6V4M9.5 10h5M9.5 14h5" />
	{:else if name === 'users'}
		<circle cx="9" cy="8" r="3.5" />
		<path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
		<path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14a6.5 6.5 0 0 1 3.5 6" />
	{:else if name === 'arrow-up-right'}
		<path d="M7 17 17 7M8 7h9v9" />
	{/if}
</svg>
