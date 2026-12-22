/**
 * design-lab · liquid glass
 * Refração real (lei de Snell sobre um perfil "squircle") via SVG
 * feDisplacementMap aplicado em `backdrop-filter: url(#id)` — só Chromium.
 * Fora dele: vidro fosco (blur + saturate) com brilho de borda em CSS.
 *
 *   import { glass } from '../lib/glass.js';
 *   const g = glass(el, { radius: 999, bezel: 0.4, refraction: 1, chroma: 0.08 });
 *   g.set({ refraction: 1.4 });  g.destroy();
 *
 * Custo: o mapa é gerado 1x por tamanho (cache compartilhado), em tempo ocioso, e codificado
 * com toBlob (assíncrono, fora da thread principal) — toDataURL gerava uma long task de ~70 ms
 * no carregamento (auditoria C#14). Até o mapa chegar, o elemento fica com o tom de vidro. Mudar
 * refração/dispersão/blur/brilho só troca atributos do filtro (barato).
 * Evite animar width/height de um elemento de vidro: cada tamanho novo = mapa novo.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const IOR = 1.5;
const LIGHT = (-60 * Math.PI) / 180;

let supportCache;
export function supportsLiquidGlass() {
  if (supportCache !== undefined) return supportCache;
  if (/[?&]fallback=1\b/.test(location.search)) return (supportCache = false);
  const ua = navigator.userAgent;
  const firefox = /Firefox\//.test(ua);
  const brands = navigator.userAgentData?.brands || [];
  const chromium = brands.some(b => /Chromium/i.test(b.brand)) || (/Chrome\/|Edg\//.test(ua) && !firefox && !/CriOS/.test(ua));
  supportCache = chromium && !firefox && CSS.supports('backdrop-filter', 'url(#x)');
  return supportCache;
}

// ---------- física ----------
const height = x => Math.pow(1 - Math.pow(1 - x, 4), 0.25);           // perfil squircle convexo
const slope = x => { const d = 1e-3, a = Math.max(0, x - d), b = Math.min(1, x + d); return (height(b) - height(a)) / (b - a); };
function offset(x, bezel) {
  const t1 = Math.atan(slope(Math.max(x, 0.03)));
  const t2 = Math.asin(Math.sin(t1) / IOR);
  return Math.tan(t1 - t2) * (height(x) * bezel + bezel * 0.35);
}

const mapCache = new Map();
const toURL = c => new Promise(res => c.toBlob(b => res(URL.createObjectURL(b))));
const idle = fn => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 500 }) : setTimeout(fn, 60));
function buildMaps(w, h, radius, bezelFrac) {
  const key = `${w}x${h}r${radius}b${bezelFrac.toFixed(3)}`;
  if (mapCache.has(key)) return mapCache.get(key);
  const p = buildMapsNow(w, h, radius, bezelFrac);
  if (mapCache.size > 24) mapCache.delete(mapCache.keys().next().value);
  mapCache.set(key, p);
  return p;
}
async function buildMapsNow(w, h, radius, bezelFrac) {
  const cx = w / 2, cy = h / 2, r = Math.min(radius, cx, cy);
  const bezel = Math.max(4, bezelFrac * Math.min(cx, cy));
  // tabela 1D do deslocamento ao longo da borda (127 amostras, como a resolução do mapa)
  const N = 128, table = new Float32Array(N);
  let max = 0;
  for (let i = 0; i < N; i++) { table[i] = offset(i / (N - 1), bezel); max = Math.max(max, table[i]); }
  const lx = Math.cos(LIGHT), ly = Math.sin(LIGHT);
  const dc = document.createElement('canvas'), sc = document.createElement('canvas');
  dc.width = sc.width = w; dc.height = sc.height = h;
  const dctx = dc.getContext('2d'), sctx = sc.getContext('2d');
  const D = dctx.createImageData(w, h), S = sctx.createImageData(w, h);
  const dd = D.data, sd = S.data;
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const o = (py * w + px) * 4;
      dd[o] = 128; dd[o + 1] = 128; dd[o + 2] = 128; dd[o + 3] = 255;
      sd[o] = sd[o + 1] = sd[o + 2] = 255;
      const dx = px + 0.5 - cx, dy = py + 0.5 - cy;
      const qx = Math.abs(dx) - (cx - r), qy = Math.abs(dy) - (cy - r);
      let inside, nx, ny;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; inside = r - l; nx = qx / l; ny = qy / l; }
      else if (qx > qy) { inside = r - qx; nx = 1; ny = 0; }
      else { inside = r - qy; nx = 0; ny = 1; }
      if (inside <= 0 || inside >= bezel) continue;
      nx *= Math.sign(dx) || 1; ny *= Math.sign(dy) || 1;
      const x = inside / bezel;
      const m = table[Math.round(x * (N - 1))] / (max || 1);
      dd[o] = 128 - Math.round(nx * m * 127);
      dd[o + 1] = 128 - Math.round(ny * m * 127);
      const facing = nx * lx + ny * ly;
      const rim = Math.pow(1 - x, 2.2);
      sd[o + 3] = Math.min(255, 255 * rim * (Math.pow(Math.max(0, facing), 1.5) + 0.35 * Math.pow(Math.max(0, -facing), 2)));
    }
  }
  dctx.putImageData(D, 0, 0); sctx.putImageData(S, 0, 0);
  const [disp, spec] = await Promise.all([toURL(dc), toURL(sc)]);
  return { disp, spec, max };
}

// ---------- filtro ----------
let svgRoot, uid = 0;
function svg() {
  if (svgRoot) return svgRoot;
  svgRoot = document.createElementNS(SVG_NS, 'svg');
  svgRoot.setAttribute('aria-hidden', 'true');
  svgRoot.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  document.body.append(svgRoot);
  return svgRoot;
}
const node = (tag, attrs, parent) => {
  const n = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  parent?.append(n);
  return n;
};
const channel = c => { const m = Array(20).fill(0); m[c * 6] = 1; m[18] = 1; return m.join(' '); };

const DEFAULTS = { radius: 24, bezel: 0.35, refraction: 1, chroma: 0.08, blur: 0.5, specular: 0.6, saturate: 1.35, tint: true };

export function glass(el, options = {}) {
  const opts = { ...DEFAULTS, ...options };
  if (!supportsLiquidGlass()) {
    el.classList.add('glass', 'glass--frost');
    return { set() {}, destroy() { el.classList.remove('glass--frost'); }, mode: 'frost' };
  }
  const id = `lg${++uid}`;
  const f = node('filter', { id, x: 0, y: 0, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, svg());
  const dispImg = node('feImage', { x: 0, y: 0, result: 'map', preserveAspectRatio: 'none' }, f);
  const maps = [0, 1, 2].map(c => {
    const d = node('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G', result: `d${c}` }, f);
    node('feColorMatrix', { in: `d${c}`, type: 'matrix', values: channel(c), result: `c${c}` }, f);
    return d;
  });
  node('feBlend', { in: 'c0', in2: 'c1', mode: 'screen', result: 'c01' }, f);
  node('feBlend', { in: 'c01', in2: 'c2', mode: 'screen', result: 'rgb' }, f);
  const blur = node('feGaussianBlur', { in: 'rgb', result: 'soft' }, f);
  const sat = node('feColorMatrix', { in: 'soft', type: 'saturate', result: 'sat' }, f);
  const specImg = node('feImage', { x: 0, y: 0, result: 'specRaw', preserveAspectRatio: 'none' }, f);
  const ct = node('feComponentTransfer', { in: 'specRaw', result: 'spec' }, f);
  const specA = node('feFuncA', { type: 'linear', intercept: 0 }, ct);
  node('feComposite', { in: 'spec', in2: 'sat', operator: 'over' }, f);

  el.classList.add('glass', 'glass--liquid');
  // vidro de verdade é limpo no meio e trabalha na borda: tint:false tira o "leite" (auditoria C#17)
  if (!opts.tint) el.classList.add('glass--clear');
  let maxDisp = 0, sizeKey = '', alive = true, first = true;

  async function rebuild() {
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
    if (!w || !h) return;
    const key = `${w}x${h}${opts.radius}${opts.bezel}`;
    if (key !== sizeKey) {
      sizeKey = key;
      const m = await buildMaps(w, h, opts.radius, opts.bezel);
      if (!alive || key !== sizeKey) return;
      maxDisp = m.max;
      for (const n of [f, dispImg, specImg]) { n.setAttribute('width', w); n.setAttribute('height', h); }
      dispImg.setAttribute('href', m.disp);
      specImg.setAttribute('href', m.spec);
      el.style.backdropFilter = 'none';
      void el.offsetWidth;                       // força o Chromium a reler o filtro
      el.style.backdropFilter = `url(#${id})`;
    }
    update();
  }
  function update() {
    const base = 2 * maxDisp * opts.refraction;
    [1 + opts.chroma, 1, 1 - opts.chroma].forEach((k, i) => maps[i].setAttribute('scale', (base * k).toFixed(2)));
    blur.setAttribute('stdDeviation', opts.blur);
    sat.setAttribute('values', opts.saturate);
    specA.setAttribute('slope', (opts.specular * 1.4).toFixed(2));
  }
  // 1ª geração em tempo ocioso; depois, a cada mudança de tamanho (com folga de 120 ms)
  let timer = 0;
  const schedule = () => {
    clearTimeout(timer);
    if (first) { first = false; idle(rebuild); }
    else timer = setTimeout(rebuild, 120);
  };
  const ro = new ResizeObserver(schedule);
  ro.observe(el);

  return {
    mode: 'liquid',
    set(next) {
      const geometry = ('bezel' in next && next.bezel !== opts.bezel) || ('radius' in next && next.radius !== opts.radius);
      Object.assign(opts, next);
      if (geometry) { clearTimeout(timer); timer = setTimeout(rebuild, 120); }   // debounce do controle "Borda"
      else update();
    },
    destroy() {
      alive = false; clearTimeout(timer);
      ro.disconnect(); f.remove(); el.classList.remove('glass--clear');
      el.style.backdropFilter = '';
      el.classList.remove('glass--liquid');
    },
  };
}
