/* Vidro: laboratório da gota (palavra, material, quantidade, cor), foto para mandar, e onde o vidro ajuda ou atrapalha. */
import { cena, MAT } from '../cena.js';
import { HEART } from '../coracao.js';
import { compare } from '../compare.js';

const COLORS = [['Céu', '#bcd5ea', '#12161c'], ['Fogo', '#e5432a', '#150705'], ['Noite', '#0d0c1a', '#ecebf5'], ['Osso', '#ebe6da', '#17171a'], ['Mata', '#1d4a39', '#f1ecdc'], ['Sol', '#f3b52f', '#1c1303'], ['Rosa', '#f7c4d0', '#8f1236']];
const LAYOUT = [
  null, null,
  [[-.78, -.2, .72], [.82, .25, .6]],
  [[-.9, -.35, .6], [.2, .55, .56], [.95, -.4, .5]],
  [[-.95, -.45, .54], [.1, -.75, .42], [.95, -.1, .56], [-.1, .65, .5]],
  [[-1.05, -.4, .5], [-.1, -.85, .4], [.95, -.45, .5], [.5, .6, .46], [-.55, .6, .42]],
  [[-1.1, -.55, .44], [0, -.85, .4], [1.1, -.5, .44], [1, .6, .4], [0, .75, .46], [-1, .65, .38]],
  HEART,
];
const state = { word: 'Vidro', mat: 'vidro', n: 1, size: .5, lift: .45, wave: .2, color: 0 };   // lembrado entre visitas à aba

export function mount(ctx) {
  const host = document.querySelector('[data-page="vidro"]'), $ = s => host.querySelector(s);
  const stage = $('.cartaz'), title = $('.lab-word'), form = $('.lab');
  const ac = new AbortController(), on = (t, e, f) => t.addEventListener(e, f, { signal: ac.signal });

  function fit() {   // a palavra sempre ocupa a largura; várias palavras viram linhas
    const lines = (state.word.trim() || 'Vidro').split(/\s+/).slice(0, 3);
    title.replaceChildren(...lines.flatMap((l, i) => i ? [document.createElement('br'), l] : [l]));
    const cs = getComputedStyle(title), x = document.createElement('canvas').getContext('2d');
    x.font = `700 100px ${cs.fontFamily}`;
    const w = Math.max(...lines.map(l => x.measureText(l).width - l.length * 5.6)) / 100;
    title.style.fontSize = `${Math.min(stage.clientWidth * .88 / w, stage.clientHeight * (lines.length === 1 ? .56 : .66 / lines.length), stage.clientHeight * .56)}px`;
  }
  const paint = () => { const [, bg, fg] = COLORS[state.color]; stage.style.backgroundColor = bg; stage.style.color = fg; ctx.tint(); };
  paint(); fit();

  const scene = cena(stage, {
    handle: $('.gota-handle'),
    pose: ({ t, W, H, U, narrow }) => ({
      x: W * (.5 + Math.sin(t * .34) * (state.n > 1 ? .03 : narrow ? .16 : .17)), y: H * (.5 + Math.sin(t * .5) * .02),
      R: U * mix(.13, .33, state.size) * (narrow ? 1.15 : 1), lift: mix(1.12, 2.3, state.lift), wobble: state.wave * .055,
      mat: MAT[state.mat], ink: state.n === 7 ? [.72, .012, .06] : undefined, shadow: state.mat === 'bolha' ? .4 : 1, k: state.n > 1 ? .13 : .2, drops: LAYOUT[state.n],
    }),
  });
  if (!scene.ok) form.classList.add('no-gl');

  // valores do estado nos controles
  form.word.value = state.word === 'Vidro' ? '' : state.word;
  form.mat.value = state.mat; form.n.value = state.n;
  for (const k of ['size', 'lift', 'wave']) form[k].value = state[k];
  $('.lab-colors').innerHTML = COLORS.map(([n, bg], i) => `<label title="${n}"><input type="radio" name="color" value="${i}" ${i === state.color ? 'checked' : ''}><i style="background:${bg}"></i><span class="sr">${n}</span></label>`).join('');
  let wt = 0;
  on(form, 'submit', e => e.preventDefault());
  on(form, 'input', e => {
    const { name, value } = e.target;
    if (name === 'word') { clearTimeout(wt); wt = setTimeout(() => { state.word = value || 'Vidro'; if (/^let[ií]cia/i.test(value.trim()) && state.n !== 7) { state.n = 7; form.n.value = 7; scene.redraw(); } fit(); scene.repaint(); }, 90); return; }
    state[name] = name === 'mat' ? value : +value;
    if (name === 'color') { paint(); scene.colors(); } else scene.redraw();
  });
  on(window, 'resize', () => { fit(); });

  on($('#lab-save'), 'click', async () => {
    const blob = await scene.snapshot(Math.min(3, Math.max(1.5, 1600 / stage.clientWidth)));
    if (!blob) return ctx.toast('Este navegador não deixou gerar a imagem.');
    const file = new File([blob], 'minha-gota.png', { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); } catch {}   // a pessoa pode cancelar
      return;
    }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); ctx.toast('Cartaz salvo nos downloads');
  });

  const cmp = compare($('.cmp'));
  // no exemplo certo, o botão só vira vidro enquanto o dedo está nele
  return { destroy() { scene.destroy(); cmp.destroy(); ac.abort(); clearTimeout(wt); } };
}
const mix = (a, b, t) => a + (b - a) * t;
