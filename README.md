# Riyan Bhargava — Portfolio

A static, dependency-free portfolio. The hero shows a 3D "face-ID" scan card built from your photo
(landmark mesh, lock-on box, depth-layered chips that tilt with the cursor). Behind the page, one GPU particle
system morphs into a new form for each section: orbit halo, galaxy, ∞ memory loop, trust lattice, module cube,
neural net, Dubai flight-route globe, wave field, stardust and portal.

## Run locally

Double-click `Start-Portfolio.cmd`, or with Node.js 20+:

```sh
npm run dev      # http://localhost:4173
```

A local server is needed. Opening `index.html` directly blocks ES modules and image sampling.

## Edit content

Everything you'd normally change lives in **`dist/content.js`**: profile, typed phrases, papers, research domains,
projects (with pipeline steps), experience, skills, awards and leadership. Save and refresh.

- **Photos:** `profile.photo` is the hero portrait (4:5). Its face-scan landmarks live in `index.html` (SVG
  `viewBox 0 0 880 1100`), so retune them if you swap the photo. `profile.gallery` drives the About photo deck,
  and `education.banner` is the wide campus photo.
- **Papers:** set `venue`/`ranking` once accepted. The hero "Venues" stat counts distinct venues.
- **Research domains:** the `memory`, `trust` and `engineering` IDs map to the ∞ loop, lattice and module-cube forms.

## Structure

```text
dist/                 ← the whole website (deploy this folder)
├── index.html        page structure
├── content.js        all editable content
├── css/main.css      styles (numbered sections)
├── js/main.js        rendering, boot sequence, interactions
├── js/world.js       GPU particle engine and the shapes
├── assets/           photos, avatar (logo + favicon), logos, social card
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
