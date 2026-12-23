/* design-lab · showcase: a gota fora do início.
   Um canvas WebGL só, que viaja de aba em aba (compilar o shader uma vez, não sete).
   cena(palco, opções) cuida de medir, pintar a máscara do texto, simular e desenhar. */
import { gota, inkMask, MAX_BALLS as N } from './lib/gota.js';
import { prefersReducedMotion } from './lib/motion.js';
import { escala, semZoom } from './zoom.js';

let shared = null;
export function gotaCanvas() {
  if (!shared) {
    shared = Object.assign(document.createElement('canvas'), { id: 'gota' });
    shared.setAttribute('aria-hidden', 'true');
    shared.__gota = gota(shared);
    shared.__quality = 1;
  }
  return shared;
}

/** Ajusta a resolução da gota ao ritmo da tela. Chame ANTES de desenhar: mudar o tamanho limpa o canvas.
    Compara a média de 30 quadros com o ritmo da tela (o menor visto, limitado a 120 Hz: acima disso a nitidez vale mais).
    Desce rápido, sobe devagar, e para de subir depois de duas tentativas que não se sustentaram.
    Se nem no mínimo sai de 30 quadros cravados, o limite é da tela (economia de bateria): fica num meio-termo nítido. */
export function governor(canvas, apply) {
  const MIN = .45; let n = 0, sum = 0, best = 1e3, good = 0, frames = 0, rose = -1e9, fails = 0, off = false;
  const set = q => { canvas.__quality = q; n = sum = good = 0; apply(); };
  return (gap, ready = true) => {
    if (gap > 4 && gap < 10.5) canvas.__rapidos = (canvas.__rapidos ?? 0) + 1;   // alguns quadros curtos bastam para saber que a tela passa de 60 Hz
    if (!ready || off || ++frames < 30 || gap > 120) return;          // partida e abas que voltam do fundo não contam
    sum += gap; if (++n < 30) return;
    const avg = sum / 30, q = canvas.__quality; n = sum = 0;
    best = Math.min(best, avg);
    const goal = canvas.__rapidos > 5 ? 8.33 : Math.max(8.33, Math.min(best, 16.7));
    if (avg > goal * 1.22) {
      good = 0;
      if (q <= MIN) { if (Math.abs(avg - 33.3) < 1.5) { off = true; set(.67); } return; }
      if (frames - rose < 240) fails++;
      set(Math.max(MIN, q * .82));
    } else if (q < 1 && fails < 2 && avg < goal * 1.08 && ++good >= 8) { rose = frames; set(Math.min(1, q / .82)); }
  };
}

/** Em repouso a gota só ondula: 60 desenhos por segundo bastam numa tela de 120 a 240 Hz, e sobra GPU para a rolagem. */
export const resting = (gap, sinceDraw, still) => still && gap < 9.5 && sinceDraw < 13;

export const MAT = { vidro: [1, 0, 0, 0], mercurio: [0, 1, 0, 0], bolha: [0, 0, 1, 0], laca: [0, 0, 0, 1] };
const mix = (a, b, t) => a + (b - a) * t;
const rgb = s => (s.match(/[\d.]+/g) ?? [0, 0, 0]).slice(0, 3).map(v => v / 255);
let serial = 0;

/**
 * @param {HTMLElement} stage  bloco com position relative; a cor de fundo e a do texto saem do CSS dele
 * @param {object} o
 *   pose({t,W,H,U,narrow}) → { x, y, R, lift, k, mat, wobble, shadow, drops: [[x,y,r]...] em unidades de R }
 *   gravity: true          → as gotas caem, batem, se juntam e podem ser jogadas
 *   handle: elemento       → acompanha a gota (arraste no toque, foco por teclado)
 */
export function cena(stage, o = {}) {
  const canvas = gotaCanvas(), g = canvas.__gota;
  if (!g) return { ok: false, redraw() {}, repaint() {}, destroy() {}, snapshot: async () => null };
  stage.append(canvas);
  const id = `cena-${++serial}`, calm = prefersReducedMotion();
  const ac = new AbortController(), on = (t, e, f, op = {}) => t.addEventListener(e, f, { ...op, signal: ac.signal });
  const P = new Float64Array(N * 3), V = new Float64Array(N * 3), balls = new Float32Array(N * 3);
  const drag = { on: false, i: 0, dx: 0, dy: 0, ox: 0, oy: 0, vx: 0, vy: 0 }, ptr = { x: 0, y: 0 }, tap = [0, 0, 9, 0], side = { bg: [1, 1, 1], fg: [0, 0, 0], id };
  let W = 1, H = 1, U = 1, narrow = false, dpr = 1, clock = 0, raf = 0, last = 0, alive = true, visible = false, cur = null, seeded = false, drawn = 0, lastScroll = scrollY;

  function colors() { const s = getComputedStyle(stage); side.bg = rgb(s.backgroundColor); side.fg = rgb(s.color); }
  function repaint() {
    if (!alive) return;
    g.page(id, semZoom(() => inkMask(stage.querySelectorAll('[data-ink]'), stage.getBoundingClientRect(), W, H, Math.min(dpr, 1.5))));
    if (calm) still();
  }
  function measure() {
    const r = semZoom(() => stage.getBoundingClientRect());
    W = r.width; H = r.height; narrow = W < 760; U = Math.min(W, H * 1.15); dpr = Math.min((devicePixelRatio || 1) * escala(), 1.75); drawn = 0;
    colors(); g.resize(W, H, dpr * canvas.__quality);
  }
  const pose = () => ({ lift: 1.62, k: .2, mat: MAT.vidro, wobble: .012, shadow: 1, orbit: .33, drops: null, ...o.pose({ t: clock, W, H, U, narrow }) });

  function goal(p, j) {
    if (p.drops) {
      const c = p.drops, m = Math.ceil((N - j % c.length) / c.length), d = c[j % c.length];
      return [p.x + d[0] * p.R, p.y + d[1] * p.R, d[2] * p.R - p.k * p.R * Math.log(m)];
    }
    if (j === 0) return [p.x, p.y, p.R * .86];
    const a = clock * (.22 + j * .05) + j * 1.256, q = p.orbit * p.R;
    return [p.x + Math.cos(a) * q * 1.15, p.y + Math.sin(a * 1.13) * q, p.R * .56];
  }
  function springs(p, dt) {
    if (drag.on) { drag.dx = ptr.x - drag.ox; drag.dy = ptr.y - drag.oy; drag.vx = drag.vy = 0; }
    else {
      drag.vx += (-130 * drag.dx - 11 * drag.vx) * dt; drag.vy += (-130 * drag.dy - 11 * drag.vy) * dt;
      drag.dx += drag.vx * dt; drag.dy += drag.vy * dt;
    }
    for (let j = 0; j < N; j++) {
      const G = goal(p, j), k = 160 - j * 10, c = 2 * Math.sqrt(k) * .74;
      G[0] += drag.dx; G[1] += drag.dy;
      for (let a = 0; a < 3; a++) { const q = j * 3 + a; V[q] += (k * (G[a] - P[q]) - c * V[q]) * dt; P[q] += V[q] * dt; }
    }
  }
  const SIZES = [1.25, .95, .8, 1.05, .7, .9, .6];
  function fall(p, dt) {
    const floor = H - 6;
    for (let j = 0; j < N; j++) {
      const q = j * 3, r = p.R * SIZES[j] + p.k * p.R * .3;
      P[q + 2] = p.R * SIZES[j];
      if (drag.on && drag.i === j) {
        V[q] += (260 * (ptr.x - P[q]) - 26 * V[q]) * dt; V[q + 1] += (260 * (ptr.y - P[q + 1]) - 26 * V[q + 1]) * dt;
      } else { V[q + 1] += 2100 * dt; V[q] *= 1 - .5 * dt; }
      P[q] += V[q] * dt; P[q + 1] += V[q + 1] * dt;
      if (P[q] < r) { P[q] = r; V[q] = Math.abs(V[q]) * .5; } if (P[q] > W - r) { P[q] = W - r; V[q] = -Math.abs(V[q]) * .5; }
      if (P[q + 1] > floor - r) { P[q + 1] = floor - r; V[q + 1] = -Math.abs(V[q + 1]) * .42; V[q] *= 1 - 3 * dt; }
    }
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {   // batem um pouco para dentro: é onde a fusão aparece
      const a = i * 3, b = j * 3, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], d = Math.hypot(dx, dy) || .01, min = (P[a + 2] + P[b + 2]) * .97;
      if (d >= min) continue;
      const nx = dx / d, ny = dy / d, ma = P[a + 2] ** 2, mb = P[b + 2] ** 2, s = ma + mb, push = (min - d) * .5;
      P[a] -= nx * push * mb / s * 2; P[a + 1] -= ny * push * mb / s * 2; P[b] += nx * push * ma / s * 2; P[b + 1] += ny * push * ma / s * 2;
      const rel = (V[b] - V[a]) * nx + (V[b + 1] - V[a + 1]) * ny;
      if (rel < 0) { const im = -1.35 * rel / s; V[a] -= im * mb * nx; V[a + 1] -= im * mb * ny; V[b] += im * ma * nx; V[b + 1] += im * ma * ny; }
    }
  }
  function seed(p) {
    seeded = true;
    for (let j = 0; j < N; j++) {
      const q = j * 3;
      if (o.gravity) { P[q] = W * (.16 + .68 * ((j * .38) % 1)); P[q + 1] = calm ? H - p.R * 1.2 : -p.R * (1 + j * 1.7); P[q + 2] = p.R * SIZES[j]; V[q] = (j % 2 ? -1 : 1) * 90; }
      else { const G = goal(p, j); P[q] = G[0]; P[q + 1] = calm ? G[1] : G[1] - H * .16; P[q + 2] = calm ? G[2] : 2; }
    }
  }
  function draw(p, extra) {
    for (let q = 0; q < balls.length; q++) balls[q] = P[q];
    const speed = o.gravity ? 0 : Math.hypot(V[0], V[1]) / Math.max(p.R, 1);
    const ok = g.render({ balls, R: p.R, k: Math.max(p.R * p.k, .6), lift: p.R * p.lift, mat: p.mat, time: clock, wipe: [0, 0, 0], tap, a: side, b: side,
      wobble: Math.min(p.wobble + speed * .003, .05), shadow: p.shadow, ink: p.ink, ...extra });
    if (o.handle) { const r = p.R * 1.06; o.handle.style.cssText = `width:${r * 2}px;height:${r * 2}px;transform:translate(${P[0] - r}px,${P[1] - r}px)`; }
    return ok;
  }
  function advance(p, dt) {
    // material troca derretendo, não num corte
    if (!cur) cur = p.mat.slice(); const e = calm ? 1 : 1 - Math.exp(-dt * 6);
    cur = cur.map((v, i) => mix(v, p.mat[i], e)); p.mat = cur;
    const n = Math.ceil(dt / .006); for (let i = 0; i < n; i++) (o.gravity ? fall : springs)(p, dt / n);
  }
  const gov = governor(canvas, () => g.resize(W, H, dpr * canvas.__quality));
  const idle = () => { if (drag.on || tap[2] < 1.5) return false; for (let q = 0; q < N * 3; q++) if (Math.abs(V[q]) > 40) return false; return true; };
  function frame(now) {
    raf = 0; if (!alive) return;
    const gap = last ? now - last : 16; last = now;
    gov(gap, g.ready());
    if (g.ready() && !resting(gap, now - drawn, idle())) {
      const dt = Math.min(drawn ? (now - drawn) / 1000 : .016, .04); drawn = now; clock += dt; tap[2] += dt;
      const p = pose(); if (!seeded) seed(p);
      advance(p, dt); draw(p);
    } else if (g.failed) { canvas.hidden = true; return; }
    if (visible) raf = requestAnimationFrame(frame); else last = drawn = 0;
  }
  // modo calmo: assenta a física de uma vez e desenha um quadro
  function still() {
    if (!alive || g.failed) return;
    if (!g.ready()) { setTimeout(still, 60); return; }
    clock = 2.2; const p = pose(); if (!seeded || !drag.on) seed(p);
    if (o.gravity) for (let i = 0; i < 500; i++) fall(p, .006); else for (let j = 0; j < N; j++) { const G = goal(p, j); for (let a = 0; a < 3; a++) { P[j * 3 + a] = G[a] + (a === 0 ? drag.dx : a === 1 ? drag.dy : 0); } }
    draw(p);
  }

  const local = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / escala(), (e.clientY - r.top) / escala()]; };
  const hit = (x, y) => { for (let j = 0; j < N; j++) if (Math.hypot(x - P[j * 3], y - P[j * 3 + 1]) < P[j * 3 + 2] * 1.2) return j; return -1; };
  on(stage, 'pointerdown', e => {
    if (e.target.closest('a, button, input, label') && e.target !== o.handle) return;
    const [x, y] = local(e), j = hit(x, y);
    tap[0] = x; tap[1] = y; tap[2] = 0; tap[3] = j >= 0 ? 1 : 0;
    if (j < 0) {
      if (o.gravity && !calm) for (let i = 0; i < N; i++) {          // toque no vazio: um empurrão que sai do dedo
        const q = i * 3, dx = P[q] - x, dy = P[q + 1] - y, d = Math.hypot(dx, dy) || 1, f = 1500 * Math.exp(-d / (U * .45));
        V[q] += dx / d * f; V[q + 1] += dy / d * f - f * .5;
      }
      return;
    }
    ptr.x = x; ptr.y = y; drag.on = true; drag.i = j; drag.ox = x - drag.dx; drag.oy = y - drag.dy;
    if (e.pointerType === 'mouse') e.preventDefault();
    stage.classList.add('is-dragging');
    try { (o.handle ?? stage).setPointerCapture(e.pointerId); } catch {}
  });
  on(stage, 'pointermove', e => {
    const [x, y] = local(e);
    if (drag.on) { ptr.x = x; ptr.y = y; if (calm) { drag.dx = x - drag.ox; drag.dy = y - drag.oy; still(); } }
    else if (e.pointerType === 'mouse') stage.classList.toggle('can-drag', hit(x, y) >= 0);
  });
  // no toque, para os lados puxa a gota; para cima e para baixo a página rola (touch-action: pan-y no CSS)
  const up = () => { if (!drag.on) return; drag.on = false; stage.classList.remove('is-dragging'); if (calm) { drag.dx = drag.dy = 0; still(); } };
  on(window, 'pointerup', up); on(window, 'pointercancel', up);
  if (o.handle) on(o.handle, 'keydown', e => {
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return;
    e.preventDefault(); drag.vx += k[0] * 900; drag.vy += k[1] * 900;
  });
  if (o.gravity) on(window, 'scroll', () => {                       // rolar a página sacode as gotas
    const d = Math.max(-60, Math.min(60, scrollY - lastScroll)); lastScroll = scrollY;
    for (let j = 0; j < N; j++) V[j * 3 + 1] -= Math.abs(d) * (5 + j * 1.5);
  }, { passive: true });
  on(document.documentElement, 'themechange', () => { colors(); if (calm) still(); });

  on(canvas, 'gota:voltou', () => { measure(); repaint(); });
  on(document.documentElement, 'zoomfim', () => { if (Math.abs(Math.min((devicePixelRatio || 1) * escala(), 1.75) - dpr) > .01) { measure(); repaint(); } });

  canvas.hidden = false; g.clear(); measure(); repaint();
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !calm && !raf) raf = requestAnimationFrame(frame); }, { rootMargin: '60px' });
  io.observe(stage);
  let rt = 0; const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (alive && (Math.abs(stage.clientWidth - W) > 1 || Math.abs(stage.clientHeight - H) > 1)) { measure(); repaint(); } }, 100); });
  ro.observe(stage);
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(repaint);   // com as fontes prontas, a máscara já saiu certa

  return {
    ok: true, repaint, colors() { colors(); if (calm) still(); }, redraw() { if (calm) still(); },
    /** Foto do palco (texto + gota) em alta, para salvar ou mandar. */
    async snapshot(scale = 2) {
      const tinta = (...cor) => semZoom(() => inkMask(stage.querySelectorAll('[data-ink]'), stage.getBoundingClientRect(), W, H, scale, ...cor));
      const p = pose(); p.mat = cur ?? p.mat;
      const css = getComputedStyle(stage), out = tinta(css.backgroundColor, css.color);
      g.page(id, tinta());
      g.resize(W, H, scale); draw(p);
      out.getContext('2d').resetTransform(); out.getContext('2d').drawImage(canvas, 0, 0, out.width, out.height);
      g.resize(W, H, dpr * canvas.__quality); repaint(); if (!calm) draw(p);
      const x = out.getContext('2d'); x.fillStyle = css.color; x.font = `600 ${15 * scale}px ${css.fontFamily}`; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; if ('letterSpacing' in x) x.letterSpacing = '0px';
      x.fillText('design·lab', 22 * scale, out.height - 22 * scale);
      return new Promise(r => out.toBlob(r, 'image/png'));
    },
    destroy() { alive = false; cancelAnimationFrame(raf); clearTimeout(rt); io.disconnect(); ro.disconnect(); ac.abort(); g.clear(); g.drop(id); stage.classList.remove('is-dragging', 'can-drag'); },
  };
}
