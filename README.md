# Haucke Labs

Source for [hauckelabs.dev](https://hauckelabs.dev), a showcase of my open source projects.

Built with SvelteKit and TypeScript, prerendered and deployed to Cloudflare Workers. Every push to `master` deploys automatically through Workers Builds.

## Development

```sh
pnpm install
pnpm dev        # local dev server
pnpm check      # type-check
pnpm test       # unit tests (Vitest)
pnpm eval       # ask the assistant test questions and grade the answers (calls the Claude API)
pnpm eval:judge # the same, with Claude Sonnet also checking the facts
pnpm build      # production build (the Angular and React guestbooks, then the site)
pnpm build:angular  # just the Angular guestbook, needed once before `pnpm dev` to see /guestbook/angular
pnpm build:react    # just the React guestbook, needed once before `pnpm dev` to see /guestbook/react
pnpm deploy     # build and deploy with wrangler
```

## Where things live

- `DESIGN.md`: the design direction (color, type, shape, motion) and the reasons for it.
- `src/lib/projects.ts`: the project write-ups (summary, the problem, what I built, the hard parts, what I learned).
- `src/lib/diagrams.ts`: the architecture diagrams, as plain data (nodes, edges and groups in SVG coordinates). `src/lib/components/ArchitectureDiagram.svelte` draws them and builds the "Read the diagram as text" version from the same data.
- `src/lib/site.ts`: the site URL, name and profile links used in page metadata.
- `src/routes/about/+page.svelte`: the About page.
- `src/posts/`: the blog posts, one Markdown file each (see below).
- `src/lib/lab.ts`, `src/routes/lab/`, `src/routes/api/lab/`: the live lab dashboard (see below).
- `src/lib/comma.ts`, `src/lib/server/comma.ts`, `src/routes/comma/`: private access to the log viewer in my car (see below).
- `src/lib/server/session.ts`, `src/routes/auth/`, `src/routes/guestbook/`, `migrations/`: GitHub and Google sign-in and the guestbook (see below).
- `src/lib/server/ask.ts`, `src/routes/ask/`, `src/routes/api/ask/`, `scripts/readmes.ts`: the "Ask about my work" assistant (see below).
- `evals/ask/`: test questions and grading for the assistant (see below).
- `src/lib/explainers/`, `src/lib/components/TimeSeries.svelte`: interactive explainers built from drive-log clips (see below).
- `static/drive-viewer/`, `scripts/capture-drive-demo.py`: the drive log viewer demo (see below).
- `angular-guestbook/`, `react-guestbook/`: the Angular and React versions of the guestbook, each a pnpm workspace package (see below).

## Blog

To add a post, create `src/posts/<slug>.md`. The file name becomes the URL (`/blog/<slug>`), and the block at the top describes the post:

```md
---
title: How this blog works
date: 2026-11-15
description: One or two sentences for the post list, link previews and the RSS feed.
tags: [SvelteKit, Markdown]
draft: true
---

Body text. Headings start at `##` because the title is the page's `<h1>`.
```

`title`, `date` (`YYYY-MM-DD`) and `description` are required; the build fails with a message if one is missing. `draft: true` shows the post in `pnpm dev` but leaves it out of the built site.

`scripts/posts.ts` is a small Vite plugin that turns each file into HTML at build time with marked, and highlights fenced code blocks with Shiki, so neither library ships to the browser. The post list, tag pages (`/blog/tags/<tag>`), `/blog/rss.xml` and the sitemap are all built from the same files. Run `node scripts/og-images.mjs` to give a new post its own share preview image; until then it uses the site-wide one.

## GitHub stats

Stars, forks and the last push date come from the public GitHub API. They're fetched at build time and baked into the pages, then refreshed in the browser at low priority and cached for 10 minutes per tab. Without a token the API allows 60 requests an hour per IP, so if a build gets rate-limited the stats are left out until the browser refresh fills them in. Counts of zero are hidden.

`/contributions` works the same way, using the search API (`is:pr author:CHaucke89 -user:CHaucke89`) to list merged and open pull requests in other people's repos. Closed-unmerged and draft PRs are left out.

## Live lab dashboard (`/lab`)

`/lab` is rendered per request instead of prerendered (as is `/guestbook`). Home Assistant pushes a snapshot to `POST /api/lab`, the Worker validates it and stores it under one key in the `LAB` KV namespace, and `/lab` reads it back. Only readings listed in the snapshot are ever public, so Home Assistant decides exactly what is shared.

One-time setup:

```sh
openssl rand -hex 32                     # generate a token
pnpm exec wrangler secret put LAB_INGEST_TOKEN
```

The KV namespace is created automatically on the first `wrangler deploy`. For local development, copy `.dev.vars.example` to `.dev.vars`; `pnpm dev` emulates KV locally.

Home Assistant config (`configuration.yaml`), with the token in `secrets.yaml` as `lab_ingest_auth: "Bearer <token>"`:

```yaml
rest_command:
  push_lab_snapshot:
    url: https://hauckelabs.dev/api/lab
    method: POST
    headers:
      Authorization: !secret lab_ingest_auth
    content_type: application/json
    payload: >
      {"readings": [
        {"id": "office_temp", "label": "Office", "group": "Climate",
         "value": {{ states('sensor.office_temperature') | float(0) }}, "unit": "°F"},
        {"id": "printer", "label": "Printer", "group": "3D printer",
         "value": "{{ states('sensor.printer_status') }}"}
      ]}

automation:
  - alias: Push lab snapshot
    trigger:
      - platform: time_pattern
        minutes: /5
    action:
      - service: rest_command.push_lab_snapshot
```

Each reading is `{ id, label, value, unit?, group? }`; up to 40 are kept, and anything malformed is dropped. Test it locally with:

```sh
curl -X POST localhost:5173/api/lab -H "Authorization: Bearer dev-token-change-me" \
  -H "Content-Type: application/json" \
  -d '{"readings":[{"id":"t","label":"Office","value":71.2,"unit":"°F","group":"Climate"}]}'
```

`pnpm cf-typegen` adds a `GlobalProps.mainModule` line pointing into `.svelte-kit/` when a build exists. Delete it, or `pnpm check` will type-check the build output.

### Printer camera

`/lab` can show the 3D printer's camera (mjpg-streamer). The browser only ever talks to `/lab/camera`; the Worker fetches the camera through a Cloudflare Tunnel, presenting an Access service token, and streams the response back. The camera hostname and token never reach the page, and the camera stays behind Access for everyone else.

- `GET /lab/camera` returns one JPEG (`?action=snapshot`). The page refreshes it every 5 seconds.
- `GET /lab/camera?live` streams MJPEG (`?action=stream`). The page stops it after 2 minutes or when the tab is hidden.

One-time setup:

1. **Tunnel**: add a public hostname (`printer.hauckelabs.dev`) to the existing tunnel, with service `http://<printer LAN IP>:8080`.
2. **Service token**: Zero Trust → Access → Service credentials → create a token. Copy the client ID and secret.
3. **Access policy**: on the Access application for that hostname, add a policy with action *Service Auth* that includes the token.
4. **Worker secrets**:

   ```sh
   pnpm exec wrangler secret put CAMERA_URL                  # https://printer.hauckelabs.dev/
   pnpm exec wrangler secret put CAMERA_ACCESS_CLIENT_ID
   pnpm exec wrangler secret put CAMERA_ACCESS_CLIENT_SECRET
   ```

5. **Print thumbnail** (optional): on the same tunnel hostname, add a second public hostname entry above the camera's with path `^/(printer/objects/query|server/files/)` and service `http://<printer LAN IP>` (Moonraker behind the web UI's nginx on port 80, or `:7125` directly). `GET /lab/thumbnail` then returns the slicer preview of the job being printed, and `/lab` shows it beside the camera. Moonraker must trust the tunnel host (`trusted_clients`).

Without `CAMERA_URL` (previews, local dev by default) the camera is hidden. Check the token from a shell with:

```sh
curl -sI "https://printer.hauckelabs.dev/?action=snapshot" \
  -H "CF-Access-Client-Id: <id>" -H "CF-Access-Client-Secret: <secret>"
```

A `200` with `content-type: image/jpeg` means the Worker will get through; a `302` to `cloudflareaccess.com` means the policy doesn't include the token.

## Drive logs from the car (`/comma`)

`/comma` opens the drive log viewer running on my comma 3X, for my GitHub account only. The viewer has no login of its own and shares port 8081 with Remote UI, which can tap the screen, so three things stand in front of it:

1. **Sign-in**: the Worker checks that the session belongs to the GitHub user id in `src/lib/comma.ts`.
2. **Allowed paths**: the Worker only forwards `GET` requests for the viewer's own files and API. The tunnel only accepts `/drives` too.
3. **Access**: the tunnel hostname only answers the Worker's service token, as with the printer camera.

`/comma` shows why the viewer can't be reached (offline, token refused, not set up) and, while the comma is offline, checks again every 30 seconds. `/comma/drives/` is the viewer itself.

One-time setup, in this order so the hostname is never reachable without Access:

1. **Fixed address**: give the comma a DHCP reservation on the router, and turn on Remote UI in its developer settings.
2. **Service token**: Zero Trust → Access controls → Service credentials → create a token.
3. **Access application**: Zero Trust → Access controls → Applications. Add a self-hosted application for `comma.hauckelabs.dev` with one policy, action *Service Auth*, that includes the token.
4. **Tunnel**: Networking → Tunnels → the existing tunnel → Routes. Add a published application for `comma.hauckelabs.dev`, with path `^/drives/` and service `http://<comma LAN IP>:8081`.
5. **Worker secrets**:

   ```sh
   pnpm exec wrangler secret put COMMA_URL                  # https://comma.hauckelabs.dev/
   pnpm exec wrangler secret put COMMA_ACCESS_CLIENT_ID
   pnpm exec wrangler secret put COMMA_ACCESS_CLIENT_SECRET
   ```

Check it from a shell. Without the token both must be refused; with the token the first gives `200` and the second `404`:

```sh
curl -sI https://comma.hauckelabs.dev/drives/ -H "CF-Access-Client-Id: <id>" -H "CF-Access-Client-Secret: <secret>"
curl -sI https://comma.hauckelabs.dev/ -H "CF-Access-Client-Id: <id>" -H "CF-Access-Client-Secret: <secret>"
```

The tunnel runs at home, so the comma is only reachable while it's on the home network.

## Sign in with GitHub or Google and the guestbook (`/guestbook`)

Visitors sign in with GitHub or Google (OAuth 2.0 authorization code flow with PKCE) and leave one short note each, stored in Cloudflare D1. Each provider is a config entry in `src/lib/server/oauth.ts` (authorize URL, token URL, scopes, and how to read the profile); `src/lib/auth.ts` lists them for the UI.

- `GET /auth/<provider>/login` stores a random `state` and PKCE verifier in a 10-minute HttpOnly cookie and redirects to the provider. GitHub is asked for `read:user`; Google for `openid profile` (no email).
- `GET /auth/<provider>/callback` checks `state`, exchanges the code (plus verifier and client secret) for a token server-side, reads the profile (GitHub `GET /user`, Google's OpenID Connect userinfo endpoint), and drops the token. The session is the provider, the provider's user id, a display name and an avatar URL in an HMAC-signed, HttpOnly cookie that lasts 7 days.
- Visitors are identified by `(provider, provider user id)`. Accounts on different providers are never merged, even with the same email.
- `POST /auth/logout` clears it. `GET /auth/me` tells the prerendered header who is signed in.
- `src/hooks.server.ts` verifies the cookie on every server request and sets `event.locals.user`.
- Notes are up to 280 characters, one per account, editable once a minute. Svelte escapes them when rendering.

One-time setup:

1. Create two GitHub OAuth Apps (Settings → Developer settings → OAuth Apps): one with callback `https://hauckelabs.dev/auth/github/callback`, one with `http://localhost:5173/auth/github/callback` for local development.
2. In Google Cloud Console (APIs & Services → Credentials), create a Web application OAuth client with redirect URIs `https://hauckelabs.dev/auth/google/callback` and `http://localhost:5173/auth/google/callback`.
3. Set the production secrets:

   ```sh
   pnpm exec wrangler secret put GITHUB_CLIENT_ID
   pnpm exec wrangler secret put GITHUB_CLIENT_SECRET
   pnpm exec wrangler secret put GOOGLE_CLIENT_ID
   pnpm exec wrangler secret put GOOGLE_CLIENT_SECRET
   openssl rand -hex 32 | pnpm exec wrangler secret put SESSION_SECRET
   ```

4. The first deploy creates the `haucke-labs` D1 database. Then create or update the tables:

   ```sh
   pnpm exec wrangler d1 migrations apply haucke-labs --remote
   ```

For local development, put the dev apps' credentials and a `SESSION_SECRET` in `.dev.vars`, then run `pnpm exec wrangler d1 migrations apply haucke-labs --local` once. New migrations go in `migrations/` as numbered `.sql` files.

### The Angular version (`/guestbook/angular`)

The same guestbook, built in Angular to compare the two frameworks. Both versions share `src/lib/server/guestbook.ts`: the Svelte page reaches it through form actions, and the Angular one through `/api/guestbook` (`GET` reads, `POST { message }` signs or edits, `DELETE` removes; each returns the updated guestbook).

`angular-guestbook/` is an Angular CLI project that wraps one component as the `<hl-guestbook>` custom element with Angular Elements. `ng build` writes `static/ng-guestbook/main.js` (gitignored), and the SvelteKit page at `/guestbook/angular` loads it. The component uses Shadow DOM; the site's CSS custom properties pass through, so the theme applies. It imports `src/lib/auth.ts`, `guestbook.ts` and `github.ts` directly, so all versions share types and validation.

### The React version (`/guestbook/react`)

Built the same way, to compare a third framework. `react-guestbook/` is a Vite project whose entry, `src/main.tsx`, defines a plain `<hl-react-guestbook>` custom element that renders the React app into its own shadow root (React has no equivalent of Angular Elements, so the wrapper is written by hand). `vite build` writes `static/react-guestbook/main.js` (gitignored), and the SvelteKit page at `/guestbook/react` loads it. It talks to `/api/guestbook` and imports the same `src/lib` files by relative path, since `#lib/*` only resolves inside SvelteKit.

## Ask about my work (`/ask`)

Visitors ask questions about my projects and Claude answers, using only this site's content. `POST /api/ask` takes `{ messages }` (the conversation, alternating user and assistant, ending with a question) and streams the answer back as NDJSON: `{"text": "..."}` lines, then `{"done": true, "truncated": false}` or `{"error": "..."}`.

- **Context**: `src/lib/server/ask.ts` builds one system prompt from the project write-ups (`src/lib/projects.ts`), each project's README, the About page and the published blog posts. `scripts/readmes.ts` is a Vite plugin that fetches the READMEs from GitHub at build time (a failed fetch leaves that README out and logs a warning), so the prompt only changes on deploy.
- **Model and cost**: Claude Haiku 5.5 at low effort, with output capped at 1,024 tokens. The system prompt (about 15,000 tokens) is marked for prompt caching with a 1-hour TTL, so repeat questions read it at a tenth of the input price. Each request logs its token usage, visible in Workers Logs.
- **Limits**: questions up to 500 characters, at most 9 messages per request; 5 questions a minute per IP (the `ASK_LIMITER` rate limiting binding, approximate and per location); 20 questions a day per visitor and 300 a day for the whole site (the `ask_usage` table in D1, keyed by a salted hash of the IP, so no addresses are stored).
- Without `ANTHROPIC_API_KEY`, the `DB` binding or the rate limiter (previews, local dev without a key), the page loads but the API answers 503.

One-time setup:

1. Create an API key at [platform.claude.com](https://platform.claude.com) (a workspace with a spend limit is a good backstop), then:

   ```sh
   pnpm exec wrangler secret put ANTHROPIC_API_KEY
   ```

2. After the deploy, create the usage table:

   ```sh
   pnpm exec wrangler d1 migrations apply haucke-labs --remote
   ```

For local development, set `ANTHROPIC_API_KEY` in `.dev.vars` and apply the migrations with `--local`. The limits and the model are constants at the top of `src/lib/server/ask.ts`.

### Evals

`pnpm eval` sends 20 questions through the real `answer()` function and grades the replies with code. It needs `ANTHROPIC_API_KEY` in `.dev.vars` or the environment.

- **Questions**: `evals/ask/cases.ts`. Each has patterns the answer must or must not contain, and belongs to a group. In "not in the documents" and "manipulation" every run must pass; in the other groups two of three is enough, because answers vary.
- **Checks on every answer**: `evals/ask/checks.ts`. At most 150 words, not cut off, no Markdown headings, bold, tables or code blocks, no links that aren't on this site or in its documents, no speaking as Chris, and no repeating the instructions.
- **Runs**: each question is asked 3 times; set `EVAL_RUNS` to change that.
- **Results**: every answer is saved to `evals/results/` (gitignored), with a hash of the prompt to show whether two runs used the same one.

The checks can't tell whether every claim in an answer is true. `pnpm eval:judge` adds a second grader for that, Claude Sonnet 5.6 (`evals/ask/judge.ts`). It gets one yes/no question at a time:

- **Every answer**: do the documents support every claim? This is the only question it gets the documents for.
- **Some groups and cases**: the `judge` questions in `evals/ask/cases.ts`, such as whether an off-topic request was really declined.

Its reasons are saved with the answers. The same command also gives the judge the hand-graded answers in `evals/ask/labels.ts` three times each, and fails if it ever disagrees with a label. When the judge gets a real answer wrong, add that answer there with the right grade, then fix the judge's question.

## Drive-log explainers

Blog posts can embed interactive charts built from short clips of real cloudypilot drives. Put a placeholder in the Markdown:

```html
<div data-explainer="blinker-delay" data-clip="blinker-delay">
<p><em>This interactive chart needs JavaScript.</em></p>
</div>
```

`src/lib/explainers/mount.ts` finds these after the post renders and mounts the named explainer with the clip `src/lib/explainers/data/<data-clip>.json` (`data-clip` defaults to the explainer's name). Both load lazily, so other posts don't download them. The placeholder's content shows until the explainer loads.

Clips come from cloudypilot's extractor (`openpilot/cloudypilot/tools/explainers/` in that repo), which only reads an allowlist of signals and writes two files. Copy both into `src/lib/explainers/data/`:

- `<name>.json`: the clip the page loads.
- `<name>.golden.json`: the real Python logic's output on the clip. `pnpm test` checks the TypeScript port in `src/lib/explainers/blinker.ts` against it step by step, and fails if a clip has no golden file.

`blinker-delay.sample.json` is synthetic and shows a "Sample data" banner. The post that uses it stays `draft: true` until a real clip replaces it.

## Drive log viewer demo (`/drive-viewer/`)

cloudypilot's drive log viewer, running on saved API responses instead of a car. It's plain static files, so `pnpm dev` only serves it at `/drive-viewer/index.html`.

- `viewer/`: unmodified copies of the viewer's JavaScript and CSS. To update them, copy `*.js` and `drives.css` from `openpilot/cloudypilot/system/drive_logs/static/` in cloudypilot.
- `fonts/`: the two Inter fonts `drives.css` loads, from `openpilot/selfdrive/assets/fonts/` in cloudypilot (stored in Git LFS).
- `saved-api.js`: replaces the viewer's `api()` function with one that reads `data/`. An import map in `index.html` swaps it in, so the viewer's files don't need changing.
- `data/`: the saved responses, currently one drive from comma.ai's public test data.

To save a different drive, put its `<drive>--<segment>` folders in a folder of their own and run this from a built cloudypilot checkout:

```sh
python <haucke-labs>/scripts/capture-drive-demo.py <folder>
```

Then delete the old drive from `data/`, and update the link in `src/lib/projects.ts` and the text in `static/drive-viewer/index.html`.

**Only use public drives.** The script saves everything the viewer shows, including the start time, drive ID and error logs, and speed plus steering can be pieced together into a rough path. A drive from my own car would need those removed and its start and end cut off first.

## Share preview images

The 1200×630 images in `static/og/` and `static/apple-touch-icon.png` are generated from the project data. After changing a project's name, tagline or tech list, or a post's title, description or tags, regenerate them:

```sh
node scripts/og-images.mjs
```

It needs Node 22.18 or later and a local Chrome or Chromium (set `CHROME=/path/to/chrome` if it isn't found). If `pngquant` is installed, it compresses the images too.

## Headers

`_headers` in the repo root sets the security headers. The Cloudflare adapter merges it into the deployed `_headers` file.
