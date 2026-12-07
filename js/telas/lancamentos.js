// Movimentos: um mês por vez, em três abas — Pendentes (a receber / a pagar), Realizados (por dia) e Cartão.
import { esc, folha, icone } from '../ui.js';
import { num, reais, mesAtual, mesNome, mesLongo, dataGrupo, norm } from '../format.js';
import * as D from '../domain.js';
import { nomes, linhaItem, tituloItem, seletorMes, ligarSeletorMes, segmentado } from './comum.js';
import { abrirDetalhe, abrirPagar } from './detalhe.js';
import { abrirPagarFatura } from './cartoes.js';

// O filtro escolhido fica guardado enquanto o app estiver aberto.
const filtro = { mes: null, aba: 'pend', conta: '', cat: '', catTipo: null, busca: '', buscando: false };

/** Faz a lista abrir no mês indicado (usado depois de salvar um lançamento, para ele aparecer). */
export const mostrarMesNaLista = (mes, aba) => { filtro.mes = mes; if (aba) filtro.aba = aba; };
/** Vindo do Planejar: abre o mês já filtrado pela categoria, mostrando tudo o que foi lançado nela. */
export const mostrarCategoria = (mes, cat, tipo) => Object.assign(filtro, { mes, cat: cat || '~sem', catTipo: tipo || null, aba: 'todos', conta: '', busca: '', buscando: false });
const daCategoria = (l) => !filtro.cat || (filtro.cat === '~sem' ? !l.categoria : l.categoria === filtro.cat);

const ehPendente = (l) => (l.tipo === 'receita' || l.tipo === 'despesa' || l.tipo === 'fatura') && D.estaAberto(l);
/** Quantos itens a aba Pendentes mostra num mês (sem filtros). */
export const pendentesDoMes = (d, mes) => D.itensDaLista(d).filter((l) => D.mesDoLanc(l) === mes && ehPendente(l)).length;
const alfabetica = (a, b) => tituloItem(a.l).localeCompare(tituloItem(b.l), 'pt-BR', { sensitivity: 'base', numeric: true }) || a.i - b.i;

export default function lancamentos(ctx) {
  const d = ctx.dados;
  const n = nomes(d);
  const atual = mesAtual();
  filtro.mes ||= atual;
  const busca = norm(filtro.busca || '');

  const doMes = D.itensDaLista(d)
    .map((l, i) => ({ l, i }))
    .filter(({ l }) => D.mesDoLanc(l) === filtro.mes)
    .filter(({ l }) => !filtro.conta || l.conta === filtro.conta || l.conta_origem === filtro.conta || l.conta_destino === filtro.conta)
    .filter(({ l }) => daCategoria(l))
    .filter(({ l }) => !busca || norm(tituloItem(l)).includes(busca));
  const pendentes = doMes.filter(({ l }) => ehPendente(l));
  const realizados = doMes.filter(({ l }) => l.tipo !== 'cartao' && l.tipo !== 'fatura' && !ehPendente(l));
  const cartao = doMes.filter(({ l }) => l.tipo === 'cartao');
  const soma = (arr) => arr.reduce((s, { l }) => s + l.valor, 0);

  // com uma conta escolhida: saldo ao fim de cada dia
  const ext = filtro.conta ? D.extratoConta(d, filtro.conta) : null;
  const porDia = new Map((ext?.dias || []).map((x) => [x.data, x]));
  const sinal = (v) => `${v < 0 ? '−' : '+'} R$ ${num(v)}`;

  const grupo = (chave, titulo, direita, linhas) => `<div class="grupo" data-grupo="${esc(chave)}"><div class="grupo-tit"><b>${esc(titulo)}</b><span class="dir">${direita}</span></div>
    <div class="caixa">${linhas}</div></div>`;
  const linhaPend = (l) => `<div class="item-wrap"><button class="check" data-baixa="${esc(l.id)}" aria-label="${l.tipo === 'receita' ? 'Marcar como recebido' : 'Marcar como pago'}: ${esc(tituloItem(l))}">${icone.dir().replace('<path d="M9 6l6 6-6 6"/>', '<path d="M5 12l5 5 9-10"/>')}</button>${linhaItem(l, n)}</div>`;

  if (filtro.aba === 'todos' && !filtro.cat) filtro.aba = 'pend';
  const nomeCat = filtro.cat === '~sem' ? 'Sem categoria' : n.cat.get(filtro.cat)?.nome || 'Categoria';
  let corpo = '';
  if (filtro.aba === 'todos') {
    const itens = D.lancamentosDaCategoria(d, filtro.mes, filtro.cat, filtro.catTipo).map((l, i) => ({ l, i }))
      .filter(({ l }) => !filtro.conta || l.conta === filtro.conta)
      .filter(({ l }) => !busca || norm(tituloItem(l)).includes(busca));
    const entra = filtro.catTipo === 'receita' || (!filtro.catTipo && d.categorias.find((c) => c.id === filtro.cat)?.tipo === 'receita');
    const sinalV = (v) => `${entra ? '+' : '−'} R$ ${num(v)}`;
    const pend = itens.filter(({ l }) => l.tipo !== 'cartao' && ehPendente(l)).sort(alfabetica);
    const feitos = itens.filter(({ l }) => l.tipo !== 'cartao' && !ehPendente(l)).sort((a, b) => (b.l.data || '').localeCompare(a.l.data || '') || b.i - a.i);
    const comp = itens.filter(({ l }) => l.tipo === 'cartao').sort((a, b) => (b.l.data_compra || '').localeCompare(a.l.data_compra || '') || b.i - a.i);
    const mesTxt = mesLongo(filtro.mes).split(' de ')[0].toLowerCase();
    corpo = `<section class="card cat-total" aria-label="Total da categoria"><span class="rot">${esc(nomeCat)} · ${esc(mesTxt)}</span><b class="${entra ? 'verde' : 'verm'}">${reais(soma(itens))}</b><small>${itens.length} ${itens.length === 1 ? 'lançamento' : 'lançamentos'}${filtro.conta || busca ? ' (com o filtro aplicado)' : ''}</small></section>
      ${pend.length ? grupo('~pend', entra ? 'A RECEBER' : 'A PAGAR', sinalV(soma(pend)), pend.map(({ l }) => linhaPend(l)).join('')) : ''}
      ${feitos.length ? grupo('~feitos', entra ? 'RECEBIDOS' : 'PAGOS', sinalV(soma(feitos)), feitos.map(({ l }) => linhaItem(l, n, { comData: true })).join('')) : ''}
      ${comp.length ? grupo('~cartao', `NO CARTÃO · FATURA ${mesNome(filtro.mes).toUpperCase()}`, sinalV(soma(comp)), comp.map(({ l }) => linhaItem(l, n, { comData: true })).join('')) : ''}
      ${itens.length ? '' : `<p class="vazio">Nada lançado em ${esc(nomeCat)} neste mês.</p>`}`;
  } else if (filtro.aba === 'pend') {
    const rec = pendentes.filter(({ l }) => l.tipo === 'receita').sort(alfabetica);
    const pag = pendentes.filter(({ l }) => l.tipo !== 'receita').sort(alfabetica);
    corpo = `<div class="resumo2"><div><span class="rot">A receber</span><b class="verde">+ ${num(soma(rec))}</b></div><div><span class="rot">A pagar</span><b class="verm">− ${num(soma(pag))}</b></div></div>
      ${rec.length ? grupo('~receber', 'A RECEBER', `<span class="verde">+ R$ ${num(soma(rec))}</span>`, rec.map(({ l }) => linhaPend(l)).join('')) : ''}
      ${pag.length ? grupo('~pagar', 'A PAGAR', `<span class="verm">− R$ ${num(soma(pag))}</span>`, pag.map(({ l }) => linhaPend(l)).join('')) : ''}
      ${rec.length || pag.length ? '<p class="nota" style="text-align:center">Toque no círculo para marcar como pago ou recebido.</p>' : `<p class="vazio">Nada pendente em ${esc(mesLongo(filtro.mes).split(' de ')[0].toLowerCase())}. Contas futuras entram aqui quando você lança como “Vou pagar”.</p>`}`;
  } else if (filtro.aba === 'feitos') {
    const dias = new Map();
    for (const x of realizados) { const k = x.l.data || '~semdata'; if (!dias.has(k)) dias.set(k, []); dias.get(k).push(x); }
    const ordem = [...dias.keys()].sort((a, b) => (a === '~semdata' ? 1 : b === '~semdata' ? -1 : b.localeCompare(a)));
    const entradas = realizados.filter(({ l }) => l.tipo === 'receita'), saidas = realizados.filter(({ l }) => l.tipo === 'despesa');
    corpo = `<div class="resumo2"><div><span class="rot">Entrou</span><b class="verde">+ ${num(soma(entradas))}</b></div><div><span class="rot">Saiu</span><b class="verm">− ${num(soma(saidas))}</b></div></div>
      ${ext ? `<div class="dois" aria-label="Saldo da conta">
        <div class="card mini"><span class="rot">Saldo atual · ${esc(n.conta.get(filtro.conta)?.nome)}</span><span class="num ${ext.atual < 0 ? 'verm' : ''}">${reais(ext.atual)}</span></div>
        <div class="card mini"><span class="rot">No início do mês</span><span class="num">${reais(D.saldoAntesDe(ext, filtro.mes + '-01'))}</span></div></div>` : ''}
      ${ordem.map((k) => {
        const lista = dias.get(k).sort((a, b) => b.i - a.i).map((x) => x.l);
        let direita = '';
        const dia = porDia.get(k);
        if (dia) direita = `<span class="var ${dia.variacao < 0 ? 'verm' : 'verde'}">${sinal(dia.variacao)}</span><b class="saldo-dia ${dia.saldo < 0 ? 'verm' : ''}">Saldo ${reais(dia.saldo)}</b>`;
        else if (!ext) { const liq = lista.filter((l) => D.ehResultado(l)).reduce((s, l) => s + (l.tipo === 'receita' ? l.valor : -l.valor), 0); if (liq) direita = sinal(liq); }
        return grupo(k, k === '~semdata' ? 'SEM DATA' : dataGrupo(k), direita, lista.map((l) => linhaItem(l, n)).join(''));
      }).join('') || '<p class="vazio">Nada pago ou recebido neste mês ainda. Para registrar algo, toque no <b>+</b> embaixo.</p>'}`;
  } else {
    const porCartao = new Map();
    for (const x of cartao) { const k = x.l.cartao_id || ''; if (!porCartao.has(k)) porCartao.set(k, []); porCartao.get(k).push(x); }
    corpo = [...porCartao.entries()].map(([cid, arr]) => {
      const c = d.cartoes.find((x) => x.id === cid);
      const lista = arr.sort((a, b) => (b.l.data_compra || '').localeCompare(a.l.data_compra || '') || b.i - a.i).map((x) => linhaItem(x.l, n, { comData: true })).join('');
      return grupo('~cartao', `FATURA ${mesNome(filtro.mes).toUpperCase()}${c ? ' · ' + c.banco.toUpperCase() : ''}`, `− R$ ${num(soma(arr))}`, lista)
        + (c ? `<a class="link" href="#/cartao/${esc(c.id)}" style="align-self:flex-end">Ver fatura e pagar ›</a>` : '');
    }).join('') || '<p class="vazio">Nenhuma compra no cartão com fatura neste mês.</p>';
  }

  const chips = [
    filtro.conta && `<button data-limpar="conta">${esc(n.conta.get(filtro.conta)?.nome || 'Conta')} ✕</button>`,
    filtro.cat && `<button data-limpar="cat">${esc(nomeCat)} ✕</button>`,
  ].filter(Boolean).join('');

  const html = `
    <header class="topo"><h1 class="grande">Movimentos</h1>
      <div class="acoes"><button class="btn-ic" data-buscar aria-label="Buscar">${icone.busca()}</button><button class="btn-ic" data-filtrar aria-label="Filtrar por conta ou categoria">${icone.filtro()}</button></div></header>
    ${filtro.buscando ? `<label class="busca">${icone.busca()}<input type="search" data-busca placeholder="Buscar pela descrição" value="${esc(filtro.busca)}" aria-label="Buscar pela descrição"></label>` : ''}
    ${seletorMes(filtro.mes, D.mesesDisponiveis(d, atual), atual)}
    ${chips ? `<div class="filtros-ativos">${chips}</div>` : ''}
    ${segmentado([...(filtro.cat ? [['todos', 'Tudo']] : []), ['pend', `Pendentes${pendentes.length ? ` <span class="qtd">${pendentes.length}</span>` : ''}`], ['feitos', 'Realizados'], ['cartao', 'Cartão']], filtro.aba, 'data-aba', 'Situação')}
    <div class="grupos">${corpo}</div>`;

  return {
    html,
    montar(raiz) {
      ligarSeletorMes(raiz, filtro.mes, (m) => { filtro.mes = m; ctx.recarregar(); });
      raiz.querySelectorAll('[data-aba]').forEach((b) => (b.onclick = () => { filtro.aba = b.dataset.aba; ctx.recarregar(); }));
      raiz.querySelectorAll('[data-limpar]').forEach((b) => (b.onclick = () => { filtro[b.dataset.limpar] = ''; if (b.dataset.limpar === 'cat') { filtro.catTipo = null; if (filtro.aba === 'todos') filtro.aba = 'pend'; } ctx.recarregar(); }));
      raiz.querySelectorAll('.item[data-id]').forEach((b) => (b.onclick = () => abrirDetalhe(ctx, b.dataset.id)));
      raiz.querySelectorAll('[data-baixa]').forEach((b) => (b.onclick = () => {
        const id = b.dataset.baixa;
        if (id.startsWith('f:')) {
          const [, cid, mes] = id.split(':');
          const c = d.cartoes.find((x) => x.id === cid);
          if (c) abrirPagarFatura(ctx, c, D.situacaoFatura(d, c, mes));
        } else {
          const l = d.lancamentos.find((x) => x.id === id);
          if (l) abrirPagar(ctx, l);
        }
      }));
      raiz.querySelector('[data-buscar]').onclick = () => { filtro.buscando = !filtro.buscando; if (!filtro.buscando) filtro.busca = ''; ctx.recarregar(); setTimeout(() => document.querySelector('[data-busca]')?.focus(), 50); };
      const campo = raiz.querySelector('[data-busca]');
      if (campo) {
        let t;
        campo.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { filtro.busca = campo.value; ctx.recarregar(); const c = document.querySelector('[data-busca]'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }, 250); });
      }
      raiz.querySelector('[data-filtrar]').onclick = () => {
        const cats = [...d.categorias].filter((c) => !c.arquivada).sort((a, b) => a.tipo.localeCompare(b.tipo) || a.nome.localeCompare(b.nome, 'pt-BR'));
        const op = (v, t, s) => `<option value="${esc(v)}" ${s ? 'selected' : ''}>${esc(t)}</option>`;
        const f = folha(`<h2>Filtrar</h2>
          <div class="campo sel"><label for="fc">Conta</label><select id="fc" data-f="conta">${op('', 'Todas as contas', !filtro.conta)}${d.contas.map((c) => op(c.id, c.nome, c.id === filtro.conta)).join('')}</select></div>
          <div class="campo sel"><label for="fk">Categoria</label><select id="fk" data-f="cat">${op('', 'Todas as categorias', !filtro.cat)}${cats.map((c) => op(c.id, `${c.nome} (${c.tipo})`, c.id === filtro.cat)).join('')}</select></div>
          <p class="nota">Com uma conta escolhida, “Realizados” mostra o saldo da conta no fim de cada dia.</p>
          <button class="btn" data-ok>Aplicar</button>`);
        f.el.querySelector('[data-ok]').onclick = () => {
          const cat = f.el.querySelector('#fk').value;
          if (cat !== filtro.cat) { filtro.catTipo = null; if (cat && !filtro.cat) filtro.aba = 'todos'; }
          filtro.conta = f.el.querySelector('#fc').value; filtro.cat = cat; f.fechar(); ctx.recarregar();
        };
      };
    },
  };
}
