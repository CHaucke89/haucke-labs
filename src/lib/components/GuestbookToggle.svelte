<script lang="ts">
	let { current }: { current: 'svelte' | 'angular' | 'react' } = $props();

	const versions = [
		{ id: 'svelte', label: 'Svelte', href: '/guestbook' },
		{ id: 'angular', label: 'Angular', href: '/guestbook/angular' },
		{ id: 'react', label: 'React', href: '/guestbook/react' }
	] as const;
</script>

<nav class="segmented" aria-label="Guestbook version">
	{#each versions as v (v.id)}
		<a class="tap" href={v.href} aria-current={v.id === current ? 'page' : undefined}>{v.label}</a>
	{/each}
</nav>

<style>
	nav {
		margin-bottom: 1.5rem;
	}
</style>
