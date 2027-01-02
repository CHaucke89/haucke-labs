import { describe, expect, it } from 'vitest';
import { isOwner, isViewerPath } from './comma.ts';

const user = { id: '132518562', name: 'x', avatar: null };

describe('isOwner', () => {
	it('needs both the GitHub provider and the right id', () => {
		expect(isOwner({ ...user, provider: 'github' })).toBe(true);
		expect(isOwner({ ...user, provider: 'google' })).toBe(false);
		expect(isOwner({ ...user, provider: 'github', id: '1' })).toBe(false);
		expect(isOwner(null)).toBe(false);
	});
});

describe('isViewerPath', () => {
	it.each([
		'',
		'static/drives.js',
		'static/drives.css',
		'fonts/Inter-Regular.ttf',
		'api/drives',
		'api/tuning',
		'api/drives/000002d8--5850d3ea5c',
		'api/drives/000002d8--5850d3ea5c/steering/3'
	])('allows %j', (path) => expect(isViewerPath(path)).toBe(true));

	it.each([
		'..',
		'../input',
		'../stream',
		'static/../../input.js',
		'static/drives.py',
		'fonts/Inter-Regular.js',
		'fonts/../input.ttf',
		'static/..%2f..%2finput',
		'api/../../stats',
		'api/',
		'api//stats',
		'/stats',
		'static/drives.js\n',
		'static\\..\\stats',
		'api/drives?x',
		'anything-else'
	])('blocks %j', (path) => expect(isViewerPath(path)).toBe(false));
});
