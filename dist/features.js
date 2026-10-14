import { escapeHTML as escape } from "./utils.js";

/** Small, independent enhancements. Content remains in content.js. */
export function initializeFeatures({ profile, publications, projects }) {
  initializeTypewriter(profile);
  initializeClock(profile.timezone);
  const copyEmail = initializeContact(profile.email);
  initializeCommandMenu({ profile, publications, projects, copyEmail });
  initializeMotionControls();
}

function initializeTypewriter(profile) {
  const row = document.querySelector(".typewriter-row");
  const text = document.querySelector("#typed-text");
  const phrases = profile.typedPhrases.filter(Boolean);
  if (!phrases.length) {
    row.hidden = true;
    return;
  }
  document.querySelector("#typed-prefix").textContent = profile.typedPrefix;
  document.querySelector("#typed-accessible").textContent =
    `${profile.typedPrefix} ${phrases.join(" ")}`;
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = preference.matches,
    visible = true,
    timer;
  let phrase = 0,
    characters = 0,
    phase = "typing";

  function step() {
    if (paused || !visible || document.hidden || preference.matches) return;
    let delay = 76;
    if (phase === "typing") {
      characters++;
      if (characters >= phrases[phrase].length) {
        phase = "holding";
        delay = 1900;
      }
    } else if (phase === "holding") {
      phase = "deleting";
      characters--;
      delay = 35;
    } else if (phase === "deleting") {
      characters--;
      delay = 35;
      if (characters <= 0) {
        characters = 0;
        phase = "waiting";
        delay = 280;
      }
    } else {
      phrase = (phrase + 1) % phrases.length;
      phase = "typing";
    }
    text.textContent = phrases[phrase].slice(0, characters);
    timer = setTimeout(step, delay);
  }
  function synchronize() {
    clearTimeout(timer);
    if (preference.matches) {
      characters = phrases[phrase].length;
      text.textContent = phrases[phrase];
      phase = "holding";
      return;
    }
    if (paused && !text.textContent) {
      characters = phrases[phrase].length;
      text.textContent = phrases[phrase];
      phase = "holding";
    }
    if (!paused && visible && !document.hidden) timer = setTimeout(step, 100);
  }
  document.addEventListener("portfolio:motion", (event) => {
    paused = event.detail.paused;
    synchronize();
  });
  document.addEventListener("visibilitychange", synchronize);
  preference.addEventListener("change", (event) => {
    paused = event.matches;
    synchronize();
  });
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    synchronize();
  }).observe(row);
  synchronize();
}

function initializeClock(timezone) {
  const clock = document.querySelector("#dubai-time");
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const update = () => {
    clock.textContent = `${format.format(new Date())} LOCAL TIME`;
  };
  update();
  setInterval(() => {
    if (!document.hidden) update();
  }, 15000);
  document.addEventListener("visibilitychange", update);
}

function initializeContact(email) {
  const toast = document.querySelector("#toast");
  const button = document.querySelector("#copy-email");
  let timer;
  const notify = (message) => {
    clearTimeout(timer);
    toast.textContent = message;
    toast.classList.add("is-visible");
    timer = setTimeout(() => toast.classList.remove("is-visible"), 3200);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      notify("Email copied. Let’s start a conversation.");
    } catch {
      notify(`Copy unavailable. Email: ${email}`);
    }
  };
  button.addEventListener("click", copy);
  return copy;
}

function initializeMotionControls() {
  const button = document.querySelector("#global-motion");
  const sceneToggle = document.querySelector(".motion-toggle");
  const reflect = (paused) => {
    button.setAttribute("aria-pressed", String(paused));
    button.setAttribute(
      "aria-label",
      paused ? "Resume visual effects" : "Pause visual effects",
    );
    button.querySelector(".motion-label").textContent = paused
      ? "Motion off"
      : "Motion on";
  };
  document.addEventListener("portfolio:motion", (event) =>
    reflect(event.detail.paused),
  );
  const savePreference = () => {
    try {
      localStorage.setItem(
        "portfolio:motion-paused",
        sceneToggle.getAttribute("aria-pressed"),
      );
    } catch {
      /* Storage can be disabled. */
    }
  };
  button.addEventListener("click", () => {
    sceneToggle.click();
    savePreference();
  });
  // Scene handlers are installed after this initializer; a microtask reads their result.
  sceneToggle.addEventListener("click", () => queueMicrotask(savePreference));
  queueMicrotask(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      const saved = localStorage.getItem("portfolio:motion-paused");
      if (saved !== null && saved !== sceneToggle.getAttribute("aria-pressed"))
        sceneToggle.click();
    } catch {
      /* Keep the operating system preference. */
    }
  });
}

function initializeCommandMenu({ profile, publications, projects, copyEmail }) {
  const dialog = document.querySelector("#command-dialog");
  const input = document.querySelector("#command-search");
  const list = document.querySelector("#command-results");
  const status = document.querySelector("#command-status");
  const sections = [
    ["about", "About & education", "The person behind the work"],
    [
      "research",
      "Research & publications",
      "Agent memory, vision, and software intelligence",
    ],
    ["projects", "Selected projects", "Systems and applications"],
    ["experience", "Industry experience", "Emirates"],
    ["toolkit", "Skills & toolkit", "AI, languages, and infrastructure"],
    ["recognition", "Awards & community", "Milestones and leadership"],
    ["contact", "Get in touch", profile.email],
  ];
  const openDetails = (selector) => {
    document.querySelector(selector).click();
    document
      .querySelector("#detail-dialog")
      .addEventListener("close", () => opener?.focus({ preventScroll: true }), {
        once: true,
      });
  };
  const jump = (id) => {
    const section = document.getElementById(id);
    section.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
    history.replaceState(null, "", `#${id}`);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  };
  const actions = [
    ...sections.map(([id, title, subtitle]) => ({
      title,
      subtitle,
      group: "SECTION",
      icon: "↳",
      run: () => jump(id),
    })),
    ...publications.map((paper) => ({
      title: paper.name,
      subtitle: paper.title,
      group: "RESEARCH",
      icon: "◈",
      keywords: paper.tags.join(" "),
      run: () => {
        // Restore all papers so a command also works after a restrictive filter.
        document.querySelector("#paper-search").value = "";
        document.querySelector('[data-filter="all"]').click();
        openDetails(`[data-paper="${CSS.escape(paper.id)}"]`);
      },
    })),
    ...projects.map((project) => ({
      title: project.name,
      subtitle: project.category,
      group: "PROJECT",
      icon: "⌘",
      run: () => openDetails(`[data-project="${CSS.escape(project.id)}"]`),
    })),
    {
      title: "Copy email address",
      subtitle: profile.email,
      group: "ACTION",
      icon: "⧉",
      run: copyEmail,
    },
  ];
  let matches = [],
    selected = 0,
    opener;
  function select(index) {
    selected = index;
    const buttons = [...list.querySelectorAll("[data-command-index]")];
    buttons.forEach((button, i) =>
      button.setAttribute("aria-selected", String(i === selected)),
    );
    const active = buttons[selected];
    if (active) {
      input.setAttribute("aria-activedescendant", active.id);
      active.scrollIntoView({ block: "nearest" });
    } else input.removeAttribute("aria-activedescendant");
  }
  function render() {
    const tokens = input.value
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    matches = actions.filter((action) =>
      tokens.every((token) =>
        `${action.title} ${action.subtitle} ${action.group} ${action.keywords || ""}`
          .toLowerCase()
          .includes(token),
      ),
    );
    selected = 0;
    list.innerHTML = matches.length
      ? matches
          .map(
            (action, index) =>
              `<button class="command-result" id="command-option-${index}" role="option" aria-selected="${index === 0}" tabindex="-1" data-command-index="${index}"><span class="command-result-icon" aria-hidden="true">${action.icon}</span><span class="command-result-copy"><strong>${escape(action.title)}</strong><small>${escape(action.subtitle)}</small></span><span class="command-group">${action.group}</span><span class="command-enter" aria-hidden="true">↵</span></button>`,
          )
          .join("")
      : '<div class="command-empty">No matches. Try “memory”, “projects”, or “contact”.</div>';
    status.textContent = `${matches.length} results`;
    // Do not scroll the unopened dialog or move keyboard focus out of the input.
    if (matches.length)
      input.setAttribute("aria-activedescendant", "command-option-0");
    else input.removeAttribute("aria-activedescendant");
    list.scrollTop = 0;
  }
  function open(trigger) {
    if (dialog.open) {
      dialog.close();
      return;
    }
    if (document.querySelector("dialog[open]")) return;
    opener = trigger || document.activeElement;
    if (opener === document.body)
      opener = document.querySelector(".command-trigger");
    input.value = "";
    render();
    dialog.showModal();
    input.focus();
  }
  function execute(index) {
    const action = matches[index];
    if (!action) return;
    dialog.close();
    requestAnimationFrame(() => action.run());
  }
  document
    .querySelectorAll("[data-command-trigger]")
    .forEach((button) => button.addEventListener("click", () => open(button)));
  document
    .querySelector("#command-close")
    .addEventListener("click", () => dialog.close());
  input.addEventListener("input", render);
  input.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (
      ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) &&
      matches.length
    ) {
      event.preventDefault();
      select(
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? matches.length - 1
            : (selected +
                (event.key === "ArrowDown" ? 1 : -1) +
                matches.length) %
              matches.length,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      execute(selected);
    }
  });
  list.addEventListener("click", (event) => {
    const result = event.target.closest("[data-command-index]");
    if (result) execute(Number(result.dataset.commandIndex));
  });
  list.addEventListener("pointermove", (event) => {
    const result = event.target.closest("[data-command-index]");
    if (result) select(Number(result.dataset.commandIndex));
  });
  document.addEventListener("keydown", (event) => {
    if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "k" &&
      !event.isComposing
    ) {
      event.preventDefault();
      open();
    }
  });
  dialog.addEventListener("close", () => {
    if (!document.querySelector("dialog[open]"))
      opener?.focus({ preventScroll: true });
  });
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
}
