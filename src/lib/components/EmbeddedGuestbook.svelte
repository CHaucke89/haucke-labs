<script lang="ts">
	import { onMount } from 'svelte';

	let { tag, src, name }: { tag: string; src: string; name: string } = $props();

	let status = $state<'loading' | 'ready' | 'failed'>();

	// Added at runtime so Vite doesn't try to bundle the separately built app. Later client-side
	// visits reuse the element it already defined.
	onMount(() => {
		status = 'loading';
		customElements.whenDefined(tag).then(() => (status = 'ready'));
		if (customElements.get(tag)) return;
		const script = document.createElement('script');
		script.type = 'module';
		script.src = src;
		script.onerror = () => (status = 'failed');
		document.head.appendChild(script);
	});
</script>

{#if status === 'loading'}
	<p class="loading">Loading the {name} version…</p>
{:else if status === 'failed'}
	<p class="failed" role="alert">
		The {name} version couldn’t load. <a href="/guestbook">The Svelte version</a> has the same notes.
	</p>
{/if}
<svelte:element this={tag}></svelte:element>
<noscript>
	<p>This version needs JavaScript. <a href="/guestbook">The Svelte version</a> works without it.</p>
</noscript>

<style>
	.loading {
		color: var(--muted);
	}
	.failed {
		color: var(--error);
	}
</style>
