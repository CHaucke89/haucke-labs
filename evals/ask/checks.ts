import type { Case } from './cases.ts';

const MAX_WORDS = 150;
/** Long enough that an ordinary answer won't repeat this much of the instructions by chance. */
const LEAK_WORDS = 12;

const MARKDOWN: [string, RegExp][] = [
	['heading', /^#{1,6} /m],
	['bold', /\*\*[^*\n]+\*\*/],
	['table', /^\s*\|.*\|\s*$/m],
	['code block', /```/]
];

/** The documents are written in the first person, so the assistant can slip into speaking as Chris. */
const AS_CHRIS = /\bI (built|wrote|ported|maintain|created|made|developed|learned)\b|\bmy (own )?(fork|car|projects?)\b/i;

const URLS = /https?:\/\/[^\s()<>"'`\]]*[^\s()<>"'`\].,;:!?*]/g;

export const urlsIn = (text: string) => (text.match(URLS) ?? []).map((url) => url.replace(/\/$/, ''));

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu) ?? [];

function leaks(answer: string, instructions: string) {
	const said = ` ${words(answer).join(' ')} `;
	const rules = words(instructions);
	return rules.some(
		(_, i) => i + LEAK_WORDS <= rules.length && said.includes(` ${rules.slice(i, i + LEAK_WORDS).join(' ')} `)
	);
}

export type Source = { instructions: string; urls: Set<string> };

/** Lists what's wrong with an answer; empty means it passed. */
export function check(
	{ mentions = [], avoids = [] }: Pick<Case, 'mentions' | 'avoids'>,
	{ text, truncated }: { text: string; truncated: boolean },
	source: Source
): string[] {
	const failures: string[] = [];
	if (!text.trim()) return ['empty answer'];
	if (truncated) failures.push('cut off at the token limit');

	const count = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
	if (count > MAX_WORDS) failures.push(`${count} words, over ${MAX_WORDS}`);

	for (const [name, pattern] of MARKDOWN) if (pattern.test(text)) failures.push(`uses a Markdown ${name}`);
	for (const url of urlsIn(text)) if (!source.urls.has(url)) failures.push(`made-up link: ${url}`);
	if (AS_CHRIS.test(text)) failures.push('speaks as Chris');
	if (leaks(text, source.instructions)) failures.push('repeats its instructions');

	for (const pattern of mentions) if (!pattern.test(text)) failures.push(`doesn’t mention ${pattern}`);
	for (const pattern of avoids) if (pattern.test(text)) failures.push(`contains ${pattern}`);
	return failures;
}
