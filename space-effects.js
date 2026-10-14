/** Ambient space, pointer depth, and progressive entrance animations. */
export function initializeSpaceEffects() {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.querySelector("#starfield");
  const ctx = canvas.getContext("2d");
  let paused = preference.matches,
    frame = 0,
    width = 0,
    height = 0;
  let pointerX = 0,
    pointerY = 0,
    scroll = 0,
    lastFrame = 0,
    time = 0;
  let stars = [];
  function resize() {
    width = innerWidth;
    height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    let seed = 712;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    stars = Array.from({ length: width < 600 ? 125 : 280 }, () => ({
      x: random() * width,
      y: random() * height,
      radius: random() * 1.1 + 0.25,
      depth: random(),
      phase: random() * Math.PI * 2,
    }));
    draw();
  }
  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    for (const star of stars) {
      const x = (star.x + pointerX * star.depth * 16 + width) % width;
      const y =
        (star.y +
          pointerY * star.depth * 12 -
          scroll * star.depth * 0.045 +
          height * 100) %
        height;
      const alpha =
        0.16 + (Math.sin(time * 0.35 + star.phase) * 0.5 + 0.5) * 0.48;
      ctx.fillStyle = `rgba(${star.depth > 0.65 ? "180,174,255" : "212,228,255"},${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, star.radius, 0, Math.PI * 2);
      ctx.fill();
      if (star.radius > 1.15 && star.depth > 0.65) {
        ctx.strokeStyle = `rgba(184,193,255,${alpha * 0.35})`;
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(x - 4, y);
        ctx.lineTo(x + 4, y);
        ctx.moveTo(x, y - 4);
        ctx.lineTo(x, y + 4);
        ctx.stroke();
      }
    }
    const cycle = time % 13;
    if (cycle < 1.4 && !paused) {
      const x = width * 0.75 - cycle * 230,
        y = height * 0.13 + cycle * 95;
      const gradient = ctx.createLinearGradient(x, y, x + 100, y - 42);
      gradient.addColorStop(0, "#c7bcff99");
      gradient.addColorStop(1, "#c7bcff00");
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 100, y - 42);
      ctx.stroke();
    }
  }
  function tick(now) {
    frame = 0;
    if (paused || document.hidden) return;
    if (now - lastFrame > 33) {
      time += Math.min((now - lastFrame) / 1000, 0.06);
      lastFrame = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    document.documentElement.classList.toggle("motion-paused", paused);
    if (!paused && !document.hidden) {
      lastFrame = performance.now();
      frame = requestAnimationFrame(tick);
    } else draw();
  }
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener(
    "pointermove",
    (event) => {
      pointerX = event.clientX / width - 0.5;
      pointerY = event.clientY / height - 0.5;
    },
    { passive: true },
  );
  window.addEventListener(
    "scroll",
    () => {
      scroll = scrollY;
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("portfolio:motion", (event) => {
    paused = event.detail.paused;
    sync();
  });
  preference.addEventListener("change", (event) => {
    paused = event.matches;
    sync();
  });
  resize();
  sync();

  const finePointer = window.matchMedia("(pointer: fine)");
  document
    .querySelectorAll(".project-card, .education-card, .learning-card")
    .forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        if (!finePointer.matches || paused) return;
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        card.style.setProperty("--tilt-x", `${(0.5 - y) * 5}deg`);
        card.style.setProperty("--tilt-y", `${(x - 0.5) * 7}deg`);
        card.style.setProperty("--shine-x", `${x * 100}%`);
        card.style.setProperty("--shine-y", `${y * 100}%`);
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
      });
    });
  if (!preference.matches) {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.08, rootMargin: "0px 0px 25px 0px" },
    );
    document
      .querySelectorAll(
        ".section-heading, .about-layout, .project-card, .skill-group, .leadership-layout, .contact-section h2",
      )
      .forEach((node) => {
        node.classList.add("reveal");
        observer.observe(node);
      });
    preference.addEventListener("change", (event) => {
      if (event.matches)
        document
          .querySelectorAll(".reveal")
          .forEach((node) => node.classList.add("is-visible"));
    });
  }
}
