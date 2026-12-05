import { icone, esc, aviso } from '../ui.js';
import { definirMeta } from '../db.js';
import { abrirEditorConta } from './cadastros.js';
import { reais, num, hojeISO, mesAtual, mesLongo, saudacaoData } from '../format.js';
import * as D from '../domain.js';
import { nomes, linhaItem } from './comum.js';
import { abrirDetalhe } from './detalhe.js';
import { ajuda, ligarAjudas } from '../visual.js';
import { pendentesDoMes, mostrarMesNaLista } from './lancamentos.js';

const DIAS_SEM_BACKUP = 7;

function diasDesde(iso) {
  return iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : null;
}

/** Hoje: o que precisa de você e o que vence nos próximos 7 dias. */
export function hoje(ctx) { return telaInicial(ctx, true); }

export default function inicio(ctx) { return telaInicial(ctx, false); }

function telaInicial(ctx, ehHoje) {
  const d = ctx.dados;
  const hoje = hojeISO();
  const mes = mesAtual();
  const g = D.saldoGeral(d);
  const n = nomes(d);
  const semDados = d.contas.length === 0 && d.lancamentos.length === 0;
  const nome = D.primeiroNome(d.meta.nome);
  const ola = nome ? `Olá, ${esc(nome)}` : 'Olá!';

  const refBackup = d.meta.ultimo_backup || d.meta.seed_aplicado;
  const dias = diasDesde(refBackup);
  const faixa = dias !== null && dias >= DIAS_SEM_BACKUP
    ? `<div class="faixa"><span>${d.meta.ultimo_backup ? `Último backup há ${dias} dias.` : 'Você ainda não fez backup.'} Seus dados só existem neste aparelho.</span><button data-backup>Fazer agora</button></div>` : '';

  // "Precisa de você": avisos do dia com ícone e ação
  const ICONE_PEND = (p) => (p.href.startsWith('#/cartao') ? 'cartao' : p.href.startsWith('#/honorarios') ? 'relogio' : p.href.startsWith('#/semcategoria') ? 'etiqueta' : p.href.startsWith('#/contas') ? 'cofre' : 'alerta');
  const pend = D.pendenciasHoje(d, hoje);
  const linhaPend = (p) => {
    const m = p.texto.match(/^(.*?)(: | \()(.*)$/);
    const tit = m ? m[1] : p.texto;
    const sub = m ? (m[2] === ' (' ? m[3].replace(/\)$/, '') : m[3]) : '';
    const pagar = p.href.startsWith('#/cartao') && /vence|venceu/.test(p.texto);
    return `<a class="pend ${p.nivel}" href="${p.href}"><span class="ic-box ${p.nivel === 'verm' ? 'verm' : p.nivel === 'ouro' ? 'ouro' : 'azul'}">${icone[ICONE_PEND(p)]()}</span>
      <span class="t"><b>${esc(tit)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${pagar ? '<span class="pilula">Pagar</span>' : `<span class="seta-d">${icone.dir()}</span>`}</a>`;
  };
  const faixaHoje = `<section class="card lst hoje" aria-label="Precisa de você"><div class="cab"><h2>Precisa de você</h2>${pend.length ? `<span class="rot">${pend.length} ${pend.length === 1 ? 'item' : 'itens'}</span>` : ''}</div>${pend.length
    ? pend.map(linhaPend).join('')
    : '<p class="tudo-ok" style="padding:4px 0 14px">Tudo em dia por aqui. Nada pendente hoje.</p>'}</section>`;

  // próximos 7 dias: contas a pagar/receber e faturas que vencem de hoje até daqui a 7 dias
  const ate = D.somarDias(hoje, 7);
  const prox = [
    ...d.lancamentos.filter((l) => (l.tipo === 'receita' || l.tipo === 'despesa') && D.estaAberto(l) && l.data && l.data >= hoje && l.data <= ate)
      .map((l) => ({ id: l.id, data: l.data, nome: l.descricao || 'Sem descrição', valor: l.valor, entra: l.tipo === 'receita' })),
    ...D.faturasEmAberto(d).filter((f) => f.vencimento >= hoje && f.vencimento <= ate)
      .map((f) => ({ id: `f:${f.cartao.id}:${f.mes}`, data: f.vencimento, nome: `Fatura ${f.cartao.banco} ${f.cartao.bandeira}`, valor: f.pendente, entra: false })),
  ].sort((a, b) => a.data.localeCompare(b.data));
  const MES3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const proximos = `<section class="card lst" aria-label="Próximos 7 dias"><div class="cab"><h2>Próximos 7 dias</h2><a class="link" href="#/lancamentos">Ver tudo</a></div>
    ${prox.length ? prox.slice(0, 6).map((x) => `<button class="linha item" data-id="${esc(x.id)}"><span class="dia-box"><b>${Number(x.data.slice(8))}</b><small>${MES3[Number(x.data.slice(5, 7)) - 1]}</small></span>
      <span class="t"><b>${esc(x.nome)}</b></span><span class="v ${x.entra ? 'verde' : 'verm'}">${x.entra ? '+' : '−'} ${num(x.valor)}</span></button>`).join('')
      : '<p class="vazio" style="padding:8px 0 14px">Nada vence nos próximos 7 dias.</p>'}</section>`;

  const tot = Math.max(1, g.contas + g.caixinhas + g.emprestimo);
  const pc = (v) => `${Math.max(0, Math.round((v / tot) * 100))}%`;
  const inicial = nome ? esc(nome.charAt(0).toUpperCase()) : icone.ajustes();

  const vazioHtml = `
    <header class="topo"><div><span class="sub">${saudacaoData()}</span><span class="tit">${ola}</span></div>
      <a class="btn-ic" href="#/ajustes" aria-label="Ajustes">${icone.ajustes()}</a></header>
    <section class="card"><h2>Vamos começar</h2>
      <div class="campo"><label for="nome-novo">Seu nome</label><input id="nome-novo" autocomplete="given-name" autocapitalize="words" placeholder="Como quer ser chamado" value="${esc(d.meta.nome || '')}"></div>
      <p class="nota">Primeira vez usando? Toque em <b>Começar do zero</b>: o app cria categorias básicas e a conta Carteira; depois você cadastra suas contas de banco com o saldo de hoje.</p>
      <button class="btn" data-zero>Começar do zero</button>
      <p class="nota">Já tem um backup deste app (ou um arquivo de dados iniciais)? Use o botão abaixo.</p>
      <a class="btn sec" href="#/ajustes" data-ir-backup style="display:flex;align-items:center;justify-content:center">Restaurar backup ou carregar dados iniciais</a></section>`;

  const plural = (q, um, varios) => `${q} ${q === 1 ? um : varios}`;
  const cartoesAtivos = d.cartoes.filter((c) => !c.arquivado);
  const fats = cartoesAtivos.map((c) => ({ c, f: D.faturaDaVezDoCartao(d, c, hoje) })).filter((x) => x.f.pendente > 0);
  const totFat = fats.reduce((s, x) => s + x.f.pendente, 0);
  const empAtivos = d.emprestimos.filter((e) => !e.arquivada);
  const h = D.resumoHonorarios(d, hoje);
  const honAtras = d.honorarios.filter((p) => p.status === 'aberto' && p.vencimento && p.vencimento < hoje).length;
  const qPend = pendentesDoMes(d, mes);
  const tile = (href, cor, ic, tit, val, sub, extra = '', attrs = '') => `<a class="atalho" href="${href}" ${attrs}><span class="at-top"><span class="at-ic ${cor}">${icone[ic]()}</span>${extra}</span>
    <span class="at-txt"><b>${tit}</b>${val ? `<span class="at-val ${cor}">${val}</span>` : ''}<small>${sub}</small></span></a>`;
  const atalhos = `<h2 class="sec-tit">Atalhos</h2>
    <nav class="atalhos" aria-label="Atalhos">
      ${tile('#/hoje', 'azul', 'calendario', 'Hoje', '', pend.length ? `${plural(pend.length, 'item precisa', 'itens precisam')} de você` : 'Tudo em dia', pend.length ? `<span class="at-badge">${pend.length}</span>` : '')}
      ${tile('#/lancamentos', 'cinza', 'movimentos', 'Movimentos', '', qPend ? `${plural(qPend, 'pendente', 'pendentes')} no mês` : 'nada pendente no mês', '', 'data-at-mov')}
      ${tile('#/contas', 'verde', 'carteira', 'Carteira', reais(g.contas), 'saldo em contas')}
      ${tile(cartoesAtivos.length === 1 ? `#/cartao/${esc(cartoesAtivos[0].id)}` : '#/contas/cartao', 'ouro', 'cartao', 'Cartão', cartoesAtivos.length ? reais(totFat) : '', !cartoesAtivos.length ? 'Nenhum cartão' : !fats.length ? 'nada a pagar' : fats.length === 1 ? `fatura ${esc(fats[0].c.banco)} em aberto` : `${fats.length} faturas em aberto`)}
      ${tile(empAtivos.length === 1 ? `#/emprestimo/${esc(empAtivos[0].id)}` : '#/contas/emp', 'roxo', 'emprestimo', 'Empréstimos', empAtivos.length ? reais(Math.abs(g.emprestimo)) : '', !empAtivos.length ? 'Nenhum empréstimo' : g.emprestimo < 0 ? 'a pagar' : 'emprestado a receber')}
      ${tile('#/honorarios', 'lilas', 'balanca', 'Honorários', reais(h.aReceber), 'a receber', honAtras ? `<span class="at-tag">${plural(honAtras, 'atrasado', 'atrasados')}</span>` : '')}
    </nav>`;

  const html = semDados ? vazioHtml : ehHoje ? `
    <header class="topo">
      <div><a class="link" href="#/">‹ Início</a><h1 class="grande">Hoje</h1></div>
      <div class="acoes"><a class="btn-ic" href="#/assistente" aria-label="Assistente: fale ou escreva">${icone.mic()}</a></div>
    </header>
    ${faixaHoje}
    ${proximos}` : `
    <header class="topo">
      <div><span class="sub">${saudacaoData()}</span><span class="tit">${ola}</span></div>
      <div class="acoes"><a class="btn-ic" href="#/assistente" aria-label="Assistente: fale ou escreva">${icone.mic()}</a>
        <a class="avatar" href="#/ajustes" aria-label="Ajustes e perfil">${inicial}</a></div>
    </header>
    ${faixa}
    <section class="saldo inicio" aria-label="Saldo geral">
      <div><div class="eyebrow">Saldo geral ${ajuda('saldoGeral')}</div><div class="valor">${reais(g.total)}</div><span class="saldo-nota">Contas + caixinhas + empréstimos</span></div>
      <div class="grade">
        <a class="aberto-linha" href="#/lancamentos"><span>Em aberto · fica de fora do saldo ${ajuda('emAberto')}</span><span>${g.aberto < 0 ? '−' : '+'} ${reais(Math.abs(g.aberto))}</span></a>
      </div>
    </section>
    ${atalhos}`;

  return {
    html,
    montar(raiz) {
      raiz.querySelectorAll('.item[data-id]').forEach((b) => (b.onclick = () => abrirDetalhe(ctx, b.dataset.id)));
      ligarAjudas(raiz);
      raiz.querySelector('[data-at-mov]')?.addEventListener('click', () => mostrarMesNaLista(mesAtual(), 'pend'));
      raiz.querySelector('[data-backup]')?.addEventListener('click', () => ctx.ir('ajustes'));
      const campoNome = raiz.querySelector('#nome-novo');
      const salvarNome = async () => { const v = campoNome?.value.trim(); if (v && v !== (ctx.dados.meta.nome || '')) await definirMeta('nome', v); };
      raiz.querySelector('[data-ir-backup]')?.addEventListener('click', () => { salvarNome(); });
      raiz.querySelector('[data-zero]')?.addEventListener('click', async (e) => {
        e.currentTarget.disabled = true;
        await salvarNome();
        await definirMeta('seed_aplicado', new Date().toISOString());
        await ctx.gravar(D.opsComecarDoZero());
        aviso('Pronto! Agora cadastre sua primeira conta de banco com o saldo de hoje.');
        ctx.ir('contas');
        setTimeout(() => abrirEditorConta(ctx, null), 350);   // já abre o cadastro da primeira conta
      });
    },
  };
}
