/* El Manijero · chat y pedidos */

let chatPanelAbierto     = false;
let chatMensajesNoLeidos = 0;
let _ultimoChatTs         = 0;
function chatVisible() { return chatPanelAbierto || window.innerWidth >= 1100; }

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

function toggleChatFlotante() {
  const panel = document.getElementById('chat-panel-flotante');
  const modal = document.getElementById('modal-pedido');
  chatPanelAbierto = !chatPanelAbierto;
  panel.style.display = chatPanelAbierto ? 'flex' : 'none';
  if (modal) modal.style.display = 'none';
  programarConsulta();
  if (chatPanelAbierto) {
    consultar();
    chatMensajesNoLeidos = 0;
    actualizarBadgeChat();
    const lista = document.getElementById('chat-lista');
    if (lista) lista.scrollTop = lista.scrollHeight;
  }
}

function actualizarBadgeChat() {
  const badge = document.getElementById('chat-fab-badge');
  if (!badge) return;
  if (chatMensajesNoLeidos > 0 && !chatPanelAbierto) {
    badge.textContent = chatMensajesNoLeidos > 9 ? '9+' : chatMensajesNoLeidos;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
}

// ── Pedir un tango: se busca y se elige de lo que hay cargado ──
let catalogo = null;

function abrirPedirTema() {
  document.getElementById('modal-pedido').style.display = 'flex';
  const input = document.getElementById('pedido-valor');
  input.value = '';
  input.focus();
  buscarPedido();
  if (catalogo) return;
  fetch(GAS_URL + '?action=getCatalogo')
    .then(r => r.json())
    .then(function (d) {
      if (!Array.isArray(d)) throw new Error('catálogo');
      catalogo = d.map(t => ({ id: t[0], t: t[1], o: t[2], g: t[3], b: sinTildes(t[1] + ' ' + t[2] + ' ' + t[3]) }));
      buscarPedido();
    })
    .catch(function () { avisoPedido('No se pudo cargar la lista. Cerrá y probá de nuevo.'); });
}

function cerrarPedirTema() { document.getElementById('modal-pedido').style.display = 'none'; }
function sinTildes(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function avisoPedido(msg) {
  const d = document.createElement('div');
  d.className = 'pedido-aviso';
  d.textContent = msg;
  document.getElementById('pedido-lista').replaceChildren(d);
}

function buscarPedido() {
  if (!catalogo) { avisoPedido('Buscando los tangos…'); return; }
  const palabras = sinTildes(document.getElementById('pedido-valor').value).split(/\s+/).filter(Boolean);
  if (!palabras.length) { avisoPedido('Hay ' + catalogo.length.toLocaleString('es-AR') + ' temas para elegir. Escribí el nombre o la orquesta.'); return; }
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
    b.onclick = function () { enviarPedido(t); };
    return b;
  }));
}

function nombreOyente() { return (document.getElementById('chat-usuario').value || '').trim() || 'Oyente'; }

function enviarPedido(t) {
  enviarAlServidor({ action: 'pedirTema', id: t.id }, function (d) {
    cerrarPedirTema();
    mostrarToast(d.msj);
  });
}

function enviarChat() {
  const input = document.getElementById('chat-input');
  const msg = (input.value || '').trim();
  if (msg) enviarAlServidor({ action: 'enviarChat', mensaje: msg }, function () { input.value = ''; });
}

let _enviando = false;
function enviarAlServidor(datos, alLlegar) {
  if (_enviando) return;
  _enviando = true;
  document.body.classList.add('enviando');
  datos.usuario = nombreOyente();
  datos.cid = miId;
  fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(datos) })
    .then(r => r.json())
    .then(function (d) {
      if (!d.ok) { mostrarToast(d.msj || 'No se pudo enviar. Probá de nuevo.'); return; }
      if (d.chat) recibirChat(d.chat);
      alLlegar(d);
    })
    .catch(function () { mostrarToast('No se pudo enviar. Probá de nuevo.'); })
    .then(function () { _enviando = false; document.body.classList.remove('enviando'); });
}

function recibirChat(mensajes) {
  mensajes = mensajes.slice().sort((a, b) => a.ts - b.ts);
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
  lista.innerHTML = mensajes.map(function (m) {
    return '<div class="chat-item' + (m.p ? ' es-pedido' : '') + '">' +
      '<span class="chat-user">' + escapeHtml(m.u) + '</span>' +
      '<span class="chat-ts">' + hora(m.ts) + '</span>' +
      (m.p ? '<span class="chat-badge pedido">pidió</span>' : '') +
      '<div class="chat-msg">' + escapeHtml(m.m) + '</div></div>';
  }).join('');
  if (abajo) lista.scrollTop = lista.scrollHeight;
}

function renderPendientes(p) {
  const el = document.getElementById('pedidos-espera');
  el.style.display = p.length ? 'block' : 'none';
  el.textContent = p.length ? 'En espera: ' + p.slice(0, 3).map(x => x.t).join(' · ') + (p.length > 3 ? ' y ' + (p.length - 3) + ' más' : '') : '';
}

function hora(ms) { return new Date(ms).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }); }
