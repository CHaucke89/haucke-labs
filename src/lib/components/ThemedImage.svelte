<script lang="ts">
	import type { HTMLImgAttributes } from 'svelte/elements';

	type Props = HTMLImgAttributes & {
		src: string;
		alt: string;
		/** Shown in dark mode in place of `src`. */
		dark?: string;
	};

	let { dark, alt, ...rest }: Props = $props();
</script>

<picture>
	{#if dark}<source srcset={dark} media="(prefers-color-scheme: dark)" />{/if}
	<img {alt} {...rest} />
</picture>

<style>
	img {
		display: block;
		width: 100%;
		height: auto;
	}
</style>
