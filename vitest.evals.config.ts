import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { posts } from './scripts/posts.ts';
import { readmes } from './scripts/readmes.ts';

if (existsSync('.dev.vars')) process.loadEnvFile('.dev.vars');

const WORKERS = 'cloudflare:workers';

export default defineConfig({
	plugins: [
		posts(),
		readmes(),
		{
			name: 'workers-env',
			enforce: 'pre',
			resolveId: (id) => (id === WORKERS ? `\0${WORKERS}` : undefined),
			load: (id) => (id === `\0${WORKERS}` ? 'export const env = process.env;' : undefined)
		}
	],
	test: {
		include: ['evals/**/*.eval.ts'],
		// Vitest runs in dev mode, which would put draft posts in the prompt.
		env: { DEV: '' },
		// One file at a time, so they share the judge's prompt cache.
		fileParallelism: false,
		testTimeout: 180_000,
		// The token usage that answer() logs for Workers Logs.
		onConsoleLog: (log) => !log.startsWith('{"ask"')
	}
});
