// Peças compartilhadas entre as telas.
import { esc, folha, confirmar, icone } from '../ui.js';
import { badgeCat } from '../visual.js';
import { comSinal, dataCurta, dataBR, reais, num, hojeISO } from '../format.js';
import * as D from '../domain.js';

const mapa = (arr) => new Map(arr.map((x) => [x.id, x]));
export const nomes = (d) => ({ conta: mapa(d.contas), cat: mapa(d.categorias), cx: mapa(d.caixinhas), emp: mapa(d.emprestimos), cartao: mapa(d.cartoes) });

/** Nome de uma ponta da transferência (conta, caixinha ou empréstimo). lado: 'origem' | 'destino'. */
export function nomePonta(l, lado, n) {
  const p = D.ponta(l, lado);
  if (!p) return lado === 'origem' ? '?' : 'Caixinha/outra conta';
  if (p.tipo === 'conta') return n.conta.get(p.id)?.nome || '?';
  if (p.tipo === 'caixinha') return 'Caixinha ' + (n.cx.get(p.id) ? D.rotuloCaixinha(n.cx.get(p.id)) : '');
  return n.emp.get(p.id)?.nome || 'Empréstimo';
}
export const origemTransf = (l, n) => nomePonta(l, 'origem', n);
export const destinoTransf = (l, n) => nomePonta(l, 'destino', n);

export const tituloItem = (l) => l.descricao || (l.tipo === 'transferencia' ? 'Transferência entre contas' : 'Sem descrição');

function tagDe(l) {
  if (l.tipo === 'fatura') return l.data < hojeISO() ? '<span class="tag verm">Atrasada</span>' : '<span class="tag ouro">Em aberto</span>';
  if (l.tipo === 'cartao') return '<span class="tag azul">Cartão</span>';
  if (l.tipo === 'transferencia') return '';
  if (l.situacao === 'aberto' && l.data && l.data < hojeISO()) return '<span class="tag verm">Atrasado</span>';
  if (l.situacao === 'aberto') return `<span class="tag ouro">${l.tipo === 'receita' ? 'A receber' : 'A pagar'}</span>`;
  if (l.situacao === 'atrasado') return '<span class="tag verm">Atrasada</span>';
  if (l.situacao === 'guardar') return '<span class="tag azul">Guardar</span>';
  return '';
}

/** Linha de lançamento usada nas listas. */
export function linhaItem(l, n, { comData = false } = {}) {
  const partes = [];
  if (comData && (l.data || l.data_compra)) partes.push(dataCurta(l.data || l.data_compra));
  if (l.tipo === 'fatura') {
    const c = n.cartao.get(l.cartao_id);
    partes.push(`${c ? `${c.banco} ••${c.final}` : 'Cartão'}`, `vence ${dataBR(l.data).slice(0, 5)}`);
    if (l.fatura_pago > 0) partes.push(`já pago ${reais(l.fatura_pago)}`);
  } else if (l.tipo === 'transferencia') partes.push(`${origemTransf(l, n)} → ${destinoTransf(l, n)}`);
  else {
    const cat = l.categoria && n.cat.get(l.categoria)?.nome;
    if (cat) partes.push(cat);
    if (l.fatura_cartao) partes.push('Pagamento de fatura');
    const cartao = l.tipo === 'cartao' && l.cartao_id && n.cartao.get(l.cartao_id);
    if (cartao) partes.push(`${cartao.banco} ••${cartao.final}`);
    if (l.tipo === 'cartao' && l.recorrencia) partes.push('Recorrente');
    if (l.tipo === 'cartao' && l.valor < 0) partes.unshift('Estorno');
  }
  const credito = l.tipo === 'cartao' && l.valor < 0;   // estorno no cartão: crédito na fatura
  const cor = l.tipo === 'receita' || credito ? 'verde' : l.tipo === 'transferencia' ? 'azul' : 'verm';
  const tag = tagDe(l);
  const emoji = l.tipo === 'fatura' || l.tipo === 'cartao' ? '💳' : l.tipo === 'transferencia' ? '⇄' : null;
  const badge = emoji ? `<span class="cbadge" style="--h:215" aria-hidden="true">${emoji}</span>` : badgeCat(l.categoria ? n.cat.get(l.categoria) : null);
  return `<button class="item" data-id="${esc(l.id)}">${badge}
    <span class="t"><b>${esc(tituloItem(l))}</b><small>${esc(partes.join(' · '))}${tag}</small></span>
    <span class="v ${cor}">${credito ? '+ ' + reais(-l.valor) : comSinal(l.valor, l.tipo)}</span></button>`;
}

/** Rótulo e sinal de um movimento de caixinha ou de empréstimo (para os históricos). */
export const ROTULO_MOV = {
  saldo_inicial: 'Saldo inicial', aporte: 'Aporte', resgate: 'Resgate', rendimento: 'Rendimento',
  principal: 'Empréstimo', pagamento: 'Pagamento',
};

/** Folha com os detalhes de um movimento e a opção de excluir (leva junto o lançamento ligado, se houver). */
export function abrirMovimento(ctx, tabela, m, rotulo, { fluxo = m.valor } = {}) {
  const d = ctx.dados;
  const f = folha(`
    <div><h2>${esc(rotulo)}</h2><p class="rot"><b>${fluxo < 0 ? '− ' : '+ '}R$ ${num(m.valor)}</b> · ${esc(dataBR(m.data))}</p></div>
    ${m.descricao ? `<div class="card" style="gap:0;padding:6px 16px"><div class="item"><span class="rot">Descrição</span><b style="font-size:14.5px">${esc(m.descricao)}</b></div></div>` : ''}
    ${m.lancamento_id ? '<p class="nota">Este movimento também está nos seus lançamentos (saiu ou entrou em uma conta). Ao excluir, o lançamento é excluído junto e o saldo da conta volta ao que era.</p>' : ''}
    <button class="btn perigo" data-excluir>Excluir</button>
    <button class="btn sec" data-fechar>Fechar</button>`);
  f.el.querySelector('[data-fechar]').onclick = f.fechar;
  f.el.querySelector('[data-excluir]').onclick = async () => {
    f.fechar();
    if (!(await confirmar('Excluir este movimento?', m.lancamento_id ? 'O lançamento ligado a ele também será excluído.' : 'Não dá para desfazer.', 'Excluir', true))) return;
    await ctx.gravar(D.opsExcluirMovimento(d, tabela, m));
    ctx.aviso('Movimento excluído');
  };
}

// ---------- peças do layout novo ----------
const MESES_PT = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const rotMes = (m) => `${MESES_PT[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
const somaMes = (m, k) => { const [a, b] = m.split('-').map(Number); const t = a * 12 + b - 1 + k; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; };

/**
 * Seletor de mês: ‹ Novembro 2026 ›. O nome do mês é um select (toque para pular para qualquer mês/ano).
 * meses: lista de 'AAAA-MM' com dados; o seletor cobre do mais antigo até 12 meses à frente.
 */
export function seletorMes(mes, meses, atual) {
  const ini = [...meses, mes, atual].sort()[0];
  const fim = [somaMes(atual, 24), mes].sort().pop();
  const ops = [];
  for (let m = fim; m >= ini; m = somaMes(m, -1)) ops.push(m);
  return `<div class="mes-sel" role="group" aria-label="Mês">
    <button class="mes-nav" data-mes-passo="-1" aria-label="Mês anterior">${icone.esq()}</button>
    <label class="mes-nome"><span>${esc(rotMes(mes))}</span>${icone.dir().replace('<svg', '<svg class="mes-seta"')}
      <select data-f="mes" aria-label="Escolher mês">${ops.map((m) => `<option value="${m}" ${m === mes ? 'selected' : ''}>${rotMes(m)}</option>`).join('')}</select></label>
    <button class="mes-nav" data-mes-passo="1" aria-label="Próximo mês">${icone.dir()}</button>
  </div>`;
}
export function ligarSeletorMes(raiz, mes, aoMudar) {
  raiz.querySelector('.mes-sel select')?.addEventListener('change', (e) => aoMudar(e.target.value));
  raiz.querySelectorAll('[data-mes-passo]').forEach((b) => (b.onclick = () => aoMudar(somaMes(mes, Number(b.dataset.mesPasso)))));
}

/** Controle segmentado (abas). opcoes: [[valor, rótulo]] */
export const segmentado = (opcoes, ativo, attr, rotulo = 'Ver') => `<div class="segm" role="tablist" aria-label="${esc(rotulo)}">${opcoes
  .map(([v, t]) => `<button role="tab" ${attr}="${esc(v)}" aria-selected="${v === ativo}" class="${v === ativo ? 'on' : ''}">${t}</button>`).join('')}</div>`;

/** Abas que são links (para telas diferentes). */
export const abasLink = (opcoes, ativo) => `<nav class="segm" aria-label="Seções">${opcoes
  .map(([href, t]) => `<a href="${href}" class="${href === ativo ? 'on' : ''}" ${href === ativo ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;

/** Selo com as iniciais (ex.: "IT" para Itaú), cor fixa por nome. */
export function sigla(nome, chave = nome) {
  const limpo = String(nome || '?').replace(/caixinha/i, '').trim() || String(nome || '?');
  const p = limpo.split(/\s+/).filter(Boolean);
  const s = (p.length > 1 && p[1].length <= 3 ? p[0][0] + p[1][0] : limpo.slice(0, 2)).toUpperCase();
  const h = [...String(chave)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % 360;
  return `<span class="sigla" style="--h:${h}" aria-hidden="true">${esc(s)}</span>`;
}
