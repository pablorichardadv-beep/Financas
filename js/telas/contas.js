// Carteira: onde está o seu dinheiro — contas, cartões, caixinhas, empréstimos e honorários a receber.
import { esc, icone, folha } from '../ui.js';
import { reais, dataBR, hojeISO } from '../format.js';
import * as D from '../domain.js';
import { abrirEditorConta, nomeTipoConta } from './cadastros.js';
import { abrirEditorCaixinha } from './caixinhas.js';
import { abrirEditorEmprestimo, nomeSentido } from './emprestimos.js';
import { abrirEditorCartao } from './cartoes.js';
import { prepararNovo } from './novo.js';
import { ajuda, ligarAjudas } from '../visual.js';
import { sigla } from './comum.js';

let verZeradas = false;

export default function contas(ctx, args = []) {
  const d = ctx.dados;
  const hoje = hojeISO();
  const g = D.saldoGeral(d);
  const sc = D.saldosContas(d);
  const ativas = d.contas.filter((c) => !c.arquivada);
  const arquivadas = d.contas.filter((c) => c.arquivada);
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

  const linhaConta = (c) => `<button class="linha item" data-conta="${esc(c.id)}">${sigla(c.nome, c.id)}<span class="t"><b>${esc(c.nome)}</b><small>${esc(nomeTipoConta(c.tipo))}</small></span>
    <span class="v ${sc[c.id] < 0 ? 'verm' : ''}">${reais(sc[c.id] || 0)}</span></button>`;
  const ordemCx = (a, b) => a.banco.localeCompare(b.banco, 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR');
  const limiteRend = D.somarDias(hoje, -30);
  const linhaCx = (c) => {
    const r = D.resumoCaixinha(d, c.id);
    const parada = r.saldo > 0 && (!r.atualizadoEm || r.atualizadoEm < limiteRend);
    const nome = c.nome === 'Caixinha' ? `Caixinha ${c.banco}` : c.nome;
    return `<a class="linha item" href="#/caixinha/${esc(c.id)}">${sigla(c.nome === 'Caixinha' ? c.banco : c.nome, c.id)}<span class="t"><b>${esc(nome)}</b><small class="${parada ? 'ouro' : ''}">${esc(c.nome === 'Caixinha' ? 'toque para dar um nome pelo motivo' : c.banco)}${r.atualizadoEm ? ` · rendimento em ${dataBR(r.atualizadoEm)}` : ''}</small></span>
      <span class="v ${r.saldo < 0 ? 'verm' : ''}">${reais(r.saldo)}</span></a>`;
  };
  const linhaEmp = (e) => {
    const r = D.resumoEmprestimo(d, e);
    const tomado = e.sentido === 'tomado';
    return `<a class="linha item" href="#/emprestimo/${esc(e.id)}">${sigla(e.nome, e.id)}<span class="t"><b>${esc(e.nome)}</b><small>${r.quitado ? 'Quitado' : nomeSentido(e)} · ${tomado ? 'pago' : 'recebido'} ${reais(r.pago)} de ${reais(r.principal)}</small></span>
      <span class="v ${r.saldo < 0 ? 'verm' : ''}">${reais(r.saldo)}</span></a>`;
  };
  const ordemCartao = (a, b) => a.banco.localeCompare(b.banco, 'pt-BR') || a.final.localeCompare(b.final);
  const linhaCartao = (c) => {
    const f = D.faturaDaVezDoCartao(d, c, hoje);
    const dias = D.diasAte(hoje, f.vencimento);
    const quando = f.pendente <= 0 ? 'Nada a pagar' : dias < 0 ? `venceu há ${plural(-dias, 'dia', 'dias')}` : dias === 0 ? 'vence hoje' : `vence em ${plural(dias, 'dia', 'dias')}`;
    return `<a class="linha item" href="#/cartao/${esc(c.id)}">${sigla(c.banco, c.id)}<span class="t"><b>${esc(c.banco)} ${esc(c.bandeira)} ••${esc(c.final)}</b><small class="${f.pendente > 0 && dias <= 7 ? (dias < 0 ? 'verm' : 'ouro') : ''}">Fatura ${dataBR(f.vencimento)} · ${quando}${c.arquivado ? ' · arquivado' : ''}</small></span>
      <span class="v ${f.pendente ? 'verm' : ''}">${reais(f.pendente)}</span></a>`;
  };
  const cxAtivas = d.caixinhas.filter((c) => !c.arquivada).sort(ordemCx);
  const empAtivos = d.emprestimos.filter((e) => !e.arquivada);
  const cartoesAtivos = d.cartoes.filter((c) => !c.arquivado).sort(ordemCartao);
  const cartoesArq = d.cartoes.filter((c) => c.arquivado).sort(ordemCartao);
  const arqOutros = [...d.caixinhas.filter((c) => c.arquivada).sort(ordemCx).map(linhaCx), ...d.emprestimos.filter((e) => e.arquivada).map(linhaEmp)];
  const faturasAbertas = cartoesAtivos.reduce((s, c) => s + D.faturaDaVezDoCartao(d, c, hoje).pendente, 0);

  const pf = ativas.filter((c) => c.tipo !== 'conta_pj');
  const pj = ativas.filter((c) => c.tipo === 'conta_pj');
  const zeradas = ativas.filter((c) => !(sc[c.id] || 0));
  const mostra = (c) => verZeradas || (sc[c.id] || 0) !== 0;
  const somaDe = (arr) => arr.reduce((s, c) => s + (sc[c.id] || 0), 0);
  const h = D.resumoHonorarios(d, hoje);

  const grupo = (id, titulo, total, linhas, rodape = '', cor = '') => `<section class="card lst" data-res="${id}" aria-label="${esc(titulo)}">
    <div class="cab"><h2>${titulo}</h2><span class="tot ${cor}">${total}</span></div>${linhas}${rodape ? `<div class="pe">${rodape}</div>` : ''}</section>`;

  const html = `
    <header class="topo"><div><h1 class="grande">Carteira</h1><span class="sub">Tudo o que é seu · <b style="color:var(--ink)">${reais(g.total)}</b> ${ajuda('contas')}</span></div>
      <a class="btn-ic" href="#/ajustes" aria-label="Ajustes">${icone.ajustes()}</a></header>
    <div class="atalhos3">
      <button data-transferir>${icone.transferir()}Transferir</button>
      <a href="#/importar">${icone.conferir()}Conferir extrato</a>
      <button data-novo>${icone.mais().replace('width="26" height="26"', 'width="20" height="20"')}Novo</button>
    </div>
    ${grupo('pf', pj.length ? 'Contas pessoais' : 'Contas', reais(somaDe(pf)), pf.filter(mostra).map(linhaConta).join('') || '<p class="vazio" style="padding:8px 0 14px">Nenhuma conta com saldo.</p>',
      `<div class="pe-acoes"><button class="link" data-nova-conta>+ Nova conta</button>${zeradas.length ? `<button class="link" data-zeradas>${verZeradas ? 'Ocultar zeradas' : `${plural(zeradas.length, 'zerada oculta', 'zeradas ocultas')} · mostrar`}</button>` : ''}</div>`)}
    ${pj.length ? grupo('pj', 'Contas PJ', reais(somaDe(pj)), pj.filter(mostra).map(linhaConta).join('') || '<p class="vazio" style="padding:8px 0 14px">Contas PJ zeradas.</p>') : ''}
    ${grupo('cartao', 'Cartões de crédito', faturasAbertas ? `− ${reais(faturasAbertas)}` : reais(0), cartoesAtivos.map(linhaCartao).join('') || '<p class="vazio" style="padding:8px 0 14px">Nenhum cartão.</p>',
      '<button class="link" data-novo-cartao>+ Novo cartão</button>', faturasAbertas ? 'verm' : '')}
    ${grupo('cx', 'Caixinhas', reais(g.caixinhas), cxAtivas.map(linhaCx).join('') || '<p class="vazio" style="padding:8px 0 14px">Nenhuma caixinha.</p>', '<button class="link" data-nova-cx>+ Nova caixinha</button>')}
    ${grupo('emp', 'Empréstimos', reais(g.emprestimo), empAtivos.map(linhaEmp).join('') || '<p class="vazio" style="padding:8px 0 14px">Nenhum empréstimo.</p>', '<button class="link" data-novo-emp>+ Novo empréstimo</button>')}
    ${d.honorarios.length || d.contratos.length ? grupo('hon', 'Honorários a receber', reais(h.aReceber), `<a class="linha item" href="#/honorarios">${sigla('Honorários', 'hon')}<span class="t"><b>${plural(d.contratos.filter((c) => D.resumoContrato(d, c.id).aReceber > 0).length, 'contrato em aberto', 'contratos em aberto')}</b><small class="${h.atrasado ? 'verm' : ''}">${h.atrasado ? `${reais(h.atrasado)} atrasado` : 'Nada atrasado'}</small></span><span class="v">${reais(h.aReceber)}</span></a>`, 'Fica fora do saldo geral até o cliente pagar.', 'verde') : ''}
    ${cartoesArq.length ? `<section class="card lst"><div class="cab"><h2>Cartões arquivados</h2></div>${cartoesArq.map(linhaCartao).join('')}</section>` : ''}
    ${arquivadas.length ? `<section class="card lst"><div class="cab"><h2>Contas arquivadas</h2></div>${arquivadas.map(linhaConta).join('')}</section>` : ''}
    ${arqOutros.length ? `<section class="card lst"><div class="cab"><h2>Caixinhas e empréstimos arquivados</h2></div>${arqOutros.join('')}</section>` : ''}
    <p class="nota" style="text-align:center">Saldo da conta = saldo inicial + lançamentos pagos. Transferências entre contas, caixinhas e empréstimos não mudam o total.</p>`;

  return {
    html,
    montar(raiz) {
      ligarAjudas(raiz);
      if (args[0]) requestAnimationFrame(() => raiz.querySelector(`[data-res="${args[0]}"]`)?.scrollIntoView({ block: 'start' }));
      raiz.querySelector('[data-nova-conta]').onclick = () => abrirEditorConta(ctx, null);
      raiz.querySelector('[data-zeradas]')?.addEventListener('click', () => { verZeradas = !verZeradas; ctx.recarregar(); });
      raiz.querySelector('[data-nova-cx]').onclick = () => abrirEditorCaixinha(ctx, null);
      raiz.querySelector('[data-novo-cartao]').onclick = () => abrirEditorCartao(ctx, null);
      raiz.querySelector('[data-novo-emp]').onclick = () => abrirEditorEmprestimo(ctx, null);
      raiz.querySelector('[data-transferir]').onclick = () => { prepararNovo({ manter: true, tipo: 'transferencia', situacao: 'pago', voltar: { rota: 'contas' } }); ctx.ir('novo'); };
      raiz.querySelector('[data-novo]').onclick = () => {
        const f = folha(`<h2>O que você quer cadastrar?</h2>
          <button class="btn sec" data-n="conta">Conta (banco ou dinheiro)</button>
          <button class="btn sec" data-n="cartao">Cartão de crédito</button>
          <button class="btn sec" data-n="cx">Caixinha</button>
          <button class="btn sec" data-n="emp">Empréstimo</button>`);
        f.el.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => {
          f.fechar();
          ({ conta: () => abrirEditorConta(ctx, null), cartao: () => abrirEditorCartao(ctx, null), cx: () => abrirEditorCaixinha(ctx, null), emp: () => abrirEditorEmprestimo(ctx, null) })[b.dataset.n]();
        }));
      };
      raiz.querySelectorAll('[data-conta]').forEach((b) => (b.onclick = () => abrirEditorConta(ctx, b.dataset.conta)));
    },
  };
}
