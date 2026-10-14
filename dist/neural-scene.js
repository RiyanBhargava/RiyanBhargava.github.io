import * as THREE from "./vendor/three.module.min.js";

/**
 * THE CURIOSITY ENGINE
 * A WebGL sculpture with a procedural reflection map, chrome torus knot,
 * luminous orbital paths, satellite bodies, and a surrounding particle shell.
 * All geometry and textures are generated locally.
 */
export function createNeuralScene(canvas, toggle) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
  } catch {
    canvas.hidden = true;
    canvas.parentElement.classList.add("scene-fallback");
    let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const synchronizeFallback = () => {
      toggle.setAttribute("aria-pressed", String(paused));
      toggle.setAttribute(
        "aria-label",
        paused ? "Play space animations" : "Pause space animations",
      );
      toggle.innerHTML = `<span aria-hidden="true">${paused ? "▷" : "Ⅱ"}</span>`;
      document.dispatchEvent(
        new CustomEvent("portfolio:motion", { detail: { paused } }),
      );
    };
    toggle.addEventListener("click", () => {
      paused = !paused;
      synchronizeFallback();
    });
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
      "change",
      (event) => {
        paused = event.matches;
        synchronizeFallback();
      },
    );
    synchronizeFallback();
    return;
  }
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 9.8);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.45;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // Bright studio panels create sculptural reflections across the chrome.
  const environmentCanvas = document.createElement("canvas");
  environmentCanvas.width = 1024;
  environmentCanvas.height = 512;
  const paint = environmentCanvas.getContext("2d");
  paint.fillStyle = "#161528";
  paint.fillRect(0, 0, 1024, 512);
  const panels = [
    [40, 60, 100, 340, "#eef3ff"],
    [260, 0, 45, 512, "#a997ff"],
    [420, 160, 240, 90, "#ffffff"],
    [720, 0, 75, 512, "#7ce7ff"],
    [880, 90, 125, 280, "#ded3ff"],
  ];
  for (const [x, y, w, h, color] of panels) {
    const gradient = paint.createLinearGradient(x, y, x + w, y + h);
    gradient.addColorStop(0, "#1b1930");
    gradient.addColorStop(0.35, color);
    gradient.addColorStop(0.65, color);
    gradient.addColorStop(1, "#11111e");
    paint.fillStyle = gradient;
    paint.fillRect(x, y, w, h);
  }
  const environmentTexture = new THREE.CanvasTexture(environmentCanvas);
  environmentTexture.mapping = THREE.EquirectangularReflectionMapping;
  environmentTexture.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(environmentTexture);
  scene.environment = environment.texture;
  environmentTexture.dispose();
  pmrem.dispose();

  scene.add(new THREE.AmbientLight(0xa6b6ff, 0.7));
  const keyLight = new THREE.DirectionalLight(0xf2edff, 5);
  keyLight.position.set(-3, 4, 5);
  scene.add(keyLight);
  const fillLight = new THREE.PointLight(0x9774ff, 35, 20);
  fillLight.position.set(-3, -1, 2);
  scene.add(fillLight);
  const rimLight = new THREE.PointLight(0x63dfff, 45, 20);
  rimLight.position.set(4, 2, -1);
  scene.add(rimLight);

  const assembly = new THREE.Group();
  assembly.rotation.set(0.28, -0.1, -0.4);
  scene.add(assembly);
  const chrome = new THREE.MeshPhysicalMaterial({
    color: 0xc4c4e8,
    metalness: 0.96,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.55,
  });
  const sculpture = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.04, 0.34, 220, 36, 2, 3),
    chrome,
  );
  sculpture.rotation.set(0.3, 0.1, 0.3);
  assembly.add(sculpture);

  // A wider translucent tube surrounds each thin orbital line for a soft glow.
  const orbits = [];
  function orbit(radius, color, rotation, thickness = 0.009) {
    const group = new THREE.Group();
    group.rotation.set(...rotation);
    group.add(
      new THREE.Mesh(
        new THREE.TorusGeometry(radius, thickness, 8, 180),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.92,
        }),
      ),
    );
    group.add(
      new THREE.Mesh(
        new THREE.TorusGeometry(radius, thickness * 4, 8, 180),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.075,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    assembly.add(group);
    orbits.push(group);
  }
  orbit(2.08, 0xa18aff, [1.05, 0.28, 0.15]);
  orbit(2.3, 0x72ddff, [1.25, -0.7, -0.45], 0.005);
  orbit(1.9, 0xc2b3ff, [0.25, 1.05, 0.45], 0.004);
  const satellites = [];
  for (let i = 0; i < 3; i++) {
    const satellite = new THREE.Mesh(
      i === 1
        ? new THREE.OctahedronGeometry(0.16)
        : new THREE.SphereGeometry(i === 0 ? 0.16 : 0.11, 24, 24),
      i === 1
        ? new THREE.MeshPhysicalMaterial({
            color: 0x8fdfff,
            metalness: 0.8,
            roughness: 0.12,
            emissive: 0x2b6b8f,
            emissiveIntensity: 0.4,
          })
        : chrome,
    );
    orbits[i].add(satellite);
    satellites.push(satellite);
  }

  let randomSeed = 91;
  const random = () => {
    randomSeed = (randomSeed * 16807) % 2147483647;
    return (randomSeed - 1) / 2147483646;
  };
  const particleCount = window.innerWidth < 600 ? 340 : 700;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(random() * 2 - 1);
    const radius = 2.6 + random() * 1.05;
    positions.set(
      [
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi),
      ],
      i * 3,
    );
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(positions, 3),
  );
  const particles = new THREE.Points(
    particleGeometry,
    new THREE.PointsMaterial({
      color: 0xa9adff,
      size: 0.015,
      transparent: true,
      opacity: 0.58,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(particles);

  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let paused = preference.matches,
    visible = true,
    dragging = false,
    frame = 0;
  let previousTime = 0,
    elapsed = 0,
    lastX = 0,
    lastY = 0;
  let targetX = 0.28,
    targetY = -0.1,
    mouseX = 0,
    mouseY = 0;
  function render() {
    if (canvas.hidden) return;
    satellites.forEach((satellite, index) => {
      const angle = elapsed * (0.15 + index * 0.06) + index * 2.15;
      const radius = [2.08, 2.3, 1.9][index];
      satellite.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
        0,
      );
      satellite.rotation.y = elapsed * 0.2;
    });
    renderer.render(scene, camera);
  }
  function tick(time) {
    frame = 0;
    if (paused || !visible || document.hidden || canvas.hidden) return;
    const delta = Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    elapsed += delta;
    sculpture.rotation.y += delta * 0.09;
    sculpture.rotation.z += delta * 0.035;
    particles.rotation.y += delta * 0.018;
    assembly.position.y = Math.sin(elapsed * 0.45) * 0.09;
    assembly.rotation.x +=
      (targetX + mouseY * 0.12 - assembly.rotation.x) * 0.035;
    assembly.rotation.y +=
      (targetY + mouseX * 0.18 - assembly.rotation.y) * 0.035;
    render();
    frame = requestAnimationFrame(tick);
  }
  function synchronize() {
    cancelAnimationFrame(frame);
    frame = 0;
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.setAttribute(
      "aria-label",
      paused ? "Play space animations" : "Pause space animations",
    );
    toggle.innerHTML = `<span aria-hidden="true">${paused ? "▷" : "Ⅱ"}</span>`;
    document.documentElement.classList.toggle("motion-paused", paused);
    document.dispatchEvent(
      new CustomEvent("portfolio:motion", { detail: { paused } }),
    );
    if (!paused && visible && !document.hidden) {
      previousTime = performance.now();
      frame = requestAnimationFrame(tick);
    } else render();
  }
  new ResizeObserver(() => {
    const { width, height } = canvas.parentElement.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = width < 450 ? 11.2 : 9.8;
    camera.updateProjectionMatrix();
    render();
  }).observe(canvas.parentElement);
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    synchronize();
  }).observe(canvas);
  toggle.addEventListener("click", () => {
    paused = !paused;
    synchronize();
  });
  preference.addEventListener("change", (event) => {
    paused = event.matches;
    synchronize();
  });
  document.addEventListener("visibilitychange", synchronize);
  window.addEventListener(
    "pointermove",
    (event) => {
      mouseX = event.clientX / innerWidth - 0.5;
      mouseY = event.clientY / innerHeight - 0.5;
    },
    { passive: true },
  );
  canvas.addEventListener("pointerdown", (event) => {
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    targetY += (event.clientX - lastX) * 0.008;
    targetX = Math.max(
      -1.2,
      Math.min(1.2, targetX + (event.clientY - lastY) * 0.006),
    );
    lastX = event.clientX;
    lastY = event.clientY;
    if (paused) {
      assembly.rotation.x = targetX;
      assembly.rotation.y = targetY;
      render();
    }
  });
  canvas.addEventListener("pointerup", () => {
    dragging = false;
  });
  canvas.addEventListener("pointercancel", () => {
    dragging = false;
  });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    canvas.hidden = true;
    canvas.parentElement.classList.add("scene-fallback");
  });
  canvas.dataset.renderer = "webgl";
  synchronize();
}
