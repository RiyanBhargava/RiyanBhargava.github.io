# Riyan Bhargava — Portfolio

A static, dependency-free portfolio. A single persistent Three.js particle system sits behind the page: the hero
reconstructs the portrait photo as an 18,000-point hologram, and every section morphs the particles into a new form
(galaxy, ∞ memory loop, trust lattice, module cube, neural net, Dubai flight-route globe, wave field, stardust, portal).

## Run locally

Double-click `Start-Portfolio.cmd`, or with Node.js 20+:

```sh
npm run dev      # http://localhost:4173
```

A local server is needed. Opening `index.html` directly blocks ES modules and image sampling.

## Edit content

Everything you'd normally change lives in **`dist/content.js`**: profile, typed phrases, papers, research domains,
projects (with pipeline steps), experience, skills, awards and leadership. Save and refresh.

- **Photo:** `profile.photo` is used for the hologram and the About card. `profile.hologramCrop` (fractions 0–1)
  chooses which part of the photo becomes the hologram.
- **Papers:** set `venue`/`ranking` once accepted. The hero "Venues" stat counts distinct venues.
- **Research domains:** the `memory`, `trust` and `engineering` IDs map to the ∞ loop, lattice and module-cube forms.

## Structure

```text
dist/                 ← the whole website (deploy this folder)
├── index.html        page structure
├── content.js        all editable content
├── css/main.css      styles (numbered sections)
├── js/main.js        rendering, boot sequence, interactions
├── js/world.js       particle engine and the shapes
├── assets/           photo, logos, favicon, social card
└── vendor/           Three.js (keep both files + license)
scripts/serve.mjs     local server
scripts/check.mjs     content + asset checks  (npm run check)
```

## Deploy

The site is served by GitHub Pages from the `gh-pages` branch, which holds the contents of `dist/`.
To publish changes after committing to `main`:

```sh
npm run check
git subtree split --prefix dist -b gh-pages-build
git push -f origin gh-pages-build:gh-pages
git branch -D gh-pages-build
```

Accessibility: honours `prefers-reduced-motion`, falls back to the photo when WebGL is unavailable, and keeps all
content in real, selectable HTML.
