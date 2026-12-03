<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { GITHUB_URL, LINKEDIN_URL } from '#lib/site.ts';
</script>

<Seo
	title="About"
	description="About Christopher Haucke: what he builds, what he’s learning, and how to get in touch."
	type="profile"
/>

<article>
	<h1>About me</h1>

	<!-- DRAFT BIO: replace with your own words. -->
	<p class="lede">
		I’m Chris. I’m pivoting into full-time software engineering, and I learn best by jumping in and building
		things I actually use.
	</p>

	<p>
		At Canfield, I work directly with our machines: building, calibrating, and troubleshooting
		clinical imaging systems. When setting up the computers that drive our systems became cumbersome,
		I wrote the <a href="https://github.com/CHaucke89/deployment-toolkit">Canfield Deployment Toolkit</a>
		to turn it into one guided app, with automated builds and releases on GitHub. It’s an internal tool
		with sensitive company and client data, so the code I share is a generic public version.
	</p>

	<p>
		Outside of work I maintain <a href="https://github.com/CHaucke89/cloudypilot">cloudypilot</a>,
		my fork of the open source driver-assistance software sunnypilot, running daily in my own car. Keeping
		a fork current with a fast-moving upstream using multiple languages has taught me to read unfamiliar code carefully, keep
		changes small, and contribute fixes back: several of my pull requests have been merged into sunnypilot.
		When openpilot rewrote its UI and broke a community remote UI tool, I ported it to the
		new stack: <a href="https://github.com/CHaucke89/op-remote-ui-raylib">openpilot Remote UI Streamer</a>.
	</p>

	<p>
		Right now I’m broadening my skills across the stack, from Python and C++ on embedded Linux to
		web development. I'm exploring the modern frameworks and languages available today, figuring out which skills
		to hone. This site is part of that too: it’s built with SvelteKit and TypeScript and
		deployed on Cloudflare.
	</p>

	<p>
		Away from the keyboard I’m still building: automating my home, wiring ESP32 boards into custom
		devices, and 3D printing things to make mine and my family's lives easier. Most of that happens when I’m not
		wrangling my one-year-old son.
	</p>

	<h2>Get in touch</h2>
	<ul>
		<li><a href={GITHUB_URL} rel="me">GitHub: CHaucke89</a></li>
		<li><a href={LINKEDIN_URL} rel="me">LinkedIn: Christopher Haucke</a></li>
	</ul>
</article>

<style>
	article {
		max-width: 42rem;
		padding-block: 2rem;
	}
	h1 {
		font-size: clamp(2rem, 5vw, 2.75rem);
	}
	.lede {
		font-size: 1.2rem;
	}
	h2 {
		margin-top: 2.5rem;
	}
</style>
