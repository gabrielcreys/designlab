/* Na prática: o mesmo repertório em seis ramos, antes e depois, o que dá para entregar e um montador de proposta.
   Todos os negócios são inventados e estão marcados como exemplo. */
import { cena, MAT } from '../cena.js';
import { compare } from '../compare.js';
import { wave } from '../lib/wave.js';
import { animate } from '../lib/motion.js';

const RAMOS = [
  { id: 'clinica', nome: 'Clínica', marca: 'Clínica Aurora', bg: '#dfeae4', fg: '#12241d', ac: '#1f6b50', aci: '#ffffff',
    h: 'Consulta sem fila e sem susto.', q: 'Qual horário fica bom?', op: [['Hoje, 16h', 'Com a Dra. Letícia'], ['Amanhã, 9h', 'Com a Dra. Letícia'], ['Sábado, 10h', 'Com a Dra. Letícia']], cta: 'Marcar consulta', ok: 'Consulta marcada', ok2: 'Chegue 10 min antes',
    pq: [['O horário aparece antes do formulário', 'Quem está com dor quer saber quando, não preencher cadastro.', 'transicoes'], ['Fundo calmo, um verde só', 'A cor forte fica no botão de marcar. Nada disputa com ele.', 'paleta'], ['Confirmação que nasce do toque', 'A pessoa vê que deu certo e não liga para conferir.', 'transicoes']] },
  { id: 'restaurante', nome: 'Restaurante', marca: 'Casa Brasa', bg: '#2a1510', fg: '#f7e9d8', ac: '#f0a03c', aci: '#2a1510',
    h: 'Hoje tem costela de doze horas.', q: 'Mesa para quantos?', op: [['2 pessoas', 'Mesa no salão, 20h'], ['4 pessoas', 'Mesa na varanda, 20h30'], ['6 ou mais', 'Mesa comprida, 19h30']], cta: 'Reservar mesa', ok: 'Mesa reservada', ok2: 'Guardamos por 15 min',
    pq: [['O prato do dia é o título', 'Fome decide rápido. O cardápio inteiro vem depois.', 'inicio'], ['Reserva em um toque', 'Três opções prontas no lugar de um calendário.', 'transicoes'], ['Fundo escuro e quente', 'A cor conta o clima do lugar antes da primeira foto.', 'paleta']] },
  { id: 'loja', nome: 'Loja', marca: 'Ateliê Letícia', bg: '#efe6f2', fg: '#24142b', ac: '#7a2f8f', aci: '#ffffff',
    h: 'A camisa que não amassa na mala.', q: 'Escolha o tamanho', op: [['P', 'Últimas peças'], ['M', 'Sai hoje'], ['G', 'Sai amanhã']], cta: 'Colocar na sacola', ok: 'Está na sacola', ok2: 'Troca grátis por 30 dias',
    pq: [['A promessa é do uso', 'Quem viaja se reconhece na frase. Ficha técnica fica embaixo.', 'estudos'], ['O prazo muda com o tamanho', 'A resposta aparece na hora, sem recarregar.', 'movimento'], ['Peça ampliável', 'O cartão cresce e vira a página do produto.', 'transicoes']] },
  { id: 'imoveis', nome: 'Imóveis', marca: 'Esquina Imóveis', bg: '#dbe6f3', fg: '#0f1c2e', ac: '#1d56b8', aci: '#ffffff',
    h: 'Dois quartos, sol da manhã.', q: 'Quando quer visitar?', op: [['Quinta, 18h', 'Com a corretora Letícia'], ['Sábado, 9h', 'Com a corretora Letícia'], ['Por vídeo', 'Ainda hoje']], cta: 'Agendar visita', ok: 'Visita agendada', ok2: 'Endereço no seu WhatsApp',
    pq: [['Fala do sol, não só da metragem', 'É o que a pessoa vai lembrar quando comparar cinco anúncios.', 'estudos'], ['Visita por vídeo na mesma lista', 'Quem mora longe não precisa explicar nada.', 'transicoes'], ['Fotos que chegam em blocos', 'No 4G, a tela nunca fica vazia.', 'transicoes']] },
  { id: 'juridico', nome: 'Advocacia', marca: 'Cavalcanti Advocacia', bg: '#ece7dc', fg: '#1e1b14', ac: '#5b4420', aci: '#ffffff',
    h: 'Entenda seu caso antes de assinar.', q: 'O assunto é sobre', op: [['Trabalho', 'Resposta da área trabalhista'], ['Família', 'Resposta da área de família'], ['Contrato', 'Resposta da área cível']], cta: 'Contar meu caso', ok: 'Recebemos seu relato', ok2: 'A Dra. Letícia vai ler',
    pq: [['Tom sóbrio, pouco movimento', 'Aqui a calma é o argumento. Só a confirmação se mexe.', 'movimento'], ['Triagem em uma pergunta', 'O caso já chega na área certa.', 'transicoes'], ['Sem promessa de resultado', 'A publicidade da advocacia é informativa. O texto respeita isso.', 'estudos']] },
  { id: 'academia', nome: 'Academia', marca: 'Estúdio Pulso', bg: '#f3d24a', fg: '#1d1802', ac: '#1d1802', aci: '#f3d24a',
    h: 'Quarenta minutos. E pronto.', q: 'Seu melhor horário', op: [['Manhã', 'Com a prof. Letícia, 7h'], ['Almoço', 'Com a prof. Letícia, 12h15'], ['Noite', 'Com a prof. Letícia, 19h']], cta: 'Fazer aula teste', ok: 'Aula reservada', ok2: 'Leve uma garrafa de água',
    pq: [['A frase responde "não tenho tempo"', 'É a desculpa mais comum, então vem primeiro.', 'estudos'], ['Botão que afunda no toque', 'O site tem a energia da aula.', 'movimento'], ['Cor de cartaz', 'Dá para reconhecer do outro lado da rua e no story.', 'paleta']] },
];
const OBJ = {
  vender: ['vender mais pelo celular', 'uma página que leva da primeira frase ao pedido em poucos toques'],
  agendar: ['receber mais agendamentos', 'uma página em que o horário aparece antes do formulário'],
  confianca: ['passar mais confiança', 'uma apresentação com a cara do seu trabalho, clara e sem promessa vazia'],
  equipe: ['organizar o trabalho da equipe', 'um painel simples, com o próximo passo sempre à vista'],
};

const site = (r, i, done) => `
  <div class="ms-top"><b>${r.marca}</b><i aria-hidden="true"></i></div>
  ${done ? `<div class="ms-ok"><span data-wave-pop><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg></span><h4>${r.ok}</h4><p>${r.op[i][0]}. ${r.op[i][1]}.<br>${r.ok2}.</p></div>
    <button class="ms-cta ghost" data-act="back">Voltar</button>`
  : `<h4>${r.h}</h4><p class="ms-q">${r.q}</p>
    <div class="ms-ops">${r.op.map((o, k) => `<button data-op="${k}" aria-pressed="${k === i}">${o[0]}</button>`).join('')}</div>
    <p class="ms-note" aria-live="polite">${r.op[i][1]}</p>
    <button class="ms-cta" data-act="go">${r.cta}</button>`}`;

export function mount(ctx) {
  const host = document.querySelector('[data-page="pratica"]'), $ = s => host.querySelector(s);
  const ac = new AbortController(), on = (t, e, f) => t.addEventListener(e, f, { signal: ac.signal });
  const scene = cena($('.cartaz'), { pose: ({ t, W, H, U, narrow }) => ({ x: W * (narrow ? .68 : .74) + Math.sin(t * .4) * W * .03, y: H * .42 + Math.sin(t * .6) * 8, R: U * (narrow ? .23 : .2), mat: MAT.mercurio, k: .26, wobble: .022 }) });

  // ---- troque o ramo ----
  const phone = $('.phone-screen'), why = $('.ramo-why');
  let r = RAMOS[0], pick = 0, busy = false;
  const skin = () => { for (const k of ['bg', 'fg', 'ac', 'aci']) phone.style.setProperty(`--m-${k}`, r[k]); };
  const paint = done => { skin(); phone.innerHTML = site(r, pick, done); };
  const reasons = () => { why.innerHTML = r.pq.map(([t, d, to]) => `<li><b>${t}</b><span>${d}</span><a href="#${to}">Ver a técnica</a></li>`).join(''); };
  $('.ramos').innerHTML = RAMOS.map((x, i) => `<label><input type="radio" name="ramo" value="${i}" ${i ? '' : 'checked'}><span>${x.nome}</span></label>`).join('');
  paint(false); reasons();
  on($('.ramos'), 'change', async e => {
    r = RAMOS[+e.target.value]; pick = 0; reasons();
    [...why.children].forEach((li, i) => animate(li, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { spring: 'snappy', delay: i * 50 }));
    if (busy) return paint(false);
    busy = true; await wave(phone, { from: phone, duration: 800, rim: 500, update: () => paint(false) }); busy = false;
  });
  on(phone, 'click', async e => {
    const op = e.target.closest('[data-op]'), act = e.target.closest('[data-act]');
    if (op) { pick = +op.dataset.op; phone.querySelectorAll('[data-op]').forEach((b, i) => b.setAttribute('aria-pressed', i === pick)); phone.querySelector('.ms-note').textContent = r.op[pick][1]; }
    if (act && !busy) { busy = true; await wave(phone, { from: act, duration: 950, rim: 900, update: () => paint(act.dataset.act === 'go') }); busy = false; }
  });

  const cmp = compare($('.cmp'));

  // ---- proposta ----
  const form = $('.prop-form'), card = $('.prop-card');
  form.ramo.innerHTML = RAMOS.map((x, i) => `<option value="${i}">${x.nome}</option>`).join('') + '<option value="-1">Outro ramo</option>';
  form.obj.innerHTML = Object.entries(OBJ).map(([k, [t]]) => `<option value="${k}">${t[0].toUpperCase() + t.slice(1)}</option>`).join('');
  const text = () => {
    const neg = form.neg.value.trim() || 'seu negócio', quem = form.quem.value.trim(), [obj, entrega] = OBJ[form.obj.value];
    return `Oi${quem ? `, ${quem}` : ''}! Tudo bem?\n\nPensei numa ideia para ${neg} ${obj}: ${entrega}.\n\nFunciona assim:\n1. Uma conversa curta para entender como vocês atendem hoje.\n2. Eu mostro uma primeira tela funcionando, no celular.\n3. Vocês aprovam, ajustamos e colocamos no ar.\n\nPosso te mostrar um exemplo?`;
  };
  const prop = () => {
    const x = RAMOS[+form.ramo.value], neg = form.neg.value.trim() || 'Seu negócio', [obj, entrega] = OBJ[form.obj.value];
    card.style.setProperty('--m-bg', x?.bg ?? '#ebe6da'); card.style.setProperty('--m-fg', x?.fg ?? '#17171a'); card.style.setProperty('--m-ac', x?.ac ?? '#17171a');
    const put = (s, t) => { card.querySelector(s).textContent = t; };
    put('.pc-for', `Proposta para ${neg}`); put('.pc-title', `Para ${obj}.`); put('.pc-body', `${entrega[0].toUpperCase() + entrega.slice(1)}.`);
    $('#prop-wa').href = `https://wa.me/?text=${encodeURIComponent(text())}`;
  };
  on(form, 'input', prop); on(form, 'submit', e => e.preventDefault()); prop();
  on($('#prop-copy'), 'click', async () => { try { await navigator.clipboard.writeText(text()); ctx.toast('Mensagem copiada'); } catch { ctx.toast('Não consegui copiar. Use o botão do WhatsApp.'); } });

  return { destroy() { scene.destroy(); cmp.destroy(); ac.abort(); } };
}
