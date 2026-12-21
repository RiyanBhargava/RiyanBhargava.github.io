import {
  profile,
  researchDomains,
  publications,
  projects,
  learning,
  experience,
  skillGroups,
  awards,
  leadership,
} from "../content.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(pointer: fine)").matches;
const root = document.documentElement;
const pad = (n, l = 2) => String(n).padStart(l, "0");

/* ------------------------------------------------------------------ */
/* Render content                                                      */
/* ------------------------------------------------------------------ */

const arrow = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;

function renderHero() {
  $("#heroStatus").textContent = profile.status;
  $("#heroRole").innerHTML = `${esc(profile.role)} <span class="sep">/</span> ${esc(profile.location)}`;
  $("#typedPrefix").textContent = profile.typedPrefix;
  $("#coords").textContent = profile.coordinates;
  $("#heroPhoto").src = profile.photo;
  $("#heroPhoto").alt = profile.photoAlt;
  const venues = new Set(publications.map((p) => p.venue).filter(Boolean)).size;
  const stats = [
    [profile.education.cgpa, "CGPA", 2],
    [publications.length, "Papers", 0],
    [venues, "Venues", 0],
    [awards.length, "Awards", 0],
  ];
  $("#heroStats").innerHTML = stats
    .map(([v, l, dec]) => `<div><dt>${l}</dt><dd data-count="${v}" data-dec="${dec}">${dec ? "0.00" : "00"}</dd></div>`)
    .join("");
  const words = researchDomains.map((d) => d.label).concat(["Multi-agent systems", "Production RAG", "Federated learning", "Medical AI"]);
  const chunk = words.map((w) => `<span>${esc(w)}</span><i>✦</i>`).join("");
  $("#band").innerHTML = chunk + chunk + chunk;
}

/** About: a fanned 3D deck of photos; click/tap or use arrow keys to cycle. */
function renderDeck() {
  const items = profile.gallery || [];
  const deck = $("#deck");
  if (!items.length) {
    deck.hidden = true;
    return;
  }
  $("#deckStack").innerHTML = items
    .map(
      (g, i) => `<figure class="deck__card" data-i="${i}">
        <img src="${esc(g.src)}" alt="${esc(g.alt)}" loading="lazy" />
        <span class="deck__tag mono">${pad(i + 1)} · ${esc(g.tag)}</span>
      </figure>`,
    )
    .join("");
  $("#deckDots").innerHTML = items.map((_, i) => `<button aria-label="Show photo ${i + 1}" data-i="${i}"></button>`).join("");
  const cards = $$(".deck__card", deck);
  const dots = $$("#deckDots button");
  let top = 0;
  const show = (n) => {
    top = (n + items.length) % items.length;
    cards.forEach((card, i) => card.style.setProperty("--pos", (i - top + items.length) % items.length));
    dots.forEach((d, i) => d.classList.toggle("is-on", i === top));
    $("#deckCount").textContent = `${pad(top + 1)} / ${pad(items.length)}`;
    $("#deckCaption").textContent = items[top].caption;
  };
  show(0);
  $("#deckStack").addEventListener("click", () => show(top + 1));
  $("#deckDots").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) show(+b.dataset.i);
  });
  deck.tabIndex = 0;
  deck.setAttribute("role", "group");
  deck.setAttribute("aria-label", "Photo gallery. Use the arrow keys to browse.");
  deck.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(top + 1);
    if (e.key === "ArrowLeft") show(top - 1);
  });
  if (!reduced) setInterval(() => isVisible(deck) && !deck.matches(":hover") && show(top + 1), 4500);
}

function renderAbout() {
  renderDeck();
  $("#statement").innerHTML = profile.intro
    .split(" ")
    .map((w) => `<span class="w">${esc(w)}</span>`)
    .join(" ");
  $("#aboutText").textContent = profile.about;
  const e = profile.education;
  const pct = Math.min(1, parseFloat(e.cgpa) / 10);
  $("#edu").innerHTML = (e.banner ? `<figure class="edu__banner"><img src="${esc(e.banner)}" alt="${esc(e.bannerAlt || e.institution)}" loading="lazy" /><figcaption class="mono">${esc(e.institution.toUpperCase())}</figcaption></figure>` : "") + `
    <div class="edu__ring" style="--p:${pct}">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs><linearGradient id="ringGrad" x1="0" x2="1"><stop offset="0" stop-color="#5ef2ff"/><stop offset="1" stop-color="#9d7bff"/></linearGradient></defs>
        <circle cx="60" cy="60" r="52" class="track"/>
        <circle cx="60" cy="60" r="52" class="bar" pathLength="100"/>
      </svg>
      <div><b data-count="${esc(e.cgpa)}" data-dec="2">0.00</b><span>CGPA / 10</span></div>
    </div>
    <div class="edu__info">
      <p class="mono">EDUCATION</p>
      <h3>${e.logo ? `<img src="${esc(e.logo)}" alt="" loading="lazy" />` : ""}${esc(e.institution)}</h3>
      <p>${esc(e.degree)}</p>
      <p class="muted mono">${esc(e.period)}</p>
    </div>`;
  const chips = e.coursework.map((c) => `<span>${esc(c)}</span>`).join("");
  $("#course").innerHTML = chips + chips + chips;
}

let activeDomain = researchDomains[0]?.id;
let activeFilter = "all";

function renderResearch() {
  const accepted = publications.filter((p) => p.venue);
  const venues = [...new Set(accepted.map((p) => p.venue))];
  const list = venues.length > 1 ? `${venues.slice(0, -1).join(", ")} & ${venues.at(-1)}` : venues[0];
  $("#researchSub").textContent = `${publications.length} papers · ${accepted.length} accepted${list ? ` at ${list}` : ""}`;
  $("#domains").innerHTML = researchDomains
    .map(
      (d) => `<button role="tab" class="domain" data-domain="${esc(d.id)}" style="--c:${esc(d.color)}" aria-selected="false" data-cursor="Morph">
        <span class="domain__code mono">${esc(d.code)}</span>
        <span class="domain__sym" aria-hidden="true">${esc(d.symbol)}</span>
        <span class="domain__label">${esc(d.label)}</span>
      </button>`,
    )
    .join("");
  const cats = ["all", ...new Set(publications.map((p) => p.category))];
  $("#filters").innerHTML = cats
    .map((c) => `<button class="filter" data-filter="${c}" aria-pressed="${c === "all"}">${c === "all" ? "All papers" : esc(c)}<sup>${c === "all" ? publications.length : publications.filter((p) => p.category === c).length}</sup></button>`)
    .join("");
  $("#papers").innerHTML = publications
    .map(
      (p, i) => `<li class="paper" data-id="${esc(p.id)}" data-cat="${esc(p.category)}" data-reveal style="--i:${i}">
        <button class="paper__head" aria-expanded="false" aria-controls="paper-${esc(p.id)}">
          <span class="paper__idx mono">P.${pad(i + 1)}</span>
          <span class="paper__main">
            <span class="paper__name">${esc(p.name)}</span>
            <span class="paper__title">${esc(p.title)}</span>
          </span>
          <span class="paper__meta">
            ${p.venue ? `<span class="badge badge--venue">${esc(p.venue)}${p.ranking ? ` · ${esc(p.ranking)}` : ""}</span>` : ""}
            <span class="badge badge--status${/accept/i.test(p.status) ? " is-accepted" : ""}"><i></i>${esc(p.status)}</span>
          </span>
          <span class="paper__plus" aria-hidden="true"></span>
        </button>
        <div class="paper__body" id="paper-${esc(p.id)}">
          <div>
            <p class="paper__desc">${esc(p.description)}</p>
            <p class="paper__details">${esc(p.details)}</p>
            <p class="tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</p>
            ${p.url ? `<a class="link" href="${esc(p.url)}" target="_blank" rel="noopener">Read paper ${arrow}</a>` : ""}
          </div>
        </div>
      </li>`,
    )
    .join("");
  $("#domains").addEventListener("click", (e) => {
    const b = e.target.closest("[data-domain]");
    if (b) setDomain(b.dataset.domain);
  });
  $("#domains").addEventListener("keydown", (e) => {
    if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    const i = researchDomains.findIndex((d) => d.id === activeDomain);
    const n = researchDomains[(i + (e.key === "ArrowRight" ? 1 : researchDomains.length - 1)) % researchDomains.length];
    setDomain(n.id);
    $(`[data-domain="${n.id}"]`).focus();
  });
  $("#filters").addEventListener("click", (e) => {
    const b = e.target.closest("[data-filter]");
    if (!b) return;
    activeFilter = b.dataset.filter;
    $$("#filters .filter").forEach((f) => f.setAttribute("aria-pressed", f === b));
    $$(".paper").forEach((p) => p.classList.toggle("is-hidden", activeFilter !== "all" && p.dataset.cat !== activeFilter));
  });
  $("#papers").addEventListener("click", (e) => {
    const h = e.target.closest(".paper__head");
    if (!h) return;
    const li = h.parentElement;
    const open = !li.classList.contains("is-open");
    li.classList.toggle("is-open", open);
    h.setAttribute("aria-expanded", open);
  });
  setDomain(activeDomain, true);
}

function setDomain(id, silent) {
  const d = researchDomains.find((x) => x.id === id);
  if (!d) return;
  activeDomain = id;
  $$(".domain").forEach((b) => {
    const on = b.dataset.domain === id;
    b.setAttribute("aria-selected", on);
    b.tabIndex = on ? 0 : -1;
  });
  const related = [...d.papers, ...d.projects];
  const names = related
    .map((r) => publications.find((p) => p.id === r)?.name || projects.find((p) => p.id === r)?.name)
    .filter(Boolean);
  $("#domainInfo").innerHTML = `
    <h3 style="--c:${esc(d.color)}">${esc(d.title)}</h3>
    <p>${esc(d.description)}</p>
    <p class="domain-info__rel mono">LINKED → ${names.map(esc).join(" · ")}</p>`;
  $(".research").style.setProperty("--dc", d.color);
  $("#reactorCode").textContent = d.code;
  $("#reactorLabel").textContent = d.label.toUpperCase();
  $("#reactorSymbol").textContent = d.symbol;
  $("#reactorMeaning").textContent = d.meaning;
  $$(".paper").forEach((p) => p.classList.toggle("is-linked", d.papers.includes(p.dataset.id)));
  if (!silent) syncShape(true);
}

function renderProjects() {
  $("#projectList").innerHTML = projects
    .map(
      (p) => `<article class="project" data-reveal data-glow>
        <div class="project__border" aria-hidden="true"></div>
        <div class="project__top">
          <span class="project__num" aria-hidden="true">${esc(p.number)}</span>
          <div class="project__titles">
            <p class="mono project__cat">${esc(p.category)}</p>
            <h3>${esc(p.name)}</h3>
            <p class="project__tagline">${esc(p.tagline)}</p>
          </div>
          <a class="btn btn--ghost btn--sm" href="${esc(p.github)}" target="_blank" rel="noopener" data-magnetic data-cursor="Code">GitHub ${arrow}</a>
        </div>
        <div class="project__grid">
          <div class="project__copy">
            <p>${esc(p.description)}</p>
            <p class="muted">${esc(p.details)}</p>
            <ul class="feat">${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
            <p class="tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</p>
          </div>
          <div class="pipe" data-pipe style="--n:${p.workflow.length}">
            <div class="pipe__head mono"><span><i></i>PIPELINE.RUN</span><span class="pipe__step">01/${pad(p.workflow.length)}</span></div>
            <div class="pipe__track">
              <div class="pipe__line"><i class="pipe__packet"></i></div>
              ${p.workflow
                .map((s, i) => `<button class="pipe__node" data-i="${i}" style="--i:${i}"><span class="pipe__dot"></span><span class="pipe__name">${esc(s.name)}</span></button>`)
                .join("")}
            </div>
            <div class="pipe__console" aria-live="polite">
              ${p.workflow
                .map(
                  (s, i) => `<div class="pipe__out" data-i="${i}"><p>${esc(s.description)}</p><p class="mono pipe__result"><span>OUTPUT →</span> ${esc(s.output)}</p></div>`,
                )
                .join("")}
            </div>
          </div>
        </div>
      </article>`,
    )
    .join("");
  $("#learning").innerHTML = learning
    .map(
      (l) => `<a class="learn" href="${esc(l.url)}" target="_blank" rel="noopener" data-reveal data-glow>
        <span class="learn__status mono"><i></i>${esc(l.status)}</span>
        <h3>${esc(l.name)}</h3>
        <p class="mono muted">${esc(l.subtitle)}</p>
        <p>${esc(l.description)}</p>
        <span class="learn__go">${arrow}</span>
      </a>`,
    )
    .join("");
  $$("[data-pipe]").forEach(setupPipe);
}

function setupPipe(pipe) {
  const nodes = $$(".pipe__node", pipe);
  const outs = $$(".pipe__out", pipe);
  const step = $(".pipe__step", pipe);
  let i = 0;
  let hold = false;
  const set = (n) => {
    i = n;
    nodes.forEach((b, k) => {
      b.classList.toggle("is-on", k === n);
      b.classList.toggle("is-done", k < n);
    });
    outs.forEach((o, k) => o.classList.toggle("is-on", k === n));
    step.textContent = `${pad(n + 1)}/${pad(nodes.length)}`;
    pipe.style.setProperty("--at", nodes.length > 1 ? n / (nodes.length - 1) : 0);
  };
  set(0);
  nodes.forEach((b) =>
    b.addEventListener("click", () => {
      hold = true;
      set(+b.dataset.i);
    }),
  );
  pipe.addEventListener("pointerleave", () => (hold = false));
  if (!reduced)
    setInterval(() => {
      if (!hold && isVisible(pipe)) set((i + 1) % nodes.length);
    }, 2800);
}

function isVisible(el) {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < innerHeight;
}

function renderExperience() {
  $("#xp").innerHTML = experience
    .map((x) => {
      const [start, end] = x.period.split(/\s*—\s*/);
      const year = (x.period.match(/\d{4}/) || [""])[0];
      const bars = Array.from({ length: 46 }, () => `<i style="--w:${1 + Math.round(Math.random() * 3)}px"></i>`).join("");
      return `<div class="ek" data-reveal>
        <div class="ek__logo">${x.logo ? `<img src="${esc(x.logo)}" alt="${esc(x.company)} logo" />` : ""}</div>
        <div class="ek__text">
          <p class="mono ek__kicker"><i></i>INTERNSHIP · ${esc(year)}</p>
          <h3 class="ek__name">${esc(x.company)}</h3>
          <p class="ek__role">${esc(x.role)}${x.department ? ` <span>·</span> <b>${esc(x.department)}</b>` : ""}</p>
          <p class="ek__meta mono">${esc(x.location || "")}${x.location ? " · " : ""}${esc(x.period)}</p>
        </div>
      </div>
      <div class="xp__grid">
        <div class="xp__left">
          <article class="pass" data-reveal data-tilt>
            <div class="pass__main">
              <div class="pass__top">
                ${x.logo ? `<img src="${esc(x.logo)}" alt="" loading="lazy" />` : ""}
                <span class="pass__airline">${esc(x.company.toUpperCase())}</span>
                <span class="mono pass__class">BOARDING PASS</span>
              </div>
              <div class="pass__route">
                <div><b>BPDC</b><span>BITS Pilani · Dubai</span></div>
                <div class="pass__flight" aria-hidden="true">
                  <svg viewBox="0 0 200 60" preserveAspectRatio="none"><path d="M4 52 Q100 -14 196 52" fill="none" stroke="currentColor" stroke-dasharray="3 5"/></svg>
                  <span class="pass__plane">✈</span>
                </div>
                <div><b>EK</b><span>${esc(x.department || x.company)}</span></div>
              </div>
              <dl class="pass__grid">
                <div><dt>Passenger</dt><dd>${esc(profile.name.toUpperCase())}</dd></div>
                <div><dt>Role</dt><dd>${esc(x.role)}</dd></div>
                <div><dt>Department</dt><dd>${esc(x.department || "—")}</dd></div>
                <div><dt>Departure</dt><dd>${esc(start || x.period)}</dd></div>
                <div><dt>Arrival</dt><dd>${esc(end || "")}</dd></div>
                <div><dt>Base</dt><dd>${esc(x.location || "Dubai")}</dd></div>
              </dl>
            </div>
            <div class="pass__stub" aria-hidden="true">
              <span class="mono">SEQ 001</span>
              <div class="pass__code">${bars}</div>
              <span class="mono">${esc(x.company.toUpperCase())}</span>
            </div>
          </article>
          <p class="xp__summary" data-reveal>${esc(x.summary)}</p>
          <ol class="xp__points">
            ${x.points.map((p, i) => `<li data-reveal style="--i:${i}"><span class="mono">0${i + 1}</span><div><h4>${esc(p.title)}</h4><p>${esc(p.text)}</p></div></li>`).join("")}
          </ol>
        </div>
        <div class="xp__right"><div class="globe-stage" data-stage="globe"><div class="frame"><i></i><i></i><i></i><i></i></div><p class="mono">DXB · 25.25°N 55.36°E<br/><span>EMIRATES HUB · ROUTES LIVE</span></p></div></div>
      </div>`;
    })
    .join("");
}

const groupColors = ["#5ef2ff", "#9d7bff", "#ffb86b", "#ff6ad5", "#7dffb0"];

function renderSkills() {
  $("#skillLegend").innerHTML = skillGroups
    .map(
      (g, i) => `<button class="legend" data-g="${i}" style="--c:${groupColors[i % groupColors.length]}" data-reveal>
        <span class="mono">${esc(g.number)}</span><b>${esc(g.title)}</b><span class="legend__n mono">${g.skills.length}</span>
        <span class="legend__list">${g.skills.map(esc).join(" · ")}</span>
      </button>`,
    )
    .join("");
  const items = skillGroups.flatMap((g, gi) => g.skills.map((s) => ({ s, gi })));
  $("#sphereList").innerHTML = items
    .map(({ s, gi }) => `<li data-g="${gi}" style="--c:${groupColors[gi % groupColors.length]}">${esc(s)}</li>`)
    .join("");
  setupSphere();
  $("#skillLegend").addEventListener("pointerover", (e) => {
    const b = e.target.closest("[data-g]");
    $("#sphere").dataset.focus = b ? b.dataset.g : "";
  });
  $("#skillLegend").addEventListener("pointerleave", () => ($("#sphere").dataset.focus = ""));
  $("#skillLegend").addEventListener("focusin", (e) => ($("#sphere").dataset.focus = e.target.closest("[data-g]")?.dataset.g ?? ""));
  $("#skillLegend").addEventListener("click", (e) => {
    const b = e.target.closest("[data-g]");
    if (b) b.classList.toggle("is-open");
  });
}

function setupSphere() {
  const box = $("#sphere");
  const lis = $$("#sphereList li");
  const n = lis.length;
  const pts = lis.map((_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  let ax = 0.3;
  let ay = 0;
  let vx = 0.0016;
  let vy = 0.004;
  let drag = null;
  box.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY };
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener("pointermove", (e) => {
    if (drag) {
      vy = (e.clientX - drag.x) * 0.0009;
      vx = -(e.clientY - drag.y) * 0.0009;
      drag = { x: e.clientX, y: e.clientY };
    } else if (e.pointerType === "mouse") {
      const r = box.getBoundingClientRect();
      vy += (((e.clientX - r.left) / r.width - 0.5) * 0.012 - vy) * 0.05;
      vx += (-((e.clientY - r.top) / r.height - 0.5) * 0.008 - vx) * 0.05;
    }
  });
  const end = () => (drag = null);
  box.addEventListener("pointerup", end);
  box.addEventListener("pointercancel", end);
  const frame = () => {
    if (isVisible(box)) {
      if (!reduced) {
        ax += vx;
        ay += vy;
        if (!drag) {
          vx += (0.0012 - vx) * 0.01;
          vy += (0.0035 - vy) * 0.01;
        }
      }
      const R = box.clientWidth * 0.42;
      const ca = Math.cos(ax);
      const sa = Math.sin(ax);
      const cb = Math.cos(ay);
      const sb = Math.sin(ay);
      for (let i = 0; i < n; i++) {
        const [x, y, z] = pts[i];
        const x1 = x * cb + z * sb;
        const z1 = -x * sb + z * cb;
        const y2 = y * ca - z1 * sa;
        const z2 = y * sa + z1 * ca;
        const k = (z2 + 1.6) / 2.6;
        const el = lis[i];
        el.style.transform = `translate(-50%,-50%) translate3d(${(x1 * R).toFixed(1)}px,${(y2 * R).toFixed(1)}px,0) scale(${(0.55 + k * 0.6).toFixed(3)})`;
        el.style.opacity = (0.15 + k * 0.85).toFixed(3);
        el.style.zIndex = Math.round(k * 100);
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function renderRecognition() {
  $("#awards").innerHTML = awards
    .map(
      (a, i) => `<article class="award" data-reveal data-holo style="--i:${i}">
        <div class="award__foil" aria-hidden="true"></div>
        <span class="award__idx mono">${pad(i + 1)} / ${pad(awards.length)}</span>
        <span class="award__icon" aria-hidden="true">${["◆", "⬡", "✦", "▲"][i % 4]}</span>
        <h3>${esc(a.title)}</h3>
        <p class="award__result">${esc(a.result)}</p>
        <p class="mono muted">${esc(a.context)}</p>
      </article>`,
    )
    .join("");
  $("#leadership").innerHTML = leadership
    .map((l, i) => `<li data-reveal style="--i:${i}"><span class="mono">${pad(i + 1)}</span><b>${esc(l.organization)}</b><span>${esc(l.role)}</span></li>`)
    .join("");
}

function renderContact() {
  $("#emailText").textContent = profile.email;
  $("#contactLinks").innerHTML = [
    ["GitHub", profile.github, profile.github.replace(/^https:\/\/(www\.)?/, "")],
    ["LinkedIn", profile.linkedin, "in/" + profile.linkedin.split("/in/")[1]?.replace(/\/$/, "")],
    ["Phone", `tel:${profile.phoneHref}`, profile.phone],
  ]
    .map(([l, h, t]) => `<a href="${esc(h)}" ${h.startsWith("http") ? 'target="_blank" rel="noopener"' : ""} data-magnetic><span class="mono">${l}</span><b>${esc(t)}</b>${arrow}</a>`)
    .join("");
  $("#emailBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      toast("Email copied to clipboard ✓");
    } catch {
      location.href = `mailto:${profile.email}`;
    }
  });
  $("#year").textContent = new Date().getFullYear();
}

let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("is-on"), 2200);
}

/* ------------------------------------------------------------------ */
/* Effects                                                             */
/* ------------------------------------------------------------------ */

const GLYPHS = "!<>-_\\/[]{}=+*^?#01ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function scramble(el, text = el.dataset.text || el.textContent, dur = 700) {
  if (reduced) return;
  el.dataset.text = text;
  const start = performance.now();
  const run = (now) => {
    const p = Math.min(1, (now - start) / dur);
    const keep = Math.floor(p * text.length);
    el.textContent = text
      .split("")
      .map((ch, i) => (i < keep || ch === " " ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
      .join("");
    if (p < 1) requestAnimationFrame(run);
    else el.textContent = text;
  };
  requestAnimationFrame(run);
}

function splitHero() {
  let k = 0;
  $$("[data-split]").forEach((w) => {
    const text = w.textContent;
    const last = Math.max(1, text.length - 1);
    w.innerHTML = text
      .split("")
      .map((ch, j) => `<span class="ch" style="--k:${k++};--j:${(j / last).toFixed(3)}" data-ch="${ch}">${ch}</span>`)
      .join("");
  });
}
function heroIntro() {
  root.classList.remove("is-booting");
  root.classList.add("is-ready");
  $$(".hero .ch").forEach((c) => {
    const k = +getComputedStyle(c).getPropertyValue("--k");
    setTimeout(() => scramble(c, c.dataset.ch, 500), 150 + k * 45);
  });
  setTimeout(typeLoop, 900);
  setTimeout(() => countUp($("#heroStats")), 900);
  const lock = () => {
    $("#scan").classList.add("is-locked");
    $("#scanStatus").textContent = "IDENTITY CONFIRMED";
    const el = $("#scanMatch");
    el.dataset.count = "99.7";
    el.dataset.dec = "1";
    countUp(el.parentElement);
  };
  setTimeout(lock, reduced ? 0 : 3000);
}

/** Tilt the hero card in 3D toward the cursor; layers inside sit at different depths. */
function setupScanTilt() {
  const card = $("#scanCard");
  if (!finePointer || reduced || !card) return;
  let tx = 0;
  let ty = 0;
  let x = 0;
  let y = 0;
  let running = false;
  const step = () => {
    x += (tx - x) * 0.08;
    y += (ty - y) * 0.08;
    card.style.setProperty("--ry", `${(x * 14).toFixed(2)}deg`);
    card.style.setProperty("--rx", `${(-y * 10).toFixed(2)}deg`);
    if (Math.abs(tx - x) + Math.abs(ty - y) > 0.001) requestAnimationFrame(step);
    else running = false;
  };
  addEventListener(
    "pointermove",
    (e) => {
      if (scrollY > innerHeight) return;
      const r = card.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (innerHeight / 2)));
      if (!running) {
        running = true;
        requestAnimationFrame(step);
      }
    },
    { passive: true },
  );
}

function typeLoop() {
  const el = $("#typed");
  const phrases = profile.typedPhrases;
  if (reduced) {
    el.textContent = phrases[0];
    return;
  }
  let p = 0;
  let i = 0;
  let del = false;
  const tick = () => {
    const word = phrases[p];
    i += del ? -1 : 1;
    el.textContent = word.slice(0, i);
    let wait = del ? 28 : 55 + Math.random() * 50;
    if (!del && i === word.length) {
      del = true;
      wait = 1900;
    } else if (del && i === 0) {
      del = false;
      p = (p + 1) % phrases.length;
      wait = 350;
    }
    setTimeout(tick, wait);
  };
  tick();
}

function countUp(scope) {
  $$("[data-count]", scope).forEach((el) => {
    if (el.dataset.done) return;
    el.dataset.done = 1;
    const target = parseFloat(el.dataset.count);
    const dec = +el.dataset.dec || 0;
    const fmt = (v) => (dec ? v.toFixed(dec) : pad(Math.round(v)));
    if (reduced) return (el.textContent = fmt(target));
    const t0 = performance.now();
    const run = (now) => {
      const p = Math.min(1, (now - t0) / 1400);
      el.textContent = fmt(target * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  });
}

function setupReveal() {
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        countUp(e.target);
        if (e.target.classList.contains("sec-title")) scrambleEm(e.target);
        io.unobserve(e.target);
      }),
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );
  $$("[data-reveal], .edu").forEach((el) => io.observe(el));
}
function scrambleEm(title) {
  const em = $("em", title);
  if (em) setTimeout(() => scramble(em, em.textContent, 900), 250);
}

function setupCursor() {
  if (!finePointer || reduced) return;
  root.classList.add("has-cursor");
  const dot = $(".cursor__dot");
  const ring = $(".cursor__ring");
  const label = $(".cursor__label");
  let x = innerWidth / 2;
  let y = innerHeight / 2;
  let rx = x;
  let ry = y;
  addEventListener("pointermove", (e) => {
    x = e.clientX;
    y = e.clientY;
    dot.style.transform = `translate(${x}px,${y}px)`;
  });
  const loop = () => {
    rx += (x - rx) * 0.16;
    ry += (y - ry) * 0.16;
    ring.style.transform = `translate(${rx}px,${ry}px)`;
    requestAnimationFrame(loop);
  };
  loop();
  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest("a, button, [data-cursor], [data-tilt]");
    root.classList.toggle("cursor-hover", !!t);
    const text = t?.closest("[data-cursor]")?.dataset.cursor || "";
    label.textContent = text;
    root.classList.toggle("cursor-label", !!text);
  });
  document.addEventListener("pointerdown", () => root.classList.add("cursor-down"));
  document.addEventListener("pointerup", () => root.classList.remove("cursor-down"));
}

function setupMagnetic() {
  if (!finePointer || reduced) return;
  document.addEventListener("pointermove", (e) => {
    const t = e.target.closest("[data-magnetic]");
    $$("[data-magnetic].is-mag").forEach((m) => {
      if (m !== t) {
        m.classList.remove("is-mag");
        m.style.transform = "";
      }
    });
    if (!t) return;
    const r = t.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    t.classList.add("is-mag");
    t.style.transform = `translate(${dx * 0.22}px, ${dy * 0.3}px)`;
  });
}

function setupTilt() {
  if (!finePointer || reduced) return;
  document.addEventListener("pointermove", (e) => {
    const t = e.target.closest("[data-tilt], [data-holo], [data-glow]");
    $$(".is-tilting").forEach((el) => {
      if (el !== t) {
        el.classList.remove("is-tilting");
        el.style.removeProperty("--rx");
        el.style.removeProperty("--ry");
      }
    });
    if (!t) return;
    const r = t.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    t.classList.add("is-tilting");
    t.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    t.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    if (t.matches("[data-tilt], [data-holo]")) {
      const amt = t.matches("[data-holo]") ? 14 : 8;
      t.style.setProperty("--rx", `${((0.5 - py) * amt).toFixed(2)}deg`);
      t.style.setProperty("--ry", `${((px - 0.5) * amt).toFixed(2)}deg`);
    }
  });
}

function setupStatement() {
  const el = $("#statement");
  const words = $$(".w", el);
  const update = () => {
    const r = el.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (innerHeight * 0.5 + r.height * 0.5)));
    const lit = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle("is-lit", i < lit));
  };
  if (reduced) return words.forEach((w) => w.classList.add("is-lit"));
  addEventListener("scroll", update, { passive: true });
  update();
}

function setupClock() {
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: profile.timezone, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  const tick = () => {
    const s = fmt.format(new Date());
    $("#clock").textContent = s;
    const bc = $("#bootClock");
    if (bc) bc.textContent = `DXB ${s}`;
  };
  tick();
  setInterval(tick, 1000);
}

function setupMenu() {
  const btn = $("#menuBtn");
  const menu = $("#menu");
  const set = (open) => {
    btn.setAttribute("aria-expanded", open);
    root.classList.toggle("menu-open", open);
    if (open) menu.hidden = false;
    else setTimeout(() => !root.classList.contains("menu-open") && (menu.hidden = true), 400);
  };
  btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", (e) => e.target.closest("a") && set(false));
  addEventListener("keydown", (e) => e.key === "Escape" && set(false));
  $$(".nav__links [data-scramble]").forEach((a) => {
    const label = a.lastChild;
    const span = document.createElement("span");
    span.textContent = label.textContent;
    a.replaceChild(span, label);
    a.addEventListener("pointerenter", () => scramble(span, span.dataset.text || span.textContent, 380));
  });
}

/* ------------------------------------------------------------------ */
/* Sections ↔ world                                                    */
/* ------------------------------------------------------------------ */

let world = null;
const sections = $$("main > section");
let activeSection = null;

function setupRail() {
  $("#rail").innerHTML = sections
    .map((s, i) => `<a href="#${s.id}" data-for="${s.id}" tabindex="-1"><span>${pad(i)} ${esc(s.dataset.label)}</span></a>`)
    .join("");
  $("#rail").setAttribute("aria-hidden", "true");
}

function syncShape(force) {
  const mid = innerHeight * 0.5;
  let best = sections[0];
  for (const s of sections) {
    const r = s.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) best = s;
  }
  if (best !== activeSection || force) {
    activeSection = best;
    $$("#rail a").forEach((a) => a.classList.toggle("is-on", a.dataset.for === best.id));
    $$(".nav__links a").forEach((a) => a.classList.toggle("is-on", a.getAttribute("href") === `#${best.id}`));
    if (world && !root.classList.contains("is-booting")) {
      let name = best.dataset.shape;
      if (name === "domain") name = activeDomain;
      const stageKey = best.dataset.shape;
      const stage = $(`[data-stage="${stageKey}"]`, best);
      const narrow = innerWidth < 900;
      const bgDim = narrow && name !== "portrait" ? 0.55 : 1;
      world.setShape(name, { stage: stage && stage.offsetParent ? stage : null, opacity: bgDim });
    }
  }
}

function setupScroll() {
  const hud = $("#hudScroll");
  const nav = $("#nav");
  let queued = false;
  const onScroll = () => {
    queued = false;
    syncShape();
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    hud.textContent = pad(Math.round(p * 100), 3);
    nav.classList.toggle("is-scrolled", scrollY > 40);
  };
  addEventListener(
    "scroll",
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(onScroll);
      }
    },
    { passive: true },
  );
  addEventListener("resize", () => syncShape(true));
  onScroll();
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

async function boot() {
  const log = $("#bootLog");
  const lines = [
    "mounting /memory/persistent … ok",
    `indexing ${publications.length} research papers … ok`,
    `linking ${projects.length} agentic systems … ok`,
    "calibrating trust lattice … ok",
    "locking face-id landmarks …",
    "syncing clock · Asia/Dubai … ok",
    "vision online. welcome.",
  ];
  const worldReady = startWorld();
  if (reduced) {
    await worldReady;
    $("#boot").remove();
    return heroIntro();
  }
  let skip = false;
  $("#boot").addEventListener("click", () => (skip = true));
  const pct = $("#bootPct");
  const bar = $("#bootBar");
  const t0 = performance.now();
  const DUR = 2300;
  let shown = 0;
  let ready = false;
  worldReady.then(() => (ready = true));
  await new Promise((resolve) => {
    const tick = (now) => {
      let p = Math.min(1, (now - t0) / DUR);
      if (!ready) p = Math.min(p, 0.9);
      if (skip && ready) p = 1;
      const v = Math.round(p * 100);
      pct.textContent = pad(v, 3);
      bar.style.transform = `scaleX(${p})`;
      const want = Math.floor(p * lines.length);
      while (shown < want) {
        const li = document.createElement("li");
        li.innerHTML = `<span>${pad(shown + 1)}</span>${esc(lines[shown])}`;
        log.appendChild(li);
        shown++;
      }
      if (p >= 1) setTimeout(resolve, skip ? 0 : 250);
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  $("#boot").classList.add("is-done");
  setTimeout(() => $("#boot")?.remove(), 1200);
  heroIntro();
  setTimeout(() => syncShape(true), 250);
}

async function startWorld() {
  const canvas = $("#world");
  try {
    const { World, webglAvailable } = await import("./world.js");
    if (!webglAvailable()) throw new Error("no webgl");
    world = new World(canvas, { reducedMotion: reduced });
    $("#hudPts").textContent = world.N.toLocaleString("en-US");
    const labels = { halo: "FACE-ID.ORBIT", galaxy: "GALAXY", memory: "LEMNISCATE.∞", trust: "LATTICE.ICOSA", engineering: "MODULES.3³", network: "NETWORK.MLP", globe: "GLOBE.DXB", waves: "FIELD.WAVE", dust: "STARDUST", portal: "PORTAL.OPEN" };
    world.onShape = (name) => scramble($("#hudMode"), labels[name] || name.toUpperCase(), 500);
    world.build({ domains: researchDomains });
    world.start();
    if (reduced) syncShape(true);
  } catch (err) {
    console.warn("3D world unavailable:", err);
    root.classList.add("no-webgl");
    canvas.remove();
  }
}

/* ------------------------------------------------------------------ */

renderHero();
renderAbout();
renderResearch();
renderProjects();
renderExperience();
renderSkills();
renderRecognition();
renderContact();
splitHero();
setupRail();
setupReveal();
setupCursor();
setupMagnetic();
setupTilt();
setupScanTilt();
setupStatement();
setupClock();
setupMenu();
setupScroll();
boot();
