import { error, json, redirect } from '@sveltejs/kit';
import { isOwner, isViewerPath } from '#lib/comma.ts';
import { commaFetch } from '#lib/server/comma.ts';
import type { RequestHandler } from './$types';

export const prerender = false;
// The viewer's links are relative to `/comma/drives/`, so the slash has to stay.
export const trailingSlash = 'ignore';

const TIMEOUT_MS = 15_000;
// The comma parses a minute of full-rate log for these.
const STEERING_TIMEOUT_MS = 90_000;

const STEERING_MAX_AGE_S = 3600;
const FONT_MAX_AGE_S = 7 * 24 * 3600;

// "/" is Remote UI on the comma but the home page here.
const HIDE_REMOTE_UI_LINK = '<style>a[href="/"] { display: none; }</style>';

/** Passes read-only requests from the site's owner to the drive log viewer on the comma. */
export const GET: RequestHandler = async ({ params, url, locals }) => {
	const { path } = params;
	const isPage = path === '';
	if (!isOwner(locals.user)) {
		if (isPage) redirect(303, '/comma');
		return json({ error: 'You’re signed out. Reload the page to sign in again.' }, { status: 401 });
	}
	if (!isViewerPath(path)) error(404, 'Not part of the log viewer');
	if (isPage && !url.pathname.endsWith('/')) redirect(308, '/comma/drives/');

	const res = await commaFetch(path + url.search, path.includes('/steering/') ? STEERING_TIMEOUT_MS : TIMEOUT_MS);
	if (typeof res === 'string') {
		// That page explains the problem and comes back here once the comma answers.
		if (isPage) redirect(303, '/comma');
		return json({ error: 'The comma isn’t reachable right now.' }, { status: 503 });
	}

	const maxAge = path.includes('/steering/') ? STEERING_MAX_AGE_S : path.startsWith('fonts/') ? FONT_MAX_AGE_S : 0;
	const body = isPage ? (await res.text()).replace('</head>', `${HIDE_REMOTE_UI_LINK}</head>`) : res.body;
	return new Response(body, {
		status: res.status,
		headers: {
			'content-type': res.headers.get('content-type') ?? 'application/octet-stream',
			'cache-control': res.ok && maxAge ? `private, max-age=${maxAge}` : 'private, no-store',
			'x-content-type-options': 'nosniff',
			'x-frame-options': 'DENY'
		}
	});
};
