// A backlit laptop keyboard: black caps, lit legends, a colour wave underneath. Keys can be pressed.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const ROWS = [
  [['Esc', 1], ...'1234567890-='.split('').map(c => [c, 1]), ['Back', 2]],
  [['Tab', 1.5], ...'QWERTYUIOP[]'.split('').map(c => [c, 1]), ['\\', 1.5]],
  [['Caps', 1.8], ...'ASDFGHJKL;\''.split('').map(c => [c, 1]), ['Enter', 2.2]],
  [['Shift', 2.3], ...'ZXCVBNM,./'.split('').map(c => [c, 1]), ['Shift', 2.7]],
  [['Ctrl', 1.3], ['Fn', 1], ['Win', 1.2], ['Alt', 1.2], ['', 6], ['Alt', 1.2], ['Ctrl', 1.1], ['<', 1], ['>', 1]],
];
export function createKeys(canvas, { reduced, onPress }) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.toneMapping = THREE.ACESFilmicToneMapping;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 2, .1, 100), G = new THREE.Group(); S.add(G);
  const keys = [];
  ROWS.forEach((row, r) => { let x = -7.5; row.forEach(([l, w]) => { keys.push({ l, w, x: x + w / 2, z: (r - 2) * 1.02, y: 0, v: 0, heat: 0, row: r }); x += w; }); });
  const n = keys.length, m = new THREE.Matrix4(), col = new THREE.Color();
  const body = new THREE.Mesh(new RoundedBoxGeometry(16.6, .5, 6.6, 3, .2), new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: .42, metalness: .75 })); body.position.y = -.42; G.add(body);
  // legends
  const A = 1024, C = 8, cv = Object.assign(document.createElement('canvas'), { width: A, height: A }), g = cv.getContext('2d'), names = [...new Set(keys.map(k => k.l).filter(Boolean))], cell = A / C;
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  names.forEach((t, i) => { g.font = `600 ${t.length > 1 ? 40 : 76}px "Saira Variable", sans-serif`; g.fillText(t, (i % C + .5) * cell, (Math.floor(i / C) + .5) * cell); });
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8;
  const glowC = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), gg = glowC.getContext('2d'), gr = gg.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(.55, '#888'); gr.addColorStop(1, '#000'); gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128);
  const capG = new RoundedBoxGeometry(1, .34, 1, 3, .07), caps = new THREE.InstancedMesh(capG, new THREE.MeshStandardMaterial({ color: 0x111114, roughness: .5, metalness: .15 }), n);
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const glow = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glowC), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }), n);
  const lg = plane.clone(), off = new Float32Array(n * 2); keys.forEach((k, i) => { const j = names.indexOf(k.l); off[i * 2] = (j % C) / C; off[i * 2 + 1] = 1 - (Math.floor(j / C) + 1) / C; }); lg.setAttribute('off', new THREE.InstancedBufferAttribute(off, 2));
  const lm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  lm.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 off;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = uv / ${C}.0 + off;`); };
  const legends = new THREE.InstancedMesh(lg, lm, n); G.add(caps, glow, legends);
  [caps, glow, legends].forEach(o => { o.frustumCulled = false; }); for (const o of [glow, legends]) for (let i = 0; i < n; i++) o.setColorAt(i, col.set(0));
  S.add(new THREE.HemisphereLight(0x8899bb, 0x000000, .35)); const L = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); S.add(l); return l; }; L(0x5a86ff, 1.5, -8, 5, -7); L(0xff3a70, 1.5, 8, 5, -7); L(0xffffff, .5, 0, 8, 6);

  let t = 0, last = 0, on = false, tx = 0, ty = 0, rx = 0, ry = 0, held = new Set(), queue = [];
  const press = (k, p = 1) => { k.v -= 5 * p; k.heat = 1; onPress?.(p); };
  function frame(now) {
    if (!on) return; const dt = Math.min(.033, (now - last) / 1000 || .016); last = now; if (!reduced) t += dt;
    while (queue.length && queue[0][1] <= now) press(queue.shift()[0], .8);
    rx += (tx - rx) * .06; ry += (ty - ry) * .06; G.rotation.set(.0 + ry * .05, rx * .12, 0);
    keys.forEach((k, i) => {
      k.v += (-k.y * 260 - k.v * 17) * dt; k.y = Math.max(-.22, k.y + k.v * dt); k.heat *= Math.exp(-dt * 1.7);
      const lit = held.has(k) ? 1 : k.heat, wave = .5 + .5 * Math.sin(k.x * .5 - t * 1.5 + k.z * .25);
      const hue = (.62 + .36 * (.5 + .5 * Math.sin(k.x * .22 + k.z * .12 - t * .55))) % 1;
      m.makeScale(k.w * .9 / 1, 1, .9).setPosition(k.x, k.y, k.z); caps.setMatrixAt(i, m);
      m.makeScale(k.w * 1.32 + .1, 1, 1.42).setPosition(k.x, -.14, k.z); glow.setMatrixAt(i, m); const dim = held.size && !held.has(k) ? .3 : 1;
      glow.setColorAt(i, col.setHSL(hue, 1, .5).multiplyScalar((.5 + .75 * wave) * dim + lit * 3));
      const ls = k.l ? .92 : 0; m.makeScale(ls, 1, ls).setPosition(k.x, k.y + .176, k.z); legends.setMatrixAt(i, m);
      legends.setColorAt(i, col.setHSL(hue, 1 - lit * .8, .62 + lit * .3).multiplyScalar((.75 + .5 * wave) * dim + lit * 1.6));
    });
    for (const o of [caps, glow, legends]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
    R.render(S, cam); requestAnimationFrame(frame);
  }
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; R.setSize(w, h, false); cam.aspect = w / h; const d = Math.max(15.5, 27 / cam.aspect * 1.12); cam.position.set(0, d * .62, d * .92); cam.lookAt(0, -.5, 0); cam.updateProjectionMatrix(); }
  size(); addEventListener('resize', size);
  const ray = new THREE.Raycaster(), P = new THREE.Vector2();
  canvas.addEventListener('pointerdown', e => { const b = canvas.getBoundingClientRect(); P.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(P, cam); caps.computeBoundingSphere(); const h = ray.intersectObject(caps)[0]; if (h) press(keys[h.instanceId], 1.1); });
  if (!reduced) addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const by = l => keys.filter(k => k.l.toLowerCase() === l.toLowerCase());
  return {
    run(v) { if (v === on) return; on = v; if (v) { last = performance.now(); requestAnimationFrame(frame); } },
    hit: l => by(l).slice(0, 1).forEach(k => press(k)),
    type(word) { const ks = [...word.toUpperCase()].flatMap(c => by(c === ' ' ? '' : c).slice(0, 1)); held = new Set(ks); const t0 = performance.now(); queue = reduced ? [] : ks.map((k, i) => [k, t0 + i * 75]); },
  };
}
