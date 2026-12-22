/**
 * design-lab · theme
 * Dia ⇄ noite com revelação circular saindo do botão (View Transitions).
 * Fallback: troca direta com transição de cor curta (ver .theme-fade no CSS).
 *
 *   import { initTheme, toggleTheme } from '../lib/theme.js';
 *   initTheme();                     // aplica a escolha salva (ou a do sistema)
 *   btn.onclick = e => toggleTheme(e);
 */
import { prefersReducedMotion, transition } from './motion.js';

const KEY = 'design-lab:theme';
const root = document.documentElement;

export function currentTheme() {
  return root.dataset.theme ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}

export function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch {}
  root.dataset.theme = saved === 'light' || saved === 'dark' ? saved : currentTheme();
  syncMeta();
}

function apply(theme) {
  root.dataset.theme = theme;
  try { localStorage.setItem(KEY, theme); } catch {}
  syncMeta();
  root.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}

function syncMeta() {
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.append(meta); }
  meta.content = getComputedStyle(root).getPropertyValue('--canvas').trim() || '#f6f6f3';
}

/**
 * @param {MouseEvent|{clientX:number,clientY:number}} [origin] ponto de onde a luz "nasce"
 */
export async function toggleTheme(origin) {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';

  if (!document.startViewTransition) {
    root.classList.add('theme-fade');
    apply(next);
    setTimeout(() => root.classList.remove('theme-fade'), 400);
    return;
  }

  // ponto de origem: o clique, ou o centro do elemento focado (teclado)
  let x = origin?.clientX, y = origin?.clientY;
  if (!x && !y) {
    const r = (origin?.currentTarget ?? document.activeElement)?.getBoundingClientRect?.();
    x = r ? r.left + r.width / 2 : innerWidth / 2; y = r ? r.top + r.height / 2 : 0;
  }
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

  // tipo "theme": no CSS, ninguém tem view-transition-name → a página inteira está no snapshot root
  const vt = transition(() => apply(next), { type: 'theme' });
  if (prefersReducedMotion()) return vt.finished.catch(() => {});   // calmo: crossfade curto (CSS)
  try {
    await vt.ready;
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
      { duration: 680, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', pseudoElement: '::view-transition-new(root)' }
    );
    await vt.finished;
  } catch {}
}
