import { escapeHTML as escape } from "./utils.js";

const flowDetail = (step, index) =>
  `<span class="flow-step-label">STEP ${String(index + 1).padStart(2, "0")}</span><h3>${escape(step.name)}</h3><p>${escape(step.description)}</p><div class="flow-output"><span>OUTPUT</span><strong>${escape(step.output)}</strong></div>`;

export function renderProjectDetails(project) {
  const id = project.id;
  return `
    <div data-project-detail="${escape(id)}">
      <div class="project-tabs" role="tablist" aria-label="Project details">
        <button id="${id}-overview-tab" role="tab" aria-selected="true" aria-controls="${id}-overview" data-project-tab="overview">Overview</button>
        <button id="${id}-flow-tab" role="tab" aria-selected="false" tabindex="-1" aria-controls="${id}-flow" data-project-tab="flow">System flow <span aria-hidden="true">↗</span></button>
      </div>
      <div id="${id}-overview" class="project-panel" role="tabpanel" aria-labelledby="${id}-overview-tab" tabindex="0">
        <p>${escape(project.description)}</p><p>${escape(project.details)}</p>
        <ul>${project.features.map((feature) => `<li>${escape(feature)}</li>`).join("")}</ul>
      </div>
      <div id="${id}-flow" class="project-panel" role="tabpanel" aria-labelledby="${id}-flow-tab" tabindex="0" hidden>
        <p class="flow-intro">Follow the architecture. Select a stage to explore its role.</p>
        <div class="flow-stages" role="group" aria-label="System stages">
          ${project.workflow.map((step, index) => `<button data-flow-step="${index}" aria-pressed="${index === 0}"><small>${String(index + 1).padStart(2, "0")}</small><strong>${escape(step.name)}</strong><span aria-hidden="true">${index < project.workflow.length - 1 ? "→" : "✓"}</span></button>`).join("")}
        </div>
        <div class="flow-detail" aria-live="polite">${flowDetail(project.workflow[0], 0)}</div>
      </div>
      <div class="tags">${project.tags.map((tag) => `<span class="tag">${escape(tag)}</span>`).join("")}</div>
      <a class="button button-primary" href="${escape(project.github)}" target="_blank" rel="noopener noreferrer">Explore on GitHub <span>↗</span></a>
    </div>`;
}

export function initializeProjectDetails(projects) {
  document.addEventListener("click", (event) => {
    const root = event.target.closest("[data-project-detail]");
    if (!root) return;
    const tab = event.target.closest("[data-project-tab]");
    if (tab) {
      root.querySelectorAll("[data-project-tab]").forEach((button) => {
        const selected = button === tab;
        button.setAttribute("aria-selected", String(selected));
        button.tabIndex = selected ? 0 : -1;
        document.getElementById(button.getAttribute("aria-controls")).hidden =
          !selected;
      });
    }
    const stage = event.target.closest("[data-flow-step]");
    if (stage) {
      const project = projects.find(
        (item) => item.id === root.dataset.projectDetail,
      );
      const index = Number(stage.dataset.flowStep);
      if (!project?.workflow[index]) return;
      root
        .querySelectorAll("[data-flow-step]")
        .forEach((button) =>
          button.setAttribute("aria-pressed", String(button === stage)),
        );
      root.querySelector(".flow-detail").innerHTML = flowDetail(
        project.workflow[index],
        index,
      );
    }
  });
  document.addEventListener("keydown", (event) => {
    const tab = event.target.closest("[data-project-tab]");
    if (!tab || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
      return;
    event.preventDefault();
    const tabs = [...tab.parentElement.querySelectorAll("[data-project-tab]")];
    const current = tabs.indexOf(tab);
    const index =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) %
            tabs.length;
    tabs[index].click();
    tabs[index].focus();
  });
}
