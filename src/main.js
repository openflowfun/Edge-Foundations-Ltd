import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/inter-tight/index.css';
import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { services, tc, work, media, mediaUrl } from './content.js';

gsap.registerPlugin(ScrollTrigger);

// Always open at the landing page, on refresh and for new visitors (ignore saved scroll and #hash)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
window.scrollTo(0, 0);
addEventListener('pageshow', e => { if (e.persisted) window.scrollTo(0, 0); });
addEventListener('beforeunload', () => window.scrollTo(0, 0));

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = matchMedia('(hover: none)').matches;

/* ---------- media helpers ---------- */
const small = matchMedia('(max-width: 900px)').matches;
const videos = [];
const tryPlay = v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
// Low Power Mode and some browsers block autoplay until the first touch: retry then
['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach(ev => addEventListener(ev, () => videos.forEach(v => v._in && v.paused && tryPlay(v)), { passive: true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden) videos.forEach(v => v._in && tryPlay(v)); });

function fillMedia(el, item) {
  if (!item) { el.classList.add('is-empty'); return; }
  if (item.type === 'video') {
    // poster sits behind as a plain image, so iOS never shows its play glyph
    if (item.poster) { const p = new Image(); p.className = 'vposter'; p.alt = ''; p.decoding = 'async'; p.src = item.poster; el.appendChild(p); }
    const v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('autoplay', '');
    v.disablePictureInPicture = true; v.setAttribute('disableremoteplayback', '');
    v.preload = 'auto';
    v.src = small && item.srcSmall ? item.srcSmall : item.src;
    v.addEventListener('playing', () => el.classList.add('is-playing'));
    v.onerror = () => { v.remove(); if (!item.poster) { el.classList.add('is-empty'); el.dataset.label = item.label || ''; } };
    el.appendChild(v);
    videos.push(v);
    new IntersectionObserver(([e]) => { v._in = e.isIntersecting; e.isIntersecting ? tryPlay(v) : v.pause(); }, { rootMargin: '200px 0px' }).observe(el);
  } else {
    const img = new Image();
    img.decoding = 'async'; img.loading = 'lazy'; img.alt = item.alt || '';
    img.onerror = () => { img.remove(); el.classList.add('is-empty'); el.dataset.label = item.label || ''; };
    img.src = item.src;
    el.appendChild(img);
  }
}

/* ---------- render content ---------- */
$('.services-track').innerHTML = services.map((s, i) => `
  <article class="svc" data-tilt>
    <div class="media" data-img="${esc(s.img)}" data-label="${esc(s.title)}"></div>
    <div class="svc-body">
      <span class="svc-tag">${esc(s.tag)}</span>
      <h3>${esc(s.title)}</h3>
      <p>${esc(s.body)}</p>
    </div>
  </article>`).join('');

$('.work-grid').innerHTML = work.map(w => `
  <figure class="tile ${esc(w.cls)}" style="margin:0">
    <div class="media" ${w.video ? `data-video="${esc(w.video)}" data-poster="${esc(w.poster || '')}"` : `data-img="${esc(w.img)}"`} data-label="${esc(w.cap)}"></div>
    <figcaption>${esc(w.cap)}</figcaption>
  </figure>`).join('');

$$('[data-img]').forEach(el => fillMedia(el, { type: 'img', src: mediaUrl(el.dataset.img), alt: el.dataset.label, label: el.dataset.label }));
$$('[data-video]').forEach(el => fillMedia(el, { type: 'video', src: mediaUrl(el.dataset.video), srcSmall: mediaUrl(el.dataset.video.replace('.mp4', '-m.mp4')), poster: el.dataset.poster ? mediaUrl(el.dataset.poster) : '', label: el.dataset.label }));
$$('[data-media]').forEach(el => fillMedia(el, media[el.dataset.media]));
$('.yr').textContent = new Date().getFullYear();

/* ---------- split text helpers ---------- */
function splitWords(el) {
  const lines = el.innerHTML.split(/<br\s*\/?>/i).map(h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.trim(); });
  el.innerHTML = lines.map(l => l.split(/\s+/).map(w => `<span class="w"><i>${esc(w)}</i></span>`).join(' ')).join('<br>');
  return $$('.w > i', el);
}
$$('.split').forEach(splitWords);
const statement = $('[data-words]');
statement.innerHTML = statement.textContent.trim().split(/\s+/).map(w => `<span class="sw">${esc(w)}</span>`).join(' ');
$$('.hero-title .line').forEach(l => { l.innerHTML = `<span>${l.innerHTML}</span>`; });

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduce) {
  lenis = new Lenis({ lerp: .1, smoothWheel: true, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
function closeMenu() {
  document.body.classList.remove('menu-open');
  $('.menu-btn').setAttribute('aria-expanded', 'false');
  $('.menu').setAttribute('aria-hidden', 'true');
  lenis?.start();
}
const scrollTo = target => lenis ? lenis.scrollTo(target, { offset: -70, duration: 1.4 }) : $(target)?.scrollIntoView({ behavior: 'smooth' });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  if (id.length < 2 || !$(id)) return;
  e.preventDefault();
  closeMenu();
  // wait a frame after closing so the page can scroll again
  requestAnimationFrame(() => scrollTo(id === '#top' ? 0 : id));
}));

/* ---------- nav ---------- */
const nav = $('.nav');
let lastY = 0;
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: self => {
    const y = self.scroll();
    nav.classList.toggle('is-solid', y > 60);
    nav.classList.toggle('is-hidden', y > lastY && y > 400 && !document.body.classList.contains('menu-open'));
    lastY = y;
  }
});
$('.menu-btn').addEventListener('click', () => {
  const open = document.body.classList.toggle('menu-open');
  $('.menu-btn').setAttribute('aria-expanded', String(open));
  $('.menu').setAttribute('aria-hidden', String(!open));
  open ? lenis?.stop() : lenis?.start();
});

/* ---------- cursor + magnetic ---------- */
if (!isTouch && !reduce) {
  const cur = $('.cursor');
  const xTo = gsap.quickTo(cur, 'x', { duration: .45, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: .45, ease: 'power3' });
  addEventListener('pointermove', e => { xTo(e.clientX); yTo(e.clientY); });
  $$('a, button, [data-tilt], .drop').forEach(el => {
    el.addEventListener('pointerenter', () => cur.classList.add('is-hover'));
    el.addEventListener('pointerleave', () => cur.classList.remove('is-hover'));
  });
  $$('[data-magnetic]').forEach(el => {
    const inner = el.querySelector('span');
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
      gsap.to(el, { x: dx * .25, y: dy * .35, duration: .6, ease: 'power3' });
      gsap.to(inner, { x: dx * .12, y: dy * .15, duration: .6, ease: 'power3' });
    });
    el.addEventListener('pointerleave', () => gsap.to([el, inner], { x: 0, y: 0, duration: .9, ease: 'elastic.out(1,.4)' }));
  });
  $$('[data-tilt]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      gsap.to(el, { rotateY: px * 8, rotateX: -py * 8, transformPerspective: 900, duration: .6, ease: 'power3' });
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: 1, ease: 'power3' }));
  });
}

/* ---------- hero 3D ---------- */
let hero = null;
const canvas = $('.hero-gl');
const webglOk = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();

async function bootHero() {
  if (!webglOk) return;
  const { createHero } = await import('./hero3d.js');
  hero = createHero(canvas);
  if (reduce) { hero.setIntro(1); hero.setProgress(1); return; }
  const phases = $$('.hero-phase .ph');
  const inner = $('.build-inner');
  let started = false;
  const setOut = () => { if (started) return; started = true; const o = { v: 0 }; gsap.to(o, { v: 1, duration: 2.2, ease: 'power2.inOut', onUpdate: () => hero.setIntro(o.v) }); };
  ScrollTrigger.create({ trigger: '.build', start: 'top 70%', once: true, onEnter: setOut });
  ScrollTrigger.create({
    trigger: '.build', start: 'top top', end: '+=240%', pin: true, scrub: true,
    onUpdate: self => {
      const p = self.progress;
      if (p > 0) setOut();
      hero.setProgress(p);
      const ix = p < .26 ? 0 : p < .5 ? 1 : p < .8 ? 2 : 3;
      phases.forEach((el, i) => el.classList.toggle('is-on', i === ix));
      const f = gsap.utils.clamp(0, 1, (p - .04) / .2);
      inner.style.opacity = 1 - f;
      inner.style.transform = `translateY(${-60 * f}px)`;
    }
  });
  new IntersectionObserver(([e]) => hero.setRunning(e.isIntersecting)).observe(canvas);
}

/* ---------- loader + intro ---------- */
function intro() {
  const tl = gsap.timeline();
  tl.to('.loader', { yPercent: -100, duration: .9, ease: 'expo.inOut' })
    .set('.loader', { display: 'none' })
    .from('.hero-title .line > span', { yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: .09 }, '-=.45')
    .from('.reveal-up', { y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08 }, '-=1')
    .from('.nav > *', { y: -30, opacity: 0, duration: 1, ease: 'expo.out', stagger: .06 }, '-=1.1')
    .from('.scroll-cue', { opacity: 0, duration: 1 }, '-=.6')
    .fromTo('.landing-img img', { scale: 1.16, filter: 'brightness(.35) saturate(.7)' }, { scale: 1, filter: 'brightness(1) saturate(1)', duration: 2.6, ease: 'expo.out', clearProps: 'filter' }, 0.2)
    .from('.landing-sun', { opacity: 0, duration: 2.4, ease: 'power2.out' }, .8);
  document.body.classList.remove('is-loading');
}

const landingImgEl = $('.landing-img img');
const landingImg = landingImgEl.decode ? landingImgEl.decode().catch(() => {}) : Promise.resolve();

function landing() {
  if (reduce) return;
  const frame = $('.landing-frame'), img = $('.landing-img'), inner = $('.landing-inner'), facts = $('.landing-facts'), cue = $('.landing .scroll-cue');
  const st = { trigger: '.landing', start: 'top top', end: 'bottom top', scrub: true };
  gsap.timeline({ scrollTrigger: st })
    .fromTo(frame, { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, { clipPath: 'inset(7% 5% 10% 5% round 36px)', ease: 'none' }, 0)
    .to(img, { yPercent: 14, scale: 1.12, ease: 'none' }, 0)
    .to(inner, { yPercent: -28, opacity: 0, ease: 'power1.in' }, 0)
    .to([facts, cue], { opacity: 0, y: -30, ease: 'none', duration: .4 }, 0);
  // gentle pointer parallax on desktop
  if (matchMedia('(pointer:fine)').matches) {
    const qx = gsap.quickTo(img, 'x', { duration: 1.4, ease: 'power3.out' }), qy = gsap.quickTo(img, 'y', { duration: 1.4, ease: 'power3.out' });
    const sx = gsap.quickTo('.landing-sun', 'x', { duration: 1.8, ease: 'power3.out' }), sy = gsap.quickTo('.landing-sun', 'y', { duration: 1.8, ease: 'power3.out' });
    addEventListener('pointermove', e => {
      if (scrollY > innerHeight) return;
      const dx = e.clientX / innerWidth - .5, dy = e.clientY / innerHeight - .5;
      qx(dx * -22); qy(dy * -14); sx(dx * 40); sy(dy * 26);
    }, { passive: true });
  }
}

function loader() {
  document.body.classList.add('is-loading');
  const bar = $('.loader-bar i'), mark = $('.loader-mark');
  const ready = Promise.race([
    Promise.all([document.fonts?.ready, landingImg]).catch(() => {}),
    new Promise(r => setTimeout(r, 1400))
  ]);
  const t0 = performance.now(), MIN = 750;
  let done = false;
  ready.then(() => { done = true; });
  const tick = now => {
    const t = Math.min(1, (now - t0) / MIN);
    const v = done ? Math.min(100, 100 * t) : Math.min(92, 100 * t);
    bar.style.width = v + '%';
    mark.style.setProperty('--fill', v + '%');
    if (v < 100) requestAnimationFrame(tick); else setTimeout(intro, 120);
  };
  requestAnimationFrame(tick);
}

/* ---------- scroll animations ---------- */
function sections() {
  if (reduce) return;
  // headings
  $$('.split').forEach(el => {
    gsap.from($$('.w > i', el), { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: .05, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  $$('.kicker, .lede, .statement-meta > div, .quote-form, .tc-tabs, .tc-panel, .link-arrow, .direct, .quote-points li').forEach(el => {
    gsap.from(el, { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });

  // marquee: scroll-velocity driven
  const track = $('.marquee-track');
  track.innerHTML += track.innerHTML;
  let mx = 0, vel = 0;
  gsap.ticker.add(() => {
    mx -= .6 + Math.abs(vel) * .02;
    const w = track.scrollWidth / 2;
    if (-mx > w) mx += w;
    track.style.transform = `translate3d(${mx}px,0,0) skewX(${gsap.utils.clamp(-8, 8, -vel * .01)}deg)`;
    vel *= .9;
  });
  ScrollTrigger.create({ onUpdate: s => { vel = s.getVelocity(); } });

  // statement word scrub
  gsap.to('.statement-text .sw', { opacity: 1, ease: 'none', stagger: .1, scrollTrigger: { trigger: '.statement-text', start: 'top 80%', end: 'bottom 45%', scrub: true } });

  // film expand
  const film = $('.film');
  ScrollTrigger.create({
    trigger: film, start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: s => {
      const p = gsap.utils.clamp(0, 1, s.progress / .7);
      const e = 1 - Math.pow(1 - p, 3);
      film.style.setProperty('--ci', `${22 * (1 - e)}%`);
      film.style.setProperty('--cx', `${30 * (1 - e)}%`);
      film.style.setProperty('--cr', `${28 * (1 - e)}px`);
      film.style.setProperty('--fo', gsap.utils.clamp(0, 1, (s.progress - .45) / .3));
    }
  });
  gsap.fromTo('.film .media video, .film .media img', { scale: 1.08 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: film, start: 'top top', end: 'bottom bottom', scrub: true } });

  // services horizontal pin (desktop)
  {
    const tr = $('.services-track');
    const dist = () => tr.scrollWidth - innerWidth;
    const tween = gsap.to(tr, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.services', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 }
    });
    gsap.to('.services-progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.services', start: 'top top', end: () => '+=' + dist(), scrub: true } });
    $$('.svc .media img').forEach(img => gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: img.closest('.svc'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } }));
  }
  gsap.from('.svc', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.services-rail', start: 'top 85%' } });

  // process line + steps
  const steps = $$('.step');
  ScrollTrigger.create({
    trigger: '.steps', start: 'top 60%', end: 'bottom 60%', scrub: true,
    onUpdate: s => { $('.steps').style.setProperty('--sp', s.progress); }
  });
  steps.forEach(st => ScrollTrigger.create({ trigger: st, start: 'top 62%', onToggle: s => st.classList.toggle('is-on', s.isActive || s.progress === 1), end: 'max' }));

  // work tiles: clip reveal + parallax
  $$('.tile').forEach((t, i) => {
    gsap.fromTo(t, { clipPath: 'inset(18% 10% 18% 10% round 18px)', opacity: .3 }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', opacity: 1, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: t, start: 'top 88%' } });
    const m = t.querySelectorAll('img, video');
    if (m.length) gsap.fromTo(m, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: t, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // areas light up in sequence
  const areas = $$('.areas-list span');
  ScrollTrigger.create({ trigger: '.areas', start: 'top 75%', end: 'bottom 40%', scrub: true, onUpdate: s => { const n = Math.round(s.progress * areas.length); areas.forEach((a, i) => a.classList.toggle('is-lit', i < n)); } });

  // footer wordmark fill
  gsap.to('.foot-word', { '--fw': '100%', ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top 80%', end: 'bottom bottom', scrub: true } });
  gsap.from('.foot-word', { yPercent: 20, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* ---------- land category tabs ---------- */
function groundTabs() {
  const tabs = $$('.tc-tabs button');
  const pill = document.createElement('span'); pill.className = 'pill'; $('.tc-tabs').prepend(pill);
  const svg = $('.strata');
  const ribs = $('.slab-ribs', svg), water = $('.water', svg), piles = $('.piles', svg);
  const show = i => {
    tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
    const b = tabs[i]; pill.style.left = b.offsetLeft + 'px'; pill.style.width = b.offsetWidth + 'px';
    const d = tc[i];
    const panel = $('.tc-panel');
    gsap.fromTo(panel, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .6, ease: 'expo.out' });
    $('.tc-title').textContent = d.title; $('.tc-body').textContent = d.body; $('.tc-fit').textContent = d.fit;
    // diagram: deeper ribs, rising water, piles for TC3
    const ribDepth = [10, 18, 14][i];
    ribs.innerHTML = Array.from({ length: 8 }, (_, k) => `<rect x="${136 + k * 45}" y="256" width="10" height="${ribDepth}" fill="#a9a399"/>`).join('');
    const wy = [470, 420, 372][i];
    water.innerHTML = `<path d="M0 ${wy} Q 75 ${wy - 8} 150 ${wy} T 300 ${wy} T 450 ${wy} T 600 ${wy}"/><text x="584" y="${wy - 10}" text-anchor="end" class="lbl" style="fill:#8fb5c9">Groundwater</text>`;
    piles.innerHTML = i === 2 ? Array.from({ length: 5 }, (_, k) => `<rect x="${150 + k * 75}" y="256" width="8" height="250" opacity=".85"/>`).join('') : '';
    if (!reduce) {
      gsap.fromTo($$('rect', piles), { scaleY: 0, transformOrigin: 'top' }, { scaleY: 1, duration: 1, ease: 'expo.out', stagger: .06 });
      gsap.fromTo($$('rect', ribs), { scaleY: 0, transformOrigin: 'top' }, { scaleY: 1, duration: .8, ease: 'expo.out', stagger: .03 });
      gsap.fromTo($('path', water), { opacity: 0, y: 20 }, { opacity: .7, y: 0, duration: 1, ease: 'expo.out' });
    }
    $('.strata .l1').style.opacity = [1, .85, .7][i];
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => show(i)));
  $('.tc-tabs').addEventListener('keydown', e => {
    const cur = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    if (e.key === 'ArrowRight') { const n = (cur + 1) % 3; tabs[n].focus(); show(n); }
    if (e.key === 'ArrowLeft') { const n = (cur + 2) % 3; tabs[n].focus(); show(n); }
  });
  show(0);
  addEventListener('resize', () => show(tabs.findIndex(t => t.getAttribute('aria-selected') === 'true')));
}

/* ---------- quote form ---------- */
function form() {
  const f = $('.quote-form'), note = $('.form-note'), files = $('#q-files'), list = $('.drop-list'), drop = $('.drop');
  const showFiles = () => { list.textContent = [...files.files].map(x => x.name).join(', '); };
  files.addEventListener('change', showFiles);
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, () => drop.classList.add('is-over')));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, () => drop.classList.remove('is-over')));
  $$('.field input', f).forEach(i => i.addEventListener('input', () => i.closest('.field').classList.remove('is-bad')));
  f.addEventListener('submit', async e => {
    e.preventDefault();
    note.classList.remove('is-err');
    const req = $$('input[required]', f).filter(i => !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)));
    req.forEach(i => i.closest('.field').classList.add('is-bad'));
    if (req.length) { note.textContent = 'Add your name, phone and a valid email so we can reply.'; note.classList.add('is-err'); req[0].focus(); return; }
    const big = [...files.files].find(x => x.size > 10 * 1024 * 1024);
    if (big) { note.textContent = `${big.name} is over 10 MB. Email it to josh@edgefoundations.co.nz instead.`; note.classList.add('is-err'); return; }
    const btn = $('button[type=submit] span', f), label = btn.textContent;
    btn.textContent = 'Sending…';
    try {
      const r = await fetch('./api/enquiry', { method: 'POST', body: new FormData(f) });
      if (!r.ok) throw new Error(String(r.status));
      f.reset(); list.textContent = '';
      note.textContent = 'Thanks, your plans are in. Josh will be in touch shortly.';
    } catch {
      note.textContent = 'This preview can’t send yet. Call 021 248 1593 or email josh@edgefoundations.co.nz.';
      note.classList.add('is-err');
    } finally { btn.textContent = label; }
  });
}

/* ---------- boot ---------- */
let heroReady;
heroReady = bootHero();
landing();
if (reduce) $('.loader').style.display = 'none'; else loader();
heroReady.finally(() => {
  sections();
  groundTabs();
  form();
  addEventListener('load', () => ScrollTrigger.refresh());
});
