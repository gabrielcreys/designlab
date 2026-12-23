/* Roda do mouse macia para quem ligou as animações aqui num Windows com "Efeitos de animação" desligado.
   Nesse caso o navegador desliga a rolagem suave e cada clique da roda vira um salto de 100 px: a página anda umas
   13 vezes por segundo e parece ter poucos quadros, mesmo desenhando 240. Fora desse caso, nada muda. */
import { prefersReducedMotion, systemPrefersReduced } from './lib/motion.js';

const RITMO = 15;                                     // por segundo: 90% do caminho em ~150 ms, como no navegador
const ativo = () => /Windows/.test(navigator.userAgent) && systemPrefersReduced() && !prefersReducedMotion();
// só a roda com cliques; touchpad já manda passos finos
export const clique = e => e.deltaMode === 1 || (e.wheelDeltaY && Math.abs(e.wheelDeltaY) >= 120 && e.wheelDeltaY % 120 === 0);
export const rolaDentro = (el, dy) => {
  for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
    if (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
  }
  return !!document.querySelector('dialog[open]');
};

export function initRoda() {
  let alvo = 0, pos = 0, raf = 0, antes = 0;
  const fim = () => document.documentElement.scrollHeight - innerHeight;
  function passo(agora) {
    raf = 0;
    if (Math.abs(scrollY - pos) > 2) return;          // outra coisa rolou a página (barra, teclado, troca de aba): cede
    const dt = Math.max(0, Math.min((agora - antes) / 1000, .05)); antes = agora;   // o quadro pode ter começado antes do clique da roda
    pos += (alvo - pos) * (1 - Math.exp(-dt * RITMO));
    if (Math.abs(alvo - pos) < .4) pos = alvo; else raf = requestAnimationFrame(passo);
    scrollTo({ top: pos, behavior: 'instant' });
  }
  addEventListener('wheel', e => {
    if (e.defaultPrevented || e.ctrlKey || e.shiftKey || !e.deltaY || (visualViewport?.scale ?? 1) > 1.01 || !ativo() || !clique(e) || rolaDentro(e.target, e.deltaY)) return;
    e.preventDefault();
    if (!raf || Math.abs(scrollY - pos) > 2) { pos = alvo = scrollY; antes = performance.now(); }
    alvo = Math.max(0, Math.min(fim(), alvo + e.deltaY * (e.deltaMode === 1 ? 33 : 1)));
    raf ||= requestAnimationFrame(passo);
  }, { passive: false });
}
