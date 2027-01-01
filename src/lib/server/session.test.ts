import { expect, it, vi } from 'vitest';
import { safeNext } from './session.ts';

vi.mock('cloudflare:workers', () => ({ env: {} }));

it.each(['/', '/lab', '/blog/tags/svelte?x=1#top', '/a//b'])('safeNext keeps %j', (next) => {
	expect(safeNext(next)).toBe(next);
});

it.each([
	null,
	'',
	'lab',
	'https://evil.example',
	'//evil.example',
	'/\\evil.example',
	'/\t/evil.example',
	// These only turn into "//evil.example" once the dots are resolved.
	'/.//evil.example',
	'/a/..//evil.example',
	'/%2e//evil.example',
	// Not parseable as a URL.
	'//'
])('safeNext sends %j home', (next) => expect(safeNext(next)).toBe('/'));
