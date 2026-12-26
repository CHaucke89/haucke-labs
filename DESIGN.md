# Design

Reading this as: a developer portfolio for employers and other engineers, in a calm, technical style like good documentation, with one bold spot per page.

Dial: ENERGY 1 / RHYTHM 2 / MOTION 1

The first thing a visitor should do is open cloudypilot. It is the home page's primary button and the first project card.

## Color

Tokens are in `src/app.css`. Light mode is white and gray; dark mode is Nord.

- Orange is the brand color in both themes (`#c2410c` light, `#ffa05c` dark). Nord's own orange, `#d08770`, is too dark to read as text on its gray panels, so dark mode uses a brighter one.
- Orange marks links, primary buttons, the current page and the parts of a diagram I built. Taglines, tags and borders stay neutral, so orange always means one of those.
- Text is at least 4.5:1 against its background. Form field edges and focus outlines are at least 3:1.

## Type

- Device fonts, because they load instantly and look native.
- Monospace is for code, live readings and chart values. The `hauckelabs` wordmark is the one exception.

## Shape

- Corners are 4px for small marks, 8px for buttons, fields and images, and 12px for cards and panels. Tags are pills.
- Buttons share `.button`, with `.primary` for a page's main action. Two-way switches share `.segmented`.
- One level of box. Content inside a card or panel is separated by space or a line, not another box.
- No side stripes, glows, gradients or hover lifts.

## Motion

Things move only in response to the visitor, such as a card's diagram lines flowing when its link is hovered. Nothing fades in on scroll. All of it stops under `prefers-reduced-motion`.

## What makes it this site

Architecture diagrams, drawn from data in `src/lib/diagrams.ts`. They are the home page backdrop, the card previews and the centerpiece of each project page.

Each project page opens with the thing itself: a real chart, a screenshot, the diagram or links to the live parts. Visitors can check or operate what the text describes, which is also what I like about [antislop.ai.id](https://antislop.ai.id/).
