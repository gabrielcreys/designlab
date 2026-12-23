/**
 * design-lab · wave
 * Transição "onda" de uma tela para a próxima, saindo do ponto tocado.
 * Inspirada na anatomia da Distortion Waves (Libraries.dev), refeita em DOM + CSS:
 *
 *   1. ANTECIPAÇÃO  (~220ms) a tela "puxa" em direção ao botão (scale 0.985 + translate).
 *   2. FRENTE       um anel colorido (conic-gradient no espectro --wave-*) cresce do toque
 *                   com cubic-bezier(0.22, 1, 0.36, 1): rápido no início, pousa macio.
 *   3. LENTE        na faixa da frente, backdrop-filter borra e satura o que está atrás.
 *   4. REVELAÇÃO    a tela antiga (um clone inerte por cima) ganha um buraco que cresce
 *                   junto com a frente; elementos [data-wave-pop] da tela nova "nascem"
 *                   quando a frente passa por eles (atraso proporcional à distância).
 *   5. ÍRIS         atrás da frente, uma faixa larga desfoca e "irisa" o conteúdo novo
 *                   (blur + saturação + espectro) e se dissolve do centro para fora.
 *   6. ARO          um aro arco-íris contorna o contêiner por ~1,2 s e apaga devagar
 *                   (medido no vídeo do Jakub Antalik: some ~2,3 s depois do toque).
 *
 *   import { wave } from '../lib/wave.js';
 *   await wave(card, { from: button, update: () => render(next) });
 *
 * Requer @property (Chrome 85+, Safari 16.4+, Firefox 128+). Sem ele, ou com
 * movimento reduzido, vira um crossfade simples.
 */
import { prefersReducedMotion, spring } from './motion.js';

let registered = false;
function register() {
  if (registered || !window.CSS?.registerProperty) return registered;
  try {
    CSS.registerProperty({ name: '--wave-r', syntax: '<length>', inherits: true, initialValue: '0px' });
    CSS.registerProperty({ name: '--wave-turn', syntax: '<angle>', inherits: true, initialValue: '0deg' });
  } catch { /* já registrado */ }
  return (registered = true);
}

// Frente: sai sem pressa e pousa macio. A curva antiga (0.22,1,0.36,1) chegava a 90% do raio
// em 287 ms — rápido demais para ser visto (auditoria C#12).
const EASE_FRONT = 'cubic-bezier(0.33, 0, 0.2, 1)';

export async function wave(container, { from, update, duration = 1050, anticipation = 240, pull = 10, rim: rimMs = 1200 } = {}) {
  const box = container.getBoundingClientRect();
  const src = from instanceof Element ? from.getBoundingClientRect() : null;
  const w = container.offsetWidth, h = container.offsetHeight, z = box.width / w || 1;   // z: a página pode estar ampliada
  const x = src ? (src.left + src.width / 2 - box.left) / z : (from?.x ?? w / 2);
  const y = src ? (src.top + src.height / 2 - box.top) / z : (from?.y ?? h);
  const R = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 60;

  // ----- fallback: crossfade -----
  // modo calmo: crossfade visível (a confirmação continua perceptível, só sem viagem)
  if (prefersReducedMotion() || !register()) {
    const a = container.animate({ opacity: [1, 0.15] }, { duration: 120, easing: 'linear', fill: 'forwards' });
    await a.finished; update(); a.cancel();
    await container.animate({ opacity: [0.15, 1] }, { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).finished;
    return;
  }

  container.classList.add('wave-host');
  container.style.setProperty('--wave-x', `${x}px`);
  container.style.setProperty('--wave-y', `${y}px`);

  // 1. antecipação: a tela é puxada para o ponto de toque
  const dx = (x - w / 2) / w * pull, dy = (y - h / 2) / h * pull;
  container.style.transformOrigin = `${x}px ${y}px`;
  await container.animate(
    [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(0.985)` }],
    { duration: anticipation, easing: 'cubic-bezier(0.32, 0, 0.67, 0)', fill: 'forwards' }
  ).finished;

  // 2. congela a tela antiga num clone inerte por cima e troca o conteúdo real
  const ghost = document.createElement('div');
  ghost.className = 'wave-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  for (const child of container.children) if (!child.classList.contains('wave-layer')) ghost.append(child.cloneNode(true));
  const front = document.createElement('div');
  front.className = 'wave-layer wave-front';
  const lens = document.createElement('div');
  lens.className = 'wave-layer wave-lens';
  const rim = document.createElement('div');
  rim.className = 'wave-layer wave-rim';
  const iris = document.createElement('div');
  iris.className = 'wave-layer wave-iris';

  update();
  ghost.classList.add('wave-layer');
  container.append(iris, ghost, lens, front, rim);

  // elementos que "nascem" quando a frente passa
  const pops = [...container.querySelectorAll('[data-wave-pop]')].filter(el => !ghost.contains(el));
  const bouncy = spring('bouncy');
  for (const el of pops) {
    const r = el.getBoundingClientRect();
    const d = Math.hypot((r.left + r.width / 2 - box.left) / z - x, (r.top + r.height / 2 - box.top) / z - y);
    // inverso aproximado da ease-out da frente: chega à distância d em ~ (d/R)^1.8 do tempo
    const delay = Math.pow(Math.min(1, d / R), 1.8) * duration * 0.55;
    el.animate(
      [{ transform: 'scale(0.6)', opacity: 0, filter: 'blur(6px)' }, { transform: 'scale(1)', opacity: 1, filter: 'blur(0)' }],
      { duration: bouncy.duration, easing: bouncy.easing, delay, fill: 'backwards' }
    );
  }

  // solta a antecipação com mola enquanto a frente sai
  const back = container.animate(
    [{ transform: `translate(${dx}px, ${dy}px) scale(0.985)` }, { transform: 'none' }],
    { duration: spring('smooth').duration, easing: spring('smooth').easing }
  );
  container.getAnimations().forEach(a => { if (a !== back && a.effect?.target === container && a.playState === 'finished') a.cancel(); });

  // 3–4. a frente cresce (uma única animação de --wave-r governa clone, lente e anel)
  const grow = container.animate(
    [{ '--wave-r': '0px', '--wave-turn': '0deg' }, { '--wave-r': `${R}px`, '--wave-turn': '140deg' }],
    { duration, easing: EASE_FRONT, fill: 'forwards' }
  );
  // 5. íris: forte enquanto a frente passa, dissolve no fim
  iris.animate([{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: duration + 250, easing: 'ease-out', fill: 'forwards' });
  // 6. aro: acende quando a frente encosta nas bordas e fica ~1,2 s apagando
  const total = duration + rimMs;
  rim.animate(
    [{ opacity: 0, '--wave-turn': '0deg' }, { opacity: 0, offset: 0.22 }, { opacity: 1, offset: 0.42 },
     { opacity: 0.85, offset: 0.6 }, { opacity: 0, '--wave-turn': '200deg' }],
    { duration: total, easing: 'linear', fill: 'forwards' }
  );
  front.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration, fill: 'forwards' });

  await grow.finished;
  ghost.remove(); lens.remove(); front.remove();
  await new Promise(r => setTimeout(r, Math.max(0, rimMs - 250)));
  iris.remove(); rim.remove();
  grow.cancel();
  container.classList.remove('wave-host');
  container.style.transformOrigin = '';
}
