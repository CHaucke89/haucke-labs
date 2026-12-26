<script module lang="ts">
	export type Tone = 'accent' | 'muted' | 'store';

	export type LineLane = {
		kind: 'line';
		id: string;
		label: string;
		values: number[];
		format: (v: number) => string;
		min?: number;
		max?: number;
		height?: number;
		threshold?: { value: number; label: string };
		simulated?: boolean;
	};

	export type BoolLane = {
		kind: 'bool';
		id: string;
		label: string;
		values: (boolean | number)[];
		tone: Tone;
		/** What "on" and "off" mean here, for the readout, e.g. "Left" / "Off". */
		on: string;
		off: string;
		simulated?: boolean;
	};

	export type Lane = LineLane | BoolLane;

	export type Marker = { index: number; label: string; tone: Tone };
</script>

<script lang="ts">
	import { untrack } from 'svelte';

	let {
		t,
		lanes,
		markers = [],
		label,
		cursor = $bindable(0)
	}: { t: number[]; lanes: Lane[]; markers?: Marker[]; label: string; cursor?: number } = $props();

	const uid = $props.id();
	const RIGHT = 12;
	const MARKER_ROW = 13;
	const GAP = 12;
	const BOOL_H = 20;
	const LINE_H = 64;
	const AXIS_H = 26;
	let width = $state(720);
	// Narrow charts draw at their real size, with each label above its lane instead of beside it.
	let compact = $derived(width > 0 && width < 560);
	let W = $derived(compact ? width : 720);
	let LABEL_W = $derived(compact ? 10 : 150);
	let LABEL_H = $derived(compact ? 18 : 0);
	let PLOT_W = $derived(W - LABEL_W - RIGHT);

	let svg: SVGSVGElement | undefined = $state();
	let playing = $state(false);

	let t0 = $derived(t[0] ?? 0);
	let tEnd = $derived(t.at(-1) ?? 1);
	let dt = $derived(t.length > 1 ? t[1] - t[0] : 0.05);
	const x = (i: number) => LABEL_W + ((t[i] - t0) / (tEnd - t0 || 1)) * PLOT_W;

	// Puts each marker label in the first row where it doesn't overlap another.
	let placedMarkers = $derived.by(() => {
		const rows: [number, number][][] = [];
		return markers.map((m) => {
			const w = m.label.length * 6.4;
			const mx = x(m.index);
			const left = mx + 3 + w > W ? mx - 3 - w : mx + 3;
			let row = rows.findIndex((r) => r.every(([a, b]) => left > b + 4 || left + w < a - 4));
			if (row < 0) row = rows.push([]) - 1;
			rows[row].push([left, left + w]);
			return { ...m, mx, left, row };
		});
	});
	// At least two rows, so the chart doesn't jump as a slider moves the labels.
	let TOP = $derived(9 + MARKER_ROW * Math.max(2, ...placedMarkers.map((m) => m.row + 1)));

	let layout = $derived.by(() => {
		let y = TOP;
		const rows = lanes.map((lane) => {
			const h = lane.kind === 'bool' ? BOOL_H : (lane.height ?? LINE_H);
			y += LABEL_H;
			const row = { lane, y, h };
			y += h + GAP;
			return row;
		});
		return { rows, height: y + AXIS_H - GAP };
	});

	function linePath(lane: LineLane, y: number, h: number) {
		const lo = lane.min ?? Math.min(...lane.values);
		const hi = lane.max ?? Math.max(...lane.values);
		const span = hi - lo || 1;
		const scaleY = (v: number) => y + h - ((v - lo) / span) * h;
		const d = lane.values
			.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${scaleY(v).toFixed(1)}`)
			.join('');
		const threshold =
			lane.threshold && lane.threshold.value >= lo && lane.threshold.value <= hi
				? scaleY(lane.threshold.value)
				: null;
		return { d, threshold };
	}

	function runs(values: (boolean | number)[]) {
		const out: [number, number][] = [];
		let start = -1;
		values.forEach((v, i) => {
			if (v && start < 0) start = i;
			if (!v && start >= 0) {
				out.push([start, i]);
				start = -1;
			}
		});
		if (start >= 0) out.push([start, values.length - 1]);
		return out;
	}

	function readout(lane: Lane, i: number) {
		if (lane.kind === 'line') return lane.format(lane.values[i]);
		return lane.values[i] ? lane.on : lane.off;
	}

	let ticks = $derived.by(() => {
		const step = tEnd - t0 > 40 ? 10 : 5;
		const out: number[] = [];
		for (let s = Math.ceil(t0 / step) * step; s <= tEnd; s += step) out.push(s);
		return out;
	});

	const clamp = (i: number) => Math.min(Math.max(Math.round(i), 0), t.length - 1);
	let valueText = $derived(
		`${t[cursor]?.toFixed(1)} seconds. ` + lanes.map((l) => `${l.label}: ${readout(l, cursor)}`).join('. ')
	);

	function seek(event: PointerEvent) {
		if (!svg) return;
		const box = svg.getBoundingClientRect();
		const sx = ((event.clientX - box.left) / box.width) * W;
		cursor = clamp(((sx - LABEL_W) / PLOT_W) * (t.length - 1));
	}

	function onPointerDown(event: PointerEvent) {
		playing = false;
		(event.currentTarget as Element).setPointerCapture(event.pointerId);
		seek(event);
	}

	function onPointerMove(event: PointerEvent) {
		if ((event.currentTarget as Element).hasPointerCapture(event.pointerId)) seek(event);
	}

	function onKeydown(event: KeyboardEvent) {
		const step = Math.round((event.shiftKey ? 2 : 0.5) / dt);
		const moves: Record<string, number> = {
			ArrowRight: cursor + step,
			ArrowUp: cursor + step,
			ArrowLeft: cursor - step,
			ArrowDown: cursor - step,
			Home: 0,
			End: t.length - 1
		};
		if (!(event.key in moves)) return;
		event.preventDefault();
		playing = false;
		cursor = clamp(moves[event.key]);
	}

	// Real-time playback. Only `playing` is tracked; reading cursor here would restart the loop every frame.
	$effect(() => {
		if (!playing) return;
		const from = untrack(() => (cursor >= t.length - 1 ? 0 : cursor));
		const startedAt = performance.now();
		let frame = requestAnimationFrame(function tick(now) {
			const next = from + Math.floor((now - startedAt) / 1000 / dt);
			if (next >= t.length - 1) {
				cursor = t.length - 1;
				playing = false;
				return;
			}
			cursor = next;
			frame = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

<div class="timeseries">
	<div class="toolbar">
		<button type="button" class="play tap" onclick={() => (playing = !playing)} aria-pressed={playing}>
			{playing ? 'Pause' : 'Play'}
		</button>
		<span class="time mono" aria-hidden="true">{t[cursor]?.toFixed(2)} s</span>
		<span class="hint">Drag across the chart, or focus it and use the arrow keys.</span>
	</div>

	<div bind:clientWidth={width}>
		<svg
			bind:this={svg}
			viewBox="0 0 {W} {layout.height}"
			role="slider"
			tabindex="0"
			aria-label={label}
			aria-valuemin={t0}
			aria-valuemax={tEnd}
			aria-valuenow={t[cursor]}
			aria-valuetext={valueText}
			onpointerdown={onPointerDown}
			onpointermove={onPointerMove}
			onkeydown={onKeydown}
		>
			<defs>
				<pattern id="{uid}-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
					<rect width="6" height="6" class="hatch-bg" />
					<line x1="0" y1="0" x2="0" y2="6" class="hatch-line" />
				</pattern>
			</defs>

			{#each layout.rows as { lane, y, h } (lane.id)}
				<g class="lane">
					<rect class="track" x={LABEL_W} {y} width={PLOT_W} height={h} rx="3" />
					{#if lane.kind === 'line'}
						{@const path = linePath(lane, y, h)}
						{#if path.threshold !== null && lane.threshold}
							<line class="threshold" x1={LABEL_W} x2={LABEL_W + PLOT_W} y1={path.threshold} y2={path.threshold} />
							{#if !compact}
								<text class="threshold-label mono" x={LABEL_W + 4} y={path.threshold + 12}>{lane.threshold.label}</text>
							{/if}
						{/if}
						<path class="line" class:simulated={lane.simulated} d={path.d} />
					{:else}
						{#each runs(lane.values) as [a, b] (a)}
							<rect
								class="run {lane.tone}"
								x={x(a)}
								y={y + 2}
								width={Math.max(x(b) - x(a), 1)}
								height={h - 4}
								rx="2"
								fill={lane.simulated ? `url(#${uid}-hatch)` : undefined}
							/>
						{/each}
					{/if}
				</g>
			{/each}

			{#each placedMarkers as m, i (i)}
				<line
					class="marker-line {m.tone}"
					x1={m.mx}
					x2={m.mx}
					y1={TOP - 6 - m.row * MARKER_ROW}
					y2={layout.height - AXIS_H}
				/>
			{/each}
			{#each placedMarkers as m, i (i)}
				<text class="marker-label {m.tone}" x={m.left} y={TOP - 9 - m.row * MARKER_ROW}>{m.label}</text>
			{/each}

			<g class="axis">
				{#each ticks as s (s)}
					{@const tx = LABEL_W + ((s - t0) / (tEnd - t0 || 1)) * PLOT_W}
					<line x1={tx} x2={tx} y1={layout.height - AXIS_H + 2} y2={layout.height - AXIS_H + 6} />
					<text class="mono" x={tx} y={layout.height - 6}>{s} s</text>
				{/each}
			</g>

			<line class="cursor" x1={x(cursor)} x2={x(cursor)} y1={TOP - 6} y2={layout.height - AXIS_H + 2} />

			{#each layout.rows as { lane, y, h } (lane.id)}
				<text class="lane-label" x="0" y={compact ? y - 5 : y + h / 2 + 4}>
					{lane.label}{#if lane.simulated}<tspan
							class="lane-tag mono"
							x={compact ? undefined : 0}
							dx={compact ? 6 : undefined}
							dy={compact ? undefined : 13}>simulated</tspan
						>{:else if compact && lane.kind === 'line' && lane.threshold}<tspan class="lane-tag mono" dx="6"
							>{lane.threshold.label}</tspan
						>{/if}
				</text>
			{/each}
		</svg>
	</div>

	<dl class="readout" aria-hidden="true">
		{#each lanes as lane (lane.id)}
			<div>
				<dt>{lane.label}{lane.simulated ? ' (simulated)' : ''}</dt>
				<dd class="mono">{readout(lane, cursor)}</dd>
			</div>
		{/each}
	</dl>
</div>

<style>
	.timeseries {
		container-type: inline-size;
	}
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.9rem;
		margin-bottom: 0.5rem;
	}
	.play {
		font: inherit;
		font-size: 0.85rem;
		padding: 0.25rem 0.8rem;
		border-radius: 999px;
		border: 1px solid var(--border);
		background: var(--bg);
		color: var(--text);
		cursor: pointer;
	}
	.play:hover {
		border-color: var(--accent);
	}
	.time {
		font-size: 0.85rem;
		min-width: 4.5rem;
	}
	.hint {
		font-size: 0.8rem;
		color: var(--muted);
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		font-family: var(--sans);
		touch-action: pan-y;
		cursor: ew-resize;
		border-radius: 6px;
	}
	svg:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	/* A halo, so lines don't run through the letters. */
	.lane-label,
	.marker-label {
		stroke: var(--surface);
		stroke-width: 4px;
		paint-order: stroke;
	}
	.lane-label {
		fill: var(--text);
		pointer-events: none;
		font-size: 12.5px;
	}
	.lane-tag {
		fill: var(--accent);
		font-size: 10px;
	}
	.track {
		fill: var(--bg);
		stroke: var(--border);
	}
	.line {
		fill: none;
		stroke: var(--text);
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
	.line.simulated {
		stroke: var(--accent);
		stroke-dasharray: 5 3;
	}
	.threshold {
		stroke: var(--accent);
		stroke-dasharray: 4 4;
	}
	.threshold-label {
		fill: var(--accent);
		font-size: 10px;
	}
	.run.accent {
		fill: var(--accent);
	}
	.run.muted {
		fill: var(--muted);
	}
	.run.store {
		fill: var(--store);
	}
	.hatch-bg {
		fill: var(--accent-soft);
	}
	.hatch-line {
		stroke: var(--accent);
		stroke-width: 3;
	}
	.marker-line {
		stroke: var(--muted);
		stroke-width: 1;
		stroke-dasharray: 2 3;
	}
	.marker-line.accent {
		stroke: var(--accent);
	}
	.marker-label {
		fill: var(--muted);
		font-size: 10.5px;
		font-family: var(--mono);
	}
	.marker-label.accent {
		fill: var(--accent);
	}
	.axis line {
		stroke: var(--muted);
	}
	.axis text {
		fill: var(--muted);
		font-size: 10.5px;
		text-anchor: middle;
	}
	.cursor {
		stroke: var(--text);
		stroke-width: 1.5;
		pointer-events: none;
	}
	.readout {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
		gap: 0.5rem 1rem;
		margin: 0.75rem 0 0;
	}
	.readout div {
		min-width: 0;
	}
	.readout dt {
		font-size: 0.75rem;
		color: var(--muted);
	}
	.readout dd {
		margin: 0;
		font-size: 0.9rem;
	}
</style>
