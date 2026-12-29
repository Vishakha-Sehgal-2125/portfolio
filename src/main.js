import '@fontsource-variable/saira/standard.css';
import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { cast, projects, more, combos, others, skills, extras, reviews } from './content.js';
import { createCast, HUES } from './cast.js';
import { sound, thock } from './sound.js';
gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });

const base = import.meta.env.BASE_URL, root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(max-width: 800px)');
const media = n => `${base}media/${n}`, tags = a => a?.length ? `<ul class="tags">${a.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
const go = ([l, u], c = '') => `<a class="btn ${c}" href="${u}" target="_blank" rel="noopener">${l}</a>`;

// ---------- content ----------
$('#lines').innerHTML = cast.map((c, i) => `<div class="line ${i === 0 ? 'first' : c.who === 'all' ? 'all' : c.side < 0 ? 'right' : 'left'}"><${i ? 'h2' : 'p'} class="big" style="margin-top:0;max-width:none">${c.title}</${i ? 'h2' : 'p'}>${c.text ? `<p>${c.text}</p>` : ''}${tags(c.tags)}${i ? '' : '<p class="cta"><a class="btn main" href="#work">See my work</a><a class="btn" href="#contact">Contact</a></p>'}</div>`).join('');
$('#ticks').innerHTML = cast.map(() => '<i></i>').join('');
$('#track').insertAdjacentHTML('beforeend', projects.map(p => `
<article class="card ${p.hue}"><div><p class="nm">${p.name}</p><h3>${p.need}</h3><p>${p.what}</p><p><b>What I did.</b> ${p.did}</p>${p.proof ? `<p><b>Proof.</b> ${p.proof}</p>` : ''}${tags(p.tools)}${p.links ? `<p class="cta">${p.links.map(l => go(l)).join('')}</p>` : ''}${p.note ? `<p class="note">${p.note}</p>` : ''}</div>
${p.video ? `<div class="shot"><video src="${media(p.video)}.mp4" poster="${media(p.video)}.webp" muted loop playsinline preload="none" aria-label="${p.alt}"></video><button type="button" class="pp">Pause</button></div>` : ''}${p.image ? `<div class="shot"><img src="${media(p.image)}.webp" loading="lazy" width="1060" height="600" alt="${p.alt}"></div>` : ''}${p.flow ? `<ol class="flow">${p.flow.map((f, i) => `<li style="--i:${i}">${f}</li>`).join('')}</ol>` : ''}</article>`).join(''));
const ring = ['blue', 'violet', 'crimson', 'cyan', 'amber'];
$('#rows').innerHTML = more.map((m, i) => `<li class="${ring[i % 5]}"><button type="button" aria-expanded="false" aria-controls="m${i}">${m.need}</button><div class="fold" id="m${i}"><div><div class="in"><h3>${m.name}</h3><p>${m.what}</p>${tags(m.tools)}${m.link ? `<p class="cta">${go(m.link)}</p>` : ''}</div></div></div></li>`).join('');
$('#combos').innerHTML = combos.map(([j]) => `<button type="button" aria-pressed="false">${j}</button>`).join('');
$('#others').textContent = `Also: ${others.join(', ')}.`;
$('#pile').innerHTML = skills.map(([who, hue, t, l], i) => `<article class="slab ${hue}" style="--i:${i}"><div><h3>${t}</h3><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></div><figure><img src="${base}cast/${who}.webp" loading="lazy" width="1000" height="1000" alt=""></figure></article>`).join('');
$('#bento').innerHTML = extras.map(e => `<article class="tile ${e.hue} ${e.big ? 'wide' : ''}"><h3>${e.t}</h3><p>${e.d}</p>${e.link ? `<p class="cta">${go(e.link)}</p>` : ''}</article>`).join('');
$('#reviews').innerHTML = reviews.length ? reviews.map(r => r.image ? `<img src="${media(r.image)}" alt="${r.alt}" loading="lazy">` : `<blockquote><p>${r.quote}</p><footer>${r.who}</footer></blockquote>`).join('') : '<p>Client reviews are on their way. Until then, the work above does the talking.</p>';

// ---------- the cast ----------
const C = createCast({ box: $('#figures'), base, reduced }), hero = $('#top'), lines = $$('.line'), ticks = $$('#ticks i'), name = $('.name');
let P = 0, stop = -1;
function render() {
  C.place(P);
  const k = Math.round(P);
  lines.forEach((l, i) => { const d = P - i, a = Math.max(0, 1 - Math.abs(d) * 2.6); l.style.opacity = a; l.style.transform = reduced ? '' : `translate3d(0,${(-d * 90).toFixed(1)}px,0)`; l.classList.toggle('on', a > .02); });
  name.style.opacity = Math.max(.16, 1 - P * 1.2); name.style.transform = `translate(calc(-50% - ${reduced ? 0 : (P * 3).toFixed(2)}vw), -56%)`;
  if (k !== stop) { stop = k; hero.className = `cast ${HUES[k]}`; $('.stage').classList.toggle('line-up', k === C.N); ticks.forEach((t, i) => t.classList.toggle('on', i === k)); }
}
const s = { p: 0 }, heroSpan = () => hero.offsetHeight - innerHeight;
if (reduced) ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom bottom', onUpdate: t => { P = Math.round(t.progress * C.N); render(); } });
else gsap.to(s, { p: C.N, ease: 'none', onUpdate: () => { P = s.p; render(); }, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: .55 } });
render();
C.intro().then(() => { root.classList.add('ready'); return C.rest(); }).then(() => root.classList.add('loaded'));

// ---------- sliding cards ----------
const track = $('#track'), work = $('#work'), rail = $('.rail i');
const over = () => track.scrollWidth - innerWidth;
let slide;
function setup() {
  slide?.scrollTrigger?.kill(); slide?.kill(); gsap.set(track, { clearProps: 'transform' }); work.style.height = '';
  const head = $('.lead-in'); phone.matches ? track.before(head) : track.prepend(head);
  if (phone.matches) return;
  work.style.height = `${over() * 1.05 + innerHeight}px`;
  slide = gsap.to(track, { x: () => -over(), ease: 'none', scrollTrigger: { trigger: work, start: 'top top', end: 'bottom bottom', scrub: reduced ? true : .5, invalidateOnRefresh: true, onUpdate: t => { rail.style.transform = `scaleX(${t.progress})`; } } });
}
track.addEventListener('scroll', () => { if (phone.matches) rail.style.transform = `scaleX(${track.scrollLeft / (track.scrollWidth - track.clientWidth)})`; }, { passive: true });
setup(); phone.addEventListener('change', () => { setup(); ScrollTrigger.refresh(); });
let rz, lw = innerWidth; addEventListener('resize', () => { if (innerWidth === lw && phone.matches) return; lw = innerWidth; clearTimeout(rz); rz = setTimeout(() => { setup(); ScrollTrigger.refresh(); render(); }, 180); });
track.addEventListener('focusin', e => { const c = e.target.closest('.card'); if (c && !phone.matches && e.target.matches(':focus-visible')) scrollTo({ top: work.offsetTop + c.offsetLeft - (innerWidth - c.offsetWidth) / 2 }); });

// ---------- one scroll, one jump ----------
function stops() {
  const y = e => e.getBoundingClientRect().top + scrollY, a = cast.map((_, i) => hero.offsetTop + heroSpan() * i / C.N);
  a.push(y($('#who')));
  if (!phone.matches) { const w = y(work), r = (work.offsetHeight - innerHeight) / over(); a.push(w, ...$$('.card').map(c => w + Math.min(over(), Math.max(0, c.offsetLeft - (innerWidth - c.offsetWidth) / 2)) * r)); a.push(y($('#tools')), y($('#contact'))); }
  return a;
}
if (!reduced) ScrollTrigger.create({ start: 0, end: 'max', snap: {
  snapTo: (v, self) => { const max = ScrollTrigger.maxScroll(window), at = v * max, now = scrollY, d = self.direction, list = stops();
    const near = list.filter(p => d > 0 ? p > now + 4 : p < now - 4), n = d > 0 ? Math.min(...near) : Math.max(...near), reach = innerHeight * (now < hero.offsetHeight + 5 || (now > work.offsetTop - 5 && now < work.offsetTop + work.offsetHeight) ? 1.35 : .35);
    return Number.isFinite(n) && Math.abs(n - now) < reach && !list.some(p => Math.abs(p - now) < 5) ? n / max : v; },
  duration: { min: .35, max: 1 }, delay: .05, ease: 'power2.inOut', directional: false, inertia: false } });

// ---------- lit words, line, reveals ----------
const st = $('#statement'); st.setAttribute('aria-label', st.textContent); st.innerHTML = st.textContent.split(' ').map(w => `<span aria-hidden="true">${w}</span>`).join(' ');
const words = $$('#statement span');
if (!reduced) {
  ScrollTrigger.create({ trigger: st, start: 'top 78%', end: 'bottom 45%', onUpdate: t => words.forEach((w, i) => w.classList.toggle('lit', i / words.length < t.progress * 1.04)) });
  ScrollTrigger.create({ trigger: '#path', start: 'top 70%', end: 'bottom 60%', onUpdate: t => $('#path').style.setProperty('--p', t.progress) });
  $$('.slab').forEach((e, i, a) => { if (a[i + 1]) gsap.fromTo(e, { filter: 'brightness(1)' }, { scale: .93, filter: 'brightness(.45)', ease: 'none', scrollTrigger: { trigger: a[i + 1], start: 'top 85%', end: 'top 20%', scrub: true } }); });
} else $('#path').style.setProperty('--p', 1);
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8%' });
$$('.stats li, .path li, .more h2, .more li, .tools-copy, .skills > h2, .extras h2, .tile, .kind, .contact > div').forEach(e => { const i = [...e.parentNode.children].indexOf(e); e.classList.add('rise'); e.style.transitionDelay = `${Math.min(i, 5) * 60}ms`; io.observe(e); });

// ---------- keyboard ----------
let K; const deck = $('#keys');
const show = i => { $$('#combos button').forEach((b, n) => b.setAttribute('aria-pressed', n === i)); $('#stack').innerHTML = combos[i][1].join('<i>+</i>'); K?.type(combos[i][0]); };
let auto = !reduced, ci = 0, timer;
const cycle = () => { clearTimeout(timer); if (!auto || document.hidden) return; show(ci); ci = (ci + 1) % combos.length; timer = setTimeout(cycle, 4200); };
$$('#combos button').forEach((b, i) => b.addEventListener('click', () => { auto = false; clearTimeout(timer); show(i); }));
show(0);
new IntersectionObserver(async ([e], o) => {
  if (e.isIntersecting && K === undefined) { K = null; try { await document.fonts.load('600 40px "Saira Variable"'); const { createKeys } = await import('./keys.js'); K = createKeys(deck, { reduced, onPress: thock }); } catch (x) { console.warn('Keyboard unavailable', x); root.classList.add('nokeys'); deck.style.display = 'none'; $('#stack').style.position = 'static'; o.disconnect(); return; } }
  K?.run(e.isIntersecting); e.isIntersecting ? auto ? cycle() : show(Math.max(0, $$('#combos button').findIndex(b => b.getAttribute('aria-pressed') === 'true'))) : clearTimeout(timer);
}, { rootMargin: '150px' }).observe(deck);
addEventListener('keydown', e => { if (!K || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; K.hit({ Backspace: 'Back', CapsLock: 'Caps', Control: 'Ctrl', Escape: 'Esc', ' ': '' }[e.key] ?? e.key); });

// ---------- small interactions ----------
$$('#rows button').forEach(b => b.addEventListener('click', () => { const open = b.getAttribute('aria-expanded') !== 'true'; $$('#rows button').forEach(o => { const y = o === b && open; o.setAttribute('aria-expanded', y); o.nextElementSibling.classList.toggle('open', y); }); setTimeout(() => ScrollTrigger.refresh(), 450); }));
$$('.tile').forEach(t => t.addEventListener('pointermove', e => { const r = t.getBoundingClientRect(); t.style.setProperty('--x', `${e.clientX - r.left}px`); t.style.setProperty('--y', `${e.clientY - r.top}px`); }));
document.addEventListener('click', e => {
  if (e.target.closest('.btn, .combos button, .more button')) thock(.8);
  const a = e.target.closest('a[href^="#"]'), t = a && $(a.getAttribute('href')); if (!t) return;
  e.preventDefault(); scrollTo({ top: t.id === 'top' ? 0 : t.getBoundingClientRect().top + scrollY, behavior: 'auto' }); history.replaceState(null, '', a.getAttribute('href')); t.tabIndex = -1; t.focus({ preventScroll: true });
});
const vids = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => { if (isIntersecting && !reduced && !v.dataset.held) v.play().catch(() => {}); else v.pause(); }), { threshold: .4 });
$$('video').forEach(v => { vids.observe(v); const b = v.nextElementSibling, sync = () => { b.textContent = v.paused ? 'Play' : 'Pause'; }; v.addEventListener('play', sync); v.addEventListener('pause', sync); sync(); b.addEventListener('click', () => { if (v.paused) { delete v.dataset.held; v.play(); } else { v.dataset.held = 1; v.pause(); } }); });
$('#sound').addEventListener('click', e => { sound.on = !sound.on; e.target.textContent = sound.on ? 'Key sounds on' : 'Key sounds off'; e.target.setAttribute('aria-pressed', sound.on); thock(1); });
$('#copy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(b.dataset.mail); b.textContent = 'Copied'; } catch { b.textContent = b.dataset.mail; } $('#status').textContent = b.textContent; setTimeout(() => { b.textContent = 'Copy my email'; }, 4000); });
document.fonts.ready.then(() => { setup(); ScrollTrigger.refresh(); });
window.__cast = { get p() { return P; }, stops, C };
