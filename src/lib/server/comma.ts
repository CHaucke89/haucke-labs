import { env } from 'cloudflare:workers';
import type { CommaProblem } from '#lib/comma.ts';

/** Fetches a path under the comma's `/drives/` through its tunnel, or says why it couldn't. */
export async function commaFetch(path: string, timeoutMs: number): Promise<Response | CommaProblem> {
	const { COMMA_URL, COMMA_ACCESS_CLIENT_ID, COMMA_ACCESS_CLIENT_SECRET } = env;
	if (!COMMA_URL || !COMMA_ACCESS_CLIENT_ID || !COMMA_ACCESS_CLIENT_SECRET) return 'setup';

	let res: Response;
	try {
		res = await fetch(new URL(`/drives/${path}`, COMMA_URL), {
			headers: {
				'CF-Access-Client-Id': COMMA_ACCESS_CLIENT_ID,
				'CF-Access-Client-Secret': COMMA_ACCESS_CLIENT_SECRET
			},
			redirect: 'manual',
			// The tunnel can wait 30 s for a device that has dropped off the network.
			signal: AbortSignal.timeout(timeoutMs)
		});
	} catch {
		return 'offline';
	}
	// Access answers a bad token with a login redirect, 401 or 403. The viewer never sends any of those.
	if ((res.status >= 300 && res.status < 400) || res.status === 401 || res.status === 403) return 'refused';
	// Cloudflare's codes for a tunnel or device that doesn't answer. A plain 500 is the viewer's own.
	if (res.status >= 502) return 'offline';
	return res;
}
