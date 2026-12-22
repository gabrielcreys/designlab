/* Coração: o desenho, a forma feita de gotas e um punhado deles subindo de um ponto. */
import { prefersReducedMotion } from './lib/motion.js';
const D = 'M12 20.6s-7.6-4.7-9.4-9.3C1.3 7.9 3.3 4.7 6.6 4.7c2.2 0 3.9 1.2 5.4 3.2 1.5-2 3.2-3.2 5.4-3.2 3.3 0 5.3 3.2 4 6.6-1.8 4.6-9.4 9.3-9.4 9.300z';
export const heart = (cls = 'heart') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${D}"/></svg>`;
/** Sete esferas em unidades do raio: [x, y, r]. */
export const HEART = [[-.56, -.42, .6], [.56, -.42, .6], [-.3, .08, .5], [.3, .08, .5], [0, .42, .4], [0, .78, .24], [0, -.02, .46]];
export function burst(from, n = 9) {
  if (prefersReducedMotion() || !from) return;
  const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span'); s.className = 'heart-fly'; s.innerHTML = heart(); s.style.cssText = `left:${x}px;top:${y}px`;
    document.body.append(s);
    const dx = (i / (n - 1) - .5) * 210 + (Math.random() - .5) * 40, up = 130 + Math.random() * 130, z = .6 + Math.random() * .9, rot = dx * .16;
    s.animate([{ transform: 'translate(-50%,-50%) scale(0)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx * .7}px), calc(-50% - ${up * .6}px)) scale(${z}) rotate(${rot}deg)`, opacity: 1, offset: .35 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% - ${up}px)) scale(${z * .8}) rotate(${rot * 1.6}deg)`, opacity: 0 }], { duration: 1500 + Math.random() * 500, delay: i * 26, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' }).finished.finally(() => s.remove());
  }
}
