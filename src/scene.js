import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import gsap from 'gsap';

const U = 1.42, CAP_H = .62;
const C = { cream: 0xf6ebdd, plum: 0x6a4a86, coral: 0xff6b57, yellow: 0xffc24b, sky: 0x7cc8ff, mint: 0x72e3bd, pink: 0xff8fb8, violet: 0xa98bff };
const NAME = { V: C.coral, I: C.yellow, S: C.sky, H: C.mint, A: C.violet, K: C.pink };
const ROWS = [
  [['`'], ...'1234567890-='.split('').map(x => [x]), ['Back', 2]],
  [['Tab', 1.5], ...'QWERTYUIOP[]'.split('').map(x => [x]), ['\\', 1.5]],
  [['Caps', 1.75], ...'ASDFGHJKL;\''.split('').map(x => [x]), ['Enter', 2.25]],
  [['Shift', 2.25], ...'ZXCVBNM,./'.split('').map(x => [x]), ['Shift', 2.75]],
  [['Ctrl', 1.25], ['Fn', 1.25], ['Alt', 1.25], ['', 6.25], ['Alt', 1.25], ['Fn', 1.25], ['Menu', 1.25], ['Ctrl', 1.25]],
];
// One stop per letter: light effect, camera, how she gets there, what she does on arrival
export const STOPS = [
  { k: 'V', sky: 0x2b1033, fx: 'wave', az: -.30, el: .30, d: 8.0, move: 'hop', pose: 'wave' },
  { k: 'I', sky: 0x351a1c, fx: 'breathe', az: .28, el: .34, d: 8.2, move: 'spin', pose: 'idle' },
  { k: 'S', sky: 0x0f2140, fx: 'ripple', az: .34, el: .27, d: 8.2, move: 'flip', pose: 'happy' },
  { k: 'H', sky: 0x0d2c2e, fx: 'react', az: .26, el: .38, d: 8.4, move: 'skip', pose: 'type' },
  { k: 'A', sky: 0x23154a, fx: 'rows', az: .42, el: .30, d: 8.2, move: 'cart', pose: 'think' },
  { k: 'K', sky: 0x3a1230, fx: 'rain', az: .24, el: .36, d: 8.4, move: 'spin', pose: 'idle' },
  { k: 'H', sky: 0x132c3a, fx: 'pinwheel', az: .38, el: .28, d: 8.2, move: 'hop', pose: 'wave' },
  { k: 'A', sky: 0x2c1450, fx: 'party', az: -.28, el: .34, d: 9.0, move: 'flip', pose: 'happy' },
];
const LOOP = new Set(['idle', 'type', 'think']);

export async function createWorld(canvas, { base, reduced, onKey }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x1b1024);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x1b1024, 11, 27);
  const cam = new THREE.PerspectiveCamera(34, 1, .1, 60);
  scene.add(new THREE.HemisphereLight(0xffe6d8, 0x7a5aa8, 1.15));
  const sun = new THREE.DirectionalLight(0xffeedd, 1.55);
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  sun.shadow.normalBias = .03; sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xfff0e4, 0);
  scene.add(fill, fill.target);
  const night = new THREE.Color(0x1b1024);
  const rim = new THREE.PointLight(0xff8fb8, 26, 9, 1.6);
  scene.add(rim);

  // ---------- keys ----------
  const keys = [];
  ROWS.forEach((row, r) => {
    let x = -7.5;
    row.forEach(([label, w = 1]) => {
      const nameKey = NAME[label];
      keys.push({ label, w, r, x: (x + w / 2) * U, z: (r - 2) * U, y: 0, vy: 0, press: 0, hot: 0, glow: new THREE.Color(),
        color: new THREE.Color(nameKey ?? (label.length > 1 ? C.plum : C.cream)), dark: !nameKey && label.length > 1 });
      x += w;
    });
  });
  const byLabel = Object.fromEntries(keys.map(k => [k.label, k]));

  const glowAttr = new Map();
  const capMat = new THREE.MeshStandardMaterial({ roughness: .5, color: 0xa095ab });
  capMat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aGlow; varying vec3 vGlow; varying float vH;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvGlow = aGlow; vH = (position.y + ${CAP_H.toFixed(2)}) / ${CAP_H.toFixed(2)};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGlow; varying float vH;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow * (.13 + 1.25 * pow(1. - clamp(vH, 0., 1.), 1.5));');
  };
  const groups = {};
  keys.forEach(k => (groups[k.w] ??= []).push(k));
  const M = new THREE.Matrix4();
  const caps = Object.entries(groups).map(([w, list]) => {
    const W = w * U - .10, D = U - .10;
    const g = new RoundedBoxGeometry(W, CAP_H, D, 3, .10).translate(0, -CAP_H / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {           // taper towards the top, dish the middle
      const t = (p.getY(i) + CAP_H) / CAP_H, x = p.getX(i), z = p.getZ(i);
      p.setX(i, x - Math.sign(x) * Math.min(Math.abs(x), .15) * t);
      p.setZ(i, z - Math.sign(z) * Math.min(Math.abs(z), .13) * t);
    }
    g.computeVertexNormals();
    const a = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
    g.setAttribute('aGlow', a); glowAttr.set(w, a);
    const m = new THREE.InstancedMesh(g, capMat, list.length);
    m.frustumCulled = false; m.receiveShadow = true;
    list.forEach((k, i) => { k.mesh = m; k.i = i; k.ga = a; m.setColorAt(i, k.color); m.setMatrixAt(i, M.makeTranslation(k.x, 0, k.z)); });
    m.userData.list = list;
    scene.add(m);
    return m;
  });

  // legends, one atlas and one instanced quad mesh
  await document.fonts.load('60px "Dela Gothic One"', 'VISHAK').catch(() => {});
  const N = 8, cell = 128, cv = document.createElement('canvas');
  cv.width = cv.height = N * cell;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  keys.forEach((k, i) => {
    cx.font = `${k.label.length > 1 ? 32 : 78}px "Dela Gothic One", sans-serif`;
    cx.fillText(k.label, (i % N + .5) * cell, (Math.floor(i / N) + .54) * cell, cell - 8);
  });
  const atlas = new THREE.CanvasTexture(cv);
  atlas.anisotropy = 4; atlas.flipY = false;
  const lg = new THREE.PlaneGeometry(.82, .82).rotateX(-Math.PI / 2);
  const cellAttr = new THREE.InstancedBufferAttribute(new Float32Array(keys.flatMap((k, i) => [i % N, Math.floor(i / N)])), 2);
  lg.setAttribute('aCell', cellAttr);
  const legendMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: atlas } },
    vertexShader: `attribute vec2 aCell; varying vec2 vUv; varying vec3 vC; varying float vD;
      void main(){ vUv = (aCell + vec2(uv.x, 1. - uv.y)) / ${N}.; vC = instanceColor; vec4 p = modelViewMatrix * instanceMatrix * vec4(position,1.); vD = -p.z; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D t; varying vec2 vUv; varying vec3 vC; varying float vD;
      void main(){ float a = texture2D(t, vUv).a * smoothstep(24., 11., vD); if (a < .02) discard; gl_FragColor = vec4(vC, a);
#include <colorspace_fragment>
}`,
  });
  const legends = new THREE.InstancedMesh(lg, legendMat, keys.length);
  legends.frustumCulled = false;
  const legendCol = new THREE.Color();
  keys.forEach((k, i) => legends.setColorAt(i, legendCol.set(k.dark ? 0xf6ebdd : 0x1f0f2b)));
  scene.add(legends);

  // light leaking between the keys: additive quads on the plate
  const glowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const glowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; varying vec3 vC; varying float vD; void main(){ vUv = uv - .5; vC = instanceColor; vec4 p = modelViewMatrix * instanceMatrix * vec4(position,1.); vD = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec2 vUv; varying vec3 vC; varying float vD; void main(){ float a = smoothstep(.5, .05, length(vUv)); gl_FragColor = vec4(vC * a * a * 1.9 * smoothstep(28., 9., vD), 1.); }',
  });
  const glows = new THREE.InstancedMesh(glowGeo, glowMat, keys.length);
  glows.frustumCulled = false;
  keys.forEach((k, i) => { glows.setMatrixAt(i, new THREE.Matrix4().makeScale(k.w * U + 1.5, 1, U + 1.5).setPosition(k.x, -CAP_H + .02, k.z)); glows.setColorAt(i, k.glow); });
  scene.add(glows);

  const plate = new THREE.Mesh(new RoundedBoxGeometry(15 * U + .9, .7, 5 * U + .9, 4, .3), new THREE.MeshStandardMaterial({ color: 0x38224a, roughness: .5 }));
  plate.position.y = -CAP_H - .36;
  scene.add(plate);
  const desk = new THREE.Mesh(new THREE.CircleGeometry(40, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x24152f, roughness: .9 }));
  desk.position.y = -CAP_H - .72;
  scene.add(desk);

  // ---------- mini-me ----------
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(base + 'mini.glb');
  const model = gltf.scene, pivot = new THREE.Group(), actor = new THREE.Group();
  model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true;
    // she stays bright while the keys sit in the dark
    o.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .30;'); }; } });
  pivot.position.y = 1; model.position.y = -1;     // flips turn around her middle
  pivot.add(model); actor.add(pivot); scene.add(actor);
  const mixer = new THREE.AnimationMixer(model), acts = {};
  gltf.animations.forEach(a => { acts[a.name] = mixer.clipAction(a); });
  let cur;
  function play(name, fade = .16) {
    const a = acts[name];
    if (!a) return;
    a.reset(); a.setLoop(LOOP.has(name) ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true;
    if (cur && cur !== a) a.crossFadeFrom(cur, fade, false);
    a.play(); cur = a;
  }
  mixer.addEventListener('finished', e => { if (e.action === cur && !busy) play('idle', .25); });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { o: { value: .5 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec2 v; uniform float o; void main(){ gl_FragColor = vec4(.09,.03,.13, o * smoothstep(.5,.1,length(v))); }' }));
  scene.add(blob);

  // ---------- state ----------
  let stop = 0, on = byLabel.V, busy = false, wanted = 0, fxName = 'wave', forced = null, tl = null, t = 0;
  const ripples = [];
  const view = { x: on.x, z: on.z, y: 1.05, az: STOPS[0].az, el: STOPS[0].el, d: STOPS[0].d, fx: .5, fy: .5, zoom: 1 };
  let layout = () => ({ fx: .5, fy: .5, zoom: 1 });

  function press(k, power = 1) {
    k.vy -= 3.2 * power; k.hot = 1;
    if (ripples.length > 7) ripples.shift();
    ripples.push({ x: k.x, z: k.z, t, c: new THREE.Color(NAME[k.label] ?? C.yellow), p: power });
    onKey?.(k.label, power);
  }

  function goTo(i, instant = false) {
    wanted = i;
    if (busy) return;
    if (i === stop && !instant) return;
    const S = STOPS[i], k = byLabel[S.k], from = on, L = layout(i);
    const cam_ = { az: S.az, el: S.el, d: S.d, fx: L.fx, fy: L.fy, zoom: L.zoom };
    stop = i; on = k; fxName = S.fx;
    if (instant || reduced) {
      Object.assign(view, cam_, { x: k.x, z: k.z }); actor.position.set(k.x, 0, k.z);
      play(S.pose === 'happy' ? 'idle' : S.pose, .01); k.hot = 1; return;
    }
    busy = true;
    const dx = k.x - from.x, dz = k.z - from.z, dist = Math.hypot(dx, dz), side = Math.sign(dx) || 1;
    const hops = S.move === 'skip' ? 3 : 1, T = hops > 1 ? .36 : .56 + dist * .012, H = hops > 1 ? .8 : Math.min(2, 1.25 + dist * .05);
    const face = THREE.MathUtils.clamp(Math.atan2(dx, dz || .01), -.9, .9);
    pivot.rotation.set(0, 0, 0);
    play('jump', .08);
    tl = gsap.timeline({ onComplete() { busy = false; if (wanted !== stop) goTo(wanted); else play(S.pose, .2); } });
    tl.to(actor.rotation, { y: face, duration: .24, ease: 'power2.out' }, 0);
    for (let h = 0; h < hops; h++) {
      const at = .26 + h * (T + .10), a = h / hops, b = (h + 1) / hops, s = { p: 0 };
      const mid = b < 1 ? keys.reduce((m, q) => Math.hypot(q.x - from.x - dx * b, q.z - from.z - dz * b) < Math.hypot(m.x - from.x - dx * b, m.z - from.z - dz * b) ? q : m) : k;
      const x0 = from.x + dx * a, z0 = from.z + dz * a;
      tl.call(() => { if (h) play('jump', .05); acts.jump.time = h ? .24 : acts.jump.time; acts.jump.timeScale = hops > 1 ? 1.4 : 1; }, null, at - .02);
      tl.to(s, { p: 1, duration: T, ease: 'none', onUpdate() {
        const p = s.p; actor.position.set(x0 + (mid.x - x0) * p, 4 * H * p * (1 - p), z0 + (mid.z - z0) * p);
      } }, at);
      tl.call(() => { press(mid, b < 1 ? .6 : 1.3); from.hot = .5; if (b === 1) play('land', .04); }, null, at + T);
    }
    const air = .26, land = air + hops * T + (hops - 1) * .10;
    if (S.move === 'spin') tl.fromTo(pivot.rotation, { y: 0 }, { y: side * Math.PI * 2, duration: T * .92, ease: 'sine.inOut' }, air);
    if (S.move === 'flip') tl.fromTo(pivot.rotation, { x: 0 }, { x: Math.PI * 2, duration: T * .86, ease: 'sine.inOut' }, air + .02);
    if (S.move === 'cart') tl.fromTo(pivot.rotation, { z: 0 }, { z: -side * Math.PI * 2, duration: T * .86, ease: 'sine.inOut' }, air + .02);
    tl.to(actor.rotation, { y: 0, duration: .4, ease: 'back.out(1.6)' }, land);
    tl.to(view, { ...cam_, duration: land + .45, ease: 'power3.inOut' }, 0);
    tl.to(view, { x: k.x, z: k.z, duration: land - .02, ease: 'sine.inOut' }, .12);
    tl.to({}, { duration: .5 }, land);
  }

  // ---------- lighting ----------
  const col = new THREE.Color(), tmp = new THREE.Color();
  const PAL = [C.coral, C.yellow, C.mint, C.sky, C.violet, C.pink].map(c => new THREE.Color(c));
  const pal = (v, out) => { v = ((v % 1) + 1) % 1 * PAL.length; const i = Math.floor(v); return out.copy(PAL[i]).lerp(PAL[(i + 1) % PAL.length], v - i); };
  const rnd = i => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); };
  function light(k, i, T) {
    const dx = k.x - on.x, dz = k.z - on.z;
    switch (forced ?? fxName) {
      case 'wave': return pal(k.x * .045 + k.z * .03 - T * .10, col);
      case 'breathe': return pal(.12 + k.z * .02, col).multiplyScalar(.35 + .65 * (.5 + .5 * Math.sin(T * 1.5)));
      case 'ripple': return pal(.52 + Math.hypot(dx, dz) * .03, col).multiplyScalar(.3 + .7 * Math.pow(.5 + .5 * Math.sin(Math.hypot(dx, dz) * .95 - T * 2.4), 2));
      case 'react': return pal(.36 + k.x * .012, col).multiplyScalar(.28);
      case 'rows': return pal(k.r / 5 + T * .03, col).multiplyScalar(.85);
      case 'rain': { const s = T * .55 + rnd(i) * 7, f = s - Math.floor(s); return pal(rnd(i + Math.floor(s) * 13), col).multiplyScalar(.12 + .95 * Math.pow(1 - f, 2.2)); }
      case 'pinwheel': return pal(Math.atan2(dz, dx) / 6.283 * 2 + T * .12, col);
      case 'party': return pal(k.x * .03 + Math.hypot(dx, dz) * .045 - T * .16, col).multiplyScalar(1.1);
      default: return col.setRGB(0, 0, 0);
    }
  }
  const mv = new THREE.Matrix4();
  function lightAll(dt) {
    const T = reduced ? 1.2 : t;
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const rest = k === on && actor.position.y < .02 ? -.10 : k.press ? -.2 : 0;
      k.vy += ((rest - k.y) * 210 - k.vy * 17) * dt; k.y = Math.max(-.34, k.y + k.vy * dt);
      k.hot = Math.max(0, k.hot - dt * 1.1);
      light(k, i, T);
      if (k.hot) col.lerp(tmp.set(NAME[k.label] ?? C.yellow), Math.min(1, k.hot * 1.2)).multiplyScalar(1 + k.hot * .8);
      for (const r of ripples) {
        const age = t - r.t, q = Math.hypot(k.x - r.x, k.z - r.z) - age * 9;
        if (age < 2.2) col.add(tmp.copy(r.c).multiplyScalar(Math.exp(-q * q * .55) * (1 - age / 2.2) * r.p));
      }
      if (k === on) col.lerp(tmp.set(NAME[k.label]), .6);
      k.glow.lerp(col, 1 - Math.exp(-dt * 9));
      k.ga.setXYZ(k.i, k.glow.r, k.glow.g, k.glow.b);
      k.mesh.setMatrixAt(k.i, mv.makeTranslation(k.x, k.y, k.z));
      legends.setMatrixAt(i, mv.makeTranslation(k.x, k.y + .012, k.z));
      glows.setColorAt(i, k.glow);
    }
    caps.forEach(m => { m.instanceMatrix.needsUpdate = true; });
    glowAttr.forEach(a => { a.needsUpdate = true; });
    legends.instanceMatrix.needsUpdate = true; glows.instanceColor.needsUpdate = true;
    night.lerp(tmp.set(STOPS[stop].sky), 1 - Math.exp(-dt * 2.5));
    renderer.setClearColor(night); scene.fog.color.copy(night); desk.material.color.copy(night).multiplyScalar(1.3);
    rim.color.copy(on.glow); rim.position.set(actor.position.x - 1.4, 1.1, actor.position.z - 1.5);
  }

  // ---------- frame ----------
  let W = 1, H = 1;
  function resize() {
    W = innerWidth; H = canvas.parentElement.clientHeight;
    const small = W < 820;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
    renderer.setSize(W, H, false);
    renderer.shadowMap.enabled = sun.castShadow = !small;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    cam.aspect = W / H;
    Object.assign(view, layout(stop));
  }
  const pt = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!reduced && matchMedia('(pointer:fine)').matches) addEventListener('pointermove', e => { pt.x = e.clientX / W - .5; pt.y = e.clientY / H - .5; });
  function frame(dt) {
    t += dt; mixer.update(dt);
    lightAll(dt);
    if (!busy) actor.position.y = Math.min(0, on.y);
    sun.position.set(actor.position.x - 3, 8, actor.position.z + 5.5); sun.target.position.set(actor.position.x, 0, actor.position.z);
    blob.position.set(actor.position.x, .02, actor.position.z);
    const air = Math.max(0, actor.position.y); blob.material.uniforms.o.value = .5 / (1 + air * 1.6); blob.scale.setScalar(1 + air * .25);
    pt.sx += (pt.x - pt.sx) * .05; pt.sy += (pt.y - pt.sy) * .05;
    const az = view.az + pt.sx * .22, el = view.el + pt.sy * .08, d = view.d * view.zoom;
    cam.position.set(view.x + Math.sin(az) * Math.cos(el) * d, view.y + Math.sin(el) * d + air * .45, view.z + Math.cos(az) * Math.cos(el) * d);
    cam.lookAt(view.x, view.y + air * .55, view.z);
    cam.setViewOffset(W, H, (.5 - view.fx) * W, (.5 - view.fy) * H, W, H);
    renderer.render(scene, cam);
  }
  let last = 0, running = true, raf;
  const loop = now => { raf = requestAnimationFrame(loop); if (!running) return; frame(Math.min(.04, (now - last) / 1000 || .016)); last = now; };

  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  function pick(x, y) {
    v2.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(v2, cam);
    const h = ray.intersectObjects(caps, false)[0];
    return h ? h.object.userData.list[h.instanceId] : null;
  }

  return {
    goTo, press, pick, resize, frame, byLabel,
    react(name) { if (!busy) play(name); },
    burst(n = 6) { for (let i = 0; i < n; i++) gsap.delayedCall(i * .07, () => { const k = keys[Math.floor(Math.random() * keys.length)]; k.hot = 1; k.vy -= 2; }); },
    setLight(v) { forced = v; },
    setLayout(f) { layout = f; },
    set running(v) { running = v; },
    start() { resize(); addEventListener('resize', resize); goTo(wanted, true); raf = requestAnimationFrame(loop); },
    get state() { return { stop, busy, wanted, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
    get section() { return stop; },
  };
}
