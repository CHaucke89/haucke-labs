---
title: Watching the post-blinker delay on a real drive
date: 2026-12-20
description: An interactive replay of two slow turns from my car, with sunnypilot's blinker pause logic running in your browser on the recorded data.
tags: [openpilot, Python, TypeScript, Svelte]
draft: false
---

sunnypilot can pause steering assist while the turn signal is on below a set speed, so the car doesn't fight you through a turn. When the signal turns off, steering assist used to come back right away. That's often mid-turn, with the wheel still turned and the car not yet pointing down the new road. I added a setting that waits a few seconds after the signal turns off before steering assist resumes, and it was merged into sunnypilot.

That's easier to see than to describe, so here are two back-to-back turns from my own car. Drag across the chart to step through it, and move the sliders to see what other settings would have done.

<div data-explainer="blinker-delay" data-clip="blinker-delay">
<p>Loading the chart…</p>
<noscript><p>This interactive chart needs JavaScript.</p></noscript>
</div>

## What you're looking at

The speed, steering wheel and turn signal rows, plus the bottom row, are what the car recorded. The rows marked *simulated* come from sunnypilot's `BlinkerPauseLateral` logic, ported to TypeScript and run on the recorded speed and turn signal every time you move a slider.

The simulation is open loop. Moving the slider changes when steering assist *would* have resumed, but the rest of the drive stays as recorded, because the car really drove it with the delay it was set to.

## How the clip was made

A small tool in cloudypilot reads the drive log, keeps a short allowlist of signals, resamples them to 20 Hz and writes them out as JSON. It never reads GPS, cameras or anything that identifies the car. It also refuses clips from the first minute of a drive, which would start near where the car was parked.

The same tool runs the real Python class on the clip at every delay setting and saves the results. The site's tests check the TypeScript port against those results step by step, so the browser version can't drift from the code that actually runs in the car.
