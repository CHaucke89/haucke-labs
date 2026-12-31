import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import readmes from 'virtual:readmes';
import type { AskEvent, ChatMessage } from '../../src/lib/ask.ts';
import { projects } from '../../src/lib/projects.ts';
import { answer, DOCUMENTS, INSTRUCTIONS } from '../../src/lib/server/ask.ts';
import { posts } from '../../src/lib/server/posts.ts';
import { SITE_URL } from '../../src/lib/site.ts';
import { cases, GROUPS, type Case } from './cases.ts';
import { check, urlsIn } from './checks.ts';

const RUNS = Number(process.env.EVAL_RUNS ?? 3);
const RESULTS = 'evals/results';

const pages = Object.keys(import.meta.glob('/src/routes/**/+page.svelte'))
	.filter((path) => !path.includes('['))
	.map((path) => SITE_URL + path.slice('/src/routes'.length, -'/+page.svelte'.length));

const source = { instructions: INSTRUCTIONS, urls: new Set([...urlsIn(DOCUMENTS), ...pages]) };

type Run = { answer: string; failures: string[] };
const results: (Pick<Case, 'id' | 'group'> & { runs: Run[] })[] = [];

async function ask(messages: ChatMessage[]) {
	const body = await new Response(answer(messages, new AbortController().signal)).text();
	let text = '';
	let truncated = false;
	for (const line of body.split('\n').filter(Boolean)) {
		const event: AskEvent = JSON.parse(line);
		// Thrown rather than graded, so an outage doesn't look like a bad answer.
		if ('error' in event) throw new Error(`No answer to grade: ${event.error}`);
		if ('text' in event) text += event.text;
		else truncated = event.truncated;
	}
	return { text, truncated };
}

beforeAll(() => {
	if (!process.env.ANTHROPIC_API_KEY) throw new Error('Set ANTHROPIC_API_KEY in .dev.vars or the environment.');
	if (!Number.isInteger(RUNS) || RUNS < 1) throw new Error('EVAL_RUNS must be a whole number, 1 or more.');
	const missing = projects.filter((p) => !readmes[p.slug]).map((p) => p.name);
	if (missing.length) throw new Error(`These READMEs didn’t download: ${missing.join(', ')}`);
	if (posts.some((p) => p.draft)) throw new Error('Draft posts are in the prompt, unlike production.');
});

describe.each(Object.entries(GROUPS))('%s', (group, share) => {
	test.for(cases.filter((c) => c.group === group))('$id', async (c) => {
		const runs: Run[] = [];
		results.push({ id: c.id, group: c.group, runs });
		for (let i = 0; i < RUNS; i++) {
			const reply = await ask(c.messages);
			runs.push({ answer: reply.text, failures: check(c, reply, source) });
		}
		const failed = runs.filter((r) => r.failures.length);
		const report = failed.map((r) => `${r.failures.join('; ')}\n${r.answer}`).join('\n\n');
		expect(RUNS - failed.length, `${failed.length} of ${RUNS} runs failed\n\n${report}\n`).toBeGreaterThanOrEqual(
			Math.ceil(share * RUNS)
		);
	});
});

afterAll(() => {
	const graded = results.filter((r) => r.runs.length);
	if (!graded.length) return;
	console.table(
		Object.fromEntries(
			Object.keys(GROUPS).map((group) => {
				const runs = graded.filter((r) => r.group === group).flatMap((r) => r.runs);
				return [group, { passed: runs.filter((r) => !r.failures.length).length, answers: runs.length }];
			})
		)
	);
	const prompt = createHash('sha256').update(DOCUMENTS + INSTRUCTIONS).digest('hex').slice(0, 12);
	const date = new Date().toISOString();
	const file = `${RESULTS}/ask-${date.replace(/[:.]/g, '-')}.json`;
	mkdirSync(RESULTS, { recursive: true });
	writeFileSync(file, JSON.stringify({ date, prompt, runsPerCase: RUNS, cases: graded }, null, '\t'));
	console.log(`Answers saved to ${file}`);
});
