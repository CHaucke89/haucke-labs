import { mount, unmount, type Component } from 'svelte';
import type { Attachment } from 'svelte/attachments';

// Lazy, so a post only downloads the explainers and clips it uses.
const components: Record<string, () => Promise<{ default: Component<{ clip: never }> }>> = {
	'blinker-delay': () => import('./BlinkerDelayExplainer.svelte')
};
const clips = import.meta.glob(['./data/*.json', '!./data/*.golden.json'], { import: 'default' });

async function load(name: string, clipName: string) {
	const component = components[name];
	const clip = clips[`./data/${clipName}.json`];
	if (!component) throw new Error(`unknown explainer "${name}"`);
	if (!clip) throw new Error(`no clip src/lib/explainers/data/${clipName}.json`);
	const [{ default: Explainer }, data] = await Promise.all([component(), clip()]);
	return { Explainer, data };
}

/**
 * Mounts an explainer into each `<div data-explainer="name" data-clip="file">` in rendered Markdown.
 * `data-clip` defaults to the explainer's name. Whatever the div holds shows until the explainer loads.
 * Pass something that changes per post, so navigating between posts mounts the new post's explainers.
 */
export function explainers(_key: string): Attachment<HTMLElement> {
	return (node) => {
		let cancelled = false;
		const mounted: Record<string, unknown>[] = [];
		// Wait a microtask so a post-to-post navigation has swapped in the new {@html} first.
		queueMicrotask(() => {
			if (cancelled) return;
			for (const el of node.querySelectorAll<HTMLElement>('[data-explainer]')) {
				const name = el.dataset.explainer ?? '';
				load(name, el.dataset.clip ?? name)
					.then(({ Explainer, data }) => {
						if (cancelled) return;
						el.replaceChildren();
						el.dataset.ready = '';
						mounted.push(mount(Explainer, { target: el, props: { clip: data as never } }));
					})
					.catch((err) => {
						console.error(err);
						if (cancelled) return;
						el.dataset.ready = '';
						el.textContent = 'This interactive chart failed to load.';
					});
			}
		});
		return () => {
			cancelled = true;
			for (const m of mounted) unmount(m);
		};
	};
}
