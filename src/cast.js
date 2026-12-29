// The hero: Blender-rendered frames of her versions, stepped by scroll. Each figure is one canvas moved by CSS transforms.
import { cast } from './content.js';
const LEN = { lead: 44, dev: 28, robot: 28, boss: 28, biker: 28, nerd: 28 };
export const HUES = ['crimson', 'blue', 'cyan', 'amber', 'crimson', 'violet', 'crimson'];
const people = cast.filter(c => c.who !== 'all'), N = cast.length - 1;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
const out = t => 1 - (1 - t) ** 3;

export function createCast({ box, base, reduced }) {
  const small = () => innerWidth <= 800;
  const dir = `${base}cast/${Math.min(innerWidth, innerHeight * 1.1) * Math.min(devicePixelRatio, 2) > 900 ? 'l' : 's'}`;
  const figs = people.map((p, i) => {
    const c = document.createElement('canvas'); c.className = 'fig'; c.dataset.who = p.who; box.append(c);
    return { ...p, i, c, x: c.getContext('2d'), n: LEN[p.who], f: [], shown: -1, want: 0 };
  });
  const url = (f, k) => `${dir}/${f.who}/${String(k).padStart(3, '0')}.webp`;
  const load = (f, k) => f.f[k] ??= new Promise(done => {
    const im = new Image(); im.decoding = 'async'; im.src = url(f, k);
    im.onload = () => { f.f[k].im = im; done(); if (f.shown >= 0 && Math.abs(k - f.want) < 5) draw(f, f.want, true); }; im.onerror = done;
  });
  function draw(f, k, force) {
    k = Math.round(clamp(k, 0, f.n - 1)); f.want = k;
    let best = -1; for (let d = 0; d < f.n && best < 0; d++) best = f.f[k - d]?.im ? k - d : f.f[k + d]?.im ? k + d : -1;
    if (best < 0 || (best === f.shown && !force)) return;
    const im = f.f[best].im; if (f.c.width !== im.width) { f.c.width = im.width; f.c.height = im.height; }
    f.x.clearRect(0, 0, im.width, im.height); f.x.drawImage(im, 0, 0); f.shown = best;
  }
  const batch = async list => { const q = [...list]; await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) await load(...q.shift()); })); };
  const lead = figs[0], range = (n, a, s) => Array.from({ length: Math.ceil((n - a) / s) }, (_, i) => a + i * s);

  // Where everyone stands. x is in units of the figure size on phones and of the window width on desktop.
  const LINE = { nerd: -.37, dev: -.215, lead: -.07, robot: .07, boss: .205, biker: .335 };
  function place(p) {
    const s = small(), W = innerWidth, k = Math.floor(p + 1e-4), all = smooth(clamp(p - (N - 1)));
    const act = clamp(p, 0, N - 1);
    figs.forEach(f => {
      let x, sc, br, z, op = 1;
      const line = LINE[f.who] * (s ? 1.14 : 1), lsc = s ? .5 : .72;
      if (f.i === 0) {
        const first = smooth(clamp(act)), sway = s ? 0 : -(cast[Math.round(clamp(act, 0, N - 1))].side || 0) * .03 * first;
        x = sway; sc = mix(1, s ? .84 : .9, first); br = mix(1, .3, first); z = 5;
      } else {
        const t = clamp(p - (f.i - 1)), gone = smooth(clamp(p - f.i)), e = out(t), side = f.side;
        const spot = side * (s ? .06 : .2), rest = side * (s ? .3 : .3 + .05 * (f.i % 2));
        x = mix(mix(0, spot, smooth(e)), rest, gone); if (s && t < 1) x += side * .34 * Math.sin(t * Math.PI);
        sc = mix(mix(.8, 1, e), .76, gone); br = mix(mix(.25, 1.06, e), .16, gone); z = t < .5 ? 3 : gone > .5 ? 2 : 8;
        op = t <= .001 ? 0 : s ? mix(1, 0, gone * (1 - all)) : 1;
        draw(f, reduced ? f.n - 1 : t * (f.n - 1));
      }
      const y = s ? all * .2 * innerHeight : 0;
      if (all) { x = mix(x, line, all); sc = mix(sc, f.i ? lsc : lsc * 1.12, all); br = mix(br, 1, all); op = mix(op, 1, all); if (all > .5) z = f.i ? 5 - Math.abs(LINE[f.who]) : 9; }
      f.c.style.transform = `translate3d(${(x * W).toFixed(1)}px,${y.toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
      f.c.style.filter = br > .99 && br < 1.02 ? 'none' : `brightness(${br.toFixed(3)})`; f.c.style.opacity = op.toFixed(3); f.c.style.visibility = op < .01 ? 'hidden' : 'visible'; f.c.style.zIndex = Math.round(z);
    });
    return k;
  }

  async function intro() {
    if (reduced || scrollY > innerHeight) { await load(lead, lead.n - 1); draw(lead, lead.n - 1); return; }
    // Slow connection: do not keep people waiting on a black page. Show her as soon as one frame is here and skip the intro.
    const first = load(lead, lead.n - 1), frames = batch(range(lead.n, 0, 3).map(k => [lead, k]));
    if (await Promise.race([frames.then(() => true), new Promise(r => setTimeout(r, 2200))]) !== true) { await first; lead.c.classList.add('fade'); draw(lead, lead.n - 1, true); return; }
    batch(range(lead.n, 0, 1).map(k => [lead, k]));
    const t0 = performance.now(), D = 2300;
    await new Promise(done => { const go = t => { const q = clamp((t - t0) / D); draw(lead, q * (lead.n - 1)); q < 1 ? requestAnimationFrame(go) : done(); }; requestAnimationFrame(go); });
  }
  async function rest() {
    const r = figs.slice(1);
    await batch(r.map(f => [f, f.n - 1])); if (reduced) return;
    for (const f of r) await batch(range(f.n, 0, 3).map(k => [f, k]));
    for (const f of r) await batch(range(f.n, 0, 1).map(k => [f, k]));
  }
  return { figs, place, intro, rest, N };
}
