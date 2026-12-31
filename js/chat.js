/* El Manijero · chat y pedidos */

let chatALaVista          = false;
let chatMensajesNoLeidos = 0;
let _ultimoChatTs         = 0;
function chatVisible() { return chatALaVista; }

// Identifica a este aparato (no a la persona) para frenar a los que inundan
const miId = (function () {
  let id = '';
  try { id = localStorage.getItem('manijero_id') || ''; } catch (e) {}
  if (!id) {
    id = Math.random().toString(36).slice(2) + Date.now().toString(36);
    try { localStorage.setItem('manijero_id', id); } catch (e) {}
  }
  return id;
})();

function irAlChat() { if (Recorrido.movil.matches) charla(true); else Recorrido.ir('chat'); }

// En el celular el chat se abre encima, desde la burbuja
function charla(si) {
  if (si === document.body.classList.contains('charla')) return;
  document.body.classList.toggle('charla', si);
  verChat(si);
  if (si) { history.pushState({ charla: 1 }, ''); document.querySelector('.chat-f-cerrar').focus({ preventScroll: true }); }
  else { if (history.state && history.state.charla) history.back(); document.getElementById('chat-fab').focus({ preventScroll: true }); }
}
addEventListener('popstate', () => { if (document.body.classList.contains('charla')) { document.body.classList.remove('charla'); verChat(false); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('modal-pedido').style.display === 'none') charla(false); });
document.getElementById('chat-flotante').addEventListener('click', e => { if (e.target.id === 'chat-flotante') charla(false); });
// Con el teclado abierto, el chat ocupa solo lo que queda a la vista
if (window.visualViewport) visualViewport.addEventListener('resize', () => document.documentElement.style.setProperty('--vista', visualViewport.height + 'px'));

// Mientras el chat está en pantalla se pregunta seguido; si no, se cuentan los mensajes nuevos en el atajo
document.addEventListener('parada', e => { if (!document.body.classList.contains('charla')) verChat(e.detail === 'chat'); });
function verChat(ahora) {
  if (ahora === chatALaVista) return;
  chatALaVista = ahora;
  if (!ahora) return programarConsulta();
  consultar();
  chatMensajesNoLeidos = 0;
  actualizarBadgeChat();
  const lista = document.getElementById('chat-lista');
  lista.scrollTop = lista.scrollHeight;
}

function actualizarBadgeChat() {
  const badge = document.getElementById('chat-fab-badge');
  if (!badge) return;
  if (chatMensajesNoLeidos > 0 && !chatALaVista) {
    badge.textContent = chatMensajesNoLeidos > 9 ? '9+' : chatMensajesNoLeidos;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
}

// ── Pedir un tango: se busca y se elige de lo que hay cargado ──
let catalogo = null, catalogoDe = 0;

function abrirPedirTema() {
  document.getElementById('modal-pedido').style.display = 'flex';
  mostrarPasoPedido(null);
  const input = document.getElementById('pedido-valor');
  input.value = '';
  input.focus();
  buscarPedido();
  if (catalogo && Date.now() - catalogoDe < 300000) return; // se vuelve a pedir cada tanto, por si entraron temas nuevos
  fetch(GAS_URL + '?action=getCatalogo')
    .then(r => r.json())
    .then(function (d) {
      if (!Array.isArray(d)) throw new Error('catálogo');
      catalogo = d.map(function (t) {
        const [o, g] = corregirTema(t[2], t[1], t[3]);
        return { id: t[0], t: t[1], o, g, b: sinTildes(t[1] + ' ' + o + ' ' + g) };
      });
      catalogoDe = Date.now();
      buscarPedido();
    })
    .catch(function () { if (!catalogo) avisoPedido('No se pudo cargar la lista. Cerrá y probá de nuevo.'); });
}

function cerrarPedirTema() { document.getElementById('modal-pedido').style.display = 'none'; }
// "la romántica milonguera", "orquesta de Pugliese": las palabras de relleno no cuentan, salvo que sea lo único que se escribió
function sinRelleno(l) { const q = l.filter(p => !/^(el|la|los|las|de|del|y|con|orquesta|tipica)$/.test(p)); return q.length ? q : l; }
function sinTildes(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function avisoPedido(msg) {
  const d = document.createElement('div');
  d.className = 'pedido-aviso';
  d.textContent = msg;
  document.getElementById('pedido-lista').replaceChildren(d);
}

function buscarPedido() {
  if (!catalogo) { avisoPedido('Buscando los tangos…'); return; }
  const palabras = sinRelleno(sinTildes(document.getElementById('pedido-valor').value).split(/\s+/).filter(Boolean));
  if (!palabras.length) { avisoPedido('Hay ' + catalogo.length.toLocaleString(IDI === 'es' ? 'es-AR' : LOC) + ' temas para elegir. Escribí el nombre o la orquesta.'); return; }
  const hay = catalogo.filter(t => palabras.every(p => t.b.includes(p)));
  if (!hay.length) { avisoPedido('No lo tenemos. Probá con otro nombre o con la orquesta.'); return; }
  const lista = document.getElementById('pedido-lista');
  lista.replaceChildren.apply(lista, hay.slice(0, 40).map(function (t) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pedido-tema';
    const n = document.createElement('span'), o = document.createElement('small');
    n.textContent = t.t;
    o.textContent = t.o + (t.g === 'Tango' ? '' : ' · ' + t.g);
    b.append(n, o);
    b.onclick = function () { mostrarPasoPedido(t); };
    return b;
  }));
}

// ── Alias: libre, sin cuenta ni registro, pero hay que poner uno ──
function ponerAlias(v) {
  v = String(v || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
  document.getElementById('chat-usuario').value = v;
  try { localStorage.setItem('manijero_alias', v); } catch (e) {}
  return v;
}
function miAlias() { return document.getElementById('chat-usuario').value.trim(); }
function initChat() {
  let v = '';
  try { v = localStorage.getItem('manijero_alias') || ''; } catch (e) {}
  ponerAlias(v);
  document.getElementById('chat-usuario').addEventListener('change', function () { ponerAlias(this.value); });
}
// Devuelve el alias, o lo reclama y devuelve vacío
function exigirAlias(idCampo) {
  const campo = document.getElementById(idCampo), v = ponerAlias(campo.value);
  if (v.length >= 2 && !/^oyente$/i.test(v)) return v;
  mostrarToast('Primero poné tu alias, el que quieras');
  campo.focus();
  return '';
}

// ── Pedido: segundo paso, con alias y dedicatoria ──
let temaElegido = null;
function mostrarPasoPedido(t) {
  temaElegido = t;
  document.getElementById('pedido-paso1').style.display = t ? 'none' : 'block';
  document.getElementById('pedido-paso2').style.display = t ? 'block' : 'none';
  if (!t) return;
  setEl('pedido-elegido', t.t);
  setEl('pedido-elegido-orq', t.o);
  const alias = document.getElementById('pedido-alias');
  alias.value = miAlias();
  document.getElementById('pedido-para').value = '';
  document.getElementById('pedido-dedicatoria').value = '';
  if (!alias.value) alias.focus();
}

async function enviarPedido() {
  const t = temaElegido;
  if (!t || !exigirAlias('pedido-alias')) return;
  const limpiar = id => document.getElementById(id).value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  const para = limpiar('pedido-para').replace(/:/g, ''), texto = limpiar('pedido-dedicatoria');
  const d = await enviarAlServidor({ action: 'pedirTema', id: t.id, para: para, texto: texto });
  if (!d) return;
  cerrarPedirTema();
  mostrarToast(d.msj);
  if (!para && !texto) return;
  // La dedicatoria viaja por el chat, pegada al tema
  const carta = { action: 'enviarChat', mensaje: (DEDIC + ' ' + claveTema(t.t) + ' — Para ' + (para || 'todos') + (texto ? ': ' + texto : '')).slice(0, 200) };
  if (await enviarAlServidor(carta, true)) return;
  await new Promise(r => setTimeout(r, 5000));
  if (!await enviarAlServidor(carta, true)) mostrarToast('El pedido salió, pero la dedicatoria no');
}

async function enviarChat() {
  const input = document.getElementById('chat-input');
  const msg = input.value.replace(/^[\s💌]+/u, '').trim();
  if (!msg || !exigirAlias('chat-usuario')) return;
  if (await enviarAlServidor({ action: 'enviarChat', mensaje: msg })) input.value = '';
}

let _enviando = false;
async function enviarAlServidor(datos, callado) {
  if (_enviando) return null;
  _enviando = true;
  document.body.classList.add('enviando');
  datos.usuario = miAlias();
  datos.cid = miId;
  let d = null;
  try {
    d = await (await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(datos) })).json();
  } catch (e) {}
  _enviando = false;
  document.body.classList.remove('enviando');
  if (!d || !d.ok) {
    if (!callado) mostrarToast(d && d.msj || 'No se pudo enviar. Probá de nuevo.');
    return null;
  }
  if (d.chat) recibirChat(d.chat);
  return d;
}

// ── Dedicatorias ──
const DEDIC = '💌';
let dedicatorias = []; // { u, t, para, texto, ts }
function claveTema(t) { return String(t).replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim(); }
function leerDedicatoria(m) {
  if (m.p || m.m.indexOf(DEDIC + ' ') !== 0) return null;
  const c = m.m.slice(DEDIC.length + 1).match(/^(.+?) — Para ([^:]+)(?:: (.*))?$/);
  return c && { u: m.u, t: c[1], para: c[2].trim(), texto: (c[3] || '').trim(), ts: m.ts };
}
function textoDedicatoria(d) { return 'Para ' + d.para + (d.texto ? ': ' + d.texto : ''); }
function dedicatoriasDe(x) {
  if (!x.por) return [];
  if (x.ded) return x.ded;
  const t = claveTema(x.T);
  return dedicatorias.filter(d => d.t === t && d.ts < x.ini + 60000 && d.ts > x.ini - 6 * 3600000).slice(-3);
}
function esParaMi(d) { const a = sinTildes(miAlias()); return a && sinTildes(d.para) === a; }

function anotarDedicatorias(mensajes) {
  let visto = 0;
  try { visto = Number(localStorage.getItem('manijero_dedic')) || 0; } catch (e) {}
  mensajes.forEach(function (m) {
    const d = leerDedicatoria(m);
    if (!d || dedicatorias.some(y => y.ts === d.ts && y.u === d.u)) return;
    dedicatorias.push(d);
    if (d.ts > visto && esParaMi(d) && d.u !== miAlias()) {
      visto = d.ts;
      try { localStorage.setItem('manijero_dedic', String(visto)); } catch (e) {}
      mostrarToast(DEDIC + ' ' + d.u + ' te dedicó "' + d.t + '"');
    }
  });
  dedicatorias = dedicatorias.slice(-80);
}

function recibirChat(mensajes) {
  mensajes = mensajes.slice().sort((a, b) => a.ts - b.ts);
  anotarDedicatorias(mensajes);
  const ultimo = mensajes.length ? mensajes[mensajes.length - 1].ts : 0;
  if (_ultimoChatTs && !chatVisible()) {
    chatMensajesNoLeidos += mensajes.filter(m => m.ts > _ultimoChatTs).length;
    actualizarBadgeChat();
  }
  if (ultimo === _ultimoChatTs && ultimo) return;
  _ultimoChatTs = ultimo || 1;
  renderChat(mensajes);
}

function renderChat(mensajes) {
  const lista = document.getElementById('chat-lista');
  if (!mensajes.length) { lista.innerHTML = '<div class="chat-vacio">Sé el primero en saludar 🎵</div>'; return; }
  const abajo = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 80;
  // Cada dedicatoria se muestra dentro de su pedido
  const cartas = mensajes.map(leerDedicatoria);
  const items = mensajes.map((m, i) => ({ m: m, carta: null, suelta: cartas[i] }));
  items.forEach(function (it) {
    const c = it.suelta;
    if (!c) return;
    const ped = items.filter(o => o.m.p && o.m.u === c.u && o.m.ts <= c.ts && o.m.m.indexOf(c.t + ' · ') === 0).pop();
    if (ped) { ped.carta = c; it.oculto = true; }
  });
  lista.innerHTML = items.filter(it => !it.oculto).map(function (it) {
    const m = it.m, c = it.carta || it.suelta;
    return '<div class="chat-item' + (m.p || c ? ' es-pedido' : '') + '">' +
      '<span class="chat-user">' + escapeHtml(m.u) + '</span>' +
      '<span class="chat-ts">' + hora(m.ts) + '</span>' +
      (m.p ? '<span class="chat-badge pedido">pidió</span>' : c ? '<span class="chat-badge pedido">dedicó</span>' : '') +
      '<div class="chat-msg">' + escapeHtml(it.suelta ? c.t : m.m) + '</div>' +
      (c ? '<div class="chat-dedic">' + DEDIC + ' ' + escapeHtml(textoDedicatoria(c)) + '</div>' : '') + '</div>';
  }).join('');
  const gente = document.getElementById('gente-chat');
  gente.replaceChildren.apply(gente, [...new Set(mensajes.map(m => m.u))].filter(u => u !== 'Oyente' && u !== miAlias()).map(function (u) { const o = document.createElement('option'); o.value = u; return o; }));
  if (abajo) lista.scrollTop = lista.scrollHeight;
}

function renderPendientes(p) {
  const el = document.getElementById('pedidos-espera');
  el.style.display = p.length ? 'block' : 'none';
  el.textContent = p.length ? 'En espera: ' + p.slice(0, 3).map(x => x.t).join(' · ') + (p.length > 3 ? ' y ' + (p.length - 3) + ' más' : '') : '';
}

function hora(ms) { return new Date(ms).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }); }
