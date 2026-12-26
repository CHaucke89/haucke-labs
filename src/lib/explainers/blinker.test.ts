import { describe, expect, it } from 'vitest';
import { assistAvailable, resumes, simulateBlinkerPause, type BlinkerClip } from './blinker.ts';

type Golden = {
	explainer: string;
	dt: number;
	minSpeed: number;
	isMetric: boolean;
	cases: { reengageDelay: number; paused: number[] }[];
};

const clips = import.meta.glob<BlinkerClip>(['./data/blinker-*.json', '!./data/*.golden.json'], {
	eager: true,
	import: 'default'
});
const goldens = import.meta.glob<Golden>('./data/blinker-*.golden.json', { eager: true, import: 'default' });

describe.each(Object.entries(clips))('%s', (path, clip) => {
	const golden = goldens[path.replace(/\.json$/, '.golden.json')];

	it('has a golden file from the extractor', () => {
		expect(golden, `run extract.py clip again; it writes ${path.replace(/\.json$/, '.golden.json')}`).toBeDefined();
	});

	it('has one sample per timestamp in every signal', () => {
		for (const key of ['vEgo', 'steeringAngleDeg', 'leftBlinker', 'rightBlinker', 'enabled', 'latActive'] as const) {
			expect(clip[key], key).toHaveLength(clip.t.length);
		}
	});

	it('matches the Python BlinkerPauseLateral at every delay setting', () => {
		expect(golden.minSpeed).toBe(clip.recorded.minSpeed);
		for (const { reengageDelay, paused } of golden.cases) {
			const port = simulateBlinkerPause(
				clip,
				{ minSpeed: golden.minSpeed, reengageDelay, isMetric: golden.isMetric },
				golden.dt
			);
			expect(port.paused.map(Number), `delay ${reengageDelay} s`).toEqual(paused);
		}
	});
});

describe('assistAvailable', () => {
	const pausedDrive: BlinkerClip = {
		version: 1,
		explainer: 'blinker-delay',
		hz: 1,
		commit: null,
		recorded: { enabled: true, minSpeed: 20, reengageDelay: 2, isMetric: false },
		t: [0, 1, 2, 3, 4, 5],
		vEgo: Array(6).fill(5),
		steeringAngleDeg: Array(6).fill(0),
		leftBlinker: [0, 1, 0, 0, 0, 0],
		rightBlinker: Array(6).fill(0),
		steeringPressed: Array(6).fill(0),
		enabled: Array(6).fill(0),
		latActive: [1, 0, 0, 0, 1, 0]
	};

	it('counts the car’s own blinker pause, but not other times assist was off', () => {
		expect(assistAvailable(pausedDrive)).toEqual([true, true, true, true, true, false]);
	});

	it('ignores the blinker pause when the setting was off', () => {
		const off = { ...pausedDrive, recorded: { ...pausedDrive.recorded, enabled: false } };
		expect(assistAvailable(off)).toEqual([true, false, false, false, true, false]);
	});
});

describe('simulateBlinkerPause', () => {
	const dt = 0.05;
	const clip = {
		leftBlinker: [...Array(20).fill(1), ...Array(100).fill(0)],
		rightBlinker: Array(120).fill(0),
		vEgo: Array(120).fill(5)
	};

	it('holds the pause after the signal goes off, then counts down', () => {
		const { paused, timer } = simulateBlinkerPause(clip, { minSpeed: 20, reengageDelay: 2, isMetric: false }, dt);
		expect(paused.slice(0, 20).every(Boolean)).toBe(true);
		// Repeated float subtraction lands just under zero on the 40th step, so it ends one step early, like the Python.
		expect(paused.slice(20).filter(Boolean)).toHaveLength(39);
		expect(timer[19]).toBe(2);
		expect(timer.at(-1)).toBe(0);
	});

	it('never pauses above the minimum speed', () => {
		const fast = { ...clip, vEgo: Array(120).fill(30) };
		expect(simulateBlinkerPause(fast, { minSpeed: 20, reengageDelay: 3, isMetric: false }, dt).paused).not.toContain(true);
	});

	it('reads the minimum speed in km/h when metric', () => {
		// 5 m/s is 18 km/h and 11.2 mph
		const settings = (isMetric: boolean) => ({ minSpeed: 15, reengageDelay: 0, isMetric });
		expect(simulateBlinkerPause(clip, settings(false), dt).paused[0]).toBe(true);
		expect(simulateBlinkerPause(clip, settings(true), dt).paused[0]).toBe(false);
	});

	it('finds where the signal goes off and lateral resumes', () => {
		const { paused } = simulateBlinkerPause(clip, { minSpeed: 20, reengageDelay: 1, isMetric: false }, dt);
		expect(resumes(clip, paused)).toEqual([{ blinkerOff: 20, resume: 39 }]);
	});
});
