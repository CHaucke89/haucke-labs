<script lang="ts">
	import EmbeddedGuestbook from '#lib/components/EmbeddedGuestbook.svelte';
	import GuestbookToggle from '#lib/components/GuestbookToggle.svelte';
	import Seo from '#lib/components/Seo.svelte';
</script>

<Seo
	title="Guestbook (Angular)"
	description="The same guestbook as an Angular web component, sharing one JSON API with the Svelte version."
/>

<section>
	<header>
		<h1>Guestbook</h1>
		<p class="lede">
			The same guestbook, built as an Angular web component and embedded in this SvelteKit page. All
			three versions read and write the same notes.
		</p>
		<GuestbookToggle current="angular" />
	</header>

	<EmbeddedGuestbook tag="hl-guestbook" src="/ng-guestbook/main.js" name="Angular" />
</section>

<style>
	section {
		padding-block: 2rem;
	}
	h1 {
		font-size: clamp(2rem, 5vw, 2.75rem);
	}
	.lede {
		font-size: 1.2rem;
		max-width: 42rem;
	}
</style>
