<script lang="ts">
	import TimeSeries, { type Lane, type Marker } from '#lib/components/TimeSeries.svelte';
	import { assistAvailable, firstOn, MS_TO_KPH, MS_TO_MPH, resumes, simulateBlinkerPause, type BlinkerClip } from './blinker.ts';

	let { clip }: { clip: BlinkerClip } = $props();

	const MAX_DELAY_S = 10;
	const MAX_MIN_SPEED = 60;
	// Past this, the wheel is still clearly turned when steering assist comes back.
	const MID_TURN_DEG = 30;

	let recorded = $derived(clip.recorded);
	let unit = $derived(recorded.isMetric ? 'km/h' : 'mph');
	let toUnit = $derived(recorded.isMetric ? MS_TO_KPH : MS_TO_MPH);

	// Start from what the car was set to on the drive; a change of clip resets the controls.
	let delay = $derived(recorded.reengageDelay);
	let minSpeed = $derived(recorded.minSpeed);
	let cursor = $state(0);

	let sim = $derived(
		simulateBlinkerPause(clip, { minSpeed, reengageDelay: delay, isMetric: recorded.isMetric }, 1 / clip.hz)
	);
	let available = $derived(assistAvailable(clip));
	let simulatedAssist = $derived(available.map((a, i) => a && !sim.paused[i]));
	let blinker = $derived(clip.leftBlinker.map((l, i) => (l !== clip.rightBlinker[i] ? 1 : 0)));
	let events = $derived(resumes(clip, sim.paused));
	// A signal that comes on during the countdown extends the same pause, so only the last signal-off counts.
	let pauses = $derived(events.filter((e, i) => e.resume !== events[i + 1]?.resume));

	const seconds = (i: number) => `${clip.t[i].toFixed(1)} s`;
	const angleAt = (i: number) => Math.abs(clip.steeringAngleDeg[i]);
	let maxAngle = $derived(Math.max(10, ...clip.steeringAngleDeg.map(Math.abs)));
	let maxSpeed = $derived(Math.max(...clip.vEgo) * toUnit);

	let lanes: Lane[] = $derived([
		{
			kind: 'line',
			id: 'speed',
			label: 'Speed',
			values: clip.vEgo.map((v) => v * toUnit),
			format: (v) => `${v.toFixed(0)} ${unit}`,
			min: 0,
			max: Math.max(maxSpeed, minSpeed) * 1.1,
			threshold: { value: minSpeed, label: `pauses below ${minSpeed} ${unit}` }
		},
		{
			kind: 'line',
			id: 'angle',
			label: 'Steering wheel',
			values: clip.steeringAngleDeg,
			format: (v) => `${v.toFixed(0)}°`,
			min: -maxAngle,
			max: maxAngle,
			height: 52
		},
		{
			kind: 'bool',
			id: 'blinker',
			label: 'Turn signal',
			values: blinker,
			tone: 'store',
			on: 'On',
			off: 'Off'
		},
		{
			kind: 'line',
			id: 'timer',
			label: 'Delay countdown',
			values: sim.timer,
			format: (v) => `${v.toFixed(2)} s`,
			min: 0,
			max: Math.max(delay, 1),
			height: 30,
			simulated: true
		},
		{
			kind: 'bool',
			id: 'assist-sim',
			label: 'Steering assist',
			values: simulatedAssist,
			tone: 'accent',
			on: 'Steering',
			off: 'Paused',
			simulated: true
		},
		{
			kind: 'bool',
			id: 'assist-rec',
			label: 'Steering assist, recorded',
			values: clip.latActive,
			tone: 'muted',
			on: 'Steering',
			off: 'Paused'
		}
	]);

	let markers: Marker[] = $derived(
		events.flatMap((e) => [
			{ index: e.blinkerOff, label: 'signal off', tone: 'muted' as const },
			...(pauses.includes(e) && e.resume !== null && e.resume !== e.blinkerOff
				? [{ index: e.resume, label: 'resumes', tone: 'accent' as const }]
				: [])
		])
	);

	let story = $derived.by(() => {
		if (!pauses.length) return `At ${minSpeed} ${unit}, the turn signal never pauses steering assist in this clip.`;
		const parts = pauses.map((e) => {
			const off = `signal off at ${seconds(e.blinkerOff)}`;
			if (e.resume === null) return `${off}, still paused at the end of the clip`;
			const angle = angleAt(e.resume);
			const midTurn = angle > MID_TURN_DEG ? ', still partway through the turn' : '';
			return `${off}, steering assist back at ${seconds(e.resume)} with the wheel at ${angle.toFixed(0)}°${midTurn}`;
		});
		const joined =
			events.length > pauses.length
				? ' The second signal comes on before the first delay runs out, so steering assist stays paused through both turns.'
				: '';
		return `With a ${delay} s delay: ${parts.join('; ')}.${joined}`;
	});

	let recordedResume = $derived.by(() => {
		const e = events[0];
		const i = e ? firstOn(clip.latActive, e.blinkerOff) : null;
		return i === null ? null : { at: seconds(i), angle: angleAt(i).toFixed(0) };
	});

	function reset() {
		delay = recorded.reengageDelay;
		minSpeed = recorded.minSpeed;
	}
</script>

<figure class="explainer">
	<figcaption>
		<span class="title">Post-blinker re-engage delay</span>
		<span class="caption">
			Two slow turns from a real drive. Change the settings to replay sunnypilot's blinker pause logic on it.
		</span>
	</figcaption>

	{#if clip.synthetic}
		<p class="synthetic" role="note">
			<strong>Sample data.</strong> This clip is synthetic, made for building the chart. A real drive replaces it
			before this is published.
		</p>
	{/if}

	<div class="controls">
		<label>
			<span>Post-blinker delay <output class="mono">{delay} s</output></span>
			<input type="range" min="0" max={MAX_DELAY_S} step="1" bind:value={delay} />
		</label>
		<label>
			<span>Pause below <output class="mono">{minSpeed} {unit}</output></span>
			<input type="range" min="0" max={MAX_MIN_SPEED} step="5" bind:value={minSpeed} />
		</label>
		<button
			type="button"
			class="tap"
			onclick={reset}
			disabled={delay === recorded.reengageDelay && minSpeed === recorded.minSpeed}
		>
			Back to the drive's settings
		</button>
	</div>

	<p class="story" aria-live="polite">{story}</p>

	<TimeSeries t={clip.t} {lanes} {markers} bind:cursor label="Drive timeline" />

	<details class="as-text">
		<summary class="tap">Read the chart as text</summary>
		<ul>
			<li>
				The clip is {clip.t.at(-1)?.toFixed(0)} s long. Speed peaks at {maxSpeed.toFixed(0)}
				{unit}, and the wheel turns up to {maxAngle.toFixed(0)}°.
			</li>
			{#each events as e, i (i)}
				<li>
					Turn signal off at {seconds(e.blinkerOff)}. Simulated with a {delay} s delay and a {minSpeed}
					{unit} minimum: {e.resume === null
						? 'steering assist stays paused to the end of the clip.'
						: `steering assist resumes at ${seconds(e.resume)}, wheel at ${angleAt(e.resume).toFixed(0)}°.`}
				</li>
			{/each}
			{#if recordedResume}
				<li>
					On the drive itself, with a {recorded.reengageDelay} s delay, steering assist resumed at {recordedResume.at},
					wheel at {recordedResume.angle}°.
				</li>
			{/if}
		</ul>
	</details>

	<p class="footnote">
		Rows marked <em>simulated</em> run a TypeScript port of sunnypilot's <code>BlinkerPauseLateral</code> on the
		recorded speed and turn signal. It's checked step by step against the Python. The drive itself doesn't change:
		speed, steering and the recorded row are what the car did with a {recorded.reengageDelay} s delay and a {recorded.minSpeed}
		{unit} minimum{recorded.enabled ? '' : ', with the blinker pause turned off'}.{#if clip.commit}{' '}Recorded on cloudypilot <code>{clip.commit}</code>.{/if}
	</p>
</figure>

<style>
	.explainer {
		margin: 2rem 0;
		padding: 1.25rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 12px;
	}
	figcaption {
		display: grid;
		gap: 0.25rem;
		margin-bottom: 1rem;
	}
	.title {
		font-weight: 700;
	}
	.caption {
		color: var(--muted);
		font-size: 0.925rem;
	}
	.synthetic {
		margin: 0 0 1rem;
		padding: 0.6rem 0.9rem;
		border-radius: 8px;
		border: 1px dashed var(--accent);
		background: var(--accent-soft);
		font-size: 0.9rem;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.75rem 1.5rem;
	}
	.controls label {
		display: grid;
		gap: 0.3rem;
		font-size: 0.875rem;
	}
	.controls span {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
	}
	.controls input[type='range'] {
		width: 13rem;
		accent-color: var(--accent);
	}
	@media (pointer: coarse) {
		.controls input[type='range'] {
			height: 2.75rem;
		}
	}
	.controls button {
		font: inherit;
		font-size: 0.8rem;
		padding: 0.3rem 0.8rem;
		border-radius: 999px;
		border: 1px solid var(--border);
		background: var(--bg);
		color: var(--text);
		cursor: pointer;
	}
	.controls button:disabled {
		color: var(--muted);
		cursor: default;
	}
	.story {
		min-height: 3em;
		margin: 1rem 0;
		padding: 0.75rem 1rem;
		border-radius: 8px;
		background: var(--bg);
		border: 1px solid var(--border);
	}
	.as-text {
		margin-top: 1rem;
		font-size: 0.9rem;
	}
	.as-text summary {
		cursor: pointer;
		color: var(--muted);
	}
	.footnote {
		margin: 1rem 0 0;
		font-size: 0.8rem;
		color: var(--muted);
	}
</style>
