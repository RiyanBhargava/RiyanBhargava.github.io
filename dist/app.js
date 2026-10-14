import {
  profile,
  publications,
  projects,
  learning,
  experience,
  skillGroups,
  awards,
  leadership,
  researchDomains,
} from "./content.js";
import { createNeuralScene } from "./neural-scene.js";
import { initializeSpaceEffects } from "./space-effects.js";
import { initializeFeatures } from "./features.js";
import {
  renderProjectDetails,
  initializeProjectDetails,
} from "./project-details.js";
import { escapeHTML as escape } from "./utils.js";
import { initializeReactor } from "./reactor.js";
import { initializeExhibits } from "./exhibits.js";

let researchFilter = "all";
const external = 'target="_blank" rel="noopener noreferrer"';
const tags = (values) =>
  `<div class="tags">${values.map((value) => `<span class="tag">${escape(value)}</span>`).join("")}</div>`;
const categoryNames = {
  agents: "LLM agents & memory",
  vision: "Computer vision & fairness",
  systems: "Software intelligence",
};

function renderProfile() {
  const metrics = document.querySelectorAll(".mission-value");
  metrics[0].innerHTML = `${String(publications.length).padStart(2, "0")}<span>↗</span>`;
  metrics[1].innerHTML = `${String(projects.length).padStart(2, "0")}<span>⌘</span>`;
  metrics[2].innerHTML = `${escape(profile.education.cgpa)}<span>/ 10</span>`;
  document.querySelector(".brand-name").innerHTML =
    `${escape(profile.name)}<span>Research & engineering</span>`;
  document.querySelector(".intro-label").textContent =
    `Hello, I’m ${profile.name.split(" ")[0]}.`;
  document.querySelector(".hero-topline .eyebrow").innerHTML =
    `<span class="status-dot"></span>${escape(profile.role.toUpperCase())}`;
  document.querySelector(".hero-location").innerHTML =
    `${escape(profile.location.toUpperCase())}<span id="dubai-time"></span>`;
  document.querySelector("#hero-intro").textContent = profile.intro;
  document.querySelector("#about-copy").textContent = profile.about;
  document.querySelector("#about-links").innerHTML =
    `<a href="${escape(profile.github)}" ${external}>GitHub ↗</a><a href="${escape(profile.linkedin)}" ${external}>LinkedIn ↗</a><a href="mailto:${escape(profile.email)}">Say hello ↗</a>`;
  document.querySelector("#education-name").textContent =
    profile.education.institution;
  document.querySelector("#education-logo").src = profile.education.logo;
  document.querySelector("#education-degree").textContent =
    profile.education.degree;
  document.querySelector("#education-period").textContent =
    profile.education.period;
  document.querySelector("#cgpa-value").textContent = profile.education.cgpa;
  document.querySelector("#coursework-list").innerHTML =
    profile.education.coursework
      .map((course) => `<span class="tag">${escape(course)}</span>`)
      .join("");
  document.querySelector("#all-github").href = profile.github;
  document.querySelector("#contact-email").href = `mailto:${profile.email}`;
  document.querySelector("#contact-links").innerHTML =
    `<a href="mailto:${escape(profile.email)}">${escape(profile.email)}<span>↗</span></a><a href="tel:${escape(profile.phoneHref)}">${escape(profile.phone)}<span>↗</span></a><a href="${escape(profile.github)}" ${external}>GitHub<span>↗</span></a><a href="${escape(profile.linkedin)}" ${external}>LinkedIn<span>↗</span></a>`;
  document.querySelector("#current-year").textContent =
    new Date().getFullYear();
  document.querySelector(".research-count > span:first-child").textContent =
    String(publications.length).padStart(2, "0");
  document.querySelector('[data-filter="all"] > span').textContent = String(
    publications.length,
  ).padStart(2, "0");
}

function renderPublications(filter = "all") {
  researchFilter = filter;
  const query = document
    .querySelector("#paper-search")
    .value.trim()
    .toLowerCase();
  const papers = publications.filter(
    (paper) =>
      (filter === "all" || paper.category === filter) &&
      [paper.name, paper.title, paper.description, paper.venue, ...paper.tags]
        .join(" ")
        .toLowerCase()
        .includes(query),
  );
  document.querySelector("#research-results-status").textContent =
    `Showing ${papers.length} of ${publications.length} papers`;
  document.dispatchEvent(
    new CustomEvent("portfolio:research-filter", {
      detail: { ids: papers.map((paper) => paper.id) },
    }),
  );
  document.querySelector("#publication-list").innerHTML =
    papers
      .map((paper) => {
        const index = publications.indexOf(paper) + 1;
        return `<article class="publication-row"><span class="paper-number">${String(index).padStart(2, "0")}</span><div class="paper-info"><span class="paper-category">${escape(categoryNames[paper.category])}</span><button class="paper-title-button" data-paper="${escape(paper.id)}"><strong>${escape(paper.name)}</strong><br>${escape(paper.title)}</button><p class="paper-description">${escape(paper.description)}</p></div><div class="paper-meta"><span class="publication-status">${escape(paper.status)}</span>${paper.venue ? `<span class="venue">${escape(paper.venue)}<span class="ranking">${escape(paper.ranking)}</span></span>` : ""}</div><button class="paper-open" data-paper="${escape(paper.id)}" aria-label="Read about ${escape(paper.name)}">↗</button></article>`;
      })
      .join("") ||
    `<div class="research-empty"><span aria-hidden="true">⌕</span><h3>No papers found</h3><p>Try a different search or explore all research.</p><button data-research-reset>Reset search <span aria-hidden="true">↗</span></button></div>`;
}

function projectVisual(id) {
  const project = projects.find((item) => item.id === id);
  if (project?.workflow)
    return `<div class="project-visual interactive-exhibit" data-exhibit="${escape(id)}"><span class="visual-label">${id === "agentic" ? "THE AGENT ASSEMBLY" : "THE KNOWLEDGE ENGINE"}</span><span class="visual-topright">INTERACTIVE 3D</span><canvas class="project-canvas" aria-hidden="true"></canvas><div class="exhibit-stage-buttons" role="group" aria-label="Explore ${escape(project.name)} stages">${project.workflow.map((step, index) => `<button data-exhibit-step="${index}" aria-pressed="${index === 0}">${escape(step.name)}</button>`).join("")}</div><p class="exhibit-output" aria-live="polite">${escape(project.workflow[0].output)}</p><span class="exhibit-hint">SELECT A STAGE TO EXPLORE</span></div>`;
  if (id === "agentic")
    return `<div class="project-visual"><span class="visual-label">AGENT ORCHESTRATION</span><span class="visual-topright">01 / SYSTEM</span><div class="agent-flow" aria-hidden="true"><div class="agent-node"><span>⌘</span><strong>PLANNER</strong><small>DEFINE THE PLAN</small></div><div class="flow-connector"></div><div class="agent-node"><span>◇</span><strong>ARCHITECT</strong><small>DESIGN THE SYSTEM</small></div><div class="flow-connector"></div><div class="agent-node"><span>⌥</span><strong>CODER</strong><small>BUILD THE APP</small></div></div><div class="visual-bottom"><span>LANGGRAPH WORKFLOW</span><span>PROMPT → PROJECT</span></div></div>`;
  return `<div class="project-visual"><span class="visual-label">GROUNDED INTELLIGENCE</span><span class="visual-topright">02 / SYSTEM</span><div class="rag-stack" aria-hidden="true"><div class="documents"><div class="document-sheet"></div><div class="document-sheet"></div><div class="document-sheet"><span></span><span></span><span></span><span></span></div></div><div class="retrieval-core"><span>⌘</span><small>RETRIEVE</small></div><div class="answer-card"><strong>GROUNDED ANSWER</strong><i></i><i></i><i></i><small>[1] SOURCE</small></div></div><div class="visual-bottom"><span>HYBRID RETRIEVAL + RERANKING</span><span>EVIDENCE → ANSWER</span></div></div>`;
}

function renderProjects() {
  document.querySelector("#project-grid").innerHTML = projects
    .map(
      (project) =>
        `<article class="project-card">${projectVisual(project.id)}<div class="project-content"><span class="project-category">${escape(project.category)}</span><div class="project-title-row"><h3>${escape(project.name)}</h3><a href="${escape(project.github)}" ${external} aria-label="View ${escape(project.name)} on GitHub">↗</a></div><p class="project-tagline">${escape(project.tagline)}</p><p class="project-description">${escape(project.description)}</p>${tags(project.tags)}<div class="project-footer"><button data-project="${escape(project.id)}">Explore project<span>↗</span></button><a href="${escape(project.github)}" ${external}>View source<span>⌥</span></a></div></div></article>`,
    )
    .join("");
  document.querySelector("#learning-grid").innerHTML = learning
    .map(
      (item) =>
        `<a class="learning-card" href="${escape(item.url)}" ${external}><span class="learning-icon" aria-hidden="true">${item.icon === "code" ? "&lt;/&gt;" : "◈"}</span><div class="learning-info"><span class="learning-status">${escape(item.status)}</span><h3>${escape(item.name)}</h3><p class="learning-subtitle">${escape(item.subtitle)}</p><p class="learning-description">${escape(item.description)}</p></div><span class="learning-arrow" aria-hidden="true">↗</span></a>`,
    )
    .join("");
}

function renderExperience() {
  document.querySelector("#experience-content").innerHTML = experience
    .map(
      (item) =>
        `<article class="experience-layout"><div class="experience-intro"><div class="experience-brand"><span class="logo-crop"><img class="emirates-logo" src="${escape(item.logo)}" alt="${escape(item.company)}" width="768" height="768" loading="lazy"/></span><h2 class="sr-only">${escape(item.company)}</h2></div><h3>${escape(item.role)}</h3><p class="mono">${escape(item.period)}</p><p>${escape(item.summary)}</p></div><div class="experience-points">${item.points.map((point, index) => `<div class="experience-point"><span>0${index + 1}</span><div><h4>${escape(point.title)}</h4><p>${escape(point.text)}</p></div></div>`).join("")}</div></article>`,
    )
    .join("");
  document.querySelector("#skills-grid").innerHTML = skillGroups
    .map(
      (group) =>
        `<div class="skill-group"><div class="skill-head"><h3>${escape(group.title)}</h3><span>${escape(group.number)}</span></div>${tags(group.skills)}</div>`,
    )
    .join("");
  document.querySelector("#awards-list").innerHTML = awards
    .map(
      (award) =>
        `<article class="award-row"><span class="award-symbol" aria-hidden="true">✳</span><h3>${escape(award.title)}</h3><span class="award-result">${escape(award.result)}</span><span class="award-context">${escape(award.context)}</span></article>`,
    )
    .join("");
  document.querySelector("#leadership-list").innerHTML = leadership
    .map(
      (item) =>
        `<div class="leadership-item"><h4>${escape(item.organization)}</h4><p>${escape(item.role)}</p></div>`,
    )
    .join("");
}

function initializeDialogs() {
  const dialog = document.querySelector("#detail-dialog");
  let opener;
  const open = (category, title, markup, trigger) => {
    opener = trigger;
    document.querySelector("#dialog-category").textContent = category;
    document.querySelector("#dialog-content").innerHTML =
      `<h2 id="dialog-title">${escape(title)}</h2>${markup}`;
    dialog.setAttribute("aria-labelledby", "dialog-title");
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  document.addEventListener("click", (event) => {
    const paperButton = event.target.closest("[data-paper]");
    if (paperButton) {
      const paper = publications.find(
        (item) => item.id === paperButton.dataset.paper,
      );
      if (!paper) return;
      open(
        categoryNames[paper.category],
        `${paper.name}: ${paper.title}`,
        `<span class="publication-status">${escape(paper.status)}</span>${paper.venue ? `<p>${escape(paper.venue)} · ${escape(paper.ranking)}</p>` : ""}<p>${escape(paper.description)}</p><p>${escape(paper.details || "")}</p>${tags(paper.tags)}${paper.url ? `<a href="${escape(paper.url)}" class="button button-primary" ${external}>Read the paper <span>↗</span></a>` : '<p class="dialog-note">The publication link will be added when available.</p>'}`,
        paperButton,
      );
    }
    const projectButton = event.target.closest("[data-project]");
    if (projectButton) {
      const project = projects.find(
        (item) => item.id === projectButton.dataset.project,
      );
      if (!project) return;
      open(
        project.category,
        project.name,
        renderProjectDetails(project),
        projectButton,
      );
    }
  });
  document
    .querySelector(".dialog-close")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    const rect = dialog.getBoundingClientRect();
    if (
      event.target === dialog &&
      (event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom)
    )
      dialog.close();
  });
  dialog.addEventListener("close", () =>
    opener?.focus({ preventScroll: true }),
  );
}

function initializeNavigation() {
  const menu = document.querySelector("#mobile-nav");
  const toggle = document.querySelector(".menu-toggle");
  const closeMenu = () => {
    menu.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open navigation");
  };
  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute(
      "aria-label",
      expanded ? "Close navigation" : "Open navigation",
    );
    menu.hidden = !expanded;
  });
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !menu.hidden) {
      closeMenu();
      toggle.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".site-header")) closeMenu();
  });
  const progress = document.querySelector(".scroll-progress");
  let scheduled = false;
  window.addEventListener(
    "scroll",
    () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        progress.style.width = `${(100 * window.scrollY) / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)}%`;
        scheduled = false;
      });
    },
    { passive: true },
  );
  const links = [...document.querySelectorAll(".desktop-nav a")];
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting)
          links.forEach((link) =>
            link.classList.toggle(
              "active",
              link.hash === `#${entry.target.id}`,
            ),
          );
      });
    },
    { rootMargin: "-10% 0px -50% 0px", threshold: 0 },
  );
  document
    .querySelectorAll("main section[id]")
    .forEach((section) => observer.observe(section));
}

renderProfile();
renderPublications();
renderProjects();
renderExperience();
initializeDialogs();
initializeNavigation();
initializeProjectDetails(projects);
document
  .querySelector("#paper-search")
  .addEventListener("input", () => renderPublications(researchFilter));
document
  .querySelector("#publication-list")
  .addEventListener("click", (event) => {
    if (!event.target.closest("[data-research-reset]")) return;
    document.querySelector("#paper-search").value = "";
    document.querySelector('[data-filter="all"]').click();
    document.querySelector("#paper-search").focus();
  });
document.querySelectorAll(".filter").forEach((button) =>
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach((filter) => {
      const selected = filter === button;
      filter.classList.toggle("active", selected);
      filter.setAttribute("aria-pressed", String(selected));
    });
    renderPublications(button.dataset.filter);
  }),
);
initializeSpaceEffects();
initializeFeatures({ profile, publications, projects });
initializeReactor({ domains: researchDomains, publications, projects });
initializeExhibits({ publications, projects });
createNeuralScene(
  document.querySelector("#neural-canvas"),
  document.querySelector(".motion-toggle"),
);
