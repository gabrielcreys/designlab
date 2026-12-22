/* Antes e depois com um divisor. O controle é um input range: funciona com dedo, mouse e teclado. */
import { prefersReducedMotion } from './lib/motion.js';
export function compare(el) {
  const input = el.querySelector('input'), set = v => el.style.setProperty('--p', `${v}%`);
  // o dedo arrasta em qualquer ponto; no iPhone o range nativo só responde se acertar a bolinha
  const ac = new AbortController(), at = e => { const r = el.getBoundingClientRect(); cancelAnimationFrame(raf); input.value = (e.clientX - r.left) / r.width * 100; set(input.value); };
  let held = false;
  el.addEventListener('pointerdown', e => { if (e.button) return; held = true; try { el.setPointerCapture(e.pointerId); } catch {} at(e); }, { signal: ac.signal });
  el.addEventListener('pointermove', e => held && at(e), { signal: ac.signal });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { held = false; }, { signal: ac.signal });
  const onInput = () => { cancelAnimationFrame(raf); set(input.value); };
  // no computador cada lado ocupa metade; no celular os dois se sobrepõem, então o divisor corre do antes para o depois
  const mq = matchMedia('(max-width: 760px)'); let narrow = mq.matches; if (narrow) input.value = prefersReducedMotion() ? 7.5 : 90;
  const onSize = () => { narrow = mq.matches; cancelAnimationFrame(raf); input.value = narrow ? 7.5 : 50; set(input.value); }; mq.addEventListener('change', onSize);
  let raf = 0; set(input.value); input.addEventListener('input', onInput);
  // ao entrar na tela, o divisor balança uma vez para mostrar que se mexe
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return; io.disconnect(); if (prefersReducedMotion()) return;
    const t0 = performance.now(), step = t => { const k = Math.min(1, (t - t0) / (narrow ? 2400 : 1500)); const v = narrow ? 90 - 82.5 * (1 - (1 - Math.max(0, (k - .3) / .7)) ** 3) : 50 + Math.sin(k * Math.PI * 2) * 14 * (1 - k); input.value = v; set(v); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }, { threshold: .5 });
  io.observe(el);
  return { destroy() { ac.abort(); mq.removeEventListener('change', onSize); io.disconnect(); cancelAnimationFrame(raf); input.removeEventListener('input', onInput); } };
}
