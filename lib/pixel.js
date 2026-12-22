/**
 * design-lab · pixel reveal
 * Imagem que "chega": blocos escuros piscando (carregando) → a imagem aparece em células
 * grossas → cada célula se dissolve no seu próprio tempo até ficar nítida.
 * É o efeito "Image" do vídeo do Libraries.dev (21–24 s). Receita (d) de pesquisa/B-github.md
 * (img-fx: grade ~38×38, limiar aleatório por célula em [0.07, 0.93], 2,65 s, easeOutCubic).
 *
 *   import { pixelReveal } from '../lib/pixel.js';
 *   const p = pixelReveal(canvas, source);   // source: <img>, <canvas> ou ImageBitmap
 *   p.play();  p.destroy();
 *
 * Custo: canvas 2D pequeno (a grade) ampliado sem suavização; ~0,2 ms por quadro por ~2,6 s.
 * Modo calmo: fade de 400 ms, sem blocos.
 */
import { prefersReducedMotion } from './motion.js';

export function pixelReveal(canvas, source, { cells = 30, duration = 2650, loading = 650 } = {}) {
  const ctx = canvas.getContext('2d');
  const grid = document.createElement('canvas');
  const g = grid.getContext('2d', { willReadFrequently: false });
  let w = 0, h = 0, dpr = 1, cols = 0, rows = 0, thr = [], raf = 0, t0 = 0;

  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    cols = cells; rows = Math.max(1, Math.round(cells * h / w));
    grid.width = cols; grid.height = rows;
    thr = Array.from({ length: cols * rows }, () => 0.07 + 0.86 * Math.random());
  };
  // a imagem pequena (1 px por célula) dá a cor média de cada bloco
  const small = document.createElement('canvas');
  const sctx = small.getContext('2d');

  function frame(now) {
    const el = now - t0;
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (el < loading) {
      // carregando: blocos escuros com opacidade aleatória (~10 fps)
      const tick = Math.floor(el / 100);
      g.clearRect(0, 0, cols, rows);
      for (let i = 0; i < cols * rows; i++) {
        const a = ((Math.sin(i * 12.9898 + tick * 78.233) * 43758.5453) % 1 + 1) % 1;
        g.fillStyle = `rgba(90,90,96,${0.05 + 0.22 * a})`;
        g.fillRect(i % cols, (i / cols) | 0, 1, 1);
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(grid, 0, 0, canvas.width, canvas.height);
      raf = requestAnimationFrame(frame);
      return;
    }
    const t = Math.min(1, (el - loading) / duration);
    const e = 1 - Math.pow(1 - t, 3);
    // por baixo: a imagem nítida
    ctx.globalAlpha = Math.min(1, e * 3);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    // por cima: as células que ainda não "se dissolveram"
    const src = sctx.getImageData(0, 0, cols, rows).data;
    const img = g.createImageData(cols, rows), d = img.data;
    for (let i = 0; i < cols * rows; i++) {
      const a = Math.max(0, Math.min(1, 0.5 + (thr[i] - e) / 0.14));
      d[i * 4] = src[i * 4]; d[i * 4 + 1] = src[i * 4 + 1]; d[i * 4 + 2] = src[i * 4 + 2]; d[i * 4 + 3] = a * 255;
    }
    g.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(grid, 0, 0, canvas.width, canvas.height);
    if (t < 1) raf = requestAnimationFrame(frame);
  }

  size();
  return {
    play() {
      cancelAnimationFrame(raf);
      size();
      small.width = cols; small.height = rows;
      sctx.drawImage(source, 0, 0, cols, rows);
      if (prefersReducedMotion()) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
        canvas.animate({ opacity: [0, 1] }, { duration: 400, easing: 'ease-out' });
        return;
      }
      t0 = performance.now();
      raf = requestAnimationFrame(frame);
    },
    destroy() { cancelAnimationFrame(raf); },
  };
}

/**
 * Pinta uma cena (paisagem de pôr do sol, sem imagem externa) num canvas fora da tela.
 * Serve de fonte para o pixelReveal sem depender de foto de terceiros.
 */
export function paintScene(w = 640, h = 480) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  const sky = x.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, '#2f4d7a'); sky.addColorStop(0.55, '#e7906b'); sky.addColorStop(1, '#f6d29a');
  x.fillStyle = sky; x.fillRect(0, 0, w, h);
  x.fillStyle = '#fff3d6'; x.beginPath(); x.arc(w * 0.68, h * 0.5, h * 0.09, 0, Math.PI * 2); x.fill();
  const hill = (y0, amp, col, seed) => {
    x.fillStyle = col; x.beginPath(); x.moveTo(0, h);
    for (let i = 0; i <= 64; i++) {
      const px = (i / 64) * w;
      x.lineTo(px, y0 + Math.sin(i * 0.31 + seed) * amp + Math.sin(i * 0.13 + seed * 2) * amp * 1.6);
    }
    x.lineTo(w, h); x.fill();
  };
  hill(h * 0.6, 8, '#7a5a7e', 1);
  hill(h * 0.68, 10, '#4b3d63', 2.4);
  hill(h * 0.78, 12, '#2a2540', 4);
  const sea = x.createLinearGradient(0, h * 0.86, 0, h);
  sea.addColorStop(0, '#1d1b2c'); sea.addColorStop(1, '#0f0e18');
  x.fillStyle = sea; x.fillRect(0, h * 0.86, w, h * 0.14);
  return c;
}
