import { escapeHTML as escape } from "./utils.js";

/** Connect the sculpture's three symbolic forms to real portfolio content. */
export function initializeReactor({ domains, publications, projects }) {
  const art = document.querySelector(".hero-art");
  const dialog = document.querySelector("#lab-dialog");
  const launch = document.querySelector("#enter-lab");
  const placeholder = document.createComment("Research reactor home");
  document
    .querySelector("#lab-scene")
    .insertAdjacentHTML(
      "afterbegin",
      '<div class="lab-view-controls" aria-label="View controls"><button data-reactor-zoom="-0.8" aria-label="Zoom in">+</button><span>DRAG TO ROTATE</span><button data-reactor-zoom="0.8" aria-label="Zoom out">−</button></div>',
    );
  document.querySelector("#reset-reactor").before(
    Object.assign(document.createElement("div"), {
      className: "reactor-expansion",
      innerHTML:
        '<label for="reactor-spread">Expand structure <span id="reactor-spread-value">0%</span></label><input id="reactor-spread" type="range" min="0" max="100" value="0" aria-label="Expand reactor structure"/>',
    }),
  );
  const slider = document.querySelector("#reactor-spread");
  slider.addEventListener("input", () => {
    document.querySelector("#reactor-spread-value").textContent =
      `${slider.value}%`;
    document.dispatchEvent(
      new CustomEvent("portfolio:reactor-spread", {
        detail: { value: Number(slider.value) / 100 },
      }),
    );
  });
  document.querySelectorAll("[data-reactor-zoom]").forEach((button) =>
    button.addEventListener("click", () =>
      document.dispatchEvent(
        new CustomEvent("portfolio:reactor-zoom", {
          detail: { delta: Number(button.dataset.reactorZoom) },
        }),
      ),
    ),
  );
  let selected = domains[0];

  function select(id) {
    const domain = domains.find((item) => item.id === id);
    if (!domain) return;
    selected = domain;
    document.documentElement.style.setProperty("--domain-accent", domain.color);
    art.dataset.domain = domain.id;
    document
      .querySelectorAll("button[data-domain]")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.domain === id),
        ),
      );
    const works = [
      ...domain.papers.map((paperId) => {
        const paper = publications.find((item) => item.id === paperId);
        return paper
          ? `<button data-paper="${escape(paper.id)}">${escape(paper.name)}<span>↗</span></button>`
          : "";
      }),
      ...domain.projects.map((projectId) => {
        const project = projects.find((item) => item.id === projectId);
        return project
          ? `<button data-project="${escape(project.id)}">${escape(project.name)}<span>↗</span></button>`
          : "";
      }),
    ].join("");
    document.querySelectorAll("[data-reactor-inspector]").forEach((panel) => {
      panel.innerHTML = `<div class="reactor-inspector-kicker"><span>${escape(domain.code)} / ${escape(domain.label.toUpperCase())}</span><span class="reactor-inspector-symbol" aria-hidden="true">${domain.symbol}</span></div><h3>${escape(domain.title)}</h3><p>${escape(domain.meaning)}</p><div class="reactor-work-links" aria-label="Related work">${works}</div>`;
    });
    document.dispatchEvent(
      new CustomEvent("portfolio:domain", {
        detail: { id, index: domains.indexOf(domain), color: domain.color },
      }),
    );
  }
  document
    .querySelectorAll("button[data-domain]")
    .forEach((button) =>
      button.addEventListener("click", () => select(button.dataset.domain)),
    );
  launch.addEventListener("click", () => {
    art.before(placeholder);
    document.querySelector("#lab-scene").append(art);
    dialog.showModal();
    dialog.classList.add("is-entered");
    document.querySelector("#close-lab").focus();
  });
  const restoreScene = () => {
    if (placeholder.isConnected) placeholder.replaceWith(art);
    dialog.classList.remove("is-entered");
  };
  const closeLab = () => {
    restoreScene();
    dialog.close();
    launch.focus({ preventScroll: true });
  };
  document.querySelector("#close-lab").addEventListener("click", closeLab);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeLab();
  });
  dialog.addEventListener("close", () => {
    restoreScene();
    launch.focus({ preventScroll: true });
  });
  document.querySelector("#reset-reactor").addEventListener("click", () => {
    slider.value = "0";
    slider.dispatchEvent(new Event("input"));
    document.dispatchEvent(new CustomEvent("portfolio:reactor-reset"));
  });
  document.addEventListener("keydown", (event) => {
    if (
      dialog.open &&
      !event.target.matches("input,textarea") &&
      ["1", "2", "3"].includes(event.key)
    )
      select(domains[Number(event.key) - 1].id);
  });
  select(selected.id);
}
