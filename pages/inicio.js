/* Início: a história de uma gota.
   O ponto do logo salta para a página, vira vidro, mercúrio, bolha e laca, se divide para contar as regras e volta
   para o logo. Um palco preso (sticky) guarda os atos empilhados; cada ato novo se abre num círculo que nasce na gota.
   Sem WebGL2 ou no modo calmo, os mesmos atos viram uma página comum, na ordem, com tudo legível. */
import { inkMask, MAX_BALLS } from '../lib/gota.js';
import { gotaCanvas, governor, resting } from '../cena.js';
import { burst } from '../coracao.js';
import { escala, paraLayout, semZoom } from '../zoom.js';
import { prefersReducedMotion } from '../lib/motion.js';

const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const WIPE = 0.55;                            // quanto de rolagem (em telas) dura a passagem de um ato ao outro

/** Divide um parágrafo em palavras. Leitores de tela continuam lendo a frase inteira. */
function splitWords(el) {
  if (el.dataset.splitDone) return [...el.querySelectorAll('.w')];
  const text = el.textContent.trim();
  el.innerHTML = `<span class="sr">${text}</span><span aria-hidden="true">${text.split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ')}</span>`;
  el.dataset.splitDone = '1';
  return [...el.querySelectorAll('.w')];
}

// faces do dado, em unidades do raio de referência
const D = 0.86;
const PIPS = [
  [[0, 0]],
  [[-D, -D], [D, D]],
  [[-D, -D], [0, 0], [D, D]],
  [[-D, -D], [D, -D], [-D, D], [D, D]],
  [[-D, -D], [D, -D], [0, 0], [-D, D], [D, D]],
  [[-.78, -1.06], [.78, -1.06], [-.78, 0], [.78, 0], [-.78, 1.06], [.78, 1.06]],
];

const rgb = s => (s.match(/[\d.]+/g) ?? [0, 0, 0]).slice(0, 3).map(v => v / 255);

export function mount() {
  const host = document.querySelector('[data-page="inicio"]');
  const $ = s => host.querySelector(s);
  const story = $('.story'), stage = $('.story-stage'), canvas = gotaCanvas();
  stage.append(canvas);
  const els = [...host.querySelectorAll('.act')];
  const words = splitWords($('[data-split]'));
  const rules = [...host.querySelectorAll('.rules li')];
  const dot = document.querySelector('.wordmark span');
  const calm = prefersReducedMotion();
  const ac = new AbortController(), on = (t, e, f, o = {}) => t.addEventListener(e, f, { ...o, signal: ac.signal });

  const g = canvas.__gota;                    // um contexto só, compartilhado com as outras abas
  const live = !!g && !calm;
  story.classList.toggle('is-live', live);
  canvas.hidden = !g;

  /* ---------- medidas ---------- */
  let W = 1, H = 1, U = 1, narrow = false, dpr = 1, drawn = 0, wordBox = [], seen = [0, 0], home = { x: 0, y: 0, r: 2 };
  const acts = els.map(el => ({ el, id: el.dataset.act, len: +el.dataset.len || 1, start: 0, bg: [1, 1, 1], fg: [0, 0, 0], css: ['', ''] }));
  let total = 0;
  for (const a of acts) { a.start = total; total += a.len; }
  if (live) story.style.setProperty('--telas', total + 1); else story.style.removeProperty('--telas');

  function colors() {
    for (const a of acts) { const s = getComputedStyle(a.el); a.bg = rgb(s.backgroundColor); a.fg = rgb(s.color); a.css = [s.backgroundColor, s.color]; }
  }
  // o ponto do logo fica fora da lupa: com zoom, a gota precisa ir até onde ele aparece
  const casa = () => { const [x, y] = paraLayout(home.x, home.y); return { x, y, r: home.r / escala() }; };
  const measure = () => semZoom(medir);
  function medir() {
    const r = stage.getBoundingClientRect();
    seen = [r.width, r.height]; W = r.width; H = live ? r.height : els[0].getBoundingClientRect().height;
    narrow = W < 760; U = Math.min(W, H * 1.15);
    dpr = Math.min((devicePixelRatio || 1) * escala(), 1.75); drawn = 0;
    colors();
    wordBox = words.map(w => { const b = w.getBoundingClientRect(); return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2, h: b.height }; });
    const d = dot.getBoundingClientRect();
    home = { x: d.left + d.width / 2, y: d.top + d.height / 2, r: d.width / 2 };
    if (!g) return;
    g.resize(W, H, dpr * canvas.__quality);
    const inkScale = Math.min(dpr, 1.5);
    for (const a of acts) {
      const o = a.el.getBoundingClientRect();
      g.page(a.id, inkMask(a.el.querySelectorAll('[data-ink]'), o, W, H, inkScale));
    }
  }

  /* ---------- onde a gota quer estar em cada ato ---------- */
  const pose = (x, y, R, extra) => ({ x, y, R, lift: 1.62, orbit: .33, k: 0.2, mat: [1, 0, 0, 0], wobble: 0.012, shadow: 1, pips: null, reach: 1, ...extra });
  const across = (u, a, b) => mix(a, b, smooth(clamp(u)));
  const POSES = {
    inicio: () => pose(W * (narrow ? .70 : .765), H * .40, U * (narrow ? .27 : .205)),
    leitura: u => {
      const f = clamp(u / 0.92) * (words.length - 1), i = Math.floor(f), a = wordBox[i], b = wordBox[Math.min(i + 1, words.length - 1)], t = smooth(f - i);
      return pose(mix(a.x, b.x, t), mix(a.y, b.y, t), a.h * (narrow ? 1.15 : 1.05), { lift: 1.22, reach: 0, wobble: .005, orbit: .1 });
    },
    vidro: u => pose(across(u, W * .30, W * .72), H * .47, U * .235),
    mercurio: u => pose(across(u, W * .68, W * .34), H * .46, U * .235, { mat: [0, 1, 0, 0], k: .26, wobble: .022 }),
    bolha: u => pose(across(u, W * .36, W * .64), H * across(u, .50, .42), U * .27, { mat: [0, 0, 1, 0], k: .3, wobble: .014, shadow: .4 }),
    regras: u => {
      const n = clamp(Math.floor(u * 6), 0, 5);
      const R = U * (narrow ? .17 : .2);
      return pose(narrow ? W * .5 : W * .735, H * (narrow ? .32 : .5), R, { mat: [0, 0, 0, 1], k: .085, wobble: .008, pips: PIPS[n], lift: 1.5, reach: 0 });
    },
    fim: u => {
      const back = smooth(clamp((u - .42) / .3));
      const p = pose(W * (narrow ? .7 : .74), H * (narrow ? .3 : .42), U * .2);
      const c = casa(); return back > 0 ? { ...p, x: mix(p.x, c.x, back), y: mix(p.y, c.y, back), R: mix(p.R, c.r, Math.min(1, back * 1.08)), reach: 0, shadow: 1 - back, homing: back } : p;
    },
  };

  /* ---------- estado físico: posição, velocidade e raio de cada esfera ---------- */
  const n = MAX_BALLS, balls = new Float32Array(n * 3), P = new Float64Array(n * 3), V = new Float64Array(n * 3);
  let ref = 2, refV = 0, clock = 0, scroll = 0, landed = false, shownRule = -1, litCount = -1, barAct = -1, topAct = -1;
  const pointer = { x: -1e4, y: -1e4, inside: false }, drag = { on: false, dx: 0, dy: 0, x: 0, y: 0, vx: 0, vy: 0 };
  const tap = [0, 0, 9, 0];
  const readScroll = () => clamp(-paraLayout(0, story.getBoundingClientRect().top)[1] / H, 0, total - 1e-4);

  function at(s) {
    let i = acts.length - 1; while (i > 0 && s < acts[i].start) i--;
    const a = acts[i], last = i === acts.length - 1, hold = last ? a.len : a.len - WIPE;
    const u = clamp((s - a.start) / hold), w = last ? 0 : clamp((s - a.start - hold) / WIPE);
    const p = POSES[a.id](u);
    if (w <= 0) return { i, u, w, p };
    const q = POSES[acts[i + 1].id](0), t = smooth(w), out = { ...q };
    for (const k of ['x', 'y', 'R', 'lift', 'k', 'wobble', 'shadow', 'reach', 'orbit']) out[k] = mix(p[k], q[k], t);
    out.mat = p.mat.map((v, j) => mix(v, q.mat[j], smooth(clamp(w * 1.5 - .15))));
    out.pips = null;
    return { i, u, w, p: out };
  }

  function goal(p, j, t) {
    if (p.pips) {
      const c = p.pips, m = Math.ceil((n - j % c.length) / c.length), [px, py] = c[j % c.length];
      const r = c.length === 1 ? .62 : .36;
      return [p.x + px * p.R, p.y + py * p.R, p.R * r - p.k * p.R * Math.log(m)];
    }
    if (p.homing > .55) return [p.x, p.y, Math.max(p.R - .2 * p.R * Math.log(n), 1)];
    if (j === 0) return [p.x, p.y, p.R * .86];
    if (j === n - 1) {                         // a gota estica na direção do cursor quando ele chega perto
      const dx = pointer.x - p.x, dy = pointer.y - p.y, d = Math.hypot(dx, dy), near = p.reach * smooth(clamp((p.R * 2.1 - d) / (p.R * .9)));
      return [p.x + dx * near, p.y + dy * near, p.R * mix(.3, .27, near)];
    }
    const a = t * (.22 + j * .05) + j * 1.256, o = p.orbit * p.R;   // satélites internos: é o que tira a cara de bola perfeita
    return [p.x + Math.cos(a) * o * 1.15, p.y + Math.sin(a * 1.13) * o, p.R * .56];
  }

  function physics(p, dt, t) {
    if (drag.on) { drag.dx = pointer.x - drag.x; drag.dy = pointer.y - drag.y; drag.vx = drag.vy = 0; }
    else {
      const k = 130, c = 11;                   // solta: volta com balanço
      drag.vx += (-k * drag.dx - c * drag.vx) * dt; drag.vy += (-k * drag.dy - c * drag.vy) * dt;
      drag.dx += drag.vx * dt; drag.dy += drag.vy * dt;
    }
    refV += (150 * (p.R - ref) - 21 * refV) * dt; ref += refV * dt;
    for (let j = 0; j < n; j++) {
      const G = goal(p, j, t), stiff = p.homing > .55 ? 420 : 260 - j * 16, damp = 2 * Math.sqrt(stiff) * (p.pips ? .72 : .78);
      G[0] += drag.dx; G[1] += drag.dy;
      for (let a = 0; a < 3; a++) {
        const q = j * 3 + a;
        V[q] += (stiff * (G[a] - P[q]) - damp * V[q]) * dt; P[q] += V[q] * dt;
      }
    }
  }

  /* ---------- DOM: círculo de revelação, palavras, regras, cor da barra ---------- */
  const wipe = [0, 0, 0];
  function paintDom(st) {
    const { i, u, w } = st;
    const cx = P[0], cy = P[1];
    const far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 4;
    wipe[0] = cx; wipe[1] = cy; wipe[2] = w > 0 ? Math.pow(w, 1.7) * far : 0;
    if (topAct !== i) {
      acts.forEach((a, j) => { a.el.toggleAttribute('data-on', j === i || j === i + 1); a.el.style.clipPath = j === i + 1 ? 'circle(0px)' : ''; });
      topAct = i;
    }
    if (acts[i + 1]) acts[i + 1].el.style.clipPath = `circle(${wipe[2].toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;

    const lit = acts[i].id === 'leitura' ? (w > 0 ? words.length : Math.floor(clamp(u / .92) * (words.length - 1)) + 1) : i < 1 ? 0 : words.length;
    if (lit !== litCount) { words.forEach((el, j) => el.classList.toggle('on', j < lit)); litCount = lit; }
    const rule = acts[i].id === 'regras' ? clamp(Math.floor(u * 6), 0, 5) : i < 5 ? 0 : 5;
    if (rule !== shownRule) { rules.forEach((li, j) => { li.toggleAttribute('data-on', j === rule); li.toggleAttribute('data-past', j < rule); }); shownRule = rule; }

    const [bx, by] = paraLayout(W / 2, 34), bar = wipe[2] > Math.hypot(cx - bx, cy - by) ? i + 1 : i;
    if (bar !== barAct) { barAct = bar; root.style.setProperty('--bar-bg', acts[bar].css[0]); root.style.setProperty('--bar-fg', acts[bar].css[1]); }
  }

  function land(yes) {
    if (yes === landed) return;
    landed = yes;
    if (yes) dot.animate([{ scale: 1.9 }, { scale: .85, offset: .45 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }

  function draw(st, t) {
    for (let q = 0; q < balls.length; q++) balls[q] = P[q];
    const p = st.p, next = acts[st.i + 1] ?? acts[st.i], speed = Math.hypot(V[0], V[1]) / Math.max(ref, 1);
    return g.render({
      balls, R: ref, k: Math.max(ref * p.k, .6), lift: ref * p.lift, mat: p.mat, time: t, wipe, tap,
      a: acts[st.i], b: next, wobble: Math.min(p.wobble + speed * .003, .04), shadow: p.shadow,
    });
  }

  /* ---------- laço ---------- */
  let raf = 0, last = 0, blank = false, visible = true, alive = true, born = 0;
  function frame(now) {
    raf = 0; if (!alive) return;
    const gap = last ? now - last : 16; last = now;
    govern(gap, g.ready());                                  // antes do desenho: mudar a resolução limpa o canvas
    const target = readScroll();
    if (resting(gap, now - drawn, idle(target))) { raf = visible ? requestAnimationFrame(frame) : (last = drawn = 0); return; }
    const dt = Math.min(drawn ? (now - drawn) / 1000 : .016, .05); drawn = now;
    scroll = Math.abs(target - scroll) > 1.5 ? target : scroll + (target - scroll) * (1 - Math.exp(-dt * 30));
    const st = at(scroll);
    if (g.ready()) {
      clock += dt; tap[2] += dt;
      if (!born) born = now;
      const ready = now - born > 380 || scroll > .05;       // respira antes de saltar do logo
      const p = ready ? st.p : { ...st.p, x: casa().x, y: casa().y, R: casa().r, homing: 1, shadow: 0 };
      if (!ready) st.p = p;
      const steps = Math.ceil(dt / .008);
      for (let k = 0; k < steps; k++) physics(p, dt / steps, clock);
      paintDom(st);
      const c = casa(), arrived = p.homing >= 1 && Math.hypot(P[0] - c.x, P[1] - c.y) < 2.5 && ref < c.r + 1.5;
      land(arrived);
      if (!arrived) { draw(st, clock); blank = false; } else if (!blank) { g.clear(); blank = true; }
    } else if (g.failed) { fallback(); return; }
    if (visible) raf = requestAnimationFrame(frame); else last = drawn = 0;
  }
  const idle = target => born && Math.abs(target - scroll) < 1e-4 && !drag.on && tap[2] > 1.5 && Math.hypot(V[0], V[1]) < 20 && Math.abs(refV) < 20;

  // se os quadros atrasam, a gota perde resolução antes de perder fluidez
  const govern = governor(canvas, () => g.resize(W, H, dpr * canvas.__quality));
  function fallback() { story.classList.remove('is-live'); story.style.removeProperty('--telas'); canvas.hidden = true; land(true); root.classList.remove('home-live'); }

  /* ---------- modo calmo: um retrato, sem laço ---------- */
  function portrait() {
    if (!g) return;
    const p = POSES.inicio(0);
    const place = q => { ref = q.R; for (let j = 0; j < n; j++) { const G = goal(q, j, 2.2); for (let a = 0; a < 3; a++) P[j * 3 + a] = G[a]; } };
    wipe[2] = 0;
    const go = () => {
      if (!alive || g.failed) return;
      if (!g.ready()) { setTimeout(go, 60); return; }
      // cada cartaz ganha uma foto da sua gota, tirada com o mesmo contexto WebGL
      for (const id of ['vidro', 'mercurio', 'bolha']) {
        const i = acts.findIndex(a => a.id === id), q = POSES[id](.3);
        place(q); draw({ i, p: q }, 2.2);
        const shot = acts[i].el.querySelector('.shot') ?? acts[i].el.appendChild(Object.assign(document.createElement('canvas'), { className: 'shot' }));
        shot.setAttribute('aria-hidden', 'true'); shot.width = canvas.width; shot.height = canvas.height;
        shot.getContext('2d').drawImage(canvas, 0, 0);
      }
      place(p); draw({ i: 0, p }, 2.2);
    };
    go();
  }

  /* ---------- partida ---------- */
  measure();
  for (let j = 0; j < n; j++) { P[j * 3] = home.x; P[j * 3 + 1] = home.y; P[j * 3 + 2] = home.r * .7; }
  ref = home.r;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && live && !raf) raf = requestAnimationFrame(frame); });
  let ro;
  if (live) {
    root.classList.add('home-live');
    scroll = readScroll();
    paintDom(at(scroll));
    io.observe(story);
    raf = requestAnimationFrame(frame);
  } else { rules.forEach(li => li.removeAttribute('data-on')); words.forEach(w => w.classList.add('on')); acts.forEach(a => { a.el.style.clipPath = ''; }); portrait(); }

  let rt = 0;
  const redo = () => { clearTimeout(rt); rt = setTimeout(() => { if (!alive) return; measure(); topAct = barAct = -1; if (!live) portrait(); }, 120); };
  // o primeiro aviso do observador só repete a medida que acabou de ser feita
  ro = new ResizeObserver(() => { const r = stage.getBoundingClientRect(); if (Math.abs(r.width - seen[0]) > .5 || Math.abs(r.height - seen[1]) > .5) redo(); }); ro.observe(stage);
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => alive && redo());
  on(canvas, 'gota:voltou', redo);
  on(root, 'zoomfim', () => { if (Math.abs(Math.min((devicePixelRatio || 1) * escala(), 1.75) - dpr) > .01) redo(); });
  on($('#dedica'), 'click', e => burst(e.currentTarget.querySelector('.heart'), 12));
  on(root, 'themechange', () => { colors(); barAct = -1; if (!live) portrait(); });

  if (live) {
    const local = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / escala(), (e.clientY - r.top) / escala()]; };
    const over = (x, y) => Math.hypot(x - P[0], y - P[1]) < ref * 1.12;
    const control = e => e.target.closest?.('a, button, input, .topbar');
    on(window, 'pointermove', e => {
      if (e.pointerType === 'touch' && !drag.on) return;
      [pointer.x, pointer.y] = local(e);
      stage.style.cursor = drag.on ? 'grabbing' : !landed && over(pointer.x, pointer.y) && !control(e) ? 'grab' : '';
    }, { passive: true });
    on(window, 'pointerdown', e => {
      if (!visible || control(e)) return;
      const [x, y] = local(e);
      if (!over(x, y)) return;
      tap[0] = x; tap[1] = y; tap[2] = 0; tap[3] = 1;
      if (e.button !== 0) return;
      if (e.pointerType !== 'touch') e.preventDefault();      // no toque: para os lados puxa a gota, para cima e para baixo rola
      pointer.x = x; pointer.y = y; drag.on = true; drag.x = x - drag.dx; drag.y = y - drag.dy;
      stage.style.cursor = 'grabbing';
    });
    on(stage, 'mousedown', e => { if (drag.on) e.preventDefault(); });   // arrastar a gota não seleciona texto
    const up = () => { if (drag.on) { drag.on = false; stage.style.cursor = ''; if (matchMedia('(pointer: coarse)').matches) pointer.x = pointer.y = -1e4; } };
    on(window, 'pointerup', up); on(window, 'pointercancel', up); on(window, 'blur', up);
    on(root, 'pointerleave', () => { pointer.x = pointer.y = -1e4; });
    // teclado: focar um link leva a rolagem até o ato dele
    on(stage, 'focusin', e => {
      const a = acts.find(v => v.el.contains(e.target));
      if (a && e.target.matches(':focus-visible') && topAct !== acts.indexOf(a)) scrollTo({ top: story.offsetTop + (a.start + .02) * H, behavior: 'instant' });
    });
  }

  return {
    destroy() {
      alive = false; cancelAnimationFrame(raf); clearTimeout(rt); io.disconnect(); ro.disconnect(); ac.abort();
      g?.clear(); land(true); dot.getAnimations().forEach(a => a.cancel());
      root.classList.remove('home-live'); root.style.removeProperty('--bar-bg'); root.style.removeProperty('--bar-fg');
    },
  };
}
