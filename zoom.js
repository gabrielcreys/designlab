/* Zoom de lupa: Ctrl + roda, pinça no touchpad e Ctrl com + e − aproximam a página inteira, letras e gota juntas,
   a partir do ponto apontado. O zoom do navegador não serve aqui: ele refaz o layout, e título medido pela largura da
   janela fica do mesmo tamanho. No toque quem trabalha é a pinça do próprio navegador (touch-action no CSS).
   O layout não muda: só o <main> ganha uma escala. Quem mede a tela usa paraLayout(), escala() ou semZoom(). */
import { prefersReducedMotion } from './lib/motion.js';
import { clique, rolaDentro } from './roda.js';

const MAX = 5, PASSO = 1.2, RITMO = 15, root = document.documentElement;
let Z = 1, alvo = 1, camX = 0, camY = 0;              // câmera: canto da área vista, em px do layout
let ax = 0, ay = 0, lx = 0, ly = 0, px = 0, py = 0;   // âncora (tela e layout) e deslocamento que falta andar
let raf = 0, antes = 0, main, pilula, valor, fimT = 0;

export const escala = () => Z;
/** Ponto da tela → ponto do layout sem zoom (o mesmo sistema de getBoundingClientRect com zoom 1). */
export const paraLayout = (x, y) => [x / Z + camX, y / Z + camY];
/** Roda uma medição como se não houvesse zoom. Nada é pintado no meio. */
export function semZoom(f) {
  if (Z === 1) return f();
  const t = main.style.transform; main.style.transform = 'none';
  try { return f(); } finally { main.style.transform = t; }
}

const larg = () => root.clientWidth, alt = () => innerHeight;
const prende = () => {
  camX = Math.max(0, Math.min(camX, larg() * (1 - 1 / Z)));
  camY = Math.max(0, Math.min(camY, alt() * (1 - 1 / Z)));
};
function aplica() {
  if (Z === 1) { main.style.transform = main.style.transformOrigin = ''; return; }
  main.style.transformOrigin = `${-main.offsetLeft}px ${-main.offsetTop}px`;
  main.style.transform = `translate(${-Z * camX}px, ${-(Z - 1) * scrollY - Z * camY}px) scale(${Z})`;
}
function estado() {
  const on = alvo > 1 || Z > 1;
  root.classList.toggle('com-zoom', on);
  pilula.hidden = !on;
  valor.textContent = `${Math.round(alvo * 100)}%`;
}
function assentou() {                                  // a gota e a máscara do texto se refazem na nitidez nova
  clearTimeout(fimT); fimT = setTimeout(() => root.dispatchEvent(new Event('zoomfim')), 140);
}
function passo(agora) {
  raf = 0;
  const k = prefersReducedMotion() ? 1 : 1 - Math.exp(-Math.max(0, Math.min((agora - antes) / 1000, .05)) * RITMO); antes = agora;
  if (Z !== alvo) {
    Z += (alvo - Z) * k;
    if (Math.abs(alvo - Z) < .002) { Z = alvo; assentou(); }
    camX = lx - ax / Z; camY = ly - ay / Z; prende();
  }
  if (px || py) {
    const dx = Math.abs(px) < .5 ? px : px * k, dy = Math.abs(py) < .5 ? py : py * k; px -= dx; py -= dy;
    const y = camY + dy / Z; camX += dx / Z; camY = y; prende();
    if (y !== camY) scrollTo({ top: scrollY + y - camY, behavior: 'instant' });   // a lupa chegou na borda: a página rola
  }
  aplica(); estado();
  if (Z !== alvo || px || py) raf = requestAnimationFrame(passo);
}
function anda() { if (!raf) { antes = performance.now(); raf = requestAnimationFrame(passo); } }
function mira(z, x, y) {
  alvo = Math.max(1, Math.min(MAX, z)); if (alvo < 1.02) alvo = 1;
  ax = x; ay = y; [lx, ly] = paraLayout(x, y); px = py = 0; anda();
}
function move(dx, dy) { px += dx; py += dy; anda(); }

export function zeraZoom() {
  if (Z === 1 && alvo === 1) return;
  cancelAnimationFrame(raf); raf = 0; Z = alvo = 1; camX = camY = px = py = 0; aplica(); estado(); assentou();
}
/** Leva um elemento ao alto da tela com o zoom ligado (scrollIntoView se perde com a escala). */
export function levaAte(el, folga = 96) {
  const top = paraLayout(0, el.getBoundingClientRect().top)[1] + scrollY;
  camX = camY = px = py = 0; scrollTo({ top: top - folga, behavior: 'instant' }); aplica();
}

export function initZoom() {
  main = document.querySelector('#main');
  pilula = Object.assign(document.createElement('div'), { className: 'zoom', hidden: true });
  pilula.setAttribute('role', 'group'); pilula.setAttribute('aria-label', 'Zoom');
  pilula.innerHTML = '<button data-z="menos" aria-label="Afastar">−</button><button data-z="zera" aria-label="Voltar ao tamanho normal" title="Voltar ao tamanho normal">100%</button><button data-z="mais" aria-label="Aproximar">+</button>';
  valor = pilula.querySelector('[data-z="zera"]');
  document.body.append(pilula);
  const meio = f => mira(alvo * f, larg() / 2, alt() / 2);
  pilula.addEventListener('click', e => { const z = e.target.closest('button')?.dataset.z; if (z) meio(z === 'mais' ? 1.25 : z === 'menos' ? .8 : 0); });

  const nitido = devicePixelRatio;                    // se a pessoa afastou pelo navegador, aproximar desfaz isso primeiro
  const doNavegador = dentro => (visualViewport?.scale ?? 1) > 1.01 || !!document.querySelector('dialog[open]') || (alvo === 1 && (!dentro || devicePixelRatio < nitido - .01));

  addEventListener('wheel', e => {
    if (e.defaultPrevented) return;
    if (e.ctrlKey) {
      if (!e.deltaY || doNavegador(e.deltaY < 0)) return;
      e.preventDefault();
      mira(alvo * (clique(e) ? PASSO ** -Math.sign(e.deltaY) : Math.exp(-Math.max(-40, Math.min(40, e.deltaY)) * .01)), e.clientX, e.clientY);
    } else if (alvo > 1 && !rolaDentro(e.target, e.deltaY)) {
      e.preventDefault();
      const u = e.deltaMode === 1 ? 33 : 1, lado = e.shiftKey && !e.deltaX;
      move((lado ? e.deltaY : e.deltaX) * u, (lado ? 0 : e.deltaY) * u);
    }
  }, { passive: false });

  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey) return;
    if (e.ctrlKey || e.metaKey) {
      const f = { '+': 1.25, '=': 1.25, '-': .8, '0': 0 }[e.key];
      if (f === undefined || doNavegador(f > 1)) return;
      e.preventDefault(); meio(f); return;
    }
    if (alvo === 1 || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'Escape') { meio(0); return; }
    if (e.key === ' ' && e.target.closest?.('button, a, summary')) return;
    const h = alt() * .85, p = { ArrowDown: [0, 90], ArrowUp: [0, -90], ArrowRight: [90, 0], ArrowLeft: [-90, 0], PageDown: [0, h], PageUp: [0, -h], ' ': [0, e.shiftKey ? -h : h] }[e.key];
    if (p) { e.preventDefault(); move(...p); }
    else if (e.key === 'Home') camY = 0; else if (e.key === 'End') { camY = alt(); prende(); }
  });

  // com zoom, arrastar o fundo passeia pela página; a gota, os controles e o texto dos estudos continuam deles
  let mao = null;
  addEventListener('pointerdown', e => {
    if (alvo > 1 && e.pointerType === 'mouse' && e.button === 0 && main.contains(e.target) && !e.target.closest('a, button, input, textarea, select, label, .cmp, .md, .gota-handle')) mao = { e, x: e.clientX, y: e.clientY, on: false };
  });
  addEventListener('pointermove', e => {
    if (!mao) return;
    if (!mao.on && (mao.e.defaultPrevented || Math.hypot(e.clientX - mao.x, e.clientY - mao.y) < 4)) return;
    mao.on = true; root.classList.add('com-mao');
    move(mao.x - e.clientX, mao.y - e.clientY); mao.x = e.clientX; mao.y = e.clientY;
  });
  const solta = () => { mao = null; root.classList.remove('com-mao'); };
  for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, solta);

  // teclado: o que recebe foco precisa aparecer
  main.addEventListener('focusin', e => {
    if (alvo === 1 || e.target === main || !e.target.matches(':focus-visible')) return;
    requestAnimationFrame(() => {
      const r = e.target.getBoundingClientRect(), W = larg(), H = alt();
      if (r.left < 0 || r.right > W || r.top < 80 || r.bottom > H) move((r.left + r.right - W) / 2, (r.top + r.bottom - H) / 2);
    });
  });
  addEventListener('scroll', () => { if (Z > 1) aplica(); }, { passive: true });
  addEventListener('resize', zeraZoom);                // outro tamanho de janela: o layout é outro
}
