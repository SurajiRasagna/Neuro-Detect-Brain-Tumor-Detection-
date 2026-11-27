// NeuroDetect 3D brain renderer.
// Mounts on every element with [data-brain3d]. Options (data attributes):
//   data-variant = "hero" | "compact"          (density / camera distance)
//   data-status  = "default" | "clear" | "found" (color palette)
// If WebGL is unavailable the element's .brain3d-fallback content stays visible.
import * as THREE from "three";

const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

const PALETTES = {
  default: { a: 0x6d7bff, b: 0xe14cf0, scan: 0xffc4f6 },
  clear: { a: 0x10b981, b: 0x22d3ee, scan: 0xa7f3d0 },
  found: { a: 0x6d5dfb, b: 0xf59e0b, scan: 0xfde68a },
};

// Deterministic PRNG so the brain shape is identical on every load.
function prng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

function buildBrain(count, rnd) {
  const pos = [];
  const rands = [];
  const cortexIdx = [];
  const push = (x, y, z, cortex) => {
    if (cortex) cortexIdx.push(pos.length / 3);
    pos.push(x, y, z);
    rands.push(rnd());
  };

  // Cerebrum: two folded hemispheres separated by a longitudinal fissure.
  const cortexCount = Math.floor(count * 0.8);
  for (let i = 0; i < cortexCount; i++) {
    const u = rnd() * 2 - 1;
    const t = rnd() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    let x = s * Math.cos(t);
    let y = u;
    let z = s * Math.sin(t);
    const fold =
      0.055 * Math.sin(9 * x + 4 * y) * Math.cos(7 * z - 3 * y) +
      0.035 * Math.sin(15 * z + 11 * y);
    const surface = rnd() < 0.86;
    const r = (1 + fold) * (surface ? 1 : 0.5 + rnd() * 0.42);
    x *= r;
    y *= r;
    z *= r;
    const side = x < 0 ? -1 : 1;
    x = side * (Math.abs(x) * 0.72 + 0.07);
    y *= 0.78;
    z *= 1.12;
    if (y < -0.3) y = -0.3 + (y + 0.3) * 0.45;
    push(x, y + 0.12, z, surface);
  }

  // Cerebellum: small ellipsoid at the back/bottom with fine folia.
  const cerebCount = Math.floor(count * 0.12);
  for (let i = 0; i < cerebCount; i++) {
    const u = rnd() * 2 - 1;
    const t = rnd() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const r = (1 + 0.05 * Math.sin(u * 40)) * (rnd() < 0.85 ? 1 : 0.6);
    push(s * Math.cos(t) * 0.52 * r, -0.42 + u * 0.22 * r, -0.72 + s * Math.sin(t) * 0.3 * r, false);
  }

  // Brainstem: tapered tube descending from the centre.
  const stemCount = count - cortexCount - cerebCount;
  for (let i = 0; i < stemCount; i++) {
    const k = rnd();
    const a = rnd() * Math.PI * 2;
    const rad = 0.14 - k * 0.04;
    push(Math.cos(a) * rad, -0.3 - k * 0.72, -0.3 - k * 0.14 + Math.sin(a) * rad, false);
  }

  return { pos: new Float32Array(pos), rands: new Float32Array(rands), cortexIdx };
}

function buildLinks(pos, cortexIdx, rnd, samples) {
  const pick = [];
  for (let i = 0; i < samples; i++) pick.push(cortexIdx[Math.floor(rnd() * cortexIdx.length)]);
  const seg = [];
  const p = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  for (let i = 0; i < pick.length; i++) {
    const a = p(pick[i]);
    let found = 0;
    for (let j = i + 1; j < pick.length && found < 2; j++) {
      const b = p(pick[j]);
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      if (d > 0.08 && d < 0.42) {
        seg.push(...a, ...b);
        found++;
      }
    }
  }
  return new Float32Array(seg);
}

const pointVertex = /* glsl */ `
  uniform float uTime;
  uniform float uScanY;
  uniform float uSize;
  uniform float uPixelRatio;
  attribute float aRand;
  varying float vGlow;
  varying float vRand;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vGlow = smoothstep(0.16, 0.0, abs(position.y - uScanY));
    vRand = aRand;
    float twinkle = 0.65 + 0.35 * sin(uTime * 2.0 + aRand * 6.2831);
    gl_PointSize = uSize * uPixelRatio * twinkle * (1.0 + vGlow * 1.4) / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const pointFragment = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uScanColor;
  varying float vGlow;
  varying float vRand;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float alpha = smoothstep(0.5, 0.0, d);
    vec3 color = mix(mix(uColorA, uColorB, vRand), uScanColor, vGlow);
    gl_FragColor = vec4(color, alpha * (0.6 + vGlow * 0.4));
  }
`;

function mount(el) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return;
  }
  const hero = el.dataset.variant !== "compact";
  const pal = PALETTES[el.dataset.status] || PALETTES.default;
  const rnd = prng(hero ? 1337 : 4242);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0.15, hero ? 5.4 : 5.9);

  const brain = new THREE.Group();
  brain.rotation.set(0.22, -0.6, 0);
  scene.add(brain);

  // Cortex point cloud
  const { pos, rands, cortexIdx } = buildBrain(hero ? 16000 : 9000, rnd);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aRand", new THREE.BufferAttribute(rands, 1));
  const uniforms = {
    uTime: { value: 0 },
    uScanY: { value: 0 },
    uSize: { value: hero ? 11 : 12 },
    uPixelRatio: { value: pixelRatio },
    uColorA: { value: new THREE.Color(pal.a) },
    uColorB: { value: new THREE.Color(pal.b) },
    uScanColor: { value: new THREE.Color(pal.scan) },
  };
  const pointsMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: pointVertex,
    fragmentShader: pointFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  brain.add(new THREE.Points(geo, pointsMat));

  // Neural links
  const linkPos = buildLinks(pos, cortexIdx, rnd, hero ? 260 : 160);
  const linkGeo = new THREE.BufferGeometry();
  linkGeo.setAttribute("position", new THREE.BufferAttribute(linkPos, 3));
  const linkMat = new THREE.LineBasicMaterial({
    color: pal.b,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  brain.add(new THREE.LineSegments(linkGeo, linkMat));

  // Signal pulses travelling along links
  const segCount = linkPos.length / 6;
  const pulseCount = segCount ? Math.min(hero ? 60 : 30, segCount) : 0;
  const pulses = Array.from({ length: pulseCount }, () => ({
    seg: Math.floor(rnd() * segCount),
    t: rnd(),
    speed: 0.4 + rnd() * 0.8,
  }));
  const pulsePos = new Float32Array(pulseCount * 3);
  const pulseGeo = new THREE.BufferGeometry();
  pulseGeo.setAttribute("position", new THREE.BufferAttribute(pulsePos, 3));
  const pulseMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: hero ? 0.05 : 0.06,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  brain.add(new THREE.Points(pulseGeo, pulseMat));

  // Scan ring sweeping vertically
  const scanGroup = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.08, 1.11, 128),
    new THREE.MeshBasicMaterial({ color: pal.scan, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.08, 96),
    new THREE.MeshBasicMaterial({ color: pal.scan, transparent: true, opacity: 0.03, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  ring.rotation.x = disc.rotation.x = -Math.PI / 2;
  scanGroup.add(ring, disc);
  brain.add(scanGroup);

  // Orbit rings with satellites (world space, independent of brain rotation)
  const orbits = new THREE.Group();
  const orbitMat = new THREE.MeshBasicMaterial({ color: pal.a, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
  const satMat = new THREE.MeshBasicMaterial({ color: pal.b });
  const satellites = [];
  [
    [1.85, 1.2, 0.3],
    [2.05, -1.0, -0.5],
  ].forEach(([radius, tiltX, tiltZ], i) => {
    const holder = new THREE.Group();
    holder.rotation.set(tiltX, 0, tiltZ);
    holder.add(new THREE.Mesh(new THREE.TorusGeometry(radius, 0.004, 8, 200), orbitMat));
    const sat = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 16), satMat);
    holder.add(sat);
    satellites.push({ sat, radius, speed: 0.35 + i * 0.2, phase: i * 2 });
    orbits.add(holder);
  });
  scene.add(orbits);

  // Ambient dust
  const dustCount = hero ? 500 : 250;
  const dust = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const r = 2.4 + rnd() * 3.5;
    const u = rnd() * 2 - 1;
    const t = rnd() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    dust.set([s * Math.cos(t) * r, u * r, s * Math.sin(t) * r - 1.5], i * 3);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0x9aa4ff, size: 0.02, transparent: true, opacity: 0.5, depthWrite: false })
  );
  scene.add(dustPoints);

  // Interaction: pointer parallax and drag-to-spin
  const pointer = { x: 0, y: 0 };
  let spin = 0;
  let spinVel = 0;
  let dragging = false;
  let lastX = 0;
  el.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (dragging) {
      spinVel = (e.clientX - lastX) * 0.004;
      spin += spinVel;
      lastX = e.clientX;
    }
  });
  el.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    el.setPointerCapture?.(e.pointerId);
  });
  const release = () => (dragging = false);
  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);
  el.addEventListener("pointerleave", () => {
    pointer.x = pointer.y = 0;
  });

  function resize() {
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return false;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the brain fully in frame on narrow/tall containers
    camera.position.z = (hero ? 5.4 : 5.9) * Math.max(1, 1.05 / camera.aspect);
    camera.updateProjectionMatrix();
    return true;
  }

  const clock = new THREE.Clock();
  let visible = true;
  let running = false;

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    uniforms.uTime.value = t;

    const scanY = 0.12 + Math.sin(t * 0.7) * 0.7;
    uniforms.uScanY.value = scanY;
    scanGroup.position.y = scanY;
    const scale = Math.sqrt(Math.max(0.05, 1 - ((scanY - 0.12) / 0.85) ** 2));
    scanGroup.scale.set(scale, 1, scale);

    if (!dragging) {
      spinVel *= 0.95;
      spin += spinVel + dt * 0.18;
    }
    brain.rotation.y = -0.6 + spin + pointer.x * 0.35;
    brain.rotation.x += (0.22 + pointer.y * 0.25 - brain.rotation.x) * 0.06;
    brain.position.y = Math.sin(t * 0.9) * 0.04;

    pulses.forEach((p, n) => {
      p.t += dt * p.speed;
      if (p.t > 1) {
        p.t = 0;
        p.seg = Math.floor(Math.random() * segCount);
      }
      const o = p.seg * 6;
      for (let k = 0; k < 3; k++) pulsePos[n * 3 + k] = linkPos[o + k] + (linkPos[o + 3 + k] - linkPos[o + k]) * p.t;
    });
    pulseGeo.attributes.position.needsUpdate = true;

    for (const s of satellites) {
      const a = t * s.speed + s.phase;
      s.sat.position.set(Math.cos(a) * s.radius, Math.sin(a) * s.radius, 0);
    }
    orbits.rotation.y = t * 0.08;
    dustPoints.rotation.y = t * 0.02;

    renderer.render(scene, camera);
  }

  function loop() {
    if (!visible || document.hidden) {
      running = false;
      return;
    }
    frame();
    requestAnimationFrame(loop);
  }
  function start() {
    if (REDUCED) {
      if (resize()) frame();
      return;
    }
    if (!running) {
      running = true;
      clock.getDelta();
      requestAnimationFrame(loop);
    }
  }

  new ResizeObserver(() => {
    if (resize() && (REDUCED || !running)) frame();
  }).observe(el);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
  }).observe(el);
  document.addEventListener("visibilitychange", () => !document.hidden && start());

  resize();
  el.classList.add("brain3d-ready");
  start();
}

document.querySelectorAll("[data-brain3d]").forEach(mount);
