<script lang="ts">
	import { onMount } from 'svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { fetchContributions, formatDate, type Contribution } from '#lib/github.ts';
	import { GITHUB_USER } from '#lib/site.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let live = $state<Contribution[] | null>(null);
	let all = $derived(live ?? data.contributions);
	let sections = $derived(
		[
			{ id: 'merged', label: 'Merged', status: 'merged' },
			{ id: 'open', label: 'In review', status: 'open' }
		].map(({ status, ...section }) => {
			const items = all?.filter((c) => c.status === status) ?? [];
			return { ...section, count: items.length, repos: byRepo(items) };
		})
	);

	function byRepo(items: Contribution[]) {
		const map = new Map<string, Contribution[]>();
		for (const pr of items) map.set(pr.repo, [...(map.get(pr.repo) ?? []), pr]);
		return [...map];
	}

	const CACHE_MS = 10 * 60 * 1000;
	const CACHE_KEY = 'gh-contributions';
	const searchUrl = `https://github.com/pulls?q=${encodeURIComponent(`is:pr author:${GITHUB_USER} -user:${GITHUB_USER}`)}`;

	// Same pattern as RepoStats: show the build-time snapshot, then refresh it quietly.
	onMount(() => {
		try {
			const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null');
			if (cached && Date.now() - cached.savedAt < CACHE_MS) {
				live = cached.contributions;
				return;
			}
		} catch {
			// Storage can be unavailable (private mode, disabled cookies). Fetch instead.
		}

		let active = true;
		fetchContributions(GITHUB_USER, fetch, { priority: 'low' }).then((fresh) => {
			if (!fresh || !active) return;
			live = fresh;
			try {
				sessionStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), contributions: fresh }));
			} catch {
				// Ignore: caching is only an optimization.
			}
		});
		return () => {
			active = false;
		};
	});
</script>

<Seo
	title="Contributions"
	description="Pull requests Christopher Haucke has opened in other open source projects, merged and in review."
/>

<article>
	<h1>Contributions</h1>
	<p class="lede">
		Pull requests I’ve opened in other people’s projects, mostly the openpilot forks I run in my car.
		The list comes straight from GitHub, so it stays current.
	</p>

	{#if all}
		{#each sections as section (section.id)}
			{#if section.count}
				<section aria-labelledby="{section.id}-heading">
					<h2 id="{section.id}-heading">{section.label} <span class="count">{section.count}</span></h2>
					{#each section.repos as [repo, items] (repo)}
						<h3>{repo}</h3>
						<ul class="list" role="list">
							{#each items as pr (pr.url)}
								<li>
									<a class="title tap" href={pr.url}>{pr.title}</a>
									<time datetime={pr.date}>{formatDate(pr.date)}</time>
								</li>
							{/each}
						</ul>
					{/each}
				</section>
			{/if}
		{/each}
	{:else}
		<p>GitHub didn’t respond just now. <a href={searchUrl}>See the list on GitHub</a> instead.</p>
	{/if}
</article>

<style>
	article {
		max-width: 52rem;
		padding-block: 2rem;
	}
	h2 {
		margin: 3rem 0 0;
	}
	.count {
		font-weight: 400;
		color: var(--muted);
	}
	h3 {
		margin: 1.5rem 0 0.25rem;
	}
	.list {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.list li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0 1.5rem;
		padding-block: 0.6rem;
		border-bottom: 1px solid var(--border);
	}
	.title {
		justify-content: flex-start;
	}
	time {
		color: var(--muted);
		font-size: var(--size-s);
	}
</style>
