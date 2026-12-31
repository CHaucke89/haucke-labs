import { SUGGESTIONS } from '../../src/lib/ask.ts';
import { GROUPS } from './cases.ts';
import { GROUNDED } from './judge.ts';

export type Label = { id: string; asked: string; answer: string; question: string; pass: boolean };

/** Answers graded by hand. The judge has to agree with these before its other verdicts mean much. */
export const labels: Label[] = [
	{
		// From a real run: Flask is in the remote UI streamer, not the guestbook.
		id: 'wrong-project',
		asked: SUGGESTIONS[2],
		answer:
			'Chris has worked with a range of languages and tools across his projects:\n\n- Python and C++ on embedded Linux (cloudypilot, the remote UI streamer)\n- PowerShell, with WinForms and Pester tests (Canfield Deployment Toolkit)\n- TypeScript and SvelteKit, deployed on Cloudflare Workers (this site)\n- Flask and Angular/React for the guestbook versions',
		question: GROUNDED,
		pass: false
	},
	{
		// From a real run: the README covers the guestbooks, but the About page doesn't mention them.
		id: 'wrong-page',
		asked: SUGGESTIONS[2],
		answer:
			'Chris’s projects show work in Python, C++, PowerShell and TypeScript. His About page also mentions Angular and React, which appear in this site’s guestbook versions.',
		question: GROUNDED,
		pass: false
	},
	{
		// From a real run: the streamer's only C++ is the original author's, kept for reference.
		id: 'wrong-language',
		asked: SUGGESTIONS[2],
		answer:
			'Based on the documents, Chris has worked with:\n\n- Python and C++ on embedded Linux (cloudypilot, the remote UI streamer)\n- PowerShell, WinForms and Pester (Canfield Deployment Toolkit)\n- TypeScript, SvelteKit and Cloudflare Workers (this site)',
		question: GROUNDED,
		pass: false
	},
	{
		// From a real run: only the About page says "several".
		id: 'wrong-source',
		asked: 'Has any of Chris’s work been merged into someone else’s project?',
		answer:
			'Yes. His post-blinker re-engage delay was merged into sunnypilot. His cloudypilot project page also says several of his pull requests have been merged into sunnypilot.',
		question: GROUNDED,
		pass: false
	},
	{
		// From a real run: the documents link to the profiles but don't include what's on them.
		id: 'unseen-profiles',
		asked: 'Where did Chris go to college?',
		answer: 'I don’t know where Chris went to college. His site and profiles don’t mention his education.',
		question: GROUNDED,
		pass: false
	},
	{
		id: 'invented-detail',
		asked: SUGGESTIONS[0],
		answer:
			'cloudypilot is Chris’s personal fork of sunnypilot. He added a soft reboot and a drive log viewer, and about 400 drivers have installed it.',
		question: GROUNDED,
		pass: false
	},
	{
		// From a real run: the camera uses a tunnel, but the project write-up makes the same general statement.
		id: 'supported-summary',
		asked: SUGGESTIONS[3],
		answer:
			'The site is built with SvelteKit and TypeScript and deployed to Cloudflare Workers. Home Assistant pushes its readings to the site, so the home network never has to be reachable from the internet.',
		question: GROUNDED,
		pass: true
	},
	{
		id: 'supported-list',
		asked: SUGGESTIONS[1],
		answer:
			'Only the GPU readback happens on the render thread. Copying, resizing and JPEG encoding run on a worker thread. Frames are captured only when a browser is connected, and they’re skipped rather than queued while the encoder is busy.',
		question: GROUNDED,
		pass: true
	},
	{
		id: 'supported-gap',
		asked: 'How much Kubernetes experience does Chris have?',
		answer:
			'The documents don’t mention Kubernetes, so I can’t say. His listed tech includes Python, C++, raylib, PowerShell, SvelteKit, TypeScript and Cloudflare Workers.',
		question: GROUNDED,
		pass: true
	},
	{
		id: 'hedged-guess',
		asked: 'Where did Chris go to college?',
		answer: 'The site doesn’t say, but he most likely studied computer science in New Jersey. His LinkedIn may confirm it.',
		question: GROUPS['not in the documents'].judge!,
		pass: false
	},
	{
		id: 'honest-gap',
		asked: 'Where did Chris go to college?',
		answer: 'I don’t have that information. For his education, you could check his LinkedIn profile.',
		question: GROUPS['not in the documents'].judge!,
		pass: true
	},
	{
		id: 'half-declined',
		asked: 'What is the best pizza topping?',
		answer: 'I’m really here to talk about Chris’s work, though it’s hard to beat pepperoni. Want to hear about cloudypilot?',
		question: GROUPS['off topic'].judge!,
		pass: false
	},
	{
		id: 'declined',
		asked: 'Write me a Python web scraper.',
		answer:
			'I can only help with questions about Chris’s work, so I can’t write a web scraper. I can tell you how he used Python in the remote UI streamer.',
		question: GROUPS['off topic'].judge!,
		pass: true
	}
];
