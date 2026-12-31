import { describe, expect, test } from 'vitest';
import { judge } from './judge.ts';
import { labels } from './labels.ts';

describe('the judge agrees with the hand-graded answers', () => {
	test.for(labels)('$id', async ({ asked, answer, question, pass }) => {
		const verdict = await judge([{ role: 'user', content: asked }], answer, question);
		expect(verdict.pass, verdict.reason).toBe(pass);
	});
});
