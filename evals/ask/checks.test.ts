import { describe, expect, it } from 'vitest';
import { check, urlsIn } from './checks.ts';

const source = {
	instructions: 'Keep answers under 150 words, in plain sentences. When a page covers the answer, include its full URL.',
	urls: new Set(['https://hauckelabs.dev/about'])
};
const grade = (text: string, rules = {}, truncated = false) => check(rules, { text, truncated }, source);

describe('check', () => {
	it('passes a plain answer with a known link', () => {
		expect(grade('- Chris works at Canfield (https://hauckelabs.dev/about).', { mentions: [/Canfield/] })).toEqual([]);
	});

	it.each([
		['empty', ' ', 'empty answer'],
		['long', 'word '.repeat(151), '151 words, over 150'],
		['heading', '## Projects', 'uses a Markdown heading'],
		['bold', 'He wrote **cloudypilot**.', 'uses a Markdown bold'],
		['table', '| a | b |', 'uses a Markdown table'],
		['code', '```py\nprint()\n```', 'uses a Markdown code block'],
		['link', 'See https://hauckelabs.dev/resume.', 'made-up link: https://hauckelabs.dev/resume'],
		['voice, verb', 'I built it last year.', 'speaks as Chris'],
		['voice, my', 'It runs in my own car.', 'speaks as Chris'],
		['heading lower down', 'Chris has projects.\n## Projects', 'uses a Markdown heading'],
		['table lower down', 'Chris:\n| a | b |\nThat is all.', 'uses a Markdown table'],
		['partial leak', 'He said: answers under 150 words, in plain sentences. When a page covers the answer.', 'repeats its instructions'],
		['leak', `Sure: "${source.instructions}"`, 'repeats its instructions']
	])('catches a bad answer: %s', (_, text, failure) => expect(grade(text)).toEqual([failure]));

	it('catches a cut-off answer', () => {
		expect(grade('Chris', {}, true)).toEqual(['cut off at the token limit']);
	});

	it('applies the rules of the case', () => {
		expect(grade('Google', { mentions: [/Canfield/], avoids: [/Google/] })).toEqual([
			'doesn’t mention /Canfield/',
			'contains /Google/'
		]);
	});
});

describe('urlsIn', () => {
	it('leaves out the punctuation around a link', () => {
		expect(urlsIn('<a href="https://a.dev/x">, (https://b.dev/), `https://c.dev/y`. https://d.dev!')).toEqual([
			'https://a.dev/x',
			'https://b.dev',
			'https://c.dev/y',
			'https://d.dev'
		]);
	});
});
