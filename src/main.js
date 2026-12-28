import '@fontsource/dela-gothic-one/latin-400.css';
import '@fontsource-variable/onest/wght.css';
import './style.css';
import { projects, more, combos, others, skills, extras, reviews } from './content.js';
import { sound, thock } from './sound.js';

const base = import.meta.env.BASE_URL, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const media = n => `${base}media/${n}`;
const chips = a => `<ul class="chips">${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
const out = ([l, u], c = '') => `<a class="key ${c}" href="${u}" target="_blank" rel="noopener">${l}</a>`;

// ---------- content ----------
$('#work').innerHTML = projects.map(p => `
<article class="cap ${p.hue}">
  <div class="cap-text">
    <p class="need">${p.need}</p><h3>${p.name}</h3><p>${p.what}</p>
    <p><b>What I did.</b> ${p.did}</p>${p.proof ? `<p><b>Proof.</b> ${p.proof}</p>` : ''}
    ${chips(p.tools)}
    ${p.links ? `<p class="cta">${p.links.map(l => out(l)).join('')}</p>` : ''}${p.note ? `<p class="small">${p.note}</p>` : ''}
  </div>
  ${p.video ? `<div class="shot"><video src="${media(p.video)}.mp4" poster="${media(p.video)}.webp" muted loop playsinline preload="none" aria-label="${p.alt}"></video><button type="button" class="pp">Pause</button></div>` : ''}
  ${p.image ? `<div class="shot"><img src="${media(p.image)}.webp" loading="lazy" width="1060" height="600" alt="${p.alt}"></div>` : ''}
  ${p.flow ? `<ol class="flow">${p.flow.map(f => `<li>${f}</li>`).join('')}</ol>` : ''}
</article>`).join('') + `
<div class="cap plain"><h3>Which of these sounds like your week?</h3><p>Press one.</p><ul class="press">${more.map((m, i) => `
  <li><button type="button" aria-expanded="false" aria-controls="m${i}">${m.need}</button>
  <div id="m${i}" hidden><h4>${m.name}</h4><p>${m.what}</p>${chips(m.tools)}${m.link ? `<p class="cta">${out(m.link)}</p>` : ''}</div></li>`).join('')}</ul></div>`;
$('#combos').innerHTML = combos.map(([job, ks]) => `<li><button type="button"><b>${job}</b><span>${ks.map(k => `<kbd>${k}</kbd>`).join('<i>+</i>')}</span></button></li>`).join('');
$('#more').outerHTML = chips(others);
$('#skills').innerHTML = skills.map(([t, l]) => `<div><h3>${t}</h3><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('');
$('#reviews').innerHTML = reviews.length
  ? reviews.map(r => r.image ? `<img src="${media(r.image)}" alt="${r.alt}" loading="lazy">` : `<blockquote><p>${r.quote}</p><footer>${r.who}</footer></blockquote>`).join('')
  : `<p class="big">This key is still being engraved.</p><p>Client reviews are on their way here. Until then, the work above does the talking.</p>`;
$('#extras').innerHTML = extras.map(e => `<article class="cap ${e.hue} ${e.big ? 'big-cap' : ''}"><h3>${e.t}</h3><p>${e.d}</p>${e.link ? `<p class="cta">${out(e.link)}</p>` : ''}</article>`).join('');

// ---------- world ----------
let world = null;
const secs = $$('main > section'), nav = $$('#keys a'), say = $('#say');
let now = -1, seen = 0;
function setSection(i) {
  if (i === now) return;
  now = i; seen = Math.max(seen, i);
  nav.forEach((a, n) => { a.classList.toggle('typed', n <= seen); n === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
  world?.goTo(i);
}
function measure() {
  const y = innerHeight * .62;
  let i = 0;
  secs.forEach((s, n) => { if (s.getBoundingClientRect().top < y) i = n; });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) i = secs.length - 1;
  setSection(i);
  document.documentElement.classList.toggle('onstage', i === 0 && secs[0].getBoundingClientRect().bottom > innerHeight * .8);
  document.documentElement.classList.toggle('last', i === 7);
}
let tick = false;
addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; measure(); }); } }, { passive: true });
const jump = i => secs[i].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });

const layout = i => {
  const w = innerWidth, h = innerHeight;
  if (w < 820) return i === 0 ? { fx: .5, fy: .64, zoom: h / w > 1.9 ? 1.32 : 1.45 } : { fx: .5, fy: .42, zoom: 1.45 };
  const z = w / h < 1.4 ? 1.25 : 1;
  return i === 0 ? { fx: .73, fy: .56, zoom: .94 * z } : i === 7 ? { fx: .73, fy: .52, zoom: z } : { fx: .19, fy: .54, zoom: 1.12 * z };
};

async function boot() {
  try {
    const { createWorld } = await import('./scene.js');
    world = await createWorld($('#c'), { base, reduced, onKey: (l, p) => thock(p) });
    world.setLayout(layout);
    world.goTo(Math.max(0, now), true);
    world.start();
    document.documentElement.classList.add('ready');
    document.addEventListener('visibilitychange', () => { world.running = !document.hidden; });
    window.__world = world;
    if (!reduced) setInterval(() => { if (now === 0 && !document.hidden) world.react('wave'); }, 6000);
  } catch (e) {
    console.warn('3D world unavailable, showing the plain page.', e);
    document.documentElement.classList.add('flat');
  }
}
measure(); boot();

// ---------- keyboard ----------
let shortcuts = true;
addEventListener('keydown', e => {
  if (!shortcuts || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select')) return;
  const L = e.key.length === 1 ? e.key.toUpperCase() : { Backspace: 'Back', CapsLock: 'Caps', Shift: 'Shift' }[e.key];
  const k = world?.byLabel[L];
  const hits = 'VISHAKHA'.split('').flatMap((c, i) => c === L ? [i] : []);
  if (hits.length) jump(hits.find(i => i > now) ?? hits[0]);      // H and A each open two sections
  if (k && !(hits.length && !reduced && hits.every(i => i !== now))) world.press(k, .8);
});
$('#c').addEventListener('click', e => hitKey(e));
$$('.stage, .hero').forEach(s => s.addEventListener('click', e => { if (!e.target.closest('a,button')) hitKey(e); }));
function hitKey(e) {
  const k = world?.pick(e.clientX, e.clientY);
  if (!k) return;
  world.press(k, .9);
  const hits = 'VISHAKHA'.split('').flatMap((c, i) => c === k.label ? [i] : []);
  if (hits.length && !hits.includes(now)) jump(hits.find(i => i > now) ?? hits[0]);
}

// ---------- small interactions ----------
document.addEventListener('click', e => {
  const b = e.target.closest('.key, .press button, #combos button, .dock button, .bar a');
  if (b) { thock(.8); world?.burst(b.closest('#combos') ? 16 : 5); }
});
$$('.press button').forEach(b => b.addEventListener('click', () => {
  const open = b.getAttribute('aria-expanded') !== 'true';
  $$('.press button').forEach(o => { const y = o === b && open; o.setAttribute('aria-expanded', y); document.getElementById(o.getAttribute('aria-controls')).hidden = !y; });
  if (open) world?.react('happy');
}));
$$('#combos button').forEach(b => b.addEventListener('click', () => { b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); world?.react('type'); }));

const vids = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
  if (isIntersecting && !reduced && !v.dataset.held) v.play().catch(() => {}); else v.pause();
}), { threshold: .4 });
$$('video').forEach(v => {
  vids.observe(v);
  const b = v.nextElementSibling;
  const sync = () => { b.textContent = v.paused ? 'Play' : 'Pause'; };
  v.addEventListener('play', sync); v.addEventListener('pause', sync); sync();
  b.addEventListener('click', () => { if (v.paused) { delete v.dataset.held; v.play(); } else { v.dataset.held = 1; v.pause(); } });
});

const LIGHTS = [['Auto', null], ['Wave', 'wave'], ['Ripple', 'ripple'], ['Raindrops', 'rain'], ['Pinwheel', 'pinwheel'], ['Breathing', 'breathe'], ['Off', 'off']];
let li = 0;
$('#light').addEventListener('click', () => { li = (li + 1) % LIGHTS.length; $('#light span').textContent = LIGHTS[li][0]; world?.setLight(LIGHTS[li][1]); say.textContent = `Lighting: ${LIGHTS[li][0]}`; });
$('#sound').addEventListener('click', e => { sound.on = !sound.on; e.target.textContent = sound.on ? 'Sound on' : 'Sound off'; e.target.setAttribute('aria-pressed', sound.on); thock(1); });
$('#short').addEventListener('click', e => { shortcuts = !shortcuts; e.target.textContent = shortcuts ? 'Shortcuts on' : 'Shortcuts off'; e.target.setAttribute('aria-pressed', shortcuts); });
$('#copy').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(b.dataset.mail); b.textContent = 'Copied'; world?.react('happy'); }
  catch { b.textContent = b.dataset.mail; }
  say.textContent = b.textContent; setTimeout(() => { b.textContent = 'Copy my email'; }, 4000);
});
