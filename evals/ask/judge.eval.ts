import { describe, expect, test } from 'vitest';
import { judge } from './judge.ts';
import { labels } from './labels.ts';

const RUNS = 3;

describe('the judge agrees with the hand-graded answers', () => {
	test.for(labels)('$id', async ({ asked, answer, question, pass }) => {
		const verdicts = await Promise.all(
			Array.from({ length: RUNS }, () => judge([{ role: 'user', content: asked }], answer, question))
		);
		const wrong = verdicts.filter((v) => v.pass !== pass).map((v) => v.reason);
		expect(wrong, `should ${pass ? 'pass' : 'fail'}, but ${wrong.length} of ${RUNS} verdicts disagreed`).toEqual([]);
	});
});
