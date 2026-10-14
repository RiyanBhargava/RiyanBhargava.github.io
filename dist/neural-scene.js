/**
 * Lightweight 3D particle sculpture using perspective projection on Canvas 2D.
 * No WebGL dependency or downloaded models. Includes drag, pause, reduced
 * motion, resize handling, and suspension outside the viewport / hidden tabs.
 */
export function createNeuralScene(canvas, toggle) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.hidden = true;
    toggle.hidden = true;
    return;
  }
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0,
    height = 0,
    frame = 0;
  let rotation = -0.3,
    tilt = 0.64,
    targetTilt = 0.64,
    lastTime = 0;
  let paused = reducedMotion.matches,
    visible = true,
    dragging = false;
  let lastX = 0,
    lastY = 0;
  const rings = 100,
    segments = 28;
  const points = [];

  // A gently twisted torus: the open center gives the sculpture depth.
  for (let ring = 0; ring < rings; ring++) {
    const u = (ring / rings) * Math.PI * 2;
    for (let segment = 0; segment < segments; segment++) {
      const v = (segment / segments) * Math.PI * 2;
      const tube = 0.43 + 0.06 * Math.sin(u * 3);
      const radius = 1.04 + tube * Math.cos(v);
      points.push({
        x: radius * Math.cos(u),
        y: radius * Math.sin(u),
        z: tube * Math.sin(v) + 0.13 * Math.sin(u * 2),
        ring,
        segment,
      });
    }
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }
  function project(point) {
    const cos = Math.cos(rotation),
      sin = Math.sin(rotation);
    const x = point.x * cos - point.y * sin;
    const y = point.x * sin + point.y * cos;
    const tiltedY = y * Math.cos(tilt) - point.z * Math.sin(tilt);
    const z = y * Math.sin(tilt) + point.z * Math.cos(tilt);
    const perspective = 4.5 / (4.5 - z);
    const scale = Math.min(width * 0.285, height * 0.285);
    const angle = -0.42;
    const screenX = x * Math.cos(angle) - tiltedY * Math.sin(angle);
    const screenY = x * Math.sin(angle) + tiltedY * Math.cos(angle);
    return {
      x: width * 0.53 + screenX * scale * perspective,
      y: height * 0.49 + screenY * scale * perspective,
      depth: z,
      perspective,
      ring: point.ring,
      segment: point.segment,
    };
  }
  function draw() {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    // Subtle orbital guides frame the particle form.
    ctx.save();
    ctx.translate(width * 0.53, height * 0.49);
    ctx.rotate(-0.42);
    ctx.strokeStyle = "#667d3e20";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, width * 0.44, height * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, width * 0.46, height * 0.27, 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    const projected = points.map(project);
    // Sparsely connected longitudinal threads make it read as a neural mesh.
    ctx.lineWidth = 0.45;
    for (let i = 0; i < projected.length; i++) {
      const p = projected[i];
      if (p.segment % 4 !== 0 || p.ring % 2 !== 0) continue;
      const next = projected[(i + segments * 2) % projected.length];
      const opacity = Math.max(0.035, 0.11 + p.depth * 0.045);
      ctx.strokeStyle = `rgba(183,222,108,${opacity})`;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(next.x, next.y);
      ctx.stroke();
    }
    projected.sort((a, b) => a.depth - b.depth);
    for (const p of projected) {
      const brightness = Math.max(0.13, Math.min(0.95, 0.43 + p.depth * 0.29));
      const size = (0.62 + 0.22 * p.perspective) * (width < 400 ? 0.9 : 1);
      ctx.fillStyle = `rgba(208,242,140,${brightness})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();
      // A handful of brighter connection nodes add dimensional highlights.
      if (p.ring % 17 === 0 && p.segment % 7 === 0 && p.depth > 0) {
        ctx.fillStyle = "#d7fa91";
        ctx.shadowColor = "#b9e767";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
  }
  function loop(time) {
    frame = 0;
    if (paused || !visible || document.hidden) return;
    const delta = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    if (!dragging) rotation += delta * 0.09;
    tilt += (targetTilt - tilt) * 0.05;
    draw();
    frame = requestAnimationFrame(loop);
  }
  function syncAnimation() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.setAttribute(
      "aria-label",
      paused ? "Play 3D animation" : "Pause 3D animation",
    );
    toggle.innerHTML = `<span aria-hidden="true">${paused ? "▷" : "Ⅱ"}</span>`;
    if (!paused && visible && !document.hidden) {
      lastTime = performance.now();
      frame = requestAnimationFrame(loop);
    } else draw();
  }
  toggle.addEventListener("click", () => {
    paused = !paused;
    syncAnimation();
  });
  reducedMotion.addEventListener("change", (event) => {
    paused = event.matches;
    syncAnimation();
  });
  new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      syncAnimation();
    },
    { threshold: 0 },
  ).observe(canvas);
  document.addEventListener("visibilitychange", syncAnimation);
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener("pointerdown", (event) => {
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    rotation += (event.clientX - lastX) * 0.006;
    targetTilt = Math.max(
      -1.3,
      Math.min(1.3, targetTilt + (event.clientY - lastY) * 0.004),
    );
    if (paused) tilt = targetTilt;
    lastX = event.clientX;
    lastY = event.clientY;
    draw();
  });
  canvas.addEventListener("pointerup", () => {
    dragging = false;
  });
  canvas.addEventListener("pointercancel", () => {
    dragging = false;
  });
  resize();
  syncAnimation();
}
