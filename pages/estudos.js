/* Estudos: índice e leitor dentro do site (#estudos/<arquivo>), com sumário que acompanha a leitura. */
import { markdown } from '../lib/markdown.js';
import { transition } from '../lib/motion.js';
import { cena } from '../cena.js';
import { escala, levaAte, zeraZoom } from '../zoom.js';

export const STUDIES = [
  ['01-liquid-glass', '01', 'Vidro líquido', 'Como a borda dobra a luz, e o que fazer onde o navegador não deixa.'],
  ['02-transicoes-libraries-dev', '02', 'As transições do vídeo', 'Como cada efeito do vídeo funciona por dentro, quadro a quadro.'],
  ['03-motion-principios', '03', 'Princípios de movimento', 'Curvas, molas, tempos e as regras de quem faz isso em produção.'],
  ['04-anti-cara-de-ia', '04', 'Sem cara de IA', 'Os vícios que denunciam "feito por IA" e o que fazer no lugar.'],
  ['05-estilo-apple', '05', 'Estilo Apple', 'Tipografia, cor, materiais, raios e ritmo, sem copiar ninguém.'],
  ['06-video-e-roteiro', '06', 'Vídeo e roteiro', 'Movimento em filme de produto: tempo de leitura, cortes, som.'],
  ['07-landing-proposta-app', '07', 'Landing, proposta, app', 'Por onde começar e o que conferir antes de entregar.'],
  ['08-espaco-e-layout', '08', 'Espaço e layout', 'A nossa escala, comparada com a de seis sistemas grandes.'],
  ['fontes', '—', 'Fontes', 'Posts, repositórios e licenças conferidas.'],
];
const cache = new Map();
const load = f => cache.get(f) ?? cache.set(f, fetch(`./estudos/${f}.md`).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })).get(f);

export function mount(ctx, sub) {
  const view = document.querySelector('#study-view');
  const poster = document.querySelector('[data-page="estudos"] .cartaz');
  let io = null, alive = true, scene = null;
  // o cartaz só existe no índice; dentro de um estudo, o texto começa logo
  function head(reading) {
    poster.hidden = reading; document.querySelector('[data-page="estudos"]').classList.toggle('is-reading', reading);
    if (reading) { scene?.destroy(); scene = null; }
    else scene ??= cena(poster, { pose: ({ t, W, H, U, narrow }) => ({ x: W * (.5 + Math.sin(t * .32) * (narrow ? .22 : .3)), y: H * (narrow ? .40 : .42), R: U * (narrow ? .21 : .17), lift: 1.45, orbit: .16, wobble: .008 }) });
  }

  const index = () => `<ul class="studies">${STUDIES.map(([f, n, t, d]) =>
    `<li><a href="#estudos/${f}"><small>${n}</small><b>${t}</b><span>${d}</span></a></li>`).join('')}</ul>`;

  async function reader(file) {
    const meta = STUDIES.find(s => s[0] === file);
    if (!meta) return index();
    const src = await load(file);
    const { html, toc } = markdown(src);
    const i = STUDIES.indexOf(meta), next = STUDIES[i + 1];
    return `<div class="reader">
      <nav class="reader-toc" aria-label="Neste estudo">
        <a class="reader-back" href="#estudos">← Todos os estudos</a>
        <ol>${toc.filter(t => t.level === 2).map(t => `<li><a href="#${t.id}" data-toc="${t.id}">${t.text}</a></li>`).join('')}</ol>
      </nav>
      <article class="md">${html}
        ${next ? `<a class="next-card" href="#estudos/${next[0]}"><small>Próximo estudo</small><b>${next[2]}</b><span aria-hidden="true">→</span></a>` : ''}
      </article></div>`;
  }

  // âncoras do sumário rolam sem trocar o hash (o hash é da rota)
  const onClick = e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    if (id.startsWith('estudos') || ['inicio', 'vidro', 'transicoes', 'movimento', 'paleta', 'pratica'].includes(id)) return;
    const el = document.getElementById(id);
    if (el) { e.preventDefault(); if (escala() > 1) levaAte(el); else el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  };
  view.addEventListener('click', onClick);

  function spy() {
    io?.disconnect();
    const links = [...view.querySelectorAll('[data-toc]')];
    if (!links.length) return;
    io = new IntersectionObserver(es => {
      for (const e of es) if (e.isIntersecting) links.forEach(l => l.toggleAttribute('aria-current', l.dataset.toc === e.target.id));
    }, { rootMargin: '-20% 0px -70% 0px' });
    view.querySelectorAll('.md h2[id]').forEach(h => io.observe(h));
  }

  async function route(s, animated) {
    let html;
    try { html = s ? await reader(s) : index(); }
    catch { html = `<p class="demo-note">Não consegui abrir este estudo. Rode o site com <code>python tools/serve.py</code>.</p>${index()}`; }
    if (!alive) return;
    const swap = () => { zeraZoom(); view.innerHTML = html; head(!!s && !!STUDIES.find(x => x[0] === s)); ctx.tint(); scrollTo({ top: 0, behavior: 'instant' }); spy(); };
    animated ? transition(swap, { type: 'swap' }) : swap();
  }
  route(sub, false);

  return {
    route: s => route(s, true),
    destroy() { alive = false; scene?.destroy(); io?.disconnect(); view.removeEventListener('click', onClick); },
  };
}
