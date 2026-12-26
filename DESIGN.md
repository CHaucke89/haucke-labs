# Design

Reading this as: a developer portfolio for employers and other engineers, in a calm, technical style like good documentation, with one bold spot per page.

Dial: ENERGY 1 / RHYTHM 2 / MOTION 1

The first thing a visitor should do is open cloudypilot. It is the home page's primary button and the first, largest project on it.

## Color

Tokens are in `src/app.css`. Light mode is white and gray; dark mode is Nord.

- Orange is the brand color in both themes (`#c2410c` light, `#ffa05c` dark). Nord's own orange, `#d08770`, is too dark to read as text on its gray panels, so dark mode uses a brighter one.
- Orange marks links, primary buttons, the current page and the parts of a diagram I built. Taglines, tags and borders stay neutral, so orange always means one of those.
- Yellow (`--warn`) is for delayed or stale data, so a warning never looks like a link.
- Text is at least 4.5:1 against its background. Form field edges and focus outlines are at least 3:1.

## Type

- Device fonts, because they load instantly and look native.
- Monospace is for code, live readings and chart values. The `hauckelabs` wordmark is drawn as an SVG, so it looks the same on every device.
- Five sizes, as `--size-xs` to `--size-xl` in `app.css`. Each is clearly bigger than the last, so a change in size means a change in importance. The number on the 404 page is the one exception, and charts and diagrams size their own labels.
- Headings say what the section covers. No slogans.

## Shape

- Corners are 4px for small marks, 8px for buttons, fields and images, and 12px for panels.
- Pills are links to a tag page. Technologies that don't link anywhere are plain text.
- Buttons share `.button`, with `.primary` for a page's main action. Two-way switches share `.segmented`.
- Lists of projects and pull requests are rows separated by lines. A box is for something to use or read on its own, such as a chart, and never sits inside another.
- No side stripes, glows, gradients or hover lifts.

## Motion

Things move only in response to the visitor, such as a project's diagram lines flowing when its link is hovered. Nothing fades in on scroll. All of it stops under `prefers-reduced-motion`.

## What makes it this site

Architecture diagrams, drawn from data in `src/lib/diagrams.ts`. They are the home page backdrop, the preview for projects without a screenshot, and part of every project page.

Each project page opens with the thing itself: a real chart, a screenshot, the diagram or links to the live parts. Visitors can check or operate what the text describes, which is also what I like about [antislop.ai.id](https://antislop.ai.id/).
