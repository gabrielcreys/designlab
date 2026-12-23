/* design-lab · showcase — barra, roteador e troca de aba.
   Cada aba é um módulo em pages/ com mount() → { destroy(), route?(sub) }. */
import { installSpringTokens, transition, prefersReducedMotion, initMotionPreference, setMotionPreference, systemPrefersReduced, animate, originFrom } from './lib/motion.js';
import { initTheme, toggleTheme } from './lib/theme.js';
import { glass, supportsLiquidGlass } from './lib/glass.js';
import { initRoda } from './roda.js';
import { initZoom, zeraZoom } from './zoom.js';
import * as inicio from './pages/inicio.js';
import * as vidro from './pages/vidro.js';
import * as transicoes from './pages/transicoes.js';
import * as movimento from './pages/movimento.js';
import * as paleta from './pages/paleta.js';
import * as estudos from './pages/estudos.js';
import * as pratica from './pages/pratica.js';
import * as workspace from './pages/workspace.js';

initTheme();
initMotionPreference();
initZoom();                                          // antes da roda: com zoom, é ele quem rola
initRoda();
installSpringTokens();

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const PAGES = { inicio, vidro, transicoes, movimento, paleta, estudos, pratica, workspace };
const ORDER = Object.keys(PAGES);

/* ---------------- tema ---------------- */
$('#theme').addEventListener('click', e => toggleTheme(e));

/* ---------------- animações: ligar/desligar (sobrepõe o sistema) ---------------- */
const motionBtn = $('#motion');
const syncMotionBtn = () => motionBtn.setAttribute('aria-pressed', String(!prefersReducedMotion()));
function setMotion(mode) {
  setMotionPreference(mode);
  syncMotionBtn();
  hideNote();
  // remonta a aba atual para efeitos com laço (metal, orb) acordarem ou dormirem
  if (current) { zeraZoom(); page?.destroy?.(); page = PAGES[current].mount(ctx, sub) ?? null; tint(); }
}
motionBtn.addEventListener('click', () => setMotion(prefersReducedMotion() ? 'full' : 'reduced'));
syncMotionBtn();

// Aviso discreto: o sistema pede menos movimento e a pessoa ainda não escolheu nada aqui.
// Fica num canto sob a barra (não cobre conteúdo) e recolhe sozinho num ponto no botão.
let note = null;
function hideNote() {
  if (!note) return;
  const n = note; note = null;
  // recolhe para dentro do botão de animações, onde a escolha continua disponível; no calmo, só fade
  originFrom(n, motionBtn);
  n.animate(prefersReducedMotion() ? { opacity: [1, 0] } : { opacity: [1, 0], transform: ['none', 'scale(.8)'] },
    { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' })
    .finished.then(() => n.remove());
}
if (systemPrefersReduced() && !root.dataset.motion) {
  note = document.createElement('div');
  note.className = 'motion-note'; note.setAttribute('role', 'status');
  note.innerHTML = `<p><b>Seu aparelho pede menos animação.</b> Aqui o assunto é movimento. Quer ver como foi pensado?</p>
    <div><button class="btn btn-accent small" data-full>Ver animações</button><button class="btn btn-quiet small" data-keep>Deixar calmo</button></div>`;
  note.addEventListener('click', e => {
    if (e.target.closest('[data-full]')) setMotion('full');
    else if (e.target.closest('[data-keep]')) setMotion('reduced');
  });
  document.body.append(note);
  setTimeout(() => { if (note) { hideNote(); motionBtn.classList.add('has-hint'); } }, 12000);
}

/* ---------------- barra de abas com vidro ---------------- */
const tabs = $('#tabs');
glass(tabs, { radius: 999, bezel: 0.5, refraction: 0.8, chroma: 0.05, blur: 2.5, specular: 0.5, saturate: 1.6 });
const pill = $('.tab-pill', tabs);
function placePill(animated = true) {
  const a = $('a[aria-current="page"]', tabs);
  if (!a) return;
  if (!animated) pill.style.transition = 'none';
  pill.style.setProperty('--pill-x', `${a.offsetLeft}px`);
  pill.style.setProperty('--pill-w', `${a.offsetWidth}px`);
  if (!animated) { void pill.offsetWidth; pill.style.transition = ''; }
  // no celular as abas rolam na horizontal: traz a ativa para a vista
  if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: a.offsetLeft - tabs.clientWidth / 2 + a.offsetWidth / 2, behavior: animated ? 'smooth' : 'auto' });
}
addEventListener('resize', () => placePill(false));

// pular para o conteúdo: foca o <main> sem passar pelo roteador
$('#skip').addEventListener('click', e => { e.preventDefault(); $('#main').focus(); });

/* ---------------- roteador ---------------- */
let current = null, sub = '', page = null;
let lastPointer = null;
addEventListener('pointerdown', e => { lastPointer = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);

/* A barra veste a cor do cartaz que está por baixo dela (o início cuida da própria cor). */
function tint() {
  if (root.classList.contains('home-live')) return;
  const el = $$('.page:not([hidden]) :is(.cartaz, .act, .work)').find(e => { const r = e.getBoundingClientRect(); return r.height && r.top <= 34 && r.bottom > 40; });
  root.classList.toggle('bar-tint', !!el);
  if (el) { const s = getComputedStyle(el); root.style.setProperty('--bar-bg', s.backgroundColor); root.style.setProperty('--bar-fg', s.color); }
}
let tq = 0;
addEventListener('scroll', () => { tq ||= requestAnimationFrame(() => { tq = 0; tint(); }); }, { passive: true });
root.addEventListener('themechange', () => requestAnimationFrame(tint));

/* ---------------- menu do celular: abre num círculo que sai do botão ---------------- */
const menu = $('#menu'), menuBtn = $('#menu-btn');
const menuShape = r => { const b = menuBtn.getBoundingClientRect(); return `circle(${r} at ${b.left + b.width / 2}px ${b.top + b.height / 2}px)`; };
menuBtn.addEventListener('click', () => {
  menu.showModal(); menuBtn.setAttribute('aria-expanded', 'true');
  if (prefersReducedMotion()) return;
  menu.animate({ clipPath: [menuShape('0px'), menuShape('150vmax')] }, { duration: 520, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
  $$('nav a', menu).forEach((a, i) => a.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 90 + i * 34, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' }));
});
async function closeMenu() {
  if (!menu.open) return;
  if (!prefersReducedMotion()) await menu.animate({ clipPath: [menuShape('150vmax'), menuShape('0px')] }, { duration: 260, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }).finished.catch(() => {});
  menu.close();
}
menu.addEventListener('close', () => menuBtn.setAttribute('aria-expanded', 'false'));
menu.addEventListener('cancel', e => { e.preventDefault(); closeMenu(); });
menu.addEventListener('click', e => { if (e.target.closest('a')) menu.close(); else if (e.target.closest('[data-close]')) closeMenu(); });

const ctx = {
  $, $$, toast, tint,
  go(hash) { location.hash = hash; },
};

const parse = h => { const [name, ...rest] = h.replace(/^#/, '').split('/'); return { name, sub: decodeURIComponent(rest.join('/')) }; };

function swapTo(name, s) {
  zeraZoom();
  page?.destroy?.(); page = null;
  for (const sec of $$('.page')) sec.hidden = sec.dataset.page !== name;
  $$('a[data-tab]', tabs).forEach(a => a.dataset.tab === name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  current = name; sub = s;
  document.title = `${$(`a[data-tab="${name}"]`, tabs).textContent} · design·lab`;
  scrollTo({ top: 0, behavior: 'instant' });
  page = PAGES[name].mount(ctx, s) ?? null;
  $$('nav a', menu).forEach(a => a.hash === `#${name}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  tint(); placePill(true);
}

const TAB_MS = 550;                                  // mesmo valor em ::view-transition-group(page-title), no app.css
const ENTER_AT = 0.6;                                // o conteúdo entra aos 60% da troca (pesquisa A, Edo Lunardi)
const SHIFT = 24;                                    // px do deslocamento que mostra a direção
const TAB_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';   // curva "sheet" de produção (pesquisa A, greg)
const ring = $('.vt-ring');

// círculo com N pontos (para recortar um anel com polygon(evenodd, ...))
const circle = (x, y, r, n = 56) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return `${(x + Math.cos(a) * r).toFixed(1)}px ${(y + Math.sin(a) * r).toFixed(1)}px`;
}).join(', ');
const ringShape = (x, y, r) => `polygon(evenodd, ${circle(x, y, r + 22)}, ${circle(x, y, Math.max(0, r - 4))})`;

function show(name, s = '', { initial = false } = {}) {
  if (name === current) { if (s !== sub) { sub = s; page?.route?.(s); } return; }
  if (initial) { swapTo(name, s); return; }

  const tab = $(`a[data-tab="${name}"]`, tabs);
  const calm = prefersReducedMotion();
  // origem: o clique (se foi agora há pouco) ou o centro da aba
  const tr = tab.getBoundingClientRect();
  const recent = lastPointer && performance.now() - lastPointer.t < 600;
  const x = recent ? lastPointer.x : tr.left + tr.width / 2;
  const y = recent ? lastPointer.y : tr.top + tr.height / 2;
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 30;
  const dir = ORDER.indexOf(name) < ORDER.indexOf(current) ? 'back' : 'fwd';
  const side = dir === 'fwd' ? 1 : -1;            // aba à direita: o conteúdo entra pela direita; à esquerda, espelhado

  // aba → título: o nome da aba clicada voa e vira o título da página nova
  const label = $('span', tab);
  let title = null;
  if (!calm) label.style.viewTransitionName = 'page-title';
  ring.style.setProperty('--x', `${x}px`); ring.style.setProperty('--y', `${y}px`);

  const vt = transition(() => {
    label.style.viewTransitionName = '';
    swapTo(name, s);
    title = $(`[data-page="${name}"] [data-title]`);
    if (!calm && title) title.style.viewTransitionName = 'page-title';
    if (!calm) ring.classList.add('on');
  }, { type: 'tab', classes: [`vt-${dir}`] });

  // qualquer gesto durante a troca termina a transição na hora (a página nova recebe o gesto)
  let entering = [];
  const skip = () => { vt.skipTransition(); entering.forEach(a => a.finish()); };
  addEventListener('wheel', skip, { once: true, passive: true });
  addEventListener('touchmove', skip, { once: true, passive: true });
  addEventListener('keydown', skip, { once: true });

  vt.ready.then(() => {
    if (calm) return;
    const o = { duration: TAB_MS, easing: TAB_EASE, fill: 'both' };
    root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { ...o, pseudoElement: '::view-transition-new(root)' });
    // a página antiga recua, escurece e cede para o lado oposto ao da entrada
    root.animate({ transform: ['none', `translateX(${-side * SHIFT}px) scale(0.965)`], filter: ['none', 'blur(3px) brightness(0.72)'] }, { ...o, pseudoElement: '::view-transition-old(root)' });
    // o anel de espectro corre na borda do círculo e apaga no fim
    root.animate({ clipPath: [ringShape(x, y, 0), ringShape(x, y, R)], opacity: [1, 1, 0] }, { ...o, pseudoElement: '::view-transition-new(vt-ring)' });
    // conteúdo novo em cascata, só o que está na tela. Sem quadro final: termina no valor que o CSS
    // tiver ali (os cartões também respondem à rolagem), então não há salto no fim
    entering = $$(`[data-page="${name}"] .rise`).filter(el => el.getBoundingClientRect().top < innerHeight).map((el, i) =>
      el.animate([{ opacity: 0, transform: `translateX(${side * SHIFT}px)` }, {}],
        { duration: 460, delay: TAB_MS * ENTER_AT + Math.min(i, 7) * 40, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' }));
  }).catch(() => {});

  vt.finished.finally(() => {
    removeEventListener('wheel', skip); removeEventListener('touchmove', skip); removeEventListener('keydown', skip);
    if (title) title.style.viewTransitionName = '';
    label.style.viewTransitionName = '';
    ring.classList.remove('on');
  });
  $('#main').focus({ preventScroll: true });
}

function toast(text) {
  const t = Object.assign(document.createElement('div'), { className: 'toast', role: 'status', textContent: text });
  document.body.append(t);
  animate(t, [{ opacity: 0, transform: 'translateY(12px) scale(.96)' }, { opacity: 1, transform: 'none' }], { spring: 'snappy' });
  setTimeout(() => t.animate({ opacity: [1, 0] }, { duration: 200, fill: 'forwards' }).finished.then(() => t.remove()), 1600);
}

/* ---------------- partida ---------------- */
addEventListener('hashchange', () => {
  const { name, sub: s } = parse(location.hash);
  if (!name) return show('inicio');
  if (!ORDER.includes(name)) return;          // âncoras internas (#main, títulos) não são abas
  show(name, s);
});
{
  const { name, sub: s } = parse(location.hash);
  show(ORDER.includes(name) ? name : 'inicio', ORDER.includes(name) ? s : '', { initial: true });
  placePill(false);
}

window.designLab = { liquid: supportsLiquidGlass() };
