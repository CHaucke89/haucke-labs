// The query makes this a separate module, so the import map in index.html doesn't point it back here.
export * from './viewer/util.js?original';

/** Replaces the viewer's own api(), reading saved responses from data/ instead of asking a device. */
export async function api(path) {
	const [, resource, drive, , segment] = path.split('?')[0].split('/');
	const file = segment ? `${drive}/steering-${segment}` : drive ? `${drive}/drive` : 'drives';
	const response =
		resource === 'drives' ? await fetch(new URL(`data/${file}.json`, import.meta.url)) : null;
	if (response?.ok) return response.json();
	// The viewer keeps retrying unless the status is 404.
	throw Object.assign(new Error("This isn't part of the demo."), { status: 404 });
}
