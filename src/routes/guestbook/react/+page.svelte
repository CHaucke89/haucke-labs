<script lang="ts">
	import EmbeddedGuestbook from '#lib/components/EmbeddedGuestbook.svelte';
	import GuestbookToggle from '#lib/components/GuestbookToggle.svelte';
	import Seo from '#lib/components/Seo.svelte';
</script>

<Seo
	title="Guestbook (React)"
	description="The same guestbook as a React web component, sharing one JSON API with the Svelte and Angular versions."
/>

<section>
	<header>
		<h1>Guestbook</h1>
		<p class="lede">
			The same guestbook, built as a React web component and embedded in this SvelteKit page. All
			three versions read and write the same notes.
		</p>
		<GuestbookToggle current="react" />
	</header>

	<EmbeddedGuestbook tag="hl-react-guestbook" src="/react-guestbook/main.js" name="React" />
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
