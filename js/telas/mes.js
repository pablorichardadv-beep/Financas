import { esc, icone } from '../ui.js';
import { seletorMes, ligarSeletorMes, abasLink } from './comum.js';
import { reais, mesAtual, mesNome, mesLongo, dataBR } from '../format.js';
import * as D from '../domain.js';
import { mostrarCategoria } from './lancamentos.js';
import { badgeCat, corCat, barrasMeses, ajuda, ligarAjudas } from '../visual.js';

let mesEscolhido = null;
const cor = (v) => (v < 0 ? 'verm' : 'verde');

export default function mes(ctx) {
  const d = ctx.dados;
  const atual = mesAtual();
  mesEscolhido ||= atual;
  const r = D.resumoMes(d, mesEscolhido);
  const cats = D.despesasPorCategoria(d, mesEscolhido).filter((c) => c.valor > 0);
  const recs = D.receitasPorCategoria(d, mesEscolhido).filter((c) => c.valor > 0);
  const fatura = D.faturaCartao(d, mesEscolhido);
  const faturas = D.faturasDoMes(d, mesEscolhido);
  const catPorId = new Map(d.categorias.map((c) => [c.id, c]));
  const metas = D.metasDoMes(d, mesEscolhido);
  const serie = D.serieMeses(d, mesEscolhido, 6);
  const proximo = D.somarMesFatura(mesEscolhido, 1);
  const pct = (a, b) => (b ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0);
  const pctTxt = (p) => `${Math.round(p * 100)}%`;

  const blocoCategorias = (titulo, lista, rotulo, vazio, tipo) => {
    const tot = lista.reduce((s, c) => s + c.valor, 0);
    return `<section class="card" aria-label="${titulo}"><div class="linha-tit"><h2>${titulo}</h2><b>${reais(tot)}</b></div>
      ${lista.length ? `<div class="pilha" role="img" aria-label="${rotulo}">${lista.map((c) => `<i style="width:${(c.valor / tot) * 100}%;background:${corCat(catPorId.get(c.id))}"></i>`).join('')}</div>
      <div>${lista.map((c) => `<button class="cat-row" data-cat="${esc(c.id || '~sem')}" data-tipo="${tipo}" aria-label="Ver lançamentos de ${esc(c.nome)}"><span class="q" style="background:${corCat(catPorId.get(c.id))}"></span><span class="n">${esc(c.nome)}</span><span class="p">${pctTxt(c.pct)}</span><span class="v">${reais(c.valor)}</span><span class="seta-d">${icone.dir()}</span></button>`).join('')}</div>
      <p class="nota" style="margin:6px 0 0">Toque numa categoria para ver o que foi lançado nela.</p>`
      : `<p class="vazio">${vazio}</p>`}</section>`;
  };

  const html = `
    <header class="topo"><h1 class="grande">Planejar</h1></header>
    ${seletorMes(mesEscolhido, D.mesesDisponiveis(d, atual), atual)}
    ${abasLink([['#/mes', 'Este mês'], ['#/projecao', 'Próximos meses']], '#/mes')}
    <section class="card resumo" aria-label="Resultado do mês">
      <div class="linha-tit"><h2>Resultado do mês ${ajuda('previstas')}</h2><b class="${r.saldo < 0 ? 'verm' : 'azul'}" style="font-size:20px">${r.saldo < 0 ? '−' : '+'} ${reais(Math.abs(r.saldo))}</b></div>
      <div class="res-linha" data-bloco="receitas"><div class="r"><span>Entrou</span><b class="verde">${reais(r.receitas)}</b></div>
        <div class="barra2"><i style="width:${pct(r.recebido, r.receitas)}%;background:var(--green)"></i><i style="width:${100 - pct(r.recebido, r.receitas)}%;background:#A6D9BC"></i></div>
        <div class="l"><span>Recebidas ${reais(r.recebido)}</span><span>A receber ${reais(r.aReceber)}</span></div></div>
      <div class="res-linha" data-bloco="despesas"><div class="r"><span>Saiu</span><b class="verm">${reais(r.despesas)}</b></div>
        <div class="barra2"><i style="width:${pct(r.pagas, Math.max(r.despesas, r.receitas))}%;background:var(--red)"></i><i style="width:${pct(r.aPagar, Math.max(r.despesas, r.receitas))}%;background:#F0A7A0"></i></div>
        <div class="l"><span>Pagas ${reais(r.pagas)}</span><span>A pagar ${reais(r.aPagar)}</span></div></div>
      <div class="dois-mini" data-bloco="saldo"><div><span class="rot">Efetuado (recebido − pago)</span><b class="${cor(r.saldoEfetuado)}">${reais(r.saldoEfetuado)}</b></div>
        <div><span class="rot">Previsto (a receber − a pagar)</span><b class="${cor(r.saldoPrevisto)}">${reais(r.saldoPrevisto)}</b></div></div>
    </section>
    ${blocoCategorias('Para onde foi', cats, 'Despesas por categoria', 'Sem despesas neste mês. Quando você lançar uma despesa, ela aparece aqui por categoria.', 'despesa')}
    ${blocoCategorias('De onde veio', recs, 'Receitas por categoria', 'Sem receitas neste mês. Quando você lançar uma receita, ela aparece aqui por categoria.', 'receita')}
    <section class="card" aria-label="Limites por categoria">
      <div class="linha-tit"><h2>Limites por categoria</h2>${ajuda('meta')}</div>
      ${metas.length ? metas.map((m) => `<div class="meta-linha" data-meta="${esc(m.id)}"><div class="r"><span class="cnome">${badgeCat(catPorId.get(m.id))}${esc(m.nome)}</span><span>${reais(m.gasto)} <span class="rot">de ${reais(m.meta)}</span></span></div>
        <div class="b"><i class="${m.pct > 1 ? 'estourou' : m.pct >= 0.8 ? 'alerta' : ''}" style="width:${Math.min(100, Math.round(m.pct * 100))}%"></i></div>
        <small class="${m.estourou ? 'verm' : ''}">${m.estourou ? `Passou ${reais(-m.restante)} do limite` : `Faltam ${reais(m.restante)} · ${Math.round(m.pct * 100)}% do limite`}</small></div>`).join('')
        : '<p class="nota" style="font-size:13px">Defina quanto quer gastar por mês em cada categoria. A barra avisa quando estiver perto do limite.</p>'}
      <a class="btn sec" href="#/categorias" style="display:flex;align-items:center;justify-content:center">${metas.length ? 'Mudar limites' : 'Criar um limite'}</a>
    </section>
    <a class="card destaque" href="#/copiar"><span class="t"><b>Preparar ${esc(mesNome(proximo).split(' ')[0].toLowerCase())}</b><small>Copie as contas fixas deste mês como “a pagar”</small></span>${icone.dir()}</a>
    ${fatura ? `<section class="card lst" aria-label="Cartão de crédito"><div class="cab"><h2>Faturas dos cartões</h2><span class="tot verm">${reais(fatura)}</span></div>
      ${faturas.map((x) => x.cartao
        ? `<a class="linha" href="#/cartao/${esc(x.cartao.id)}"><span class="sigla" style="--h:25">${esc(x.cartao.banco.slice(0, 2).toUpperCase())}</span><span class="t"><b>${esc(x.cartao.banco)} ••${esc(x.cartao.final)}</b><small>vence em ${dataBR(x.vencimento)} · ${x.status === 'paga' ? 'paga' : x.status === 'antiga' ? 'anterior ao controle' : 'em aberto'}</small></span><span class="v verm">${reais(x.total)}</span></a>`
        : `<div class="linha"><span class="t"><b>Compras sem cartão</b><small>lançadas antes do cadastro dos cartões</small></span><span class="v verm">${reais(x.total)}</span></div>`).join('')}
      <p class="pe">A fatura em aberto entra como “a pagar” do mês. Nas categorias, as compras do cartão contam pela fatura em que vencem.</p></section>` : ''}
    <section class="card" aria-label="Entradas e saídas dos últimos meses">
      <h2>Entradas × saídas · 6 meses</h2>
      ${barrasMeses(serie)}
      <div class="legenda"><span><i class="pt ent"></i>Entradas</span><span><i class="pt sai"></i>Saídas</span></div>
    </section>
    <a class="link" href="#/categorias" style="justify-content:center">Gerenciar categorias ›</a>
`;

  return {
    html,
    montar(raiz) {
      ligarSeletorMes(raiz, mesEscolhido, (m) => { mesEscolhido = m; ctx.recarregar(); });
      ligarAjudas(raiz);
      raiz.querySelectorAll('.cat-row[data-cat]').forEach((b) => (b.onclick = () => { mostrarCategoria(mesEscolhido, b.dataset.cat, b.dataset.tipo); ctx.ir('lancamentos'); }));
    },
  };
}
