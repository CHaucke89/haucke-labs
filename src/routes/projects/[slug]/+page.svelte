<script lang="ts">
	import ArchitectureDiagram from '#lib/components/ArchitectureDiagram.svelte';
	import RepoStats from '#lib/components/RepoStats.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { diagrams } from '#lib/diagrams.ts';
	import { repoName } from '#lib/github.ts';
	import { AUTHOR } from '#lib/site.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let project = $derived(data.project);
	let diagram = $derived(diagrams[project.slug]);
	let sourceCode = $derived({
		'@context': 'https://schema.org',
		'@type': 'SoftwareSourceCode',
		name: project.name,
		description: project.tagline,
		codeRepository: project.repo,
		author: { '@type': 'Person', name: AUTHOR }
	});
</script>

<Seo
	title={project.name}
	description={project.summary}
	image="/og/{project.slug}.png"
	imageAlt="{project.name}: {project.tagline}"
	type="article"
	jsonLd={sourceCode}
/>

{#snippet architecture()}
	{#if diagram}
		<section aria-labelledby="architecture" class="wide">
			<h2 id="architecture">How it fits together</h2>
			{#key project.slug}
				<ArchitectureDiagram {diagram} id="diagram-{project.slug}" />
			{/key}
		</section>
	{/if}
{/snippet}

<article>
	<p class="back"><a class="tap" href="/">← All projects</a></p>

	<header>
		<h1>{project.name}</h1>
		<p class="tagline">{project.tagline}</p>
		<dl class="meta">
			<div>
				<dt>Role</dt>
				<dd>{project.role}</dd>
			</div>
			<div class="github">
				<dt>GitHub</dt>
				<dd>
					{#key project.slug}
						<RepoStats repo={repoName(project.repo)} initial={data.stats} />
					{/key}
				</dd>
			</div>
			<div>
				<dt>Stack</dt>
				<dd>
					<ul class="tech" role="list">
						{#each project.tech as t (t)}
							<li>{t}</li>
						{/each}
					</ul>
				</dd>
			</div>
		</dl>
		<div class="actions">
			{#if project.demo}
				<a class="button tap" href={project.demo.href}>{project.demo.label}</a>
			{/if}
			<a class="button tap" href={project.repo}>View source on GitHub</a>
		</div>
	</header>

	{#if project.lead.kind === 'image'}
		{@const { src, dark, width, height, alt, caption } = project.lead}
		<figure class="lead">
			<picture>
				{#if dark}<source srcset={dark} media="(prefers-color-scheme: dark)" />{/if}
				<img {src} {width} {height} {alt} fetchpriority="high" />
			</picture>
			<figcaption>{caption}</figcaption>
		</figure>
	{:else if project.lead.kind === 'diagram'}
		{@render architecture()}
	{:else}
		<section aria-labelledby="live">
			<h2 id="live">{project.lead.title}</h2>
			<ul class="live" role="list">
				{#each project.lead.items as item (item.href)}
					<li><a class="tap" href={item.href}>{item.label}</a> <span>{item.body}</span></li>
				{/each}
			</ul>
		</section>
	{/if}

	<section aria-labelledby="problem">
		<h2 id="problem">The problem</h2>
		{#each project.problem as para (para)}
			<p>{para}</p>
		{/each}
	</section>

	<section aria-labelledby="built">
		<h2 id="built">What I built</h2>
		{#each project.built as para (para)}
			<p>{para}</p>
		{/each}
	</section>

	{#if project.lead.kind !== 'diagram'}{@render architecture()}{/if}

	<section aria-labelledby="challenges">
		<h2 id="challenges">The hard parts</h2>
		<div class="challenges">
			{#each project.challenges as c (c.title)}
				<div class="challenge">
					<h3>{c.title}</h3>
					<p>{c.body}</p>
				</div>
			{/each}
		</div>
	</section>

	<section aria-labelledby="learned">
		<h2 id="learned">What I learned</h2>
		<ul>
			{#each project.learned as item (item)}
				<li>{item}</li>
			{/each}
		</ul>
	</section>

	<nav class="next" aria-label="Next project">
		<span>Next project</span>
		<a class="tap" href="/projects/{data.next.slug}">{data.next.name} →</a>
	</nav>
</article>

<style>
	article {
		max-width: 46rem;
		--wide: min(64rem, 100vw - 2.5rem);
		padding-block: 1rem 2rem;
	}
	.back a {
		color: var(--muted);
		text-decoration: none;
	}
	.back a:hover {
		color: var(--text);
	}
	h1 {
		font-size: clamp(2rem, 5vw, 2.75rem);
		margin: 1.5rem 0 0.5rem;
	}
	.tagline {
		font-size: 1.2rem;
		color: var(--muted);
		margin-top: 0;
	}
	.meta {
		display: grid;
		gap: 0.75rem;
		margin: 1.5rem 0;
	}
	.meta div {
		display: grid;
		grid-template-columns: 5rem 1fr;
		align-items: baseline;
	}
	.github:not(:has(:global(.stats))) {
		display: none;
	}
	dt {
		color: var(--muted);
		font-size: 0.875rem;
	}
	dd {
		margin: 0;
	}
	.tech {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.tech li {
		font-size: 0.75rem;
		padding: 0.15rem 0.55rem;
		border-radius: 999px;
		border: 1px solid var(--border);
		color: var(--muted);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
	.lead {
		margin: 2.5rem 0 0;
	}
	.lead img {
		display: block;
		width: 100%;
		height: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	.lead figcaption {
		margin-top: 0.6rem;
		font-size: 0.9rem;
		color: var(--muted);
	}
	.live {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.live li {
		display: grid;
		grid-template-columns: 7rem 1fr;
		align-items: baseline;
		padding-block: 0.6rem;
		border-bottom: 1px solid var(--border);
	}
	.live a {
		justify-self: start;
		justify-content: flex-start;
		font-weight: 600;
	}
	.live span {
		color: var(--muted);
	}
	section {
		margin-top: 3rem;
	}
	h2 {
		font-size: 1.4rem;
	}
	.wide {
		width: var(--wide);
	}
	.challenges {
		display: grid;
		gap: 1rem;
	}
	.challenge {
		padding: 1.25rem 1.5rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}
	.challenge h3 {
		margin: 0 0 0.5rem;
		font-size: 1.05rem;
	}
	.challenge p {
		margin: 0;
		color: var(--muted);
	}
	.next {
		margin-top: 4rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--border);
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
	}
	.next span {
		color: var(--muted);
	}
	.next a {
		font-weight: 600;
	}
</style>
