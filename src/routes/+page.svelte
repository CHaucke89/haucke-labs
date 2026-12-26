<script lang="ts">
	import DiagramThumb from '#lib/components/DiagramThumb.svelte';
	import RepoStats from '#lib/components/RepoStats.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import ThemedImage from '#lib/components/ThemedImage.svelte';
	import { diagrams } from '#lib/diagrams.ts';
	import { repoName } from '#lib/github.ts';
	import { projects } from '#lib/projects.ts';
	import { AUTHOR, GITHUB_URL, LINKEDIN_URL, SITE_URL } from '#lib/site.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const person = {
		'@context': 'https://schema.org',
		'@type': 'Person',
		name: AUTHOR,
		url: SITE_URL,
		sameAs: [GITHUB_URL, LINKEDIN_URL]
	};
</script>

<Seo
	title={AUTHOR}
	description="Open source projects by Christopher Haucke: driver-assistance software, real-time UI streaming and Windows deployment tooling."
	jsonLd={person}
/>

<section class="hero">
	<div class="backdrop"><DiagramThumb diagram={diagrams.cloudypilot} outline /></div>
	<p class="eyebrow">Christopher Haucke</p>
	<h1>I build tools that solve the problems in front of me.</h1>
	<p class="lede">
		From driver-assistance software running in my car, to a browser-based remote display for it, to
		the Windows tooling I use at work. Here are the open source projects I’ve built, what was hard
		about them, and how they fit together.
	</p>
	<p class="buttons">
		<a class="button primary" href="/projects/cloudypilot">See cloudypilot</a>
		<a class="button" href={GITHUB_URL}>GitHub profile</a>
	</p>
</section>

<section aria-labelledby="projects-heading">
	<h2 id="projects-heading">Projects</h2>
	<ul class="projects" role="list">
		{#each projects as project (project.slug)}
			{@const { slug, name, lead } = project}
			<li>
				<a class="preview" href="/projects/{slug}" tabindex="-1" aria-hidden="true">
					{#if lead.kind === 'image'}
						<ThemedImage src={lead.src} dark={lead.dark} width={lead.width} height={lead.height} alt="" />
					{:else}
						<DiagramThumb diagram={diagrams[slug]} />
					{/if}
				</a>
				<div class="body">
					<h3><a class="title" href="/projects/{slug}">{name}</a></h3>
					<p class="tagline">{project.tagline}</p>
					<ul class="highlights">
						{#each project.highlights.slice(0, 3) as h (h)}
							<li>{h}</li>
						{/each}
					</ul>
					<p class="tech"><span class="visually-hidden">Technologies: </span>{project.tech.join(', ')}</p>
					<RepoStats repo={repoName(project.repo)} initial={data.stats[slug]} />
					<p class="actions">
						<a class="tap" href="/projects/{slug}">How {name} works</a>
						<a class="muted tap" href={project.repo}
							><span>Source on GitHub<span class="visually-hidden"> for {name}</span></span></a
						>
					</p>
				</div>
			</li>
		{/each}
	</ul>
</section>

<style>
	.hero {
		position: relative;
		isolation: isolate;
		padding-block: 4rem 5rem;
	}
	.hero > :not(.backdrop) {
		max-width: 46rem;
	}
	/* Fades out toward the text, which needs 4.5:1 against whatever is behind it. */
	.backdrop {
		position: absolute;
		z-index: -1;
		inset-block: 1.5rem;
		left: 58%;
		width: 34rem;
		pointer-events: none;
		mask: linear-gradient(to right, transparent, #000 45%);
	}
	/* The text spans the full width here, so there is no clear side for it. */
	@media (width < 60rem) {
		.backdrop {
			display: none;
		}
	}
	.eyebrow {
		color: var(--muted);
		margin: 0 0 0.75rem;
		font-size: var(--size-s);
	}
	h1 {
		margin: 0 0 1.25rem;
	}
	.buttons {
		display: flex;
		gap: 0.75rem;
		flex-wrap: wrap;
		margin: 2rem 0 0;
	}
	.projects {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.projects > li {
		display: grid;
		gap: 1.25rem 2.5rem;
		padding-block: 2.5rem;
		border-top: 1px solid var(--border);
	}
	.projects > li:first-child {
		padding-top: 0;
		border-top: 0;
	}
	@media (width >= 48rem) {
		.projects > li:not(:first-child) {
			grid-template-columns: 22rem 1fr;
			align-items: start;
		}
	}
	.preview {
		display: block;
		overflow: hidden;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	.projects > li:has(a[href^='/']:hover) :global(.edge) {
		animation: flow 0.8s linear infinite;
	}
	@keyframes flow {
		to {
			stroke-dashoffset: -18;
		}
	}
	h3 {
		margin: 0;
	}
	li:first-child h3 {
		font-size: var(--size-l);
	}
	.tagline {
		margin: 0.35rem 0 0;
	}
	.highlights {
		margin-block: 0.75rem;
		padding-left: 1.1rem;
		color: var(--muted);
	}
	.highlights li + li {
		margin-top: 0.35rem;
	}
	.tech {
		margin: 0 0 0.25rem;
		color: var(--muted);
		font-size: var(--size-s);
	}
	.title {
		color: var(--text);
		text-decoration: none;
	}
	.title:hover {
		color: var(--accent);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.5rem;
		margin: 0.75rem 0 0;
		font-weight: 600;
	}
	.actions .muted {
		color: var(--muted);
	}
	@media (prefers-reduced-motion: reduce) {
		.projects > li:has(a[href^='/']:hover) :global(.edge) {
			animation: none;
		}
	}
</style>
