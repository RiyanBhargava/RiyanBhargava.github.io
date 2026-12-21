import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { profile, researchDomains, publications, projects, learning, experience } from "../dist/content.js";

// Content checks catch the edits most likely to break the site.
assert.ok(profile.email.includes("@"), "profile.email looks wrong");
assert.ok(profile.typedPhrases.length, "Add at least one typed phrase");
for (const g of profile.gallery || []) assert.ok(g.src && g.alt && g.caption, "Each gallery photo needs src, alt and caption");
new Intl.DateTimeFormat("en-GB", { timeZone: profile.timezone }).format(new Date());

const unique = (list, what) => assert.equal(new Set(list.map((x) => x.id)).size, list.length, `${what} IDs must be unique`);
unique(researchDomains, "Domain");
unique(publications, "Paper");
unique(projects, "Project");

for (const d of researchDomains) {
  assert.ok(d.title && d.meaning && d.color && d.symbol, `Domain ${d.id} is incomplete`);
  for (const id of d.papers) assert.ok(publications.some((p) => p.id === id), `Domain ${d.id} links unknown paper ${id}`);
  for (const id of d.projects) assert.ok(projects.some((p) => p.id === id), `Domain ${d.id} links unknown project ${id}`);
}
for (const p of publications) {
  assert.ok(p.title && p.description && p.status, `Paper ${p.id} is incomplete`);
  if (p.url) assert.equal(new URL(p.url).protocol, "https:");
}
for (const p of projects) {
  assert.ok(p.workflow.length && p.workflow.every((s) => s.name && s.description && s.output), `Project ${p.id} workflow is incomplete`);
}
for (const link of [profile.github, profile.linkedin, ...projects.map((p) => p.github), ...learning.map((l) => l.url)])
  assert.equal(new URL(link).protocol, "https:", `Links must use https: ${link}`);

// Files referenced by the page and content must exist.
const dist = new URL("../dist/", import.meta.url);
const files = (await readdir(dist, { recursive: true })).map((f) => f.replaceAll("\\", "/"));
const local = (p) => p.replace(/^\.\//, "");
for (const entry of [
  "index.html",
  "css/main.css",
  "js/main.js",
  "js/world.js",
  "content.js",
  "vendor/three.module.min.js",
  "vendor/three.core.min.js",
  "vendor/THREE-LICENSE.txt",
  local(profile.photo),
  "assets/avatar.jpg",
  ...(profile.gallery || []).map((g) => local(g.src)),
  ...[profile.education.logo, profile.education.banner].filter(Boolean).map(local),
  ...experience.filter((x) => x.logo).map((x) => local(x.logo)),
])
  assert.ok(files.includes(entry), `Missing file: ${entry}`);
assert.ok(!files.some((f) => /\.pdf$/i.test(f)), "Research PDFs must not be included");

const html = await readFile(new URL("index.html", dist), "utf8");
for (const id of ["home", "about", "research", "projects", "experience", "stack", "recognition", "contact"])
  assert.ok(html.includes(`id="${id}"`), `Missing section: ${id}`);

console.log(`✓ ${publications.length} papers, ${projects.length} projects, ${researchDomains.length} research domains, assets present.`);
console.log(`Ready to deploy: ${fileURLToPath(dist)}`);
