# Riyan Bhargava — Research & Engineering Portfolio

A responsive, custom-designed portfolio with an interactive 3D particle sculpture, filterable research, project detail dialogs, education, experience, skills, awards, leadership, and contact links.

## Start locally

On this Windows computer, double-click **`Start-Portfolio.cmd`**, then open http://127.0.0.1:4173. The launcher can use the existing Codex Node runtime when Node.js is not on PATH. Keep the terminal open while previewing the site.

Install Node.js 20 or later, then run from this directory:

```sh
npm run dev
```

Open http://127.0.0.1:4173. No dependency installation is needed. JavaScript modules need an HTTP server; opening `index.html` directly with a `file://` URL will not work.

## Editing your details

**Start with [`dist/content.js`](dist/content.js).** All personal information, paper descriptions, statuses, conference details, project links, technologies, experience, honors, and leadership roles live here. The comments describe how to add publication URLs. Save and refresh to see changes.

| File                   | Purpose                                            |
| ---------------------- | -------------------------------------------------- |
| `dist/content.js`      | Your editable portfolio data                       |
| `dist/index.html`      | Section layout, headline, navigation, SEO metadata |
| `dist/styles.css`      | Theme tokens, component styles, responsive layouts |
| `dist/app.js`          | Content rendering, filtering, dialogs, navigation  |
| `dist/neural-scene.js` | Interactive 3D canvas sculpture                    |
| `dist/assets/`         | Favicon and social sharing artwork                 |
| `scripts/serve.mjs`    | Small local development server                     |
| `scripts/check.mjs`    | Content and asset validation                       |
| `.openai/hosting.json` | Sites hosting configuration and project identity   |

### Add a paper

Add an object to `publications` in `content.js`. Use a unique `id`. Available categories are `agents`, `vision`, and `systems`. Set `url` to the published HTTPS URL when available. All six initial papers are marked **Under publication** as requested; only LALM and the federated learning paper display supplied conference names. No research PDFs are stored in this codebase.

### Add a project

Add an object to `projects` with an ID, name, description, details, tags, GitHub link, and feature list. New projects use the retrieval illustration by default; customize `projectVisual()` in `app.js` to add a bespoke illustration.

### Change the design

Theme colors and fonts are CSS custom properties at the top of `styles.css`. The layout supports desktop, tablet, and mobile. The canvas respects reduced-motion preferences, can be paused, and stops running offscreen or in hidden tabs. All substantive content is independent of the canvas.

Fonts load from Google Fonts, with local sans-serif fallbacks. Everything else is served from `dist/`; the site has no JavaScript framework, package dependencies, trackers, API keys, or backend requirements.

### Publishing

Deploy the **contents of `dist/`** to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages, or similar). No build step is required. Set any host's output directory to `dist`. Relative asset paths also support a GitHub Pages repository subpath. If you change the domain, update the absolute Open Graph URLs in `index.html`.

```sh
npm run check
```

This verifies content structure, required assets, and exclusion of PDFs. It does not replace browser checks.

Contact uses real `mailto:` and `tel:` links. There is no form pretending to send messages. Paper details are summaries with a publication status; there are no placeholder download links or fabricated DOIs.
