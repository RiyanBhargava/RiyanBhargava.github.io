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
    chrome.clone(),
  );
  sculpture.rotation.set(0.3, 0.1, 0.3);
  assembly.add(sculpture);

  // Each form stands for a specific part of the portfolio, not a model output.
  const trust = new THREE.Group();
  const trustCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.85, 1),
    chrome.clone(),
  );
  trustCore.material.color.set("#b9e3ed");
  trust.add(trustCore);
  const lattice = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.55, 1)),
    new THREE.LineBasicMaterial({
      color: 0x8de3f9,
      transparent: true,
      opacity: 0.78,
    }),
  );
  trust.add(lattice);
  const latticeVertices = new THREE.IcosahedronGeometry(1.55, 1).getAttribute(
    "position",
  );
  const latticePoints = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", latticeVertices),
    new THREE.PointsMaterial({
      color: 0xd9faff,
      size: 0.055,
      transparent: true,
      opacity: 0.9,
    }),
  );
  trust.add(latticePoints);
  assembly.add(trust);

  const engineering = new THREE.Group();
  const modulePositions = [
    [0, 0, 0],
    [-0.95, 0.8, 0.3],
    [0.9, 0.7, -0.35],
    [-0.8, -0.8, -0.4],
    [0.9, -0.7, 0.4],
  ];
  const modules = modulePositions.map((position, index) => {
    const material = chrome.clone();
    material.color.set(index === 0 ? "#ffe2c1" : "#cbb7d7");
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(
        index === 0 ? 0.8 : 0.57,
        index === 0 ? 0.8 : 0.57,
        index === 0 ? 0.8 : 0.57,
      ),
      material,
    );
    cube.position.set(...position);
    cube.rotation.set(0.1, 0.2, 0.1);
    cube.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(cube.geometry),
        new THREE.LineBasicMaterial({
          color: 0xffc995,
          transparent: true,
          opacity: 0.7,
        }),
      ),
    );
    engineering.add(cube);
    return cube;
  });
  const moduleLinksGeometry = new THREE.BufferGeometry();
  const linkPositions = new THREE.Float32BufferAttribute(
    new Float32Array((modules.length - 1) * 6),
    3,
  );
  moduleLinksGeometry.setAttribute("position", linkPositions);
  const moduleLinks = new THREE.LineSegments(
    moduleLinksGeometry,
    new THREE.LineBasicMaterial({
      color: 0xd8b39d,
      transparent: true,
      opacity: 0.55,
    }),
  );
  engineering.add(moduleLinks);
  assembly.add(engineering);
  const models = [sculpture, trust, engineering];
  const weights = [1, 0, 0];
  let previousModelTime = performance.now();
  let selectedDomain = 0,
    spread = 0;
  const modelMaterials = models.map((model) => {
    const materials = new Set();
    model.traverse((node) => {
      if (node.material) {
        const values = Array.isArray(node.material)
          ? node.material
          : [node.material];
        values.forEach((material) => {
          material.transparent = true;
          material.userData.originalOpacity = material.opacity;
          materials.add(material);
        });
      }
    });
    return [...materials];
  });
  function updateModels(immediate = false) {
    const now = performance.now();
    const blend =
      1 - Math.exp(-Math.min(0.2, (now - previousModelTime) / 1000) * 10);
    previousModelTime = now;
    models.forEach((model, index) => {
      weights[index] = immediate
        ? Number(index === selectedDomain)
        : weights[index] +
          (Number(index === selectedDomain) - weights[index]) * blend;
      model.visible = weights[index] > 0.01;
      model.scale.setScalar(0.8 + weights[index] * 0.2);
      modelMaterials[index].forEach((material) => {
        material.opacity = material.userData.originalOpacity * weights[index];
      });
    });
    lattice.scale.setScalar(1 + spread * 0.3);
    latticePoints.scale.copy(lattice.scale);
    modules.forEach((module, index) => {
      module.position
        .fromArray(modulePositions[index])
        .multiplyScalar(1 + spread * 0.65);
      if (index) {
        linkPositions.setXYZ((index - 1) * 2, 0, 0, 0);
        linkPositions.setXYZ(
          (index - 1) * 2 + 1,
          module.position.x,
          module.position.y,
          module.position.z,
        );
      }
    });
    linkPositions.needsUpdate = true;
  }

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
  orbit(1.9, 0xefba87, [0.25, 1.05, 0.45], 0.004);
  const satellites = [];
  const satelliteTargets = [];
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
    satellite.material = satellite.material.clone();
    satellite.material.color.set([0xc6b1ed, 0x8fdfff, 0xecc29f][i]);
    satellites.push(satellite);
    const target = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 12, 12),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    target.userData.domain = ["memory", "trust", "engineering"][i];
    orbits[i].add(target);
    satelliteTargets.push(target);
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
  let obscured = false;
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
  let pointerDownX = 0,
    pointerDownY = 0;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  document.addEventListener("portfolio:domain", (event) => {
    selectedDomain = event.detail.index;
    canvas.dataset.domain = event.detail.id;
    orbits.forEach((orbit, index) =>
      orbit.children.slice(0, 2).forEach((mesh, childIndex) => {
        mesh.material.opacity =
          index === selectedDomain
            ? childIndex
              ? 0.13
              : 1
            : childIndex
              ? 0.035
              : 0.3;
      }),
    );
    updateModels(paused || !visible);
    render();
  });
  document.addEventListener("portfolio:reactor-spread", (event) => {
    spread = event.detail.value;
    updateModels(true);
    render();
  });
  document.addEventListener("portfolio:reactor-zoom", (event) => {
    camera.position.z = Math.max(
      6.8,
      Math.min(14, camera.position.z + event.detail.delta),
    );
    render();
  });
  document.addEventListener("portfolio:reactor-reset", () => {
    targetX = 0.28;
    targetY = -0.1;
    assembly.rotation.set(targetX, targetY, -0.4);
    camera.position.z = canvas.clientWidth < 450 ? 11.2 : 9.8;
    render();
  });
  function render() {
    if (canvas.hidden) return;
    updateModels(paused);
    orbits.forEach((orbit) => orbit.scale.setScalar(1 + spread * 0.2));
    satellites.forEach((satellite, index) => {
      const angle = elapsed * (0.15 + index * 0.06) + index * 2.15;
      const radius = [2.08, 2.3, 1.9][index];
      satellite.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
        0,
      );
      satellite.rotation.y = elapsed * 0.2;
      satelliteTargets[index].position.copy(satellite.position);
    });
    renderer.render(scene, camera);
  }
  function tick(time) {
    frame = 0;
    if (paused || obscured || !visible || document.hidden || canvas.hidden)
      return;
    const delta = Math.max(0, Math.min((time - previousTime) / 1000, 0.05));
    previousTime = time;
    elapsed += delta;
    sculpture.rotation.y += delta * 0.09;
    sculpture.rotation.z += delta * 0.035;
    trust.rotation.y += delta * 0.09;
    trust.rotation.z += delta * 0.025;
    engineering.rotation.y += delta * 0.09;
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
    if (!paused && !obscured && visible && !document.hidden) {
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
  const modalObserver = new MutationObserver(() => {
    obscured = Boolean(
      document.querySelector("#detail-dialog[open], #command-dialog[open]"),
    );
    synchronize();
  });
  document
    .querySelectorAll("#detail-dialog, #command-dialog")
    .forEach((dialog) =>
      modalObserver.observe(dialog, {
        attributes: true,
        attributeFilter: ["open"],
      }),
    );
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
    pointerDownX = event.clientX;
    pointerDownY = event.clientY;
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
  canvas.addEventListener("pointerup", (event) => {
    dragging = false;
    if (
      Math.hypot(event.clientX - pointerDownX, event.clientY - pointerDownY) < 7
    ) {
      const bounds = canvas.getBoundingClientRect();
      pointer.set(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        (-(event.clientY - bounds.top) / bounds.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(satelliteTargets)[0];
      if (hit)
        document
          .querySelector(`button[data-domain="${hit.object.userData.domain}"]`)
          .click();
    }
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
  canvas.dataset.domain = "memory";
  updateModels(true);
  synchronize();
}
