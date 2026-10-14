# Riyan Bhargava — Research & Engineering Portfolio

A space-inspired portfolio with a reflective WebGL sculpture, orbital satellites, a layered star field, glass panels, perspective card interactions, filterable research, and project detail dialogs.

The **Research Reactor** gives the main sculpture a purpose. Its selectable forms represent memory (interlocking loops), trustworthy AI (a protective lattice), and engineering (connected modules). Each direction links to the real papers and projects behind it. **Enter the research lab** opens an immersive viewer with rotation, zoom, expansion, reset, and keyboard direction shortcuts (1–3).

The research constellation groups papers by category, opens paper details, and responds to text search and filters. The project cards contain separate WebGL exhibits: an agent assembly and a retrieval engine. Selecting their stages highlights components and explains the corresponding workflow output. These scenes are architecture illustrations.

The hero cycles through editable interests with typing and backspacing. **Ctrl/⌘K** opens a searchable quick-jump menu for sections, papers, projects, and copying your email. Papers support combined text search and category filters; project dialogs include interactive architecture walkthroughs. A floating control dock pauses visual effects everywhere and remembers the preference on the visitor's device. Reduced-motion preferences are respected, and the Dubai clock uses the configured time zone.

## Start locally

On this Windows computer, double-click **`Start-Portfolio.cmd`**, then open http://127.0.0.1:4173. The launcher can use the existing Codex Node runtime when Node.js is not on PATH. Keep the terminal open while previewing the site.

Install Node.js 20 or later, then run from this directory:

```sh
npm run dev
```

Open http://127.0.0.1:4173. No dependency installation is needed. JavaScript modules need an HTTP server; opening `index.html` directly with a `file://` URL will not work.

## Editing your details

**Start with [`dist/content.js`](dist/content.js).** All personal information, paper descriptions, statuses, conference details, project links, technologies, experience, honors, and leadership roles live here. The comments describe how to add publication URLs. Save and refresh to see changes.

| File                      | Purpose                                                        |
| ------------------------- | -------------------------------------------------------------- |
| `dist/content.js`         | Your editable portfolio data                                   |
| `dist/index.html`         | Section layout, headline, navigation, SEO metadata             |
| `dist/styles.css`         | Theme tokens, component styles, responsive layouts             |
| `dist/space.css`          | Space palette, glass surfaces, and visual effects              |
| `dist/space-effects.js`   | Star field, card tilt, and entrance transitions                |
| `dist/app.js`             | Content rendering, filtering, dialogs, navigation              |
| `dist/features.js`        | Typing, quick navigation, clock, clipboard, motion preferences |
| `dist/features.css`       | Logo presentation and interaction styles                       |
| `dist/project-details.js` | Project tabs and workflow walkthroughs                         |
| `dist/utils.js`           | Shared HTML escaping                                           |
| `dist/neural-scene.js`    | Three.js sculpture, lighting, orbits, and interaction          |
| `dist/vendor/`            | Locally bundled Three.js 0.180.0 and its MIT license           |
| `dist/assets/`            | Favicon and social sharing artwork                             |
| `scripts/serve.mjs`       | Small local development server                                 |
| `scripts/check.mjs`       | Content and asset validation                                   |
| `.openai/hosting.json`    | Sites hosting configuration and project identity               |

### Edit the 3D lab

Edit the `researchDomains` array in `content.js` to update reactor descriptions, colors, and the paper/project IDs linked to each direction. Keep the `memory`, `trust`, and `engineering` IDs and their order; each maps to its corresponding 3D form. `reactor.js` handles the immersive viewer, `neural-scene.js` renders the reactor, `exhibits.js` renders the constellation and project scenes, and `lab.css` styles these experiences. Secondary scenes suspend when offscreen or covered by a dialog. The immersive viewer moves the existing reactor canvas rather than creating another graphics context.

### Add a paper

Add an object to `publications` in `content.js`. Use a unique `id`. Available categories are `agents`, `vision`, and `systems`. Set `url` to the published HTTPS URL when available. All six initial papers are marked **Under publication** as requested; only LALM and the federated learning paper display supplied conference names. No research PDFs are stored in this codebase.

### Add a project

Add an object to `projects` with an ID, name, description, details, tags, GitHub link, feature list, and `workflow` array. Each workflow stage has a `name`, `description`, and `output`; these power the interactive System flow tab. New projects use the retrieval illustration by default; customize `projectVisual()` in `app.js` to add a bespoke illustration.

### Typing, branding, and preferences

Edit `profile.typedPrefix` and `profile.typedPhrases` to change the rotating sentence. Edit `profile.timezone` to change the clock. `profile.education.logo` and each experience item's `logo` point to local assets. The provided Emirates and BITS originals remain at the project root, with deployed copies in `dist/assets/`. Their presentation is controlled in `features.css`; the original images are not altered.

Motion controls pause the 3D scene, stars, floating labels, and typing. The preference is stored locally under `portfolio:motion-paused`. Search, contact links, dialogs, and the clock continue to work with motion paused. The typewriter has a static accessible description so screen readers do not announce every character.

### Change the design

The active color palette is at the top of `space.css`; base typography and layout tokens are in `styles.css`. The layout supports desktop, tablet, and mobile. The scene respects reduced-motion preferences, can be paused, and stops running offscreen or in hidden tabs. Its pause button also pauses the star field and floating labels. On devices without WebGL, a CSS planet illustration appears. All substantive content is independent of the canvas.

Fonts load from Google Fonts, with local sans-serif fallbacks. Everything else is served from `dist/`, including the pinned Three.js library. The site needs no package installation, JavaScript framework, API keys, trackers, or backend. Do not format or edit the minified files in `vendor/`; their license is retained alongside them.

### Publishing

Deploy the **contents of `dist/`** to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages, or similar). No build step is required. Set any host's output directory to `dist`. Relative asset paths also support a GitHub Pages repository subpath. If you change the domain, update the absolute Open Graph URLs in `index.html`.

```sh
npm run check
```

This verifies content structure, required assets, and exclusion of PDFs. It does not replace browser checks.

Contact uses real `mailto:` and `tel:` links. There is no form pretending to send messages. Paper details are summaries with a publication status; there are no placeholder download links or fabricated DOIs.
