// NeuroDetect 3D scenes (lit, glossy objects that work on light and dark backgrounds).
// Mounts on every element with [data-scene3d="<type>"]:
//   mri-stack  stacked MRI slices with a scanning plane
//   neural     layered neural network with signals flowing forward
//   helix      DNA double helix
//   orb        faceted crystal core inside a wireframe shell
//   report     fanned report pages
//   chart      3D bar chart; data-values="1,2,3" and optional data-flags="0,1,0"
//              (flag 1 = amber bar, 0 = green bar; without flags bars use the brand gradient)
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const VIOLET = 0x6d5dfb;
const CYAN = 0x22d3ee;
const AMBER = 0xf59e0b;
const EMERALD = 0x10b981;

function prng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

function glossy(color, extra = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.15, ...extra });
}

// Soft contact shadow under floating objects.
function contactShadow(radius, y) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(30,27,75,.35)");
  grad.addColorStop(1, "rgba(30,27,75,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

// ---------------------------------------------------------------- scenes

const SCENES = {
  "mri-stack": {
    cam: [0, 2.3, 5.6],
    build({ root }) {
      const rnd = prng(77);
      const count = 9;
      const slices = [];
      for (let i = 0; i < count; i++) {
        const level = i / (count - 1);
        const mat = new THREE.MeshBasicMaterial({
          map: sliceTexture(level, rnd),
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        });
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
        plane.rotation.x = -Math.PI / 2;
        plane.position.y = -0.8 + level * 1.6;
        const edge = new THREE.LineSegments(
          new THREE.EdgesGeometry(plane.geometry),
          new THREE.LineBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.5 })
        );
        plane.add(edge);
        root.add(plane);
        slices.push(plane);
      }
      const laser = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 2.4),
        new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
      );
      laser.rotation.x = -Math.PI / 2;
      const laserEdge = new THREE.LineSegments(
        new THREE.EdgesGeometry(laser.geometry),
        new THREE.LineBasicMaterial({ color: CYAN })
      );
      laser.add(laserEdge);
      root.add(laser, contactShadow(1.8, -1.05));

      return (t) => {
        const phase = (Math.sin(t * 0.8) + 1) / 2;
        laser.position.y = -0.85 + phase * 1.7;
        slices.forEach((s, i) => {
          const near = Math.max(0, 1 - Math.abs(s.position.y - laser.position.y) / 0.3);
          s.position.z += (near * 0.45 - s.position.z) * 0.12;
          s.material.opacity = 0.55 + near * 0.45;
        });
        root.rotation.y = -0.55 + Math.sin(t * 0.35) * 0.45;
      };
    },
  },

  neural: {
    cam: [0, 0.4, 6.2],
    build({ root }) {
      const layers = [4, 6, 6, 3];
      const nodes = [];
      const layerColors = [CYAN, VIOLET, VIOLET, 0xa78bfa];
      const sphere = new THREE.SphereGeometry(0.12, 32, 32);
      layers.forEach((n, li) => {
        const mat = glossy(layerColors[li], { emissive: layerColors[li], emissiveIntensity: 0.15 });
        const col = [];
        for (let k = 0; k < n; k++) {
          const m = new THREE.Mesh(sphere, mat.clone());
          m.position.set(-1.8 + li * 1.2, (k - (n - 1) / 2) * 0.55, Math.sin(k * 1.7 + li) * 0.25);
          root.add(m);
          col.push(m);
        }
        nodes.push(col);
      });
      const edges = [];
      const linePos = [];
      for (let li = 0; li < layers.length - 1; li++) {
        for (const a of nodes[li]) {
          for (const b of nodes[li + 1]) {
            edges.push({ a, b, li });
            linePos.push(...a.position.toArray(), ...b.position.toArray());
          }
        }
      }
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePos, 3));
      root.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0x8b7dff, transparent: true, opacity: 0.28 })));

      const rnd = prng(9);
      const pulseGeo = new THREE.SphereGeometry(0.045, 16, 16);
      const pulseMat = new THREE.MeshBasicMaterial({ color: CYAN, toneMapped: false });
      const firstLayer = edges.filter((e) => e.li === 0);
      const pulses = Array.from({ length: 18 }, () => {
        const mesh = new THREE.Mesh(pulseGeo, pulseMat);
        root.add(mesh);
        return { mesh, edge: firstLayer[Math.floor(rnd() * firstLayer.length)], p: rnd(), speed: 0.7 + rnd() * 0.6 };
      });

      let last = 0;
      return (t) => {
        const dt = Math.min(t - last, 0.05);
        last = t;
        for (const pulse of pulses) {
          pulse.p += dt * pulse.speed;
          if (pulse.p >= 1) {
            pulse.edge.b.userData.hit = t;
            const next = edges.filter((e) => e.a === pulse.edge.b);
            pulse.edge = next.length ? next[Math.floor(rnd() * next.length)] : firstLayer[Math.floor(rnd() * firstLayer.length)];
            pulse.p = 0;
          }
          pulse.mesh.position.lerpVectors(pulse.edge.a.position, pulse.edge.b.position, pulse.p);
        }
        for (const col of nodes) {
          for (const m of col) {
            const glow = Math.max(0, 1 - (t - (m.userData.hit ?? -9)) * 2.5);
            m.material.emissiveIntensity = 0.15 + glow * 0.9;
            m.scale.setScalar(1 + glow * 0.35);
          }
        }
        root.rotation.y = Math.sin(t * 0.4) * 0.5;
        root.rotation.x = Math.sin(t * 0.3) * 0.08;
      };
    },
  },

  helix: {
    cam: [0, 0, 6.4],
    build({ root }) {
      const pairs = 28;
      const ball = new THREE.SphereGeometry(0.09, 24, 24);
      const matA = glossy(VIOLET);
      const matB = glossy(CYAN);
      const rungMat = glossy(0xe0e7ff, { roughness: 0.4 });
      const rungGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 10);
      const up = new THREE.Vector3(0, 1, 0);
      const helix = new THREE.Group();
      for (let i = 0; i < pairs; i++) {
        const a = i * 0.45;
        const y = (i - (pairs - 1) / 2) * 0.13;
        const pa = new THREE.Vector3(Math.cos(a) * 0.7, y, Math.sin(a) * 0.7);
        const pb = pa.clone().multiply(new THREE.Vector3(-1, 1, -1));
        const sa = new THREE.Mesh(ball, matA);
        const sb = new THREE.Mesh(ball, matB);
        sa.position.copy(pa);
        sb.position.copy(pb);
        const dir = pb.clone().sub(pa);
        const rung = new THREE.Mesh(rungGeo, rungMat);
        rung.scale.y = dir.length();
        rung.position.copy(pa).add(pb).multiplyScalar(0.5);
        rung.quaternion.setFromUnitVectors(up, dir.normalize());
        helix.add(sa, sb, rung);
      }
      helix.rotation.z = 0.45;
      root.add(helix);
      return (t) => {
        helix.rotation.y = t * 0.6;
        root.position.y = Math.sin(t * 1.1) * 0.06;
      };
    },
  },

  orb: {
    cam: [0, 0.2, 6.8],
    build({ root }) {
      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.85, 0),
        glossy(VIOLET, { flatShading: true, metalness: 0.35, roughness: 0.12, emissive: 0x2e1f9e, emissiveIntensity: 0.25 })
      );
      const shell = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.3, 1)),
        new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.55 })
      );
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.018, 16, 160), glossy(0xc4b5fd));
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.012, 16, 160), glossy(0x67e8f9));
      ringA.rotation.x = 1.25;
      ringB.rotation.set(1.9, 0.4, 0);
      const moonGeo = new THREE.SphereGeometry(0.09, 24, 24);
      const moons = [VIOLET, CYAN, 0xa78bfa].map((c, i) => {
        const m = new THREE.Mesh(moonGeo, glossy(c));
        root.add(m);
        return { m, r: 1.65 + i * 0.1, speed: 0.6 + i * 0.25, phase: i * 2.1, tilt: 1.25 + i * 0.3 };
      });
      root.add(core, shell, ringA, ringB, contactShadow(1.6, -1.9));
      return (t) => {
        core.rotation.set(t * 0.35, t * 0.5, 0);
        shell.rotation.set(-t * 0.15, -t * 0.2, 0);
        ringA.rotation.z = t * 0.3;
        ringB.rotation.z = -t * 0.25;
        for (const o of moons) {
          const a = t * o.speed + o.phase;
          o.m.position.set(Math.cos(a) * o.r, Math.sin(a) * o.r * Math.cos(o.tilt), Math.sin(a) * o.r * Math.sin(o.tilt));
        }
        core.position.y = Math.sin(t * 1.2) * 0.07;
      };
    },
  },

  report: {
    cam: [0, 0.3, 5.6],
    build({ root }) {
      const tex = reportTexture();
      const paper = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.55, clearcoat: 0.3 });
      const front = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.5, clearcoat: 0.3 });
      const geo = new THREE.BoxGeometry(1.5, 2, 0.025);
      const sheets = [-0.16, 0, 0.16].map((rz, i) => {
        const mats = [paper, paper, paper, paper, i === 2 ? front : paper, paper];
        const s = new THREE.Mesh(geo, mats);
        s.rotation.z = rz;
        s.position.set((i - 1) * 0.28, 0, (i - 1) * 0.12);
        root.add(s);
        return s;
      });
      root.add(contactShadow(1.7, -1.35));
      return (t) => {
        sheets.forEach((s, i) => (s.position.y = Math.sin(t * 1.1 + i * 0.7) * 0.06));
        root.rotation.y = -0.35 + Math.sin(t * 0.5) * 0.35;
        root.rotation.x = -0.08;
      };
    },
  },

  chart: {
    cam: [0, 1.9, 6.2],
    target: [0, 0.55, 0],
    build({ root, el }) {
      const values = (el.dataset.values || "").split(",").map(Number).filter((v) => !Number.isNaN(v));
      const flags = (el.dataset.flags || "").split(",").filter(Boolean).map(Number);
      const data = values.length ? values : [0];
      const max = Math.max(...data, 1e-6);
      const n = data.length;
      const w = Math.min(0.7, 4.2 / (n * 1.6));
      const gap = w * 1.6;
      const geo = new THREE.BoxGeometry(w, 1, w);
      geo.translate(0, 0.5, 0);
      const from = new THREE.Color(VIOLET);
      const to = new THREE.Color(CYAN);
      const bars = data.map((v, i) => {
        const color = flags.length ? new THREE.Color(flags[i] ? AMBER : EMERALD) : from.clone().lerp(to, n > 1 ? i / (n - 1) : 0);
        const bar = new THREE.Mesh(geo, glossy(color));
        bar.position.x = (i - (n - 1) / 2) * gap;
        bar.scale.y = 0.001;
        root.add(bar);
        return { bar, h: Math.max(0.04, (v / max) * 1.8) };
      });
      const plateW = n * gap + 0.5;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(plateW, 0.06, w + 0.9), glossy(0xe9ecf7, { roughness: 0.5 }));
      plate.position.y = -0.03;
      root.add(plate, contactShadow(plateW * 0.65, -0.08));
      return (t) => {
        bars.forEach((b, i) => {
          const p = Math.min(1, Math.max(0, (t - 0.2 - i * 0.08) / 1.1));
          b.bar.visible = p > 0;
          b.bar.scale.y = b.h * (1 - (1 - p) ** 3) + Math.sin(t * 1.5 + i) * 0.015 * p;
        });
        root.rotation.y = -0.45 + Math.sin(t * 0.3) * 0.3;
      };
    },
  },
};

// ---------------------------------------------------------------- textures

function sliceTexture(level, rnd) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#0b1024";
  g.fillRect(0, 0, 256, 256);
  const size = Math.sin(Math.PI * (0.12 + 0.76 * level));
  const rx = 70 * size + 18;
  const ry = 92 * size + 20;
  const grad = g.createRadialGradient(128, 128, 8, 128, 128, ry);
  grad.addColorStop(0, "#d6dcef");
  grad.addColorStop(0.75, "#8f98b8");
  grad.addColorStop(1, "#3b4366");
  g.fillStyle = grad;
  g.beginPath();
  g.ellipse(128, 128, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(18,22,48,.55)";
  g.lineWidth = 2;
  for (let i = 0; i < 30; i++) {
    const a = rnd() * Math.PI * 2;
    const x = 128 + Math.cos(a) * rx;
    const y = 128 + Math.sin(a) * ry;
    const len = 0.12 + rnd() * 0.2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x - Math.cos(a) * rx * len + (rnd() - 0.5) * 16,
      y - Math.sin(a) * ry * len + (rnd() - 0.5) * 16,
      x - Math.cos(a) * rx * len * 2,
      y - Math.sin(a) * ry * len * 2
    );
    g.stroke();
  }
  g.beginPath();
  g.moveTo(128, 128 - ry);
  g.lineTo(128, 128 + ry);
  g.stroke();
  if (level > 0.3 && level < 0.75) {
    g.fillStyle = "rgba(14,17,40,.85)";
    [-1, 1].forEach((s) => {
      g.beginPath();
      g.ellipse(128 + s * 12, 122, 7, 22, s * 0.3, 0, Math.PI * 2);
      g.fill();
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function reportTexture() {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 384, 512);
  g.fillStyle = "#6d5dfb";
  g.fillRect(0, 0, 384, 70);
  g.fillStyle = "#ffffff";
  g.font = "bold 26px Inter, system-ui, sans-serif";
  g.fillText("NeuroDetect Report", 26, 45);
  g.fillStyle = "#0b1024";
  g.fillRect(26, 96, 150, 150);
  g.fillStyle = "#9aa3c2";
  g.beginPath();
  g.ellipse(101, 171, 50, 62, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#22d3ee";
  g.lineWidth = 3;
  g.strokeRect(112, 140, 34, 30);
  g.fillStyle = "#e2e8f0";
  for (let i = 0; i < 5; i++) g.fillRect(196, 104 + i * 28, 160 - (i % 2) * 40, 12);
  for (let i = 0; i < 6; i++) g.fillRect(26, 280 + i * 24, 330 - (i % 3) * 60, 10);
  [60, 95, 45, 120, 80].forEach((h, i) => {
    g.fillStyle = i % 2 ? "#22d3ee" : "#6d5dfb";
    g.fillRect(40 + i * 62, 490 - h * 0.45 - 10, 36, h * 0.45);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- lifecycle

function mount(el) {
  const def = SCENES[el.dataset.scene3d];
  if (!def) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc7d2fe, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 5, 4);
  const rim = new THREE.PointLight(CYAN, 6, 12);
  rim.position.set(-3, 1, -2);
  scene.add(key, rim);

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  const basePos = new THREE.Vector3(...def.cam);
  const target = new THREE.Vector3(...(def.target || [0, 0, 0]));

  const tilt = new THREE.Group();
  const root = new THREE.Group();
  tilt.add(root);
  scene.add(tilt);
  const update = def.build({ root, el });

  const pointer = { x: 0, y: 0 };
  el.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
  });
  el.addEventListener("pointerleave", () => (pointer.x = pointer.y = 0));

  function resize() {
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return false;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // pull back on narrow containers so the object stays in frame
    camera.position.copy(target).add(basePos.clone().sub(target).multiplyScalar(Math.max(1, 1.15 / camera.aspect)));
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    return true;
  }

  const clock = new THREE.Clock();
  let visible = true;
  let running = false;

  function frame(t) {
    update(t);
    tilt.rotation.y += (pointer.x * 0.3 - tilt.rotation.y) * 0.06;
    tilt.rotation.x += (pointer.y * 0.18 - tilt.rotation.x) * 0.06;
    renderer.render(scene, camera);
  }
  function loop() {
    if (!visible || document.hidden) {
      running = false;
      return;
    }
    frame(clock.getElapsedTime());
    requestAnimationFrame(loop);
  }
  function start() {
    if (REDUCED) {
      if (resize()) frame(4);
      return;
    }
    if (!running) {
      running = true;
      requestAnimationFrame(loop);
    }
  }

  new ResizeObserver(() => {
    if (resize() && (REDUCED || (!running && clock.running))) frame(REDUCED ? 4 : clock.getElapsedTime());
  }).observe(el);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
  }).observe(el);
  document.addEventListener("visibilitychange", () => !document.hidden && start());

  // The IntersectionObserver's first callback starts the loop, so the clock
  // (and one-shot animations like the chart growing) begin when first seen.
  resize();
  el.classList.add("stage3d-ready");
}

document.querySelectorAll("[data-scene3d]").forEach(mount);
