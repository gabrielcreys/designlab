/* Workspace: o que é, um dia dentro dela, quem faz o quê e como a mesma estrutura serve a outros ramos.
   O fluxo vem da orquestração real; os pedidos e as respostas são simulados e estão marcados assim. */
import { cena, MAT } from '../cena.js';
import { animate, prefersReducedMotion } from '../lib/motion.js';
import { heart, HEART, burst } from '../coracao.js';

const DIA = [
  { b: 'Faz um carrossel', eu: 'Faz um carrossel pra clínica sobre protetor solar', ela: 'Quem vai ler: paciente que já trata ou quem nunca foi?', eu2: 'Quem nunca foi',
    faz: ['Lê a sua voz antes de escrever', 'Abre o estudo do nicho da clínica', 'Escreve o gancho, as telas e a legenda', 'Um revisor confere se soa como você'], fim: 'Carrossel pronto, com legenda. A arte é com você, Letícia.' },
  { b: 'O que está em alta?', eu: 'O que está em alta essa semana?', ela: 'Pesquisa completa gasta mais. Quer a completa ou a leve?', eu2: 'A leve',
    faz: ['Procura o que mudou no seu nicho', 'Guarda o link e a data de cada achado', 'Traz ideias de fora do nicho, marcadas como aposta'], fim: 'Pauta da semana na mesa. Nenhuma ideia sem fonte.' },
  { b: 'Acharam caro', eu: 'A cliente achou caro, e agora?', ela: 'Quer manter o preço ou mudar o que entra no pacote?', eu2: 'Manter',
    faz: ['Abre o histórico do que você já cobrou', 'Não chuta valor sem fonte', 'Escreve a resposta no seu tom'], fim: 'Resposta pronta, sem desconto e sem pedir desculpa.' },
  { b: 'Terminei a arte', eu: 'Terminei a arte, posso postar?', ela: 'Me dá a imagem. Vou chamar alguém que não viu o pedido.', eu2: 'Tá aqui',
    faz: ['Um revisor olha só a arte, sem contexto', 'Compara com o que foi combinado', 'Separa erro de texto e gosto pessoal'], fim: 'Lista curta do que corrigir. Publicar, só quando você disser.' },
  { b: 'Por hoje é só', eu: 'Por hoje é só', ela: 'Guardei o que você corrigiu hoje. Isso já vale para amanhã.', eu2: 'Obrigada',
    faz: ['Anota as correções como regra', 'Resume o que ficou aberto', 'Salva tudo'], fim: 'Amanhã a gente continua daqui. Descansa, Lê', love: true },
];
const RAMO = [
  ['Marketing', 'Faz a pauta da semana', 'Pesquisa, copy e legenda na voz de cada cliente', 'A arte e a hora de publicar'],
  ['Clínica', 'Prepara o recado de quem opera amanhã', 'Orientação clara, com o texto que a equipe já aprovou', 'O que é conduta médica'],
  ['Escritório', 'Monta a proposta daquela reunião', 'Escopo, prazo e próximos passos a partir das anotações', 'O preço e a assinatura'],
  ['Restaurante', 'Chegou peixe, muda o cardápio', 'Cardápio do dia, aviso da equipe e post', 'O prato e o valor'],
  ['Imobiliária', 'Escreve o anúncio desse apartamento', 'Ficha, texto do anúncio e resposta para quem perguntar', 'A visita e a negociação'],
  ['Escola', 'Avisa os pais da reunião', 'Comunicado, lembrete e lista de confirmação', 'O que vai para cada família'],
];

export function mount() {
  const host = document.querySelector('[data-page="workspace"]'), $ = s => host.querySelector(s);
  const ac = new AbortController(), on = (t, e, f) => t.addEventListener(e, f, { signal: ac.signal });
  // sete gotas de laca que batem como um coração
  const scene = cena($('.cartaz'), { pose: ({ t, W, H, U, narrow }) => {
    const c = (t % 1.7) / 1.7, beat = Math.exp(-((c - .12) ** 2) / .0016) * .07 + Math.exp(-((c - .3) ** 2) / .0025) * .045;
    return { x: W * (narrow ? .56 : .76), y: H * (narrow ? .68 : .58), R: U * (narrow ? .215 : .2) * (1 + beat), mat: MAT.laca, ink: [.72, .012, .06], k: .12, lift: 1.5, wobble: .004, drops: HEART };
  } });

  // ---- um dia ----
  const chat = $('.chat'), picks = $('.dia'); let run = 0;
  picks.innerHTML = DIA.map((d, i) => `<label><input type="radio" name="dia" value="${i}" ${i ? '' : 'checked'}><span>${d.b}</span></label>`).join('');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function play(i, now) {
    const id = ++run, d = DIA[i], quick = now || prefersReducedMotion();
    chat.innerHTML = [`<p class="me">${d.eu}</p>`, `<p class="ws">${d.ela}</p>`, `<p class="me">${d.eu2}</p>`,
      `<ul>${d.faz.map(f => `<li><i></i>${f}</li>`).join('')}</ul>`, `<p class="ws fim">${d.fim}${d.love ? ' ' + heart() : ''}</p>`].join('');
    const parts = [...chat.querySelectorAll('p, li')], lis = parts.filter(p => p.matches('li'));
    if (quick) { lis.forEach(l => l.classList.add('ok')); return; }
    parts.forEach(p => { p.style.visibility = 'hidden'; });       // o espaço já é o final: nada pula enquanto a conversa chega
    for (const p of parts) {
      if (id !== run) return;
      p.style.visibility = '';
      animate(p, [{ opacity: 0, transform: 'translateY(12px) scale(.97)' }, { opacity: 1, transform: 'none' }], { spring: 'snappy' });
      if (p.matches('li')) { await wait(430); if (id !== run) return; p.classList.add('ok'); await wait(130); } else await wait(p.matches('.ws') ? 800 : 560);
    }
    if (d.love && id === run) burst(chat.querySelector('.fim .heart'), 7);
  }
  play(0, true);
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); play(+picks.querySelector(':checked').value); } }, { threshold: .35 });
  io.observe(chat);
  on(picks, 'change', e => { io.disconnect(); play(+e.target.value); });

  // ---- outros ramos ----
  const rs = $('.ramos-ws'), out = $('.ramo-ws');
  rs.innerHTML = RAMO.map(([n], i) => `<label><input type="radio" name="rws" value="${i}" ${i ? '' : 'checked'}><span>${n}</span></label>`).join('');
  const paint = i => { const [, a, b, c] = RAMO[i]; out.innerHTML = `<div><dt>A pessoa pede</dt><dd>“${a}”</dd></div><div><dt>A workspace prepara</dt><dd>${b}</dd></div><div><dt>A pessoa decide</dt><dd>${c}</dd></div>`; };
  paint(0);
  on(rs, 'change', e => { paint(+e.target.value); [...out.children].forEach((d, i) => animate(d, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { spring: 'snappy', delay: i * 50, fill: 'backwards' })); });

  return { destroy() { run++; io.disconnect(); scene.destroy(); ac.abort(); } };
}
