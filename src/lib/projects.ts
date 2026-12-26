export type Challenge = { title: string; body: string };

/** What a project page opens with, before the write-up. */
export type Lead =
	| {
			kind: 'image';
			src: string;
			/** Shown in dark mode in place of `src`. */
			dark?: string;
			width: number;
			height: number;
			alt: string;
			caption: string;
	  }
	| { kind: 'diagram' }
	| { kind: 'links'; title: string; items: { href: string; label: string; body: string }[] };

export type Project = {
	slug: string;
	name: string;
	tagline: string;
	summary: string;
	highlights: string[];
	tech: string[];
	repo: string;
	/** A page on this site where visitors can try part of the project. */
	demo?: { href: string; label: string };
	role: string;
	lead: Lead;
	problem: string[];
	built: string[];
	challenges: Challenge[];
	learned: string[];
};

export const projects: Project[] = [
	{
		slug: 'cloudypilot',
		name: 'cloudypilot',
		tagline: 'A driver-assistance fork of sunnypilot, tuned for HKG angle steering vehicles.',
		summary:
			'A personal fork of sunnypilot, itself a fork of comma.ai’s openpilot, the open source driver-assistance system. I maintain it against a fast-moving upstream and add controls and quality-of-life features for my own car.',
		highlights: [
			'Post-blinker lateral re-engage delay, later merged upstream into sunnypilot',
			'Soft reboot that restarts the software stack without a hardware reset',
			'Built-in remote UI streamer, toggled from developer settings',
			'Drive log viewer with steering charts, disengagements and errors, and a demo to try here',
			'Self-hosted installer at installer.hauckelabs.dev'
		],
		tech: ['Python', 'C++', 'raylib', 'Linux', 'GitHub Actions'],
		repo: 'https://github.com/CHaucke89/cloudypilot',
		demo: { href: '/drive-viewer/index.html#000002d8--5850d3ea5c', label: 'Try the drive log viewer' },
		role: 'Sole maintainer of the fork',
		lead: {
			kind: 'image',
			src: '/projects/drive-viewer-light.webp',
			dark: '/projects/drive-viewer-dark.webp',
			width: 1256,
			height: 496,
			alt: 'Steering angle chart from the drive log viewer. The actual angle follows the requested angle until 3:02, then swings to about -155 degrees with the driver steering.',
			caption: 'The drive log viewer on a public comma.ai test drive. The driver takes over at the vertical line (3:02), and the requested angle stops there.'
		},
		problem: [
			'openpilot and sunnypilot run on a dedicated device mounted in the car and handle steering and speed control on supported vehicles. They’re built for thousands of drivers, so a few settings I wanted for my own car didn’t exist, and some everyday tasks, like restarting the software, were clumsier than they needed to be.',
			'Both upstream projects move quickly. Any fork has to keep up with large, frequent changes without breaking the parts that matter for safety.'
		],
		built: [
			'cloudypilot adds its own layer on top of sunnypilot. Most of my changes live in a separate cloudypilot package that hooks into upstream code at a few clear points, so syncing with upstream stays manageable.',
			'Features include a fixed steering-ratio override in place of the learned value, a configurable low-voltage shutdown threshold, a soft reboot that restarts the software without the hardware-reset prompt, and a home screen that shows the active model and branch. The post-blinker re-engage delay I wrote was accepted into sunnypilot itself.',
			'It also ships with my remote UI streamer built in, so the car’s screen can be viewed and controlled from a phone or laptop on the same network. Builds come from a GitHub Actions workflow on a self-hosted runner, and anyone can install the fork from installer.hauckelabs.dev.',
			'The same server has a drive log viewer. It reads the logs on the device and shows when the system was engaged, why it disengaged, any errors, and how closely the car followed the requested steering. It’s new, and so far I’ve only tested it on recorded logs. The demo on this site runs the same viewer code on a drive from comma.ai’s public test data.'
		],
		challenges: [
			{
				title: 'Staying in sync with upstream',
				body: 'Every upstream sync can touch hundreds of files. Keeping my changes in their own package, with small and well-named hook points into upstream code, turned most syncs into a short review instead of a long merge-conflict session.'
			},
			{
				title: 'Changing safety-relevant code carefully',
				body: 'Some features touch steering control. I kept those changes narrow, left driver monitoring and engagement safety logic alone, wrote tests for new behavior like the soft reboot and the steering-ratio override, and documented the risks clearly for anyone installing the fork.'
			},
			{
				title: 'Remote control without remote risk',
				body: 'Streaming the UI is harmless, but accepting remote touch input while the car is driving is not. The stream server watches openpilot’s engagement state and refuses remote input whenever the system is engaged, so the driver always has sole control.'
			}
		],
		learned: [
			'How to work inside a large, unfamiliar codebase that I don’t control',
			'How to shape a change so an upstream project will accept it',
			'Writing software where a mistake has physical consequences'
		]
	},
	{
		slug: 'op-remote-ui',
		name: 'openpilot Remote UI Streamer',
		tagline: 'Stream and control an openpilot device from any browser',
		summary:
			'openpilot moved its UI from Qt/C++ to raylib/Python, which broke the community’s remote UI streamer. I ported it to the new stack: frames go from the render loop to a browser over WebSocket with no disk writes, and touch input flows back the other way.',
		highlights: [
			'Framebuffer capture and JPEG encoding straight from the raylib render loop',
			'Low-overhead hand-off through POSIX shared memory with a packed binary header',
			'Flask WebSocket server broadcasting to a canvas client, installable as a PWA',
			'Remote touch, drag and scroll injected by patching pyray input hooks'
		],
		tech: ['Python', 'raylib', 'WebSocket', 'Shared memory', 'Unix sockets'],
		repo: 'https://github.com/CHaucke89/op-remote-ui-raylib',
		role: 'Ported and extended an existing community project',
		lead: { kind: 'diagram' },
		problem: [
			'The comma device has a small touchscreen mounted on the windshield. A community tool by ecpp streamed that screen to a browser, which is very handy for changing settings or debugging without leaning into the car.',
			'When openpilot replaced its Qt/C++ interface with one built on raylib and Python, the original tool stopped working, because it relied on Qt APIs that no longer existed.'
		],
		built: [
			'I rewrote the capture and input sides for the new UI. Each frame is read from the raylib framebuffer, JPEG-encoded, and written into POSIX shared memory behind a small packed binary header. A separate Flask server reads that memory and broadcasts frames to any connected browser over WebSocket.',
			'In the other direction, the browser sends touch, drag and scroll events back to the server, which forwards them over a Unix socket to an injector inside the UI process. The injector patches pyray’s input functions so the UI sees remote input as if it came from the touchscreen.',
			'An install script sets everything up on the device. A later version, built into cloudypilot, adds adaptive streaming and can be installed as a phone app (PWA).'
		],
		challenges: [
			{
				title: 'Not slowing down the UI',
				body: 'The UI has to stay smooth while it’s being streamed. Only the GPU readback happens on the render thread; copying, resizing and JPEG encoding run on a worker thread. Frames are only captured when a browser is actually connected.'
			},
			{
				title: 'Torn and partial frames',
				body: 'The writer and reader share memory without locks, so early versions sometimes sent half-written frames. Now the streamer writes the image first and the header last, with a ready flag and timestamp, so the server only sends frames that are complete and new.'
			},
			{
				title: 'Adapting to the network',
				body: 'In the cloudypilot version, the browser reports how delayed frames are arriving. The streamer combines that with encode time and frame size into a single pressure score, then lowers JPEG quality, frame rate or resolution when the link struggles and recovers them when it clears.'
			}
		],
		learned: [
			'Inter-process communication with shared memory and Unix sockets',
			'Reading someone else’s design closely enough to port it to a different stack',
			'Profiling and trading off CPU, bandwidth and latency on a constrained device'
		]
	},
	{
		slug: 'canfield-deployment-toolkit',
		name: 'Canfield Deployment Toolkit',
		tagline: 'One GUI for every step of setting up a Windows imaging workstation',
		summary:
			'A Windows desktop tool that turns a long manual setup checklist into a single guided app: machine configuration, user accounts, remote-access enrollment, software installs, cleanup and a QC report at the end. A saved site profile can run the whole setup in one go.',
		highlights: [
			'Modular PowerShell codebase: UI-free helpers, one file per tab, explicit load order',
			'Runs a whole site setup from a site profile, restarting mid-run and carrying on after sign-in',
			'Long jobs run in the background, so the window stays usable',
			'Packaged into a single EXE that self-elevates through UAC',
			'GitHub Actions build the EXE and run Pester tests on every push, scan the history for secrets, and the internal repo publishes releases on tags',
			'Generates a QC report so each machine leaves in a known state',
			'Internal tool with sensitive data, shared as a generic public version'
		],
		tech: ['PowerShell', 'WinForms', 'Pester', 'GitHub Actions', 'Windows'],
		repo: 'https://github.com/CHaucke89/deployment-toolkit',
		role: 'Sole author',
		lead: {
			kind: 'image',
			src: '/projects/deployment-toolkit.webp',
			width: 840,
			height: 630,
			alt: 'The toolkit’s Summary page: a table of checks such as Wi-Fi, BitLocker and site users, each marked OK or Check, above a Save Report button.',
			caption: 'The Summary page checks the machine before it leaves and saves a QC report. All data shown is placeholder data.'
		},
		problem: [
			'Setting up a workstation for Canfield imaging software meant working through a long list of manual steps: renaming the machine, setting the clock, creating several local accounts, enrolling remote access and device management, finding and running the right installer, and cleaning up old site data.',
			'Doing it by hand was slow and easy to get slightly wrong, and an older setup tool only covered part of the list.'
		],
		built: [
			'The toolkit is a WinForms app written in PowerShell, with one page per stage of the setup: Setup, Computer, Remote Access, Canfield Capture, Users, Cleanup, Scripts and a final Summary that checks the machine and saves a QC report. The same checks put status dots in the sidebar, and double-clicking a check opens the page that fixes it.',
			'The Setup page reads a site profile and lists each step it asks for as done or to do on this computer. Run All runs every step that isn’t done, in order, and stops at the first failure. Profiles are made in a form, inside the toolkit or in a standalone profile editor EXE, so nobody edits JSON by hand.',
			'It finds installers on attached USB drives automatically, looks up remote-access deploy IDs from a CSV, and replaces all the features of the older setup tool so technicians only need one app. At launch, a pre-flight check looks for anything a setup would be missing, such as a pending restart, internet access, disk space or a USB drive.',
			'It can run as a script, but most people use the packaged CDT.exe. GitHub Actions build that EXE and the profile editor on every push, run a smoke test and Pester tests on Windows PowerShell 5.1, scan the full git history for secrets with gitleaks, and publish a versioned release whenever a tag is pushed.',
			'The toolkit is an internal Canfield tool that contains company and client data, so its repository is private. I published a generic public version with the company and product names, client data, code signing and releases left out, and placeholder data in the screenshots.'
		],
		challenges: [
			{
				title: 'Keeping a growing script maintainable',
				body: 'The first version was one large script. I refactored it into UI-free helper modules, a shared UI layer and one file per tab, loaded in a fixed order. The build script inlines everything in that same order to produce a single EXE, so the source stays modular and the output stays a single file.'
			},
			{
				title: 'Picking up after a restart',
				body: 'Renaming the computer needs a restart partway through a setup. In a Run All, the toolkit restarts the machine, reopens on the Setup page after sign-in and runs the remaining steps by itself, but only once Windows is using the new name.'
			},
			{
				title: 'Keeping the window responsive',
				body: 'Installs and status checks used to freeze the window. Now they run in their own runspaces that report back to the UI thread, and a shared guard makes sure only one installer runs at a time, since Windows can’t run two.'
			},
			{
				title: 'Admin rights done right',
				body: 'Most tasks need administrator rights, so the app relaunches itself elevated. One bundled utility misbehaves when elevated, so the toolkit deliberately starts that one as a normal user.'
			},
			{
				title: 'Never deleting the wrong thing',
				body: 'The cleanup tool removes old site data, which is risky on a production machine. It has explicit protections for files that must never be deleted, and the installer finder tells apart multiple installers that share a version number.'
			}
		],
		learned: [
			'Designing a tool around the people who use it every day',
			'Refactoring a working script into a maintainable codebase',
			'Automating builds and releases with CI'
		]
	},
	{
		slug: 'haucke-labs',
		name: 'hauckelabs.dev',
		tagline: 'This site: a mostly static portfolio with a live window into my homelab',
		summary:
			'The site you’re reading. Most pages are prerendered and served from Cloudflare’s edge. A Worker runs the live parts: Home Assistant readings, my 3D printer’s camera, a guestbook and an assistant that answers questions about my work.',
		highlights: [
			'SvelteKit prerendered to static pages, with only the live routes running per request',
			'Home Assistant pushes readings to an authenticated endpoint that validates and stores them in KV',
			'Printer camera proxied through a Cloudflare Access service token, so it never faces the internet',
			'Interactive architecture diagrams drawn from plain data, with a text version for screen readers'
		],
		tech: ['TypeScript', 'SvelteKit', 'Cloudflare Workers', 'Workers KV', 'Home Assistant'],
		repo: 'https://github.com/CHaucke89/haucke-labs',
		role: 'Designed and built',
		lead: {
			kind: 'links',
			title: 'The live parts',
			items: [
				{ href: '/lab', label: 'Lab', body: 'Readings from my house and my 3D printer' },
				{ href: '/guestbook', label: 'Guestbook', body: 'The same page built in Svelte, Angular and React' },
				{ href: '/ask', label: 'Ask', body: 'Questions about my work, answered from what’s on this site' }
			]
		},
		problem: [
			'I wanted one place to show my projects in more depth than a GitHub README: why each one exists, what was hard about it and how the pieces connect.',
			'I also wanted the site to be a project in its own right, with something live on it, without opening my home network to the internet or paying for a server that sits idle.'
		],
		built: [
			'The site is built with SvelteKit and TypeScript and deployed to Cloudflare Workers. Every page that doesn’t change between visits is prerendered at build time, so most requests are just static files from the nearest Cloudflare location. Pushing to master triggers Workers Builds, which builds and deploys automatically.',
			'The Lab page runs on the Worker instead. Every five minutes Home Assistant pushes a snapshot of chosen sensor readings to an API route on the Worker, which checks a bearer token, validates every field and stores the result in Workers KV. The Lab page reads that snapshot on each request and refreshes itself every 30 seconds.',
			'The printer camera lives on my home network behind a Cloudflare Tunnel protected by Cloudflare Access. The Worker holds an Access service token, fetches snapshots or the live MJPEG stream on the visitor’s behalf, and passes the bytes straight through.',
			'Project pages pull live GitHub stats, and their architecture diagrams are defined as data and drawn as interactive SVG. Link preview images are rendered from HTML with headless Chrome.'
		],
		challenges: [
			{
				title: 'Live data without opening my network',
				body: 'Instead of the site reaching into my house, Home Assistant pushes outward to the site. The endpoint compares tokens in constant time, caps the request size, and keeps only well-formed readings with length limits, because whatever it accepts ends up on a public page.'
			},
			{
				title: 'A private camera on a public page',
				body: 'An image on a public page can’t log in to Cloudflare Access, so the Worker authenticates instead and the camera’s address never reaches the browser. It refuses redirects to the login page and only passes through image or MJPEG responses, so an error page can never leak through.'
			},
			{
				title: 'Static where possible, live where it matters',
				body: 'Only what has to be live runs per request, such as the Lab page, sign-in, the guestbook and the Ask assistant. GitHub stats are baked in at build time and refreshed in the browser, so a rate-limited build still produces a working page. The Lab page’s data requests are never cached, so its 30-second refresh always gets fresh readings.'
			}
		],
		learned: [
			'Building for edge and serverless platforms, and choosing what to render ahead of time',
			'Treating anything that ends up on a public page as untrusted input',
			'Making interactive visuals accessible to keyboard and screen reader users'
		]
	}
];

export function getProject(slug: string): Project | undefined {
	return projects.find((p) => p.slug === slug);
}
