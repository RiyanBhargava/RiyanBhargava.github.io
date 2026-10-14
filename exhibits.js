import * as THREE from "./vendor/three.module.min.js";
import { escapeHTML as escape } from "./utils.js";

/** Three compact exhibits; each stops rendering offscreen or when paused. */
function createExhibit(canvas, build) {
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
    canvas.parentElement.classList.add("exhibit-fallback");
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  scene.add(new THREE.AmbientLight(0xb5a4ed, 1.3));
  const key = new THREE.DirectionalLight(0xf1e7ff, 4);
  key.position.set(-2, 4, 5);
  scene.add(key);
  const fill = new THREE.PointLight(0x779dff, 20, 20);
  fill.position.set(3, 1, 3);
  scene.add(fill);
  let obscured = false;
  let visible = false,
    paused = matchMedia("(prefers-reduced-motion: reduce)").matches,
    frame = 0,
    elapsed = 0,
    previous = 0;
  const api = {
    scene,
    camera,
    canvas,
    render: () => renderer.render(scene, camera),
    update: () => {},
    resize: () => {},
  };
  build(api);
  function tick(time) {
    frame = 0;
    if (!visible || obscured || paused || document.hidden || canvas.hidden)
      return;
    elapsed += Math.max(0, Math.min((time - previous) / 1000, 0.05));
    previous = time;
    api.update(elapsed);
    api.render();
    frame = requestAnimationFrame(tick);
  }
  function synchronize() {
    cancelAnimationFrame(frame);
    frame = 0;
    api.update(elapsed);
    api.render();
    if (visible && !obscured && !paused && !document.hidden && !canvas.hidden) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  new ResizeObserver(() => {
    const { width, height } = canvas.parentElement.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    api.resize(width, height);
    camera.updateProjectionMatrix();
    api.update(elapsed);
    api.render();
  }).observe(canvas.parentElement);
  new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      synchronize();
    },
    { rootMargin: "70px" },
  ).observe(canvas);
  document.addEventListener("portfolio:motion", (event) => {
    paused = event.detail.paused;
    synchronize();
  });
  document.addEventListener("visibilitychange", synchronize);
  const modalObserver = new MutationObserver(() => {
    obscured = Boolean(document.querySelector("dialog[open]"));
    synchronize();
  });
  document.querySelectorAll("dialog").forEach((dialog) =>
    modalObserver.observe(dialog, {
      attributes: true,
      attributeFilter: ["open"],
    }),
  );
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    canvas.hidden = true;
    canvas.parentElement.classList.add("exhibit-fallback");
  });
  canvas.dataset.renderer = "webgl";
  return api;
}

const material = (color, emissive = 0x000000) =>
  new THREE.MeshStandardMaterial({
    color,
    metalness: 0.55,
    roughness: 0.28,
    emissive,
    emissiveIntensity: 0.3,
  });
function outlinedBox(width, height, depth, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material(color),
  );
  mesh.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry),
      new THREE.LineBasicMaterial({
        color: 0xcab5ff,
        transparent: true,
        opacity: 0.55,
      }),
    ),
  );
  return mesh;
}
function curveBetween(points, color) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((point) => new THREE.Vector3(...point)),
  );
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(curve.getPoints(60)),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 }),
  );
  return { curve, line };
}

export function initializeExhibits({ publications, projects }) {
  initializeConstellation(publications);
  document.querySelectorAll("[data-exhibit]").forEach((host) => {
    const project = projects.find((item) => item.id === host.dataset.exhibit);
    if (!project) return;
    let selected = 0;
    const api = createExhibit(host.querySelector("canvas"), (view) => {
      view.camera.position.set(0, 3.2, 4.9);
      view.camera.lookAt(0, 0, 0);
      const display = new THREE.Group();
      display.rotation.y = -0.12;
      view.scene.add(display);
      const stageObjects = [],
        particles = [],
        curves = [];
      if (project.id === "agentic") {
        for (let i = 0; i < 3; i++) {
          const chip = new THREE.Group();
          chip.position.set((i - 1) * 1.45, 0, (i - 1) * 0.15);
          const base = outlinedBox(1.0, 0.17, 0.85, 0x49356c);
          chip.add(base);
          const layer = outlinedBox(0.78, 0.08, 0.65, 0x8d74b4);
          layer.position.y = 0.16;
          chip.add(layer);
          const core = new THREE.Mesh(
            i === 0
              ? new THREE.TorusGeometry(0.18, 0.045, 10, 30)
              : i === 1
                ? new THREE.OctahedronGeometry(0.23)
                : new THREE.BoxGeometry(0.29, 0.27, 0.29),
            material(0xd6c2ff, 0x543878),
          );
          core.position.y = 0.43;
          core.rotation.x = i === 0 ? Math.PI / 2 : 0;
          chip.add(core);
          for (let j = 0; j < 5; j++) {
            for (const side of [-1, 1]) {
              const pin = new THREE.Mesh(
                new THREE.BoxGeometry(0.07, 0.035, 0.14),
                material(0x98cce5),
              );
              pin.position.set((j - 2) * 0.16, 0, side * 0.49);
              chip.add(pin);
            }
          }
          display.add(chip);
          stageObjects.push(chip);
          if (i < 2) {
            const path = curveBetween(
              [
                [(i - 1) * 1.45 + 0.5, 0.1, 0],
                [i * 1.45 - 0.7, 0.4, -0.1],
                [i * 1.45 - 0.5, 0.1, 0],
              ],
              0xa8d9f5,
            );
            display.add(path.line);
            curves.push(path.curve);
          }
        }
      } else {
        const documents = new THREE.Group();
        documents.position.x = -1.85;
        for (let i = 0; i < 5; i++) {
          const page = outlinedBox(0.58, 0.88, 0.055, 0x5f4b7d);
          page.position.set(i * 0.09, i * 0.04, -i * 0.16);
          page.rotation.z = 0.07 * (i - 2);
          documents.add(page);
          for (let line = 0; line < 4; line++) {
            const text = new THREE.Mesh(
              new THREE.BoxGeometry(line === 3 ? 0.25 : 0.4, 0.012, 0.012),
              new THREE.MeshBasicMaterial({ color: 0xb8a2db }),
            );
            text.position.set(0, 0.22 - line * 0.13, 0.035);
            page.add(text);
          }
        }
        display.add(documents);
        stageObjects.push(documents);
        const retrieval = new THREE.Group();
        const core = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.53, 1),
          material(0xa48bc9, 0x332150),
        );
        retrieval.add(core);
        retrieval.add(
          new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.7, 1)),
            new THREE.LineBasicMaterial({
              color: 0xa6dcff,
              transparent: true,
              opacity: 0.55,
            }),
          ),
        );
        display.add(retrieval);
        stageObjects.push(retrieval);
        const answer = outlinedBox(1.05, 1.2, 0.1, 0x645381);
        answer.position.set(1.8, 0.1, 0);
        answer.rotation.y = -0.22;
        for (let i = 0; i < 5; i++) {
          const line = new THREE.Mesh(
            new THREE.BoxGeometry(i === 4 ? 0.4 : 0.75, 0.02, 0.02),
            new THREE.MeshBasicMaterial({
              color: i === 4 ? 0x8ee5c4 : 0xcbb7e9,
            }),
          );
          line.position.set(i === 4 ? -0.17 : 0, 0.35 - i * 0.16, 0.06);
          answer.add(line);
        }
        display.add(answer);
        stageObjects.push(answer);
        const monitoring = new THREE.Group();
        monitoring.position.set(0, -0.82, 0.6);
        for (let i = 0; i < 4; i++) {
          const bar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 0.12 + i * 0.09, 10),
            material(0x8fe0cd, 0x254e45),
          );
          bar.position.x = (i - 1.5) * 0.17;
          monitoring.add(bar);
        }
        display.add(monitoring);
        stageObjects.push(monitoring);
        for (const points of [
          [
            [-1.5, 0.2, 0],
            [-1, 0.65, 0],
            [0, 0, 0],
          ],
          [
            [0, 0, 0],
            [0.95, 0.65, 0],
            [1.7, 0.2, 0],
          ],
          [
            [1.7, 0.1, 0],
            [1, -0.8, 0.5],
            [0, -0.8, 0.6],
          ],
        ]) {
          const path = curveBetween(points, 0xa6c9f5);
          display.add(path.line);
          curves.push(path.curve);
        }
      }
      curves.forEach(() => {
        const pulse = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xd7efff }),
        );
        display.add(pulse);
        particles.push(pulse);
      });
      const stageMaterials = stageObjects.map((object) => {
        const values = [];
        object.traverse((node) => {
          if (node.isMesh && node.material.emissive) values.push(node.material);
        });
        return values;
      });
      view.select = () =>
        stageMaterials.forEach((values, index) =>
          values.forEach((value) => {
            value.emissive.set(
              index === selected
                ? project.id === "rag" && index === 3
                  ? 0x29624e
                  : 0x63448b
                : 0x000000,
            );
            value.emissiveIntensity = index === selected ? 0.5 : 0;
          }),
        );
      view.select();
      view.update = (time) => {
        display.rotation.y = -0.12 + Math.sin(time * 0.16) * 0.1;
        stageObjects.forEach((object, index) => {
          object.scale.lerp(
            new THREE.Vector3().setScalar(index === selected ? 1.12 : 0.93),
            0.1,
          );
          if (project.id === "agentic")
            object.position.y +=
              (index === selected
                ? 0.17 - object.position.y
                : 0 - object.position.y) * 0.1;
        });
        particles.forEach((pulse, index) =>
          pulse.position.copy(
            curves[index].getPoint(
              THREE.MathUtils.euclideanModulo(time * 0.25 + index * 0.25, 1),
            ),
          ),
        );
      };
      view.resize = (width) => {
        view.camera.position.z = width < 350 ? 6.7 : 4.9;
        view.camera.lookAt(0, 0, 0);
      };
    });
    host.querySelectorAll("[data-exhibit-step]").forEach((button) =>
      button.addEventListener("click", () => {
        selected = Number(button.dataset.exhibitStep);
        host
          .querySelectorAll("[data-exhibit-step]")
          .forEach((item) =>
            item.setAttribute("aria-pressed", String(item === button)),
          );
        host.querySelector(".exhibit-output").textContent =
          project.workflow[selected].output;
        if (api) {
          api.select();
          api.update(performance.now() / 1000);
          api.render();
        }
      }),
    );
  });
}

function initializeConstellation(publications) {
  const host = document.querySelector("#constellation-stage");
  const labels = document.querySelector("#constellation-labels");
  const colors = { agents: 0xbba1ff, vision: 0x81dcf3, systems: 0xefba87 };
  labels.innerHTML = publications
    .map(
      (paper) =>
        `<button class="constellation-node" data-paper="${escape(paper.id)}" style="--node-color:#${colors[paper.category].toString(16)}"><span aria-hidden="true"></span><strong>${escape(paper.name)}</strong><small>${escape(paper.category === "agents" ? "AGENTS" : paper.category === "vision" ? "VISION" : "SYSTEMS")}</small></button>`,
    )
    .join("");
  let visibleIds = new Set(publications.map((paper) => paper.id));
  const buttons = [...labels.querySelectorAll("button")];
  const api = createExhibit(
    document.querySelector("#constellation-canvas"),
    (view) => {
      view.camera.position.set(0, 0, 8.2);
      const galaxy = new THREE.Group();
      view.scene.add(galaxy);
      const nodes = publications.map((paper) => {
        const mesh = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.16, 1),
          new THREE.MeshStandardMaterial({
            color: colors[paper.category],
            emissive: colors[paper.category],
            emissiveIntensity: 0.5,
            metalness: 0.65,
            roughness: 0.2,
            transparent: true,
          }),
        );
        mesh.userData.paperId = paper.id;
        galaxy.add(mesh);
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.29, 0.006, 6, 60),
          new THREE.MeshBasicMaterial({
            color: colors[paper.category],
            transparent: true,
            opacity: 0.4,
          }),
        );
        mesh.add(halo);
        return mesh;
      });
      let basePositions = [],
        rotation = 0,
        dragging = false,
        lastX = 0,
        downX = 0,
        downY = 0;
      const connections = [];
      publications.forEach((paper, index) =>
        publications.forEach((other, otherIndex) => {
          if (otherIndex > index && paper.category === other.category) {
            const geometry = new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(),
              new THREE.Vector3(),
            ]);
            const line = new THREE.Line(
              geometry,
              new THREE.LineBasicMaterial({
                color: colors[paper.category],
                transparent: true,
                opacity: 0.28,
              }),
            );
            galaxy.add(line);
            connections.push({ index, otherIndex, line });
          }
        }),
      );
      const projected = new THREE.Vector3();
      const resize = (width, height = host.clientHeight) => {
        basePositions =
          width < 600
            ? [
                [-1.3, 1.3, 0.2],
                [1.3, 1.3, -0.1],
                [-1.3, 0, -0.2],
                [1.3, 0, 0.2],
                [-1.3, -1.3, 0.2],
                [1.3, -1.3, -0.1],
              ]
            : [
                [-3.8, 0.55, 0.2],
                [-2.4, -0.6, -0.4],
                [-1.25, 0.65, 0.5],
                [2.1, 0.55, -0.1],
                [0.35, -0.5, 0.2],
                [3.75, -0.55, 0.3],
              ];
        view.camera.position.z =
          width < 600 ? 7.8 : Math.max(3.8, 12 / (width / height));
      };
      view.resize = resize;
      resize(host.clientWidth);
      view.update = (time) => {
        galaxy.rotation.y = rotation;
        nodes.forEach((node, index) => {
          node.position.fromArray(basePositions[index]);
          node.rotation.y = time * 0.15 + index;
          node.material.opacity = visibleIds.has(publications[index].id)
            ? 1
            : 0.12;
        });
        connections.forEach(({ index, otherIndex, line }) => {
          const values = line.geometry.attributes.position;
          values.setXYZ(0, ...nodes[index].position.toArray());
          values.setXYZ(1, ...nodes[otherIndex].position.toArray());
          values.needsUpdate = true;
        });
        galaxy.updateMatrixWorld(true);
        nodes.forEach((node, index) => {
          node.getWorldPosition(projected);
          projected.project(view.camera);
          buttons[index].style.left = `${(projected.x * 0.5 + 0.5) * 100}%`;
          buttons[index].style.top = `${(-projected.y * 0.5 + 0.5) * 100}%`;
          buttons[index].hidden = !visibleIds.has(publications[index].id);
        });
      };
      const raycaster = new THREE.Raycaster(),
        pointer = new THREE.Vector2();
      view.canvas.addEventListener("pointerdown", (event) => {
        dragging = true;
        lastX = downX = event.clientX;
        downY = event.clientY;
        view.canvas.setPointerCapture(event.pointerId);
      });
      view.canvas.addEventListener("pointermove", (event) => {
        if (dragging) {
          rotation += (event.clientX - lastX) * 0.004;
          lastX = event.clientX;
          view.update(performance.now() / 1000);
          view.render();
        }
      });
      view.canvas.addEventListener("pointerup", (event) => {
        dragging = false;
        if (Math.hypot(event.clientX - downX, event.clientY - downY) > 7)
          return;
        const rect = view.canvas.getBoundingClientRect();
        pointer.set(
          ((event.clientX - rect.left) / rect.width) * 2 - 1,
          (-(event.clientY - rect.top) / rect.height) * 2 + 1,
        );
        raycaster.setFromCamera(pointer, view.camera);
        const hit = raycaster.intersectObjects(nodes, false)[0];
        if (hit && visibleIds.has(hit.object.userData.paperId))
          buttons[nodes.indexOf(hit.object)].click();
      });
      view.canvas.addEventListener("pointercancel", () => {
        dragging = false;
      });
    },
  );
  document.addEventListener("portfolio:research-filter", (event) => {
    visibleIds = new Set(event.detail.ids);
    buttons.forEach((button) => {
      button.hidden = !visibleIds.has(button.dataset.paper);
    });
    if (api) {
      api.update(performance.now() / 1000);
      api.render();
    }
  });
}
