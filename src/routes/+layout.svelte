<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import AuthStatus from '#lib/components/AuthStatus.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { AUTHOR, GITHUB_URL, LINKEDIN_URL, SITE_NAME, SOURCE_URL } from '#lib/site.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const nav = [
		{ href: '/', label: 'Projects' },
		{ href: '/contributions', label: 'Contributions' },
		{ href: '/blog', label: 'Blog' },
		{ href: '/lab', label: 'Lab' },
		{ href: '/guestbook', label: 'Guestbook' },
		{ href: '/ask', label: 'Ask' },
		{ href: '/about', label: 'About' }
	];

	let menuOpen = $state(false);
	let menuButton: HTMLButtonElement;

	afterNavigate(() => (menuOpen = false));

	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !menuOpen) return;
		menuOpen = false;
		menuButton.focus();
	}

	// Project pages count as part of "Projects"; nested pages count as part of their section.
	const isCurrent = (href: string, path: string) =>
		href === '/'
			? path === '/' || path.startsWith('/projects/')
			: path === href || path.startsWith(`${href}/`);
</script>

<svelte:head>
	<link rel="icon" href={favicon} type="image/svg+xml" />
	<link rel="alternate" type="application/rss+xml" title="{SITE_NAME} blog" href="/blog/rss.xml" />
</svelte:head>

<svelte:window {onkeydown} />

<a class="skip" href="#main">Skip to content</a>

<header class="container">
	<a class="brand mono tap" href="/"><Logo /><span>haucke<span class="accent">labs</span></span></a>
	<button
		type="button"
		class="menu tap"
		aria-expanded={menuOpen}
		aria-controls="main-nav"
		bind:this={menuButton}
		onclick={() => (menuOpen = !menuOpen)}>{menuOpen ? 'Close' : 'Menu'}</button
	>
	<nav id="main-nav" class:open={menuOpen} aria-label="Main">
		{#each nav as item (item.href)}
			<a
				class="tap"
				href={item.href}
				aria-current={isCurrent(item.href, page.url.pathname) ? 'page' : undefined}>{item.label}</a
			>
		{/each}
		<AuthStatus />
	</nav>
</header>

<main id="main" class="container">
	{@render children()}
</main>

<footer class="container">
	<p>
		© {new Date().getFullYear()}
		{AUTHOR} · Built with SvelteKit, hosted on Cloudflare ·
		<a href={SOURCE_URL}>Source for this site</a>
	</p>
	<ul role="list" aria-label="Profiles">
		<li><a class="tap" href={GITHUB_URL}>GitHub</a></li>
		<li><a class="tap" href={LINKEDIN_URL}>LinkedIn</a></li>
	</ul>
</footer>

<style>
	.skip {
		position: absolute;
		left: 1rem;
		top: -3rem;
		padding: 0.5rem 1rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
	}
	.skip:focus {
		top: 1rem;
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
		padding-block: 1.5rem;
	}
	.brand {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		font-weight: 700;
		font-size: 1.1rem;
		color: var(--text);
		text-decoration: none;
	}
	.brand .accent {
		color: var(--accent);
	}
	.menu {
		display: none;
		padding: 0.45rem 1rem;
		font: inherit;
		font-weight: 600;
		color: var(--text);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		cursor: pointer;
	}
	.menu:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1.25rem;
	}
	nav a {
		color: var(--muted);
		text-decoration: none;
	}
	nav a:hover,
	nav a[aria-current='page'] {
		color: var(--text);
	}
	nav a[aria-current='page'] {
		text-decoration: underline 2px var(--accent);
		text-underline-offset: 0.4em;
	}
	@media (width < 52rem) {
		header {
			padding-block: 0.75rem;
		}
		.menu {
			display: inline-flex;
		}
		nav {
			display: none;
			flex-basis: 100%;
			flex-direction: column;
			align-items: stretch;
			gap: 0;
			padding-block: 0.5rem;
			border-block: 1px solid var(--border);
		}
		nav.open {
			display: flex;
		}
		nav a {
			justify-content: flex-start;
			padding-block: 0.6rem;
		}
	}
	@media (width < 52rem) and (scripting: none) {
		.menu {
			display: none;
		}
		nav {
			display: flex;
		}
	}
	main {
		min-height: 70vh;
	}
	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1.5rem;
		margin-top: 5rem;
		padding-block: 2rem;
		border-top: 1px solid var(--border);
		color: var(--muted);
		font-size: 0.875rem;
	}
	footer p {
		margin: 0;
	}
	footer ul {
		display: flex;
		gap: 1.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>
