// Rerun after changing a project or post's name, tagline or tags; requirements are in the README.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { projects } from '../src/lib/projects.ts';
import { WORDMARK } from '../src/lib/wordmark.ts';
import { ogImagePath, readPost } from './posts.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const ogDir = join(root, 'static', 'og');
const postsDir = join(root, 'src', 'posts');
const posts = readdirSync(postsDir)
	.filter((f) => f.endsWith('.md'))
	.map((f) => readPost(readFileSync(join(postsDir, f), 'utf8'), f));

// The dark theme in src/app.css.
const ACCENT = '#ffa05c';
const BG = '#2e3440';
const TEXT = '#eceff4';
const MUTED = '#b4bccb';
const SANS = "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

function which(name) {
	try {
		return execFileSync('which', [name], { encoding: 'utf8' }).trim();
	} catch {
		return '';
	}
}

const chrome =
	process.env.CHROME ||
	['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map(which).find(Boolean);
if (!chrome) throw new Error('Chrome not found. Set CHROME=/path/to/chrome and try again.');

const escape = (s) =>
	s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Stops lines breaking inside words like "real-time".
const keepHyphenatedWords = (s) => s.replace(/\w+(?:-\w+)+/g, '<span class="nw">$&</span>');

function card({ title, subtitle, topics, url }) {
	return `<!doctype html><html><head><meta charset="utf-8"><style>
	* { margin: 0; box-sizing: border-box; }
	html, body { width: 1200px; height: 630px; overflow: hidden; }
	body { background: ${BG}; color: ${TEXT}; font-family: ${SANS}; padding: 64px 80px 60px;
		display: flex; flex-direction: column; }
	.brand { align-self: flex-start; height: 24px; }
	main { margin-block: auto; }
	.nw { white-space: nowrap; }
	h1 { font-size: 80px; line-height: 1.05; font-weight: 800; letter-spacing: -0.02em; }
	p { margin-top: 24px; font-size: 36px; line-height: 1.3; color: ${MUTED}; max-width: 980px; }
	footer { display: flex; justify-content: space-between; align-items: baseline; gap: 24px;
		font-size: 24px; color: ${MUTED}; }
	.url { color: ${ACCENT}; white-space: nowrap; }
	</style></head><body>
	<svg class="brand" viewBox="${WORDMARK.viewBox}">
		<path d="${WORDMARK.haucke}" fill="${TEXT}" /><path d="${WORDMARK.labs}" fill="${ACCENT}" />
	</svg>
	<main><h1>${escape(title)}</h1><p>${keepHyphenatedWords(escape(subtitle))}</p></main>
	<footer><div>${escape(topics.join(', '))}</div>
	<div class="url">${escape(url)}</div></footer>
	</body></html>`;
}

function icon() {
	// Full-bleed square: iOS rounds the corners itself.
	const svg = readFileSync(join(root, 'src/lib/assets/favicon.svg'), 'utf8').replace('rx="7"', 'rx="0"');
	return `<!doctype html><html><head><style>
	* { margin: 0; } html, body { width: 180px; height: 180px; overflow: hidden; }
	svg { display: block; width: 180px; height: 180px; }
	</style></head><body>${svg}</body></html>`;
}

const jobs = [
	{
		out: join(ogDir, 'home.png'),
		size: '1200,630',
		html: card({
			title: 'Christopher Haucke',
			subtitle:
				'Open source projects: driver-assistance software, real-time UI streaming and Windows deployment tooling.',
			topics: projects.map((p) => p.name),
			url: 'hauckelabs.dev'
		})
	},
	...projects.map((p) => ({
		out: join(ogDir, `${p.slug}.png`),
		size: '1200,630',
		html: card({ title: p.name, subtitle: p.tagline, topics: p.tech, url: 'hauckelabs.dev' })
	})),
	...posts.map((p) => ({
		out: join(root, 'static', ogImagePath(p.slug)),
		size: '1200,630',
		html: card({ title: p.title, subtitle: p.description, topics: p.tags, url: 'hauckelabs.dev/blog' })
	})),
	{ out: join(root, 'static', 'apple-touch-icon.png'), size: '180,180', html: icon() }
];

mkdirSync(ogDir, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'og-'));
const sandbox = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
const pngquant = which('pngquant');

try {
	for (const [i, job] of jobs.entries()) {
		const page = join(tmp, `${i}.html`);
		writeFileSync(page, job.html);
		execFileSync(
			chrome,
			[
				'--headless',
				...sandbox,
				'--disable-gpu',
				'--hide-scrollbars',
				'--force-device-scale-factor=1',
				`--window-size=${job.size}`,
				`--screenshot=${job.out}`,
				pathToFileURL(page).href
			],
			{ stdio: 'ignore' }
		);
		if (pngquant) {
			execFileSync(pngquant, ['--force', '--skip-if-larger', '--ext', '.png', '--quality', '70-95', job.out]);
		}
		console.log(job.out.slice(root.length));
	}
} finally {
	rmSync(tmp, { recursive: true, force: true });
}
