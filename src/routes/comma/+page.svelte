<script lang="ts">
	import { loginUrl } from '#lib/auth.ts';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const RETRY_S = 30;

	const messages = {
		'signed-out': {
			title: 'My comma’s drive logs',
			body: 'This opens the drive log viewer on the comma 3X in my car. It’s private, so only I can sign in to it.'
		},
		'not-owner': {
			title: 'This one’s private',
			body: 'Only my own GitHub account can open the drive logs from my car. You can try the same viewer on a public drive from the cloudypilot page.'
		},
		offline: {
			title: 'The comma is offline',
			body: `It answers when it’s powered on, connected to my home network and has Remote UI turned on. This page checks again every ${RETRY_S} seconds and opens the viewer when it’s back.`
		},
		refused: {
			title: 'Cloudflare Access refused the connection',
			body: 'The service token is wrong or expired, or the Access policy for the comma’s hostname doesn’t include it.'
		},
		missing: {
			title: 'The log viewer isn’t there',
			body: 'Something answered, but not the viewer. Check the tunnel’s path rule, and that the comma runs a build with the drive log viewer.'
		},
		setup: {
			title: 'The comma isn’t set up yet',
			body: 'The COMMA_URL and Access token secrets are missing. The README has the steps.'
		}
	};

	let message = $derived(messages[data.state]);

	// A meta refresh does nothing when the URL has a #hash, which it does after the viewer sends you here.
	$effect(() => {
		if (data.state !== 'offline') return;
		const timer = setTimeout(() => location.reload(), RETRY_S * 1000);
		return () => clearTimeout(timer);
	});
</script>

<Seo title="Comma drive logs" description="Private access to the drive log viewer on my comma 3X." noindex />

<section>
	<h1>{message.title}</h1>
	<p class="lede">{message.body}</p>
	{#if data.state === 'signed-out'}
		<a class="button tap" href={loginUrl('github', '/comma')} data-sveltekit-reload>Sign in with GitHub</a>
	{:else if data.state === 'not-owner'}
		<a class="tap" href="/projects/cloudypilot">See cloudypilot</a>
	{/if}
</section>

<style>
	section {
		max-width: 40rem;
		padding-block: 3rem;
	}
	h1 {
		font-size: clamp(1.75rem, 5vw, 2.5rem);
		margin: 0 0 1rem;
	}
	.lede {
		color: var(--muted);
		font-size: 1.1rem;
	}
	.button {
		display: inline-block;
		padding: 0.55rem 1rem;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		color: var(--text);
		text-decoration: none;
		font-weight: 600;
	}
	.button:hover {
		border-color: var(--accent);
	}
</style>
