/**
 * design-lab · motion
 * Molas físicas compiladas para CSS `linear()`: a animação roda no compositor
 * (transform/opacity) com a sensação de mola, sem loop em JS por quadro.
 *
 *   import { spring, presets, installSpringTokens, press } from '../lib/motion.js';
 *   el.animate(frames, { duration: s.duration, easing: s.easing });
 *
 * Os presets snappy, smooth e bouncy e a simulação em spring() são adaptados de
 * liquid-gooey/src/spring.ts (Libraries.dev), © 2026 Jakub Antalik, licença MIT.
 * Texto da licença: CREDITOS.md.
 */

/**
 * Movimento reduzido? Ordem: escolha do usuário no site (<html data-motion="full|reduced">,
 * salva em localStorage) → preferência do sistema. Muitos Windows vêm com "Efeitos de
 * animação" desligado, o que faz o navegador pedir menos movimento a TODOS os sites.
 */
const MOTION_KEY = 'design-lab:motion';
export const systemPrefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const prefersReducedMotion = () => {
  const m = document.documentElement.dataset.motion;
  if (m === 'full') return false;
  if (m === 'reduced') return true;
  return systemPrefersReduced();
};
export function initMotionPreference() {
  try { const m = localStorage.getItem(MOTION_KEY); if (m === 'full' || m === 'reduced') document.documentElement.dataset.motion = m; } catch {}
}
export function setMotionPreference(mode) {
  document.documentElement.dataset.motion = mode;
  try { localStorage.setItem(MOTION_KEY, mode); } catch {}
  installSpringTokens();
}

/** Presets calibrados (mesma família do Libraries.dev / Motion). */
export const presets = {
  snappy: { stiffness: 480, damping: 34, mass: 1 }, // botões, toggles, chips
  smooth: { stiffness: 190, damping: 26, mass: 1 }, // painéis, troca de tela
  bouncy: { stiffness: 320, damping: 17, mass: 1 }, // confirmação, ícones "pop"
  gentle: { stiffness: 120, damping: 20, mass: 1 }, // elementos grandes, hero
};

const cache = new Map();
const supportsLinear = typeof CSS !== 'undefined' && CSS.supports('transition-timing-function', 'linear(0, 1)');

/**
 * Simula uma mola de 0 → 1 e devolve { duration (ms), easing (string CSS) }.
 * O easing é `linear()` com pontos amostrados; sem suporte, uma cubic-bezier aproximada.
 */
export function spring(config = presets.smooth) {
  const c = typeof config === 'string' ? presets[config] : config;
  const key = `${c.stiffness}/${c.damping}/${c.mass ?? 1}`;
  if (cache.has(key)) return cache.get(key);

  const m = c.mass ?? 1, dt = 1 / 240;
  let x = 0, v = 0, t = 0, settled = -1;
  const xs = [0];
  while (t < 6) {
    const a = (-c.stiffness * (x - 1) - c.damping * v) / m;
    v += a * dt; x += v * dt; t += dt;
    xs.push(x);
    if (Math.abs(x - 1) < 0.001 && Math.abs(v) < 0.02) {
      if (settled < 0) settled = t;
      if (t - settled > 0.05) break;
    } else settled = -1;
  }
  const duration = Math.round(t * 1000);
  // ~1 ponto a cada 16ms de animação (bom equilíbrio entre fidelidade e tamanho da string)
  const n = Math.min(64, Math.max(12, Math.round(duration / 16)));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const v = xs[Math.round((i / n) * (xs.length - 1))];
    pts.push(+v.toFixed(4));
  }
  pts[pts.length - 1] = 1;
  const overshoot = Math.max(...pts) > 1.01;
  const easing = supportsLinear
    ? `linear(${pts.join(', ')})`
    : overshoot ? 'cubic-bezier(0.34, 1.56, 0.64, 1)' : 'cubic-bezier(0.22, 1, 0.36, 1)';
  const out = { duration, easing };
  cache.set(key, out);
  return out;
}

/** Escreve --spring-*-ms e --spring-* no :root para uso direto no CSS. */
export function installSpringTokens(root = document.documentElement) {
  if (prefersReducedMotion()) {
    for (const name of ['snappy', 'smooth', 'bouncy', 'gentle']) { root.style.removeProperty(`--spring-${name}`); root.style.removeProperty(`--spring-${name}-ms`); }
    return;
  }
  for (const name of ['snappy', 'smooth', 'bouncy', 'gentle']) {
    const s = spring(presets[name]);
    root.style.setProperty(`--spring-${name}`, s.easing);
    root.style.setProperty(`--spring-${name}-ms`, `${s.duration}ms`);
  }
}

/**
 * Anima com Web Animations usando uma mola. Movimento reduzido ≠ nenhum movimento:
 * vira uma transição curta (200 ms, ease-out, sem overshoot) para a mudança continuar legível.
 */
export function animate(el, keyframes, { spring: cfg = 'smooth', delay = 0, fill = 'both' } = {}) {
  if (prefersReducedMotion()) {
    return el.animate(keyframes, { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', delay: Math.min(delay, 60), fill });
  }
  const s = spring(cfg);
  return el.animate(keyframes, { duration: s.duration, easing: s.easing, delay, fill });
}

/**
 * Feedback de toque estilo iOS: afunda em 0.97 na hora (ease-out curto) e
 * volta com mola ao soltar. Use em botões que não têm :active próprio.
 */
export function press(el, { scale = 0.97 } = {}) {
  let anim;
  const down = () => {
    anim?.cancel();
    anim = el.animate([{ transform: 'scale(1)' }, { transform: `scale(${scale})` }],
      { duration: 120, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
  };
  const up = () => {
    if (!anim) return;
    anim.cancel();
    anim = animate(el, [{ transform: `scale(${scale})` }, { transform: 'scale(1)' }], { spring: 'bouncy', fill: 'none' });
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointerleave', up);
  el.addEventListener('pointercancel', up);
}

/**
 * View Transition com TIPO. Durante a transição o <html> recebe as classes `vt vt-<tipo>`
 * (e `vt-calm` no modo calmo); elas somem quando a transição termina, então nada vaza
 * para a próxima (o bug do slide da página inteira no cartão → detalhe).
 * Também passa `types` para quem quiser usar :active-view-transition-type().
 * No CSS, cada tipo decide quem ganha view-transition-name — ninguém tem nome fixo.
 *
 *   const vt = transition(() => render(next), { type: 'morph' });
 *   await vt.finished;
 *
 * Devolve sempre um objeto { ready, finished, updateCallbackDone, skipTransition }.
 */
let activeVT = null, activeCls = [];
export function transition(update, { type = 'swap', classes = [] } = {}) {
  const root = document.documentElement;
  if (!document.startViewTransition) {
    update();
    const done = Promise.resolve();
    return { ready: done, finished: done, updateCallbackDone: done, skipTransition() {} };
  }
  activeVT?.skipTransition();                    // nunca empilhar transições (cliques perdidos)
  const calm = prefersReducedMotion();
  const cls = ['vt', `vt-${type}`, ...classes, ...(calm ? ['vt-calm'] : [])];
  root.classList.remove(...activeCls);           // a interrompida sai já; a limpeza dela não pode apagar as classes desta
  root.classList.add(...cls);
  activeCls = cls;
  let vt;
  try { vt = document.startViewTransition({ update, types: [type, ...(calm ? ['calm'] : [])] }); }
  catch { vt = document.startViewTransition(update); }      // navegadores sem "types"
  activeVT = vt;
  const cleanup = () => {
    if (activeVT !== vt) return;
    root.classList.remove(...cls);
    activeVT = null; activeCls = [];
  };
  vt.finished.then(cleanup, cleanup);
  vt.ready.catch(() => {});
  return vt;
}

/**
 * Superfície ligada a um gatilho (menu, popover, aviso): põe o `transform-origin` do painel no
 * centro do gatilho, para crescer dele e recolher para ele. Chamar com o painel no DOM, antes de animar `scale`.
 */
export function originFrom(panel, trigger) {
  const p = panel.getBoundingClientRect(), t = trigger.getBoundingClientRect();
  panel.style.transformOrigin = `${(t.left + t.width / 2 - p.left).toFixed(1)}px ${(t.top + t.height / 2 - p.top).toFixed(1)}px`;
}

/** Compatibilidade: roda `fn` numa transição e devolve a promessa de fim. */
export function withViewTransition(fn, { type = 'swap' } = {}) {
  return transition(fn, { type }).finished.catch(() => {});
}

/** Pausa/retoma um efeito quando sai/entra da tela (economia de GPU e bateria). */
export function whenVisible(el, onShow, onHide) {
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? onShow() : onHide()), { threshold: 0.01 });
  io.observe(el);
  return () => io.disconnect();
}

/**
 * Laço de animação com teto de quadros. Telas de 120–240 Hz chamam o rAF 2–4× mais:
 * materiais suaves (metal, orb, brilho de voz) não precisam disso.
 * Se os quadros passam de 22 ms por meio segundo, cai para metade do ritmo e tenta voltar a cada 4 s.
 *
 *   const l = frameLoop(dt => draw(dt), { fps: 60 });  l.start();  l.stop();
 */
export function frameLoop(draw, { fps = 60 } = {}) {
  let raf = 0, last = 0, running = false, slow = 0, half = false, halfSince = 0;
  const tick = now => {
    raf = requestAnimationFrame(tick);
    const min = 1000 / (half ? fps / 2 : fps) - 2;
    const dt = now - last;
    if (dt < min) return;
    last = now;
    if (dt > 22 && dt < 200) { slow += dt; if (slow > 500 && !half) { half = true; halfSince = now; } } else slow = 0;
    if (half && now - halfSince > 4000) { half = false; slow = 0; }
    draw(Math.min(0.05, dt / 1000), now);
  };
  return {
    start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(tick); },
    stop() { running = false; cancelAnimationFrame(raf); },
    get running() { return running; },
  };
}
