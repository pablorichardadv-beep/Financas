// Auxiliares de interface: escape de HTML, ícones, avisos e folhas (modais).
import { num } from './format.js';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const svg = (corpo, w = 24, sw = 1.8) =>
  `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${corpo}</svg>`;

export const icone = {
  inicio: () => svg('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  lista: () => svg('<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>'),
  mais: () => svg('<path d="M12 5v14M5 12h14"/>', 26, 2.2),
  mes: () => svg('<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>'),
  movimentos: () => svg('<path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3"/>'),
  carteira: () => svg('<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="13.5" r="1"/>'),
  calendario: () => svg('<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15.5" r="1.6"/>', 20, 1.9),
  emprestimo: () => svg('<circle cx="9" cy="9" r="5.5"/><path d="M9 6.5v5M7.2 8h2.6a1 1 0 0 1 0 2H8.2"/><path d="M14 14.5l3 3 4-4M17 17.5V10"/>', 20, 1.9),
  balanca: () => svg('<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>', 20, 1.9),
  mic: () => svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', 21),
  busca: () => svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', 20, 2),
  filtro: () => svg('<path d="M4 6h16M7 12h10M10 18h4"/>', 20, 2),
  esq: () => svg('<path d="M15 6l-6 6 6 6"/>', 18, 2.2),
  dir: () => svg('<path d="M9 6l6 6-6 6"/>', 18, 2.2),
  cartao: () => svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h4"/>', 19),
  relogio: () => svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 19),
  etiqueta: () => svg('<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1"/>', 19),
  cofre: () => svg('<rect x="3" y="6" width="18" height="13" rx="2.5"/><circle cx="12" cy="12.5" r="3"/><path d="M6 19v2M18 19v2"/>', 19),
  alerta: () => svg('<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5h.01"/>', 19),
  transferir: () => svg('<path d="M4 8h14l-3-3M20 16H6l3 3"/>', 20),
  conferir: () => svg('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 15l2 2 4-4"/>', 20),
  estorno: () => svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', 20),
  contas: () => svg('<path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7l12-3v3M17 14h2"/>'),
  ajustes: () => svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', 22),
};

export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

let tAviso;
export function aviso(texto) {
  document.querySelector('.aviso')?.remove();
  const el = document.createElement('div');
  el.className = 'aviso';
  el.setAttribute('role', 'status');
  el.textContent = texto;
  document.body.append(el);
  clearTimeout(tAviso);
  tAviso = setTimeout(() => el.remove(), 2400);
}

/** Abre uma folha inferior com o HTML dado. Devolve { el, fechar }. */
export function folha(html, aoFechar) {
  const fundo = document.createElement('div');
  fundo.className = 'fundo';
  fundo.innerHTML = `<div class="folha" role="dialog" aria-modal="true">${html}</div>`;
  const fechar = () => { fundo.remove(); aoFechar?.(); };
  fundo.addEventListener('click', (e) => { if (e.target === fundo) fechar(); });
  document.body.append(fundo);
  return { el: fundo.firstElementChild, fechar };
}

/** Confirmação simples (Promise<boolean>). */
export function confirmar(titulo, texto, rotuloOk = 'Confirmar', perigo = false) {
  return new Promise((resolve) => {
    let respondeu = false;
    const f = folha(`<h2>${esc(titulo)}</h2><p class="nota">${esc(texto)}</p>
      <button class="btn ${perigo ? 'perigo' : ''}" data-ok>${esc(rotuloOk)}</button>
      <button class="btn sec" data-nao>Cancelar</button>`, () => { if (!respondeu) resolve(false); });
    f.el.querySelector('[data-ok]').onclick = () => { respondeu = true; resolve(true); f.fechar(); };
    f.el.querySelector('[data-nao]').onclick = () => f.fechar();
  });
}

/**
 * Campo de valor em reais: cada dígito digitado entra como centavo, sempre no fim (como nos apps de banco).
 * `aoMudar(centavos)` é chamado a cada alteração. Devolve { obter(), definir(centavos) }.
 */
// substituir: ao tocar no campo já preenchido, o primeiro dígito digitado troca o valor (em vez de acrescentar)
export function ligarCampoValor(input, inicial, aoMudar, { substituir = false } = {}) {
  let v = inicial || 0;
  let trocar = false;
  const mostrar = () => { input.value = 'R$ ' + num(v); aoMudar?.(v); };
  input.value = 'R$ ' + num(v);
  input.addEventListener('beforeinput', (e) => {
    if (e.inputType === 'insertText' && /^\d$/.test(e.data ?? '')) {
      if (trocar) v = 0;
      trocar = false;
      if (String(v).length < 10) v = v * 10 + Number(e.data);
    } else if (e.inputType === 'deleteContentBackward') {
      trocar = false;
      v = Math.floor(v / 10);
    } else if (e.inputType === 'insertText' || e.inputType.startsWith('delete')) {
      // ignora letras e outras teclas
    } else return; // colar etc. caem no tratamento do evento "input"
    e.preventDefault();
    mostrar();
  });
  input.addEventListener('input', () => {
    v = parseInt(input.value.replace(/\D/g, '').slice(0, 10) || '0', 10);
    mostrar();
  });
  input.addEventListener('focus', () => { trocar = substituir && v > 0; });
  input.addEventListener('focus', () => setTimeout(() => input.setSelectionRange(input.value.length, input.value.length), 0));
  return { obter: () => v, definir: (x) => { v = x; mostrar(); } };
}
