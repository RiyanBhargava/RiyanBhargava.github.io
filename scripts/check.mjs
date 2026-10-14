import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  profile,
  publications,
  projects,
  learning,
  researchDomains,
} from "../dist/content.js";

// Content checks catch the edits most likely to break a personal portfolio.
assert.ok(profile.email.includes("@"));
assert.ok(profile.education.cgpa);
assert.equal(
  new Set(researchDomains.map((domain) => domain.id)).size,
  researchDomains.length,
);
for (const domain of researchDomains) {
  assert.ok(domain.title && domain.meaning && domain.color);
  assert.ok(
    domain.papers.every((id) => publications.some((paper) => paper.id === id)),
  );
  assert.ok(
    domain.projects.every((id) =>
      projects.some((project) => project.id === id),
    ),
  );
}
assert.ok(
  profile.typedPhrases.length &&
    profile.typedPhrases.every(
      (phrase) => typeof phrase === "string" && phrase.trim(),
    ),
);
new Intl.DateTimeFormat("en-GB", { timeZone: profile.timezone }).format(
  new Date(),
);
for (const project of projects) {
  assert.ok(project.workflow.length);
  assert.ok(
    project.workflow.every(
      (step) => step.name && step.description && step.output,
    ),
  );
}
assert.equal(
  new Set(publications.map((p) => p.id)).size,
  publications.length,
  "Paper IDs must be unique",
);
assert.equal(
  new Set(projects.map((p) => p.id)).size,
  projects.length,
  "Project IDs must be unique",
);
for (const paper of publications) {
  assert.ok(paper.title && paper.description && paper.status);
  assert.ok(["agents", "vision", "systems"].includes(paper.category));
  if (paper.url) assert.equal(new URL(paper.url).protocol, "https:");
}
for (const link of [
  profile.github,
  profile.linkedin,
  ...projects.map((p) => p.github),
  ...learning.map((p) => p.url),
])
  assert.equal(new URL(link).protocol, "https:");
const dist = new URL("../dist/", import.meta.url);
const files = (await readdir(dist, { recursive: true })).map((file) =>
  file.replaceAll("\\", "/"),
);
assert.ok(
  !files.some((file) => /\.pdf$/i.test(file)),
  "Research PDFs must not be included",
);
for (const entry of [
  "index.html",
  "styles.css",
  "space.css",
  "space-effects.js",
  "features.js",
  "features.css",
  "project-details.js",
  "utils.js",
  "reactor.js",
  "exhibits.js",
  "lab.css",
  "vendor/three.module.min.js",
  "vendor/three.core.min.js",
  "vendor/THREE-LICENSE.txt",
  "app.js",
  "content.js",
  "neural-scene.js",
  "assets/favicon.svg",
  "assets/social-card.png",
  "assets/emirates-logo.webp",
  "assets/bits-logo.jpg",
])
  assert.ok(files.includes(entry), `Missing asset: ${entry}`);
const html = await readFile(new URL("index.html", dist), "utf8");
for (const id of [
  "home",
  "about",
  "research",
  "projects",
  "experience",
  "contact",
])
  assert.ok(html.includes(`id="${id}"`), `Missing section: ${id}`);
console.log(
  `Verified ${publications.length} papers, ${projects.length} featured projects, ${learning.length} learning repositories, asset references, and PDF exclusion.`,
);
console.log(`Ready to serve or deploy: ${fileURLToPath(dist)}`);
