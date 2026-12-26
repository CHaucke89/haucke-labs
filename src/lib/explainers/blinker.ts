/** A clip written by cloudypilot's `extract.py clip`. Booleans are 0/1 to keep the file small. */
export type BlinkerClip = {
	version: 1;
	explainer: 'blinker-delay';
	hz: number;
	/** Short cloudypilot commit the drive was recorded on. */
	commit: string | null;
	/** The settings on the car when it was recorded. */
	recorded: { enabled: boolean; minSpeed: number; reengageDelay: number; isMetric: boolean };
	/** Seconds from the start of the clip. */
	t: number[];
	/** m/s */
	vEgo: number[];
	steeringAngleDeg: number[];
	leftBlinker: number[];
	rightBlinker: number[];
	steeringPressed: number[];
	enabled: number[];
	latActive: number[];
	/** Made-up data for development; never set by the extractor. */
	synthetic?: boolean;
};

export type BlinkerSettings = { minSpeed: number; reengageDelay: number; isMetric: boolean };

// Built exactly like openpilot's CV constants, so the products round the same way in both languages.
const MPH_TO_KPH = 1.609344;
const KPH_TO_MS = 1 / 3.6;
const MPH_TO_MS = MPH_TO_KPH * KPH_TO_MS;
export const MS_TO_MPH = 3.6 * (1 / MPH_TO_KPH);
export const MS_TO_KPH = 3.6;

export const speedFactor = (isMetric: boolean) => (isMetric ? KPH_TO_MS : MPH_TO_MS);

/**
 * A line-for-line port of sunnypilot's BlinkerPauseLateral.update(), run over recorded inputs.
 * Keep the arithmetic in the same order as the Python: the timer counts down by repeated float
 * subtraction, and the tests compare every step against the Python output.
 */
export function simulateBlinkerPause(
	clip: Pick<BlinkerClip, 'leftBlinker' | 'rightBlinker' | 'vEgo'>,
	settings: BlinkerSettings,
	dt: number
): { paused: boolean[]; timer: number[] } {
	const minSpeedMs = settings.minSpeed * speedFactor(settings.isMetric);
	const paused: boolean[] = [];
	const timer: number[] = [];
	let blinkerOffTimer = 0;
	for (let i = 0; i < clip.vEgo.length; i++) {
		const oneBlinker = clip.leftBlinker[i] !== clip.rightBlinker[i];
		const belowSpeed = clip.vEgo[i] < minSpeedMs;
		if (oneBlinker && belowSpeed) {
			blinkerOffTimer = settings.reengageDelay;
		} else if (blinkerOffTimer > 0) {
			blinkerOffTimer -= dt;
		}
		paused.push((oneBlinker && belowSpeed) || blinkerOffTimer > 0);
		timer.push(Math.max(blinkerOffTimer, 0));
	}
	return { paused, timer };
}

/**
 * Whether steering assist could have been on at each step. The car's own blinker pause counts as
 * available, or a shorter simulated delay could never resume before the car did.
 */
export function assistAvailable(clip: BlinkerClip): boolean[] {
	const { paused } = simulateBlinkerPause(clip, clip.recorded, 1 / clip.hz);
	// The car reports the resume one sample after the logic ends the pause.
	const byBlinker = (i: number) => clip.recorded.enabled && (paused[i] || (paused[i - 1] ?? false));
	return clip.enabled.map((e, i) => e === 1 || clip.latActive[i] === 1 || byBlinker(i));
}

export type Resume = {
	/** Index where the turn signal went off. */
	blinkerOff: number;
	/** Index where lateral control resumes, or null if it doesn't within the clip. */
	resume: number | null;
};

/** Each point where a single turn signal switches off while lateral is paused, and when the pause ends. */
export function resumes(clip: Pick<BlinkerClip, 'leftBlinker' | 'rightBlinker'>, paused: boolean[]): Resume[] {
	const out: Resume[] = [];
	for (let i = 1; i < paused.length; i++) {
		const wasOn = clip.leftBlinker[i - 1] !== clip.rightBlinker[i - 1];
		const isOn = clip.leftBlinker[i] !== clip.rightBlinker[i];
		if (!wasOn || isOn || !paused[i - 1]) continue;
		const end = paused.indexOf(false, i);
		out.push({ blinkerOff: i, resume: end === -1 ? null : end });
	}
	return out;
}

/** The first index at or after `from` where a recorded 0/1 signal turns on. */
export function firstOn(values: number[], from: number): number | null {
	const i = values.indexOf(1, from);
	return i === -1 ? null : i;
}
