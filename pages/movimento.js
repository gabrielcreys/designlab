/* Movimento: molas, prompt com orb (gira → se desfaz), voz, menu que escorre, metal. */
import { spring, prefersReducedMotion } from '../lib/motion.js';
import { metal } from '../lib/metal.js';
import { orb } from '../lib/orb.js';
import { voiceGlow } from '../lib/voice.js';
import { cena, MAT } from '../cena.js';

export function mount(ctx) {
  const host = document.querySelector('[data-page="movimento"]');
  const $ = s => host.querySelector(s), $$ = s => [...host.querySelectorAll(s)];

  const scene = cena($('.cartaz'), { gravity: true, pose: ({ U, narrow }) => ({ x: 0, y: 0, R: U * (narrow ? .115 : .098), k: .3, mat: MAT.mercurio, wobble: .012, lift: 1.3, shadow: .8 }) });

  // monte a sua mola: resposta (s) e quique viram rigidez e amortecimento
  const mf = $('.mola'), mBall = $('.mola-ball'), mPath = $('.mola-path');
  let mCss = '', side = false, mAnim = null;
  const build = () => {
    const resp = +mf.resp.value, z = Math.max(.12, 1 - +mf.quique.value), w = 2 * Math.PI / resp;
    const s = spring({ stiffness: w * w, damping: 2 * z * w, mass: 1 });
    const pts = (s.easing.match(/linear\(([^)]+)\)/)?.[1] ?? '0, 1').split(',').map(Number);
    mPath.setAttribute('d', pts.map((y, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1) * 300).toFixed(1)} ${(110 - y * 76).toFixed(1)}`).join(' '));
    mf.querySelector('[data-o=resp]').textContent = `${resp.toFixed(2).replace('.', ',')} s`;
    mf.querySelector('[data-o=quique]').textContent = `${Math.round(mf.quique.value * 100)}%`;
    mCss = `transition: transform ${s.duration}ms ${s.easing};`;
    return s;
  };
  const go = () => {
    const s = build(), far = mBall.parentElement.clientWidth - mBall.offsetWidth - 8, calm = prefersReducedMotion();
    const now = new DOMMatrix(getComputedStyle(mBall).transform).m41; side = !side; mAnim?.cancel();
    mAnim = mBall.animate([{ transform: `translateX(${now}px)` }, { transform: `translateX(${side ? far : 0}px)` }], { duration: calm ? 220 : s.duration, easing: calm ? 'ease-out' : s.easing, fill: 'forwards' });
  };
  const mCopy = async () => { try { await navigator.clipboard.writeText(mCss); ctx.toast('CSS da mola copiado'); } catch { ctx.toast('Não consegui copiar'); } };
  build(); mf.addEventListener('input', build); mf.addEventListener('change', go);
  $('#mola-go').addEventListener('click', go); $('#mola-copy').addEventListener('click', mCopy);

  // molas
  const balls = $$('#springs .ball'), sBtn = $('#springs-btn');
  let out = false;
  const play = () => {
    out = !out;
    sBtn.textContent = out ? 'Voltar' : 'Soltar';
    for (const b of balls) {
      const track = b.parentElement.offsetWidth - b.offsetWidth - 8;
      const [from, to] = out ? [0, track] : [track, 0];
      const s = spring(b.dataset.spring);
      const calm = prefersReducedMotion();
      b.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
        { duration: calm ? 260 : s.duration, easing: calm ? 'cubic-bezier(0.22, 1, 0.36, 1)' : s.easing, fill: 'forwards' });
    }
  };
  sBtn.addEventListener('click', play);

  // prompt: feixe + orb (pensando → se desfaz em nuvem → volta a esfera)
  const form = $('#prompt'), status = $('#prompt-status');
  const o = orb($('#orb'));
  o.setState('idle');
  let timers = [];
  const submit = e => {
    e.preventDefault();
    timers.forEach(clearTimeout); timers = [];
    form.removeAttribute('data-paused'); o.setState('thinking'); status.textContent = 'Montando o roteiro…';
    timers.push(setTimeout(() => { form.setAttribute('data-paused', ''); o.setState('scatter'); status.textContent = 'Roteiro pronto · 6 cenas'; }, 3200));
    timers.push(setTimeout(() => o.setState('idle'), 5200));
  };
  form.addEventListener('submit', submit);

  // voz
  const listen = $('#listen'), label = $('#listen-label'), micBtn = $('#voice-mic');
  const v = voiceGlow(listen);
  const sim = () => { v.stop(); micBtn.textContent = 'Usar o microfone'; v.simulate(); };
  const mic = async () => {
    if (v.listening) { v.stop(); micBtn.textContent = 'Usar o microfone'; label.textContent = 'Ouvindo…'; return; }
    try { await v.listen(); micBtn.textContent = 'Parar'; label.textContent = 'Fale alguma coisa…'; }
    catch { ctx.toast('Sem acesso ao microfone. Use "Ouvir uma frase".'); }
  };
  $('#voice-sim').addEventListener('click', sim);
  micBtn.addEventListener('click', mic);

  // menu que escorre
  const goo = $('#goo'), main = $('#goo-main');
  const toggleGoo = () => {
    const open = goo.classList.toggle('open');
    main.setAttribute('aria-expanded', open);
    main.setAttribute('aria-label', open ? 'Fechar ações' : 'Abrir ações');
    $$('.goo-btn').forEach(b => (b.tabIndex = open ? 0 : -1));
  };
  main.addEventListener('click', toggleGoo);

  // metal
  const metals = $$('.metal-btn').map(b => metal(b, { tone: b.dataset.tone, ring: 6 }));

  return {
    destroy() {
      scene.destroy(); mAnim?.cancel(); mf.removeEventListener('input', build); mf.removeEventListener('change', go);
      $('#mola-go').removeEventListener('click', go); $('#mola-copy').removeEventListener('click', mCopy);
      sBtn.removeEventListener('click', play);
      form.removeEventListener('submit', submit); timers.forEach(clearTimeout); o.destroy();
      v.destroy(); $('#voice-sim').removeEventListener('click', sim); micBtn.removeEventListener('click', mic);
      main.removeEventListener('click', toggleGoo);
      metals.forEach(m => m.destroy());
    },
  };
}
