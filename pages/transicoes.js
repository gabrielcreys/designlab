/* Transições: onda de confirmação, cartão → página (morph), imagem chegando, cortina, dia e noite. */
import { transition, animate } from '../lib/motion.js';
import { cena, MAT } from '../cena.js';
import { toggleTheme, currentTheme } from '../lib/theme.js';
import { wave } from '../lib/wave.js';
import { heart, burst } from '../coracao.js';
import { pixelReveal, paintScene } from '../lib/pixel.js';

const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const payView = (sent, at) => `
  <div class="pay-avatar ${sent ? 'ok' : ''}" ${sent ? 'data-wave-pop' : ''}>${sent ? heart() : 'LC'}</div>
  <p class="pay-to">${sent ? 'Enviado para' : 'Enviando para'} <b>Letícia Cavalcanti</b></p>
  <p class="pay-amount" ${sent ? 'data-wave-pop' : ''}>R$ 1.250,00</p>
  <div class="pay-rows">
    <div><span>De</span>Conta corrente ·· 4821</div>
    <div><span>${sent ? 'Chegou' : 'Chega'}</span>${sent ? `agora, ${at}` : 'em segundos'}</div>
    <div><span>Tarifa</span>Grátis</div>
  </div>
  <button class="btn" data-act="${sent ? 'reset' : 'send'}">${sent ? 'Concluir' : 'Confirmar'}</button>`;

const ALBUMS = [
  { t: 'Maré baixa', d: 'Letícia na praia · 32 itens', art: 'linear-gradient(160deg, oklch(80% 0.09 220), oklch(55% 0.12 240))' },
  { t: 'Cerrado', d: 'Viagem com a Letícia · 58 itens', art: 'linear-gradient(160deg, oklch(86% 0.11 85), oklch(62% 0.14 45))' },
  { t: 'Noite', d: 'Letícia escolhendo o filme até dormir · 21 itens', art: 'linear-gradient(160deg, oklch(45% 0.1 290), oklch(22% 0.05 270))' },
];

export function mount() {
  const host = document.querySelector('[data-page="transicoes"]');
  const $ = s => host.querySelector(s);

  // duas gotas que se separam e se juntam: toda transição é isto
  const scene = cena($('.cartaz'), { pose: ({ t, W, H, U, narrow }) => {
    const s = (1 - Math.cos(t * .75)) / 2, e = s * s * (3 - 2 * s), d = e * (narrow ? 1.0 : 1.5);
    return { x: W * (narrow ? .5 : .56), y: H * (narrow ? .36 : .40), R: U * (narrow ? .19 : .155), mat: MAT.laca, k: .34, lift: 1.5, wobble: .012, drops: [[-d, -d * .16, 1 - e * .22], [d, d * .16, .92 - e * .2]] };
  } });

  // botão → cartão: o mesmo objeto muda de forma, com o texto trocando no meio
  const rb = $('#reserva');
  const RES = {
    a: `<button class="btn btn-accent rv" data-to="b">Reservar mesa</button>`,
    b: `<div class="rv rv-card"><b>Mesa para quantos?</b><div class="rv-row"><button data-to="c">2</button><button data-to="c">4</button><button data-to="c">6</button></div><button class="rv-x" data-to="a">Agora não</button></div>`,
    c: `<div class="rv rv-done"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg><b>Mesa para <i></i>, às 20h</b><button class="rv-x" style="order:9" data-to="a">Desfazer</button></div>`,
  };
  rb.innerHTML = RES.a;
  const onRes = e => {
    const b = e.target.closest('[data-to]'); if (!b) return;
    const many = b.textContent, box = rb.querySelector('.rv'); box.style.viewTransitionName = 'reserva';
    transition(() => { rb.innerHTML = RES[b.dataset.to]; const n = rb.querySelector('i'); if (n) { n.textContent = many; if (many === '2') rb.querySelector('.rv').insertAdjacentHTML('beforeend', `<p class="rv-two">Letícia e companhia ${heart()}</p>`); } rb.querySelector('.rv').style.viewTransitionName = 'reserva'; }, { type: 'morph' })
      .finished.finally(() => { burst(rb.querySelector('.rv-two .heart'), 7); const n = rb.querySelector('.rv'); if (n) n.style.viewTransitionName = ''; rb.querySelector('button')?.focus({ preventScroll: true }); });
  };
  rb.addEventListener('click', onRes);

  // lista que se organiza: cada linha viaja do lugar antigo para o novo (FLIP)
  const ITEMS = [['Pão de queijo', 9, 4], ['Café coado', 7, 2], ['Bolo de fubá', 12, 1], ['Suco de caju', 11, 3]];
  const ul = $('#ordem'), tabs2 = $('#ordem-por');
  ul.innerHTML = ITEMS.map(([n, p, m]) => `<li data-n="${n}" data-p="${p}" data-m="${m}"><b>${n}</b><span>${m} min</span><em>R$ ${p}</em></li>`).join('');
  const onSort = e => {
    const k = e.target.value, lis = [...ul.children], old = new Map(lis.map(li => [li, li.getBoundingClientRect().top]));
    lis.sort((a, b) => k === 'n' ? a.dataset.n.localeCompare(b.dataset.n, 'pt-BR') : a.dataset[k] - b.dataset[k]).forEach(li => ul.append(li));
    lis.forEach((li, i) => { const d = old.get(li) - li.getBoundingClientRect().top; if (d) animate(li, [{ transform: `translateY(${d}px)` }, { transform: 'none' }], { spring: 'smooth', delay: i * 22, fill: 'backwards' }); });
  };
  tabs2.addEventListener('change', onSort);

  // onda
  const pay = $('#pay');
  let busy = false;
  pay.innerHTML = payView(false);
  const onPay = async e => {
    const b = e.target.closest('button[data-act]');
    if (!b || busy) return;
    busy = true;
    const send = b.dataset.act === 'send';
    await wave(pay, { from: b, duration: send ? 1050 : 800, rim: send ? 1200 : 600, update: () => { pay.innerHTML = payView(send, hora()); if (send) setTimeout(() => burst(pay.querySelector('.heart')), 420); } });
    busy = false;
  };
  pay.addEventListener('click', onPay);

  // cartão → página: só o cartão tocado ganha nome (um nome repetido aborta a transição)
  const albums = $('#albums');
  const grid = () => ALBUMS.map((a, i) => `<button class="album" style="--art:${a.art}" data-i="${i}" aria-label="Abrir ${a.t}"><span>${a.t}</span></button>`).join('');
  const detail = i => `<div class="album-detail">
      <div class="art" style="--art:${ALBUMS[i].art}; view-transition-name: album-art"></div>
      <h4 style="view-transition-name: album-title">${ALBUMS[i].t}</h4><p>${ALBUMS[i].d}</p>
      <button class="btn btn-quiet small" data-back="${i}">Voltar</button></div>`;
  const named = () => [...albums.querySelectorAll('.album-detail :is(.art, h4)')];
  albums.innerHTML = grid();
  const onAlbum = e => {
    const a = e.target.closest('.album'), back = e.target.closest('[data-back]');
    if (a) {
      a.style.viewTransitionName = 'album-art';
      a.querySelector('span').style.viewTransitionName = 'album-title';
      transition(() => { albums.innerHTML = detail(+a.dataset.i); }, { type: 'morph' }).finished.then(() => {
        // o nome só vale durante a viagem: se ficasse, a capa flutuaria por cima da próxima troca de aba
        named().forEach(el => (el.style.viewTransitionName = ''));
        albums.querySelector('[data-back]')?.focus();
      });
    }
    if (back) {
      const i = +back.dataset.back;
      const [art, title] = named();
      art.style.viewTransitionName = 'album-art'; title.style.viewTransitionName = 'album-title';
      transition(() => {
        albums.innerHTML = grid();
        const el = albums.querySelector(`[data-i="${i}"]`);
        el.style.viewTransitionName = 'album-art';
        el.querySelector('span').style.viewTransitionName = 'album-title';
      }, { type: 'morph' }).finished.then(() => {
        const el = albums.querySelector(`[data-i="${i}"]`);
        if (el) { el.style.viewTransitionName = ''; el.querySelector('span').style.viewTransitionName = ''; el.focus(); }
      });
    }
  };
  albums.addEventListener('click', onAlbum);

  // imagem chegando: começa quando entra na tela
  const cv = $('#pixel');
  const px = pixelReveal(cv, paintScene(640, 420));
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { px.play(); io.disconnect(); } }, { threshold: 0.4 });
  io.observe(cv);
  const replayPx = () => px.play();
  $('#pixel-btn').addEventListener('click', replayPx);

  // cortina
  const art = $('.curtain-art');
  const replay = () => { art.classList.remove('play'); void art.offsetWidth; art.classList.add('play'); };
  $('#curtain-btn').addEventListener('click', replay);
  replay();

  // dia e noite
  const t2 = $('#theme-2');
  const label = () => (t2.textContent = currentTheme() === 'dark' ? 'Acender a luz' : 'Apagar a luz');
  const onT2 = async e => { await toggleTheme(e); label(); };
  t2.addEventListener('click', onT2);
  document.documentElement.addEventListener('themechange', label);
  label();

  return {
    destroy() {
      scene.destroy(); rb.removeEventListener('click', onRes); tabs2.removeEventListener('change', onSort);
      pay.removeEventListener('click', onPay); albums.removeEventListener('click', onAlbum);
      px.destroy(); io.disconnect(); $('#pixel-btn').removeEventListener('click', replayPx);
      $('#curtain-btn').removeEventListener('click', replay);
      t2.removeEventListener('click', onT2); document.documentElement.removeEventListener('themechange', label);
    },
  };
}
