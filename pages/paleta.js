/* Paleta: cor da marca ao vivo, amostras (clique copia) e tokens de movimento que desenham a própria curva. */
import { cena, MAT } from '../cena.js';
const COLORS = [
  ['canvas', 'Fundo'], ['surface', 'Superfície'], ['surface-2', 'Superfície 2'], ['ink', 'Tinta'], ['ink-2', 'Tinta 2'],
  ['ink-3', 'Tinta 3'], ['accent', 'Acento'], ['positive', 'Positivo'], ['warning', 'Atenção'], ['negative', 'Negativo'],
  ['wave-1', 'Onda · coral'], ['wave-2', 'Onda · âmbar'], ['wave-3', 'Onda · menta'], ['wave-4', 'Onda · céu'], ['wave-5', 'Onda · orquídea'],
];
const EASES = [
  ['ease-out', 'Respostas'], ['ease-enter', 'Entradas longas'], ['ease-exit', 'Saídas'], ['ease-move', 'Mudar de lugar'],
  ['ease-reveal', 'Cortinas'], ['ease-pop', 'Confirmação'], ['spring-snappy', 'Mola rápida'], ['spring-smooth', 'Mola suave'], ['spring-bouncy', 'Mola elástica'],
];

// amostra a curva de um easing CSS (cubic-bezier ou linear()) para desenhar em SVG
function samples(css) {
  const c = css.match(/cubic-bezier\(([^)]+)\)/);
  if (c) {
    const [x1, y1, x2, y2] = c[1].split(',').map(Number);
    const B = (t, a, b) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
    return Array.from({ length: 41 }, (_, i) => { const t = i / 40; return [B(t, x1, x2), B(t, y1, y2)]; });
  }
  const l = css.match(/linear\(([^)]+)\)/);
  if (l) { const v = l[1].split(',').map(s => parseFloat(s)); return v.map((y, i) => [i / (v.length - 1), y]); }
  return [[0, 0], [1, 1]];
}
const path = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(4 + x * 92).toFixed(1)} ${(52 - y * 40).toFixed(1)}`).join(' ');

// cor da marca: muda o acento do site inteiro, mantendo claridade fixa para o texto continuar legível
const brand = { h: 255, c: .19, on: false };
const root = document.documentElement, dark = () => root.dataset.theme === 'dark';
const accent = () => `oklch(${dark() ? 68 : 53}% ${Math.min(brand.c, dark() ? .17 : .19)} ${brand.h})`;
function applyBrand() {
  if (!brand.on) { for (const k of ['--accent', '--accent-soft', '--focus']) root.style.removeProperty(k); return; }
  root.style.setProperty('--accent', accent()); root.style.setProperty('--focus', accent());
  root.style.setProperty('--accent-soft', `color-mix(in srgb, ${accent()} 14%, transparent)`);
}
root.addEventListener('themechange', applyBrand);
const px = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
const lum = c => { px.clearRect(0, 0, 1, 1); px.fillStyle = c; px.fillRect(0, 0, 1, 1); const [r, g, b] = [...px.getImageData(0, 0, 1, 1).data].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

export function mount(ctx) {
  const host = document.querySelector('[data-page="paleta"]');
  const sw = host.querySelector('#swatches'), mt = host.querySelector('#motion-tokens');
  const scene = cena(host.querySelector('.cartaz'), { pose: ({ t, W, H, U, narrow }) => ({ x: W * (narrow ? .6 : .66) + Math.sin(t * .3) * W * .05, y: H * .42 + Math.sin(t * .47) * 14, R: U * (narrow ? .3 : .26), mat: MAT.bolha, k: .3, wobble: .016, shadow: .3 }) });
  const bf = host.querySelector('.marca');
  bf.h.value = brand.h; bf.c.value = brand.c;
  const showBrand = () => {
    const cs = getComputedStyle(root), r = contrast(cs.getPropertyValue('--accent').trim(), cs.getPropertyValue('--accent-ink').trim());
    host.querySelector('#marca-code').textContent = `--accent: ${accent()}`;
    host.querySelector('#marca-ct').textContent = `Texto do botão: ${r.toFixed(1).replace('.', ',')}:1. ${r >= 4.5 ? 'Dá para ler.' : 'Baixo demais para texto pequeno.'}`;
  };
  const onBrand = () => { brand.h = +bf.h.value; brand.c = +bf.c.value; brand.on = true; applyBrand(); showBrand(); };
  const reset = () => { brand.on = false; brand.h = bf.h.value = 255; brand.c = bf.c.value = .19; applyBrand(); showBrand(); render(); observe(); };
  const copyBrand = async () => { try { await navigator.clipboard.writeText(`--accent: ${accent()};`); ctx.toast('Cor copiada'); } catch { ctx.toast(accent()); } };
  bf.addEventListener('input', onBrand);
  const settled = () => { render(); observe(); };
  bf.addEventListener('change', settled);
  host.querySelector('#marca-reset').addEventListener('click', reset); host.querySelector('#marca-copy').addEventListener('click', copyBrand);
  showBrand();
  const render = () => {
    const cs = getComputedStyle(document.documentElement);
    sw.innerHTML = COLORS.map(([v, n], i) =>
      `<button class="swatch" data-copy="var(--${v})" style="--c: var(--${v}); --i:${i}"><i></i><span>${n}<small>--${v} · ${cs.getPropertyValue('--' + v).trim()}</small></span></button>`).join('');
    mt.innerHTML = EASES.map(([v, n], i) => {
      const val = cs.getPropertyValue('--' + v).trim();
      return `<button class="mtoken" style="--e: var(--${v}); --i:${i}" data-copy="var(--${v})">
        <svg viewBox="0 0 100 60" aria-hidden="true"><path class="mt-axis" d="M4 52H96M4 12H96"/><path class="mt-curve" pathLength="1" d="${path(samples(val))}"/></svg>
        <b>${n}</b><code title="${val}">--${v}</code><div class="rail"><i></i></div></button>`;
    }).join('');
  };
  render();
  // a bolinha de cada token corre uma vez quando o cartão entra na tela; clicar repete
  const runToken = el => { el.classList.remove('run'); void el.offsetWidth; el.classList.add('run'); };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { runToken(e.target); io.unobserve(e.target); } }), { threshold: 0.6 });
  const observe = () => host.querySelectorAll('.mtoken').forEach(el => io.observe(el));
  observe();
  const onTheme = () => { applyBrand(); showBrand(); render(); observe(); };
  document.documentElement.addEventListener('themechange', onTheme);
  const copy = async e => {
    const el = e.target.closest('[data-copy]');
    if (!el) return;
    if (el.classList.contains('mtoken')) runToken(el);
    try { await navigator.clipboard.writeText(el.dataset.copy); ctx.toast(`Copiado · ${el.dataset.copy}`); }
    catch { ctx.toast(el.dataset.copy); }
  };
  sw.addEventListener('click', copy); mt.addEventListener('click', copy);
  return {
    destroy() { scene.destroy(); bf.removeEventListener('input', onBrand); bf.removeEventListener('change', settled);
      host.querySelector('#marca-reset').removeEventListener('click', reset); host.querySelector('#marca-copy').removeEventListener('click', copyBrand); io.disconnect(); document.documentElement.removeEventListener('themechange', onTheme); sw.removeEventListener('click', copy); mt.removeEventListener('click', copy); },
  };
}
