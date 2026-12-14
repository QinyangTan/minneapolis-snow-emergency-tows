// Three.js scene for the 3D needle view. Loaded only by a dynamic import from
// NeedleCity3D.svelte, so three.js never enters the page's initial bundle.
// Adapted from the standalone winter demo (demo/src/lib/scene.js, framing.js, navigation.js).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { heightFor } from './model.mjs';

const BASE = 0.25;      // plate thickness
const H = 6;            // world height of the largest value
const POLAR_MAX = Math.PI * 0.47;

/** Fit points into the orthographic camera, keeping aspect (demo/src/lib/framing.js). */
function fitCamera(camera, points, aspect) {
  camera.updateMatrixWorld();
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const point of points) {
    const p = point.clone().applyMatrix4(camera.matrixWorldInverse);
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, half = Math.max((y1 - y0) / 2, (x1 - x0) / 2 / aspect) * 1.1;
  Object.assign(camera, { left: cx - half * aspect, right: cx + half * aspect, top: cy + half, bottom: cy - half });
  camera.updateProjectionMatrix();
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{neighborhoods:{name:string,anchor:number[],polygons:number[][][][]}[], water:number[][][][]}} geometry
 * @param {{colors:Record<string,string>, format:(v:number|null)=>string, onSelect:(name:string)=>void,
 *          onLabels:(labels:any[])=>void, onFailure:()=>void}} options
 */
export function createNeedleCity(canvas, geometry, { colors, format, onSelect, onLabels, onFailure }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const coarse = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9fb4c8, 2.4));
  const sun = new THREE.DirectionalLight(0xf4faff, 2.2);
  sun.position.set(-20, 40, 15); scene.add(sun);

  const owned = [];
  const keep = (x) => (owned.push(x), x);
  const W = ([x, y], h = 0) => new THREE.Vector3(x, h, -y);   // projected [x, north] -> world
  const shapes = (polys) => polys.map((rings) => {
    const [outer, ...holes] = rings.map((r) => r.map(([x, y]) => new THREE.Vector2(x, y)));
    const shape = new THREE.Shape(outer); shape.holes = holes.map((h) => new THREE.Path(h)); return shape;
  });

  const hoods = geometry.neighborhoods, names = hoods.map((n) => n.name);
  const index = new Map(names.map((name, i) => [name, i]));
  const landGeometry = hoods.map((n) => {
    const g = keep(new THREE.ExtrudeGeometry(shapes(n.polygons), { depth: BASE, bevelEnabled: false }));
    g.rotateX(-Math.PI / 2); return g;
  });
  const edges = [];
  for (const n of hoods) for (const rings of n.polygons) for (const r of rings)
    for (let k = 1; k < r.length; k++) edges.push(W(r[k - 1], BASE + 0.002), W(r[k], BASE + 0.002));
  const edgeGeometry = keep(new THREE.BufferGeometry().setFromPoints(edges));
  const waterGeometry = keep(new THREE.ShapeGeometry(shapes(geometry.water)));
  waterGeometry.rotateX(-Math.PI / 2);
  // Thin needles keep the map readable underneath.
  const needleGeometry = keep(new THREE.CylinderGeometry(0.065, 0.065, 1, 10));
  needleGeometry.translate(0, 0.5, 0);

  const material = {
    land: keep(new THREE.MeshStandardMaterial({ color: colors.land, roughness: 0.85 })),
    side: keep(new THREE.MeshStandardMaterial({ color: colors.side, roughness: 0.9 })),
    edge: keep(new THREE.LineBasicMaterial({ color: colors.edge, transparent: true, opacity: 0.7 })),
    water: keep(new THREE.MeshStandardMaterial({ color: colors.water, roughness: 0.8 })),
    needle: keep(new THREE.MeshLambertMaterial({ color: 0xffffff })),   // matte, so the rendered blue stays close to the token
    highlight: keep(new THREE.MeshBasicMaterial({ color: colors.highlight })),
    outline: keep(new THREE.LineBasicMaterial({ color: colors.selected })),
    ruler: keep(new THREE.LineBasicMaterial({ color: colors.muted }))
  };
  const needleColor = new THREE.Color(colors.needle), selectedColor = new THREE.Color(colors.selected);

  const bounds = new THREE.Box3();
  for (const g of landGeometry) { g.computeBoundingBox(); bounds.union(g.boundingBox); }
  const spacing = bounds.max.x - bounds.min.x + 3;
  const rulerAt = [bounds.max.x + 1.2, -bounds.max.z + 1.5];   // just off the south-east corner
  const { lon0, lat0, unitsPerDegreeLat: K } = geometry.projection;
  const lonLat = ([lon, lat]) => [(lon - lon0) * Math.cos(lat0 * Math.PI / 180) * K, (lat - lat0) * K];
  const waterLabels = [['Mississippi River', [-93.239, 44.957]], ['Bde Maka Ska', [-93.309, 44.947]]].map(([text, c]) => [text, lonLat(c)]);
  const centre = [(bounds.min.x + bounds.max.x) / 2, -(bounds.min.z + bounds.max.z) / 2];

  // Selected neighborhood: light fill plus a dark outline, like the 2D map's selection stroke.
  let highlightGeometry = new THREE.BufferGeometry(), outlineGeometry = new THREE.BufferGeometry();
  const plates = [0, 1, 2].map(() => {
    const group = new THREE.Group(); scene.add(group);
    const meshes = landGeometry.map((g, i) => {
      const mesh = new THREE.Mesh(g, [material.land, material.side]); mesh.userData.name = names[i]; group.add(mesh); return mesh;
    });
    group.add(new THREE.LineSegments(edgeGeometry, material.edge));
    const water = new THREE.Mesh(waterGeometry, material.water); water.position.y = BASE + 0.004; group.add(water);
    const highlight = new THREE.Mesh(highlightGeometry, material.highlight); highlight.position.y = BASE + 0.003; group.add(highlight);
    const outline = new THREE.LineSegments(outlineGeometry, material.outline); group.add(outline);
    const needles = new THREE.InstancedMesh(needleGeometry, material.needle, names.length); group.add(needles);
    return { group, meshes, needles, highlight, outline, current: new Float32Array(names.length), target: new Float32Array(names.length) };
  });
  const ruler = new THREE.LineSegments(keep(new THREE.BufferGeometry()), material.ruler);
  plates[0].group.add(ruler);

  let state = { plates: [], max: 1, ticks: [0], selected: null, view: 'angled' };
  let width = 1, height = 1, frame = 0, lastTime = 0, active = true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enablePan: false, enableDamping: false, minPolarAngle: 0.02, maxPolarAngle: POLAR_MAX,
    minZoom: 0.6, maxZoom: 3, rotateSpeed: 0.7 });
  const onControl = () => request();
  controls.addEventListener('change', onControl);

  function resetView() {
    const unfolded = state.plates.length > 1;
    const [az, el] = state.view === 'top' ? [0, 89.5] : unfolded ? [0, 40] : [22, 38];
    const target = new THREE.Vector3(0, 1.5, 0), r = 80, a = az * Math.PI / 180, e = el * Math.PI / 180;
    camera.position.set(r * Math.cos(e) * Math.sin(a), target.y + r * Math.sin(e), r * Math.cos(e) * Math.cos(a));
    camera.zoom = 1; controls.target.copy(target); camera.lookAt(target); controls.update(); camera.updateProjectionMatrix();
  }
  function rebuildRuler() {
    const points = [W(rulerAt, BASE), W(rulerAt, BASE + H)];
    for (const t of state.ticks) {
      const y = BASE + heightFor(t, state.max, H);
      points.push(W(rulerAt, y), W([rulerAt[0] + 0.4, rulerAt[1]], y));
    }
    ruler.geometry.dispose(); ruler.geometry = new THREE.BufferGeometry().setFromPoints(points);
  }
  function rebuildHighlight() {
    const hood = hoods[index.get(state.selected)];
    highlightGeometry.dispose();
    highlightGeometry = hood ? new THREE.ShapeGeometry(shapes(hood.polygons)) : new THREE.BufferGeometry();
    if (hood) highlightGeometry.rotateX(-Math.PI / 2);
    const ring = [];
    if (hood) for (const rings of hood.polygons) for (const r of rings)
      for (let k = 1; k < r.length; k++) ring.push(W(r[k - 1], BASE + 0.006), W(r[k], BASE + 0.006));
    outlineGeometry.dispose(); outlineGeometry = new THREE.BufferGeometry().setFromPoints(ring);
    for (const p of plates) { p.highlight.geometry = highlightGeometry; p.outline.geometry = outlineGeometry; }
  }

  function update(next) {
    const before = state;
    state = { ...state, ...next };
    const layoutChanged = before.plates.length !== state.plates.length || before.view !== state.view;
    plates.forEach((p, k) => {
      const spec = state.plates[k];
      p.group.visible = Boolean(spec);
      p.group.position.x = (k - (state.plates.length - 1) / 2) * spacing;
      if (spec) names.forEach((name, i) => { p.target[i] = heightFor(spec.values.get(name), state.max, H); });
    });
    if (before.max !== state.max || before.ticks !== state.ticks) rebuildRuler();
    if (before.selected !== state.selected) rebuildHighlight();
    if (layoutChanged) resetView();
    request();
  }

  const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), scale = new THREE.Vector3(), quaternion = new THREE.Quaternion();
  function framePoints() {
    const pts = [];
    state.plates.forEach((_, k) => {
      const dx = plates[k].group.position.x;
      for (const x of [bounds.min.x, bounds.max.x]) for (const z of [bounds.min.z, bounds.max.z]) pts.push(new THREE.Vector3(x + dx, 0, z));
      pts.push(W([centre[0] + dx, centre[1]], BASE + H));
    });
    if (rulerVisible()) pts.push(W([rulerAt[0] + 1, rulerAt[1]], BASE + H + 0.8));
    return pts;
  }
  const polar = () => new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)).phi;
  const rulerVisible = () => state.plates.length === 1 && polar() > 0.15;

  function render(time) {
    frame = 0; if (!active || document.hidden) return;
    const dt = Math.min((time - lastTime) / 1000, 0.05); lastTime = time;
    const ease = reduced.matches ? 1 : 1 - Math.exp(-8 * dt);
    let moving = false;
    plates.forEach((p) => {
      if (!p.group.visible) return;
      for (let i = 0; i < names.length; i++) {
        let h = p.current[i] + (p.target[i] - p.current[i]) * ease;
        if (Math.abs(h - p.target[i]) < 0.002) h = p.target[i]; else moving = true;
        p.current[i] = h;
        position.copy(W(hoods[i].anchor, BASE)); scale.set(1, Math.max(h, 1e-4), 1);
        p.needles.setMatrixAt(i, matrix.compose(position, quaternion, scale));
        p.needles.setColorAt(i, names[i] === state.selected ? selectedColor : needleColor);
      }
      p.needles.instanceMatrix.needsUpdate = true;
      if (p.needles.instanceColor) p.needles.instanceColor.needsUpdate = true;
    });
    ruler.visible = rulerVisible();
    scene.updateMatrixWorld(true);
    fitCamera(camera, framePoints(), width / height);
    renderer.render(scene, camera);
    onLabels(labels(moving));
    if (moving) request();
  }
  function request() { if (active && !frame) frame = requestAnimationFrame(render); }

  function labels(moving) {
    const screen = (v) => { const p = v.clone().project(camera); return { x: (p.x + 1) * width / 2, y: (1 - p.y) * height / 2 }; };
    const out = [];
    if (state.plates.length === 1) for (const [text, xy] of waterLabels) out.push({ kind: 'water', text, ...screen(W(xy, BASE + 0.05)) });
    if (ruler.visible) {
      for (const t of state.ticks) out.push({ kind: 'tick', text: format(t), ...screen(W([rulerAt[0] + 0.4, rulerAt[1]], BASE + heightFor(t, state.max, H))) });
    }
    state.plates.forEach((spec, k) => {
      const dx = plates[k].group.position.x;
      if (state.plates.length > 1) out.push({ kind: 'plate', text: spec.label, ...screen(W([centre[0] + dx, -bounds.max.z - 0.4], 0)) });
      const i = index.get(state.selected);
      if (i === undefined) return;
      const value = spec.values.get(state.selected);
      out.push({ kind: 'selected', text: `${state.selected} · ${moving ? '…' : format(value)}`,
        ...screen(W([hoods[i].anchor[0] + dx, hoods[i].anchor[1]], BASE + plates[k].current[i] + 0.3)) });
    });
    return out;
  }

  // Selection: a click (not a drag) on a neighborhood or its needle.
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  let gesture = null;
  const onDown = (e) => { gesture = { x: e.clientX, y: e.clientY }; };
  const onClick = (e) => {
    if (!gesture || Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > 6) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const visible = plates.filter((p) => p.group.visible);
    const hit = raycaster.intersectObjects(visible.flatMap((p) => [p.needles, ...p.meshes]), false)[0];
    if (!hit) return;
    onSelect(hit.object.isInstancedMesh ? names[hit.instanceId] : hit.object.userData.name);
  };
  // Keyboard orbit (demo/src/lib/navigation.js): arrows rotate, +/- zoom, Home resets.
  const onKey = (e) => {
    const step = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
    if (step) {
      const orbit = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      orbit.theta += step[0]; orbit.phi = Math.min(POLAR_MAX, Math.max(0.02, orbit.phi + step[1]));
      camera.position.setFromSpherical(orbit).add(controls.target); camera.lookAt(controls.target);
    } else if (e.key === '+' || e.key === '=' || e.key === '-') {
      camera.zoom = Math.min(3, Math.max(0.6, camera.zoom * (e.key === '-' ? 1 / 1.1 : 1.1)));
    } else if (e.key === 'Home') resetView();
    else return;
    e.preventDefault(); controls.update(); camera.updateProjectionMatrix(); request();
  };
  const onLost = (e) => { e.preventDefault(); active = false; cancelAnimationFrame(frame); onFailure(); };
  const onVisible = () => { lastTime = performance.now(); request(); };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('webglcontextlost', onLost);
  document.addEventListener('visibilitychange', onVisible);
  reduced.addEventListener('change', onVisible);
  const observer = new ResizeObserver(() => {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = Math.max(1, rect.width); height = Math.max(1, rect.height);
    renderer.setSize(width, height, false); request();
  });
  observer.observe(canvas.parentElement);
  resetView();

  return {
    update,
    resetView() { resetView(); request(); },
    /** Touch screens start with rotation off so the page can still scroll over the canvas. */
    setRotate(enabled) { controls.enableRotate = controls.enableZoom = enabled; canvas.style.touchAction = enabled ? 'none' : 'pan-y'; },
    dispose() {
      active = false; cancelAnimationFrame(frame); observer.disconnect();
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('keydown', onKey); canvas.removeEventListener('webglcontextlost', onLost);
      document.removeEventListener('visibilitychange', onVisible); reduced.removeEventListener('change', onVisible);
      controls.removeEventListener('change', onControl); controls.dispose();
      for (const p of plates) p.needles.dispose();
      ruler.geometry.dispose(); highlightGeometry.dispose(); outlineGeometry.dispose();
      for (const x of owned) x.dispose();
      renderer.dispose();
    }
  };
}
