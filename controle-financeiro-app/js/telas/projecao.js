// Planejar · Próximos meses: saldo previsto nas contas mês a mês.
import { esc } from '../ui.js';
import { reais, num, hojeISO, mesLongo, mesNome } from '../format.js';
import * as D from '../domain.js';
import { ajuda, ligarAjudas } from '../visual.js';
import { abasLink } from './comum.js';

const MES3 = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export default function projecao(ctx) {
  const d = ctx.dados;
  const hoje = hojeISO();
  const meses = D.projecaoMeses(d, hoje, 6);
  const inicial = D.totalContas(d);
  const ult = meses[meses.length - 1];
  const max = Math.max(1, ...meses.map((m) => Math.abs(m.saldoFinal)));
  const mil = (v) => `${(v / 100000).toFixed(1).replace('.', ',')} mil`;
  const proximo = D.somarMesFatura(hoje.slice(0, 7), 1);
  const temFixasNoProximo = d.lancamentos.some((l) => l.tipo === 'despesa' && D.estaAberto(l) && D.mesDoLanc(l) === proximo);
  const dif = ult.saldoFinal - inicial;

  const html = `
    <header class="topo"><h1 class="grande">Planejar</h1></header>
    ${abasLink([['#/mes', 'Este mês'], ['#/projecao', 'Próximos meses']], '#/projecao')}
    <section class="card" aria-label="Saldo previsto nas contas">
      <div><span class="rot" style="font-size:12px;font-weight:600">Saldo previsto em ${esc(mesNome(ult.mes).split(' ')[0].toLowerCase())} ${ajuda('projecao')}</span>
        <b class="num grande-num ${ult.saldoFinal < 0 ? 'verm' : ''}" style="display:block">${reais(ult.saldoFinal)}</b>
        <span class="${dif < 0 ? 'verm' : 'verde'}" style="font-size:12.5px;font-weight:600">${dif < 0 ? '−' : '+'} ${reais(Math.abs(dif))} sobre hoje (${reais(inicial)} nas contas)</span></div>
      <div class="colunas" role="img" aria-label="Saldo previsto mês a mês">${meses.map((m, i) => `<div><small>${mil(m.saldoFinal)}</small><i class="${m.saldoFinal < 0 ? 'neg' : i === meses.length - 1 ? 'ult' : ''}" style="height:${Math.max(3, Math.round((Math.abs(m.saldoFinal) / max) * 100))}%"></i></div>`).join('')}</div>
      <div class="eixo">${meses.map((m) => `<span>${MES3[Number(m.mes.slice(5)) - 1]}</span>`).join('')}</div>
    </section>
    <section class="card lst tabela-proj" aria-label="Mês a mês">
      <div class="lin cab2"><span>MÊS</span><span>ENTRA</span><span>SAI</span><span>FICA</span></div>
      ${meses.map((m) => `<div class="lin proj" data-proj="${m.mes}"><span style="font-weight:600">${esc(mesLongo(m.mes).split(' de ')[0])}</span><span class="verde">${m.entradas ? num(m.entradas) : '—'}</span><span class="verm">${m.saidas ? num(m.saidas) : '—'}</span><b class="${m.saldoFinal < 0 ? 'verm' : ''}" style="text-align:right">${num(m.saldoFinal)}</b></div>`).join('')}
      <p class="pe">Parte do saldo das contas hoje e soma o que já está lançado como “a receber” e “a pagar”, as parcelas de honorários e as faturas. Gastos do dia a dia ainda não lançados não aparecem.</p>
    </section>
    <a class="cta-tracejado" href="#/copiar"><span class="t"><b>${temFixasNoProximo ? `Preparar ${esc(mesNome(proximo).split(' ')[0].toLowerCase())}` : `${esc(mesNome(proximo).split(' ')[0])} está sem contas fixas`}</b><small>Copie aluguel, financiamento, plano de saúde… do mês anterior</small></span><span class="pilula">Copiar</span></a>`;
  return { html, montar(raiz) { ligarAjudas(raiz); } };
}
