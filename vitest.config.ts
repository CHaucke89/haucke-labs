import { defineConfig } from 'vitest/config';

// Kept apart from vite.config.ts so unit tests don't start SvelteKit or the post and README plugins.
export default defineConfig({
	test: {
		include: ['{src,evals}/**/*.test.ts']
	}
});
