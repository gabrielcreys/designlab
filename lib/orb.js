/**
 * design-lab · thinking orb
 * Esfera de pontos (distribuição de Fibonacci) que gira e "respira" enquanto algo carrega,
 * e se desfaz numa nuvem quando termina (como o Thinking orbs do vídeo do Libraries.dev, 6–9 s).
 *
 *   import { orb } from '../lib/orb.js';
 *   const o = orb(canvas);  o.setState('thinking' | 'idle' | 'done' | 'scatter');
 *
 * Mecânica da nuvem (receita (e) de pesquisa/B-github.md):
 *  - cada ponto sorteia UMA posição de nuvem (direção própria × raio 1.4–2.6 + ruído);
 *  - m: 0 → 1 com mola; cada ponto tem atraso próprio (não se espalham juntos);
 *  - desfoque sem filtro: raio maior e alfa menor = bokeh.
 * Laço limitado a 60 fps; pausa fora da tela. Modo calmo: esfera parada que só respira (opacidade).
 */
import { prefersReducedMotion, whenVisible, frameLoop } from './motion.js';

export function orb(canvas, { points, color } = {}) {
  const ctx = canvas.getContext('2d');
  const golden = Math.PI * (3 - Math.sqrt(5));
  const n = points ?? (canvas.clientWidth >= 120 ? 180 : 70);   // 180 pontos num orb de 38 px vira bola felpuda
  const pts = Array.from({ length: n }, (_, i) => {
    const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
    const x = Math.cos(th) * r, z = Math.sin(th) * r;
    const k = 1.4 + 1.2 * Math.random();
    return { x, y, z, ph: Math.random() * Math.PI * 2, delay: 0.3 * Math.random(),
      cx: x * k + (Math.random() - 0.5) * 0.6, cy: y * k + (Math.random() - 0.5) * 0.6, cz: z * k + (Math.random() - 0.5) * 0.6 };
  });
  let state = 'idle', energy = 0.3, target = 0.3, m = 0, mTarget = 0, mv = 0, rot = 0;
  let w = 0, h = 0, dpr = 1;
  const calm = () => prefersReducedMotion();

  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    draw(0);
  };
  const ink = () => color || getComputedStyle(canvas).color;
  const ease = t => t * t * (3 - 2 * t);

  function draw(dt) {
    const t = performance.now() / 1000;
    energy += (target - energy) * Math.min(1, dt * 4);
    // mola para m (espalhar/juntar): smooth ao espalhar, mais viva ao voltar
    const k = mTarget > m ? 60 : 110, c = mTarget > m ? 14 : 13;
    mv += (-k * (m - mTarget) - c * mv) * dt; m += mv * dt;
    if (!calm()) rot += dt * (0.25 + energy * 0.9) * (1 - 0.6 * Math.min(1, m));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = ink();
    const breathe = calm() ? 0 : 0.04 * Math.sin(t * 2.2) * energy;
    const R = Math.min(w, h) * 0.36 * (1 + breathe);
    const cos = Math.cos(rot), sin = Math.sin(rot), tilt = 0.35, ct = Math.cos(tilt), st = Math.sin(tilt);
    const base = Math.max(0.6, Math.min(w, h) / 60);
    const calmAlpha = calm() ? 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.4)) * energy : 1;
    for (const p of pts) {
      const mi = Math.max(0, Math.min(1, (m - p.delay) / 0.7));
      const e = ease(mi);
      const wob = calm() ? 1 : 1 + energy * 0.08 * Math.sin(t * 3 + p.ph);
      const px = (p.x + (p.cx - p.x) * e) * wob, py = (p.y + (p.cy - p.y) * e) * wob, pz = (p.z + (p.cz - p.z) * e) * wob;
      let X = px * cos + pz * sin, Z = -px * sin + pz * cos, Y = py;
      const Y2 = Y * ct - Z * st; Z = Y * st + Z * ct; Y = Y2;
      const depth = Math.max(0, Math.min(1, (Z + 1) / 2));
      const s = (0.8 + depth * 1.8) * base * (1 + 2.5 * mi * Math.abs(Z) * 0.6);
      ctx.globalAlpha = (0.15 + depth * 0.85) * (1 - 0.7 * mi) * calmAlpha;
      ctx.beginPath();
      ctx.arc(w / 2 + X * R, h / 2 + Y * R, s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const loop = frameLoop(dt => draw(dt), { fps: 60 });
  let onScreen = false;
  const start = () => { onScreen = true; loop.start(); };
  const stop = () => { onScreen = false; loop.stop(); };
  const ro = new ResizeObserver(size); ro.observe(canvas);
  const unwatch = whenVisible(canvas, start, stop);

  return {
    setState(s) {
      state = s;
      target = s === 'thinking' ? 1 : s === 'done' ? 0.05 : 0.3;
      mTarget = s === 'scatter' ? 1 : 0;
      if (onScreen) loop.start();
    },
    get state() { return state; },
    destroy() { loop.stop(); ro.disconnect(); unwatch(); },
  };
}
