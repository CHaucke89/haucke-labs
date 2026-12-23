import { redirect } from '@sveltejs/kit';
import { isOwner } from '#lib/comma.ts';
import { commaFetch } from '#lib/server/comma.ts';
import type { PageServerLoad } from './$types';

export const prerender = false;

const CHECK_TIMEOUT_MS = 8_000;

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	if (!locals.user) return { state: 'signed-out' as const };
	if (!isOwner(locals.user)) return { state: 'not-owner' as const };

	const res = await commaFetch('', CHECK_TIMEOUT_MS);
	if (typeof res === 'string') return { state: res };
	await res.body?.cancel();
	// Reachable, but without the viewer: an older build, or a tunnel path that doesn't match.
	if (!res.ok) return { state: 'missing' as const };
	redirect(303, '/comma/drives/');
};
