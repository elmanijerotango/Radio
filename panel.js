/* ═══════════════════════════════════════════════════════════════════════════
   El Manijero Radio · panel.js v3
   El servidor manda el programa: qué tema suena y a qué hora exacta arranca.
   Cada oyente lo sigue con el reloj, sin avisar nada cuando termina un tema.
   Una sola consulta trae todo, y el servidor dice cada cuánto preguntar.
   ═══════════════════════════════════════════════════════════════════════════ */

const GAS_URL         = 'https://script.google.com/macros/s/AKfycbw1x9KMW1ZH3QBmVk_dickovUFfNmeHo7IcJtGeNq8RITfBFaKG83jkG8tbm7wxQMxEsQ/exec';
const CORTINA_DURACION_SEG = 45;
const CORTINA_FADE_SEG     = 2.5;
const COPILOTO_ROTACION_MS = 12000;

// ── Estado ─────────────────────────────────────────────────────────────────
let prog          = [];     // programa: { ID, T, O, G, A, D, ini, por }
let relojDif      = 0;      // diferencia entre el reloj del servidor y el de este aparato
let temaIni       = 0;      // inicio del tema que está en pantalla
let sonandoIni    = 0;      // inicio del tema que está saliendo por el parlante
let cadaSeg       = 15;
let fallos        = 0;
let estadoPanel   = 'idle'; // idle · playing · stopped
let audioGenId    = 0;

// ── Web Audio API ──────────────────────────────────────────────────────────
let audioCtx        = null;
let sourceNode      = null;
let bassFilter      = null;
let trebleFilter    = null;
let gainNode        = null;
let cortinaGainNode = null;
let analyserNode    = null;
let audioEl         = null;

// ── Knobs ──────────────────────────────────────────────────────────────────
let knobValue    = 72;
let bassValue    = 50;
let trebleValue  = 50;
let oyentesTema  = null; // corta los avisos del tema anterior
let knobDragging = null;

// ── Timers ─────────────────────────────────────────────────────────────────
let consultaTimer = null;
let cambioTimer   = null;
let vuTimer       = null;
let copilotoTimer = null;

// ══════════════════════════════════════════════════════════════════════════
// ARRANQUE
// ══════════════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', function () {
  updateClock();
  setInterval(updateClock, 30000);
  initKnobs();
  actualizarBotones();
  mostrarEstadoCarga('Conectando con la radio…');
  consultar();
  iniciarCopilotoRotativo();

  // Cuando el celular vuelve de estar bloqueado/en segundo plano,
  // se acomoda enseguida a lo que está al aire.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      if (estadoPanel === 'playing') {
        alCambiarTema();
      }
      consultar();
    }
  });
});

// ══════════════════════════════════════════════════════════════════════════
// PROGRAMA — qué suena según la hora
// ══════════════════════════════════════════════════════════════════════════

function ahoraRadio() { return Date.now() + relojDif; }
function finDe(x) { return x.ini + x.D * 1000; }
function indiceActual() {
  const t = ahoraRadio();
  for (let i = 0; i < prog.length; i++) if (t < finDe(prog[i])) return i;
  return -1;
}

async function consultar() {
  clearTimeout(consultaTimer);
  const salida = Date.now();
  try {
    const res = await fetch(GAS_URL + '?action=getRadio');
    const d = await res.json();
    if (!d.ok) throw new Error(d.error || 'sin datos');
    fallos = 0;
    cadaSeg = d.cada || 15;
    // Se corrige solo si la diferencia es apreciable: la red siempre demora un poco
    const dif = d.ahora - (salida + Date.now()) / 2;
    if (!prog.length || Math.abs(dif - relojDif) > 2500) relojDif = dif;
    const primera = !prog.length;
    prog = d.prog || [];
    if (d.chat) recibirChat(d.chat);
    renderPendientes(d.pend || []);
    mostrarEstadoCarga(prog.length ? null : 'La radio está arrancando…');
    if (primera && prog.length) setCopiloto('La radio está al aire. Tocá "Escuchar" y sumate.');
    alCambiarTema();
    actualizarBotones();
    actualizarLiveBadge();
  } catch (e) {
    fallos++;
    console.warn('No se pudo consultar:', e.message);
    if (!prog.length) mostrarEstadoCarga(fallos < 6 ? 'Reconectando…' : 'No se pudo conectar. Seguimos intentando…');
  }
  programarConsulta();
}

// Con el chat a la vista se pregunta seguido; con el chat cerrado o la pantalla
// apagada, mucho menos. El azar evita que todos pregunten en el mismo instante.
function programarConsulta() {
  clearTimeout(consultaTimer);
  let seg = cadaSeg;
  if (!chatVisible()) seg = Math.max(seg, 45);
  if (document.visibilityState !== 'visible') seg = Math.max(seg, 100);
  if (fallos) seg = Math.min(120, 5 * Math.pow(2, fallos - 1));
  consultaTimer = setTimeout(consultar, seg * 1000 * (0.8 + Math.random() * 0.4));
}

// Pone en pantalla (y en el parlante, si está escuchando) lo que corresponde a esta hora
function alCambiarTema() {
  clearTimeout(cambioTimer);
  const i = indiceActual();
  if (i < 0) return;
  const x = prog[i];
  if (estadoPanel === 'playing' && audioEl && !audioEl.paused) {
    // Ya pasamos al próximo un instante antes: no volver atrás
    if (sonandoIni > x.ini) { cambioTimer = setTimeout(alCambiarTema, 1000); return; }
    // Arrancó un poquito tarde: dejarlo terminar en vez de cortarle el final
    const falta = audioEl.duration - audioEl.currentTime;
    if (sonandoIni && sonandoIni < x.ini && falta < 6 && ahoraRadio() - x.ini < 8000) { cambioTimer = setTimeout(alCambiarTema, falta * 1000 + 700); return; }
  }
  if (x.ini !== temaIni) {
    temaIni = x.ini;
    renderTemaActual(x, i);
    if (estadoPanel === 'playing') actualizarCopilotoParaTema(x, i);
  }
  renderCola(prog.slice(i + 1, i + 6));
  renderHistorial(i);
  if (estadoPanel === 'playing' && sonandoIni !== x.ini) reproducirAudio(x);
  cambioTimer = setTimeout(alCambiarTema, Math.max(300, finDe(x) - ahoraRadio() + 50));
}

// ══════════════════════════════════════════════════════════════════════════
// WEB AUDIO API
// ══════════════════════════════════════════════════════════════════════════

function initAudioContext() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  gainNode = audioCtx.createGain();
  gainNode.gain.value = knobValue / 100;

  bassFilter = audioCtx.createBiquadFilter();
  bassFilter.type = 'lowshelf';
  bassFilter.frequency.value = 200;
  bassFilter.gain.value = ((bassValue - 50) / 50) * 15;

  trebleFilter = audioCtx.createBiquadFilter();
  trebleFilter.type = 'highshelf';
  trebleFilter.frequency.value = 4000;
  trebleFilter.gain.value = ((trebleValue - 50) / 50) * 15;

  cortinaGainNode = audioCtx.createGain();
  cortinaGainNode.gain.value = 1;

  analyserNode = audioCtx.createAnalyser();
  analyserNode.fftSize = 256;
  analyserNode.smoothingTimeConstant = 0.8;

  bassFilter.connect(trebleFilter);
  trebleFilter.connect(gainNode);
  gainNode.connect(cortinaGainNode);
  cortinaGainNode.connect(analyserNode);
  analyserNode.connect(audioCtx.destination);
}

function conectarAudioEl(el) {
  if (!audioCtx) initAudioContext();
  if (sourceNode) return; // un solo reproductor, se conecta una sola vez
  sourceNode = audioCtx.createMediaElementSource(el);
  sourceNode.connect(bassFilter);
}

// ══════════════════════════════════════════════════════════════════════════
// VU METER
// ══════════════════════════════════════════════════════════════════════════

function iniciarVU() {
  if (vuTimer) return;
  const data = new Uint8Array(analyserNode ? analyserNode.frequencyBinCount : 0);
  vuTimer = setInterval(function () {
    if (!analyserNode) return;
    analyserNode.getByteFrequencyData(data);
    const avg = data.reduce((a, b) => a + b, 0) / data.length;
    const db  = avg > 0 ? (20 * Math.log10(avg / 255)).toFixed(1) : '-∞';
    setEl('meta-lufs', db + ' dB');
    const pct = Math.min((avg / 255) * 100, 100).toFixed(1);
    const vL = document.getElementById('vu-vf-left');
    const vR = document.getElementById('vu-vf-right');
    if (vL) vL.style.height = pct + '%';
    if (vR) vR.style.height = (pct * (0.9 + Math.random() * 0.2)).toFixed(1) + '%';
  }, 80);
}

function detenerVU() {
  if (vuTimer) { clearInterval(vuTimer); vuTimer = null; }
  setEl('meta-lufs', '—');
  const vL = document.getElementById('vu-vf-left');
  const vR = document.getElementById('vu-vf-right');
  if (vL) vL.style.height = '0%';
  if (vR) vR.style.height = '0%';
}

// ══════════════════════════════════════════════════════════════════════════
// CONTROL DE REPRODUCCIÓN
// ══════════════════════════════════════════════════════════════════════════

// Un solo botón, como cualquier radio: escuchar o no escuchar.
// Al volver a escuchar se entra a lo que está al aire en ese momento.
function alternarEscucha() {
  if (estadoPanel === 'playing') dejarDeEscuchar();
  else escuchar();
}

function escuchar() {
  if (estadoPanel === 'playing' || indiceActual() < 0) return;
  estadoPanel = 'playing';
  sonandoIni = 0;
  alCambiarTema();
  actualizarCopilotoParaTema(prog[indiceActual()], indiceActual());
  actualizarBotones();
  actualizarLiveBadge();
}

function dejarDeEscuchar() {
  estadoPanel = 'stopped';
  detenerAudio();
  detenerVU();
  activarRing(false);
  resetProgressUI();
  actualizarBotones();
  actualizarLiveBadge();
  setCopiloto('La radio sigue al aire. Cuando quieras, tocá "Escuchar" y te sumás.');
}

// ══════════════════════════════════════════════════════════════════════════
// AUDIO
// ══════════════════════════════════════════════════════════════════════════

function reproducirAudio(x) {
  sonandoIni = x.ini;
  // Los primeros segundos no se saltean: es la demora normal de carga
  let offsetSeg = (ahoraRadio() - x.ini) / 1000;
  if (offsetSeg < 4) offsetSeg = 0;

  const miGenId = ++audioGenId;

  // Siempre el mismo reproductor: el celular lo habilita una vez, con el toque
  // en "Escuchar", y después deja pasar los temas siguientes.
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.crossOrigin = 'anonymous';
    audioEl.preload = 'auto';
  }
  if (oyentesTema) oyentesTema.abort();
  oyentesTema = new AbortController();
  const opc = { signal: oyentesTema.signal };
  const el = audioEl;
  try { conectarAudioEl(el); } catch(e) { console.warn('Web Audio no disponible:', e); }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  el.src = x.A;

  // Terminó: sigue el próximo del programa, aunque falte un instante
  let pasado = false;
  function pasarAlSiguiente() {
    if (pasado || audioGenId !== miGenId) return;
    pasado = true;
    detenerVU();
    const sig = prog.find(y => y.ini > x.ini && ahoraRadio() < finDe(y));
    const antes = sig ? sig.ini - ahoraRadio() : 0;
    if (antes > 1500 && antes < 9000) { // vamos adelantados: una pausa corta y seguimos a la par
      pasado = false;
      setTimeout(pasarAlSiguiente, antes - 500);
    } else if (sig && antes < 9000) {
      const i = prog.indexOf(sig);
      temaIni = sig.ini;
      renderTemaActual(sig, i);
      actualizarCopilotoParaTema(sig, i);
      renderCola(prog.slice(i + 1, i + 6));
      reproducirAudio(sig);
      clearTimeout(cambioTimer);
      cambioTimer = setTimeout(alCambiarTema, Math.max(300, finDe(sig) - ahoraRadio() + 50));
    } else {
      consultar();
    }
  }
  function actualizarDuracion() {
    if (audioGenId !== miGenId || !el.duration || isNaN(el.duration)) return;
    setEl('time-total', fmt(Math.floor(el.duration)));
  }
  el.addEventListener('loadedmetadata', function () {
    actualizarDuracion();
    if (offsetSeg > 0 && el.duration && offsetSeg < el.duration) el.currentTime = offsetSeg;
  }, opc);
  el.addEventListener('durationchange', actualizarDuracion, opc);

  el.addEventListener('playing', function () {
    if (audioGenId !== miGenId) return;

    if (cortinaGainNode) {
      cortinaGainNode.gain.cancelScheduledValues(audioCtx.currentTime);
      cortinaGainNode.gain.setValueAtTime(1, audioCtx.currentTime);
    }

    resetProgressUI();
    activarRing(true);
    iniciarVU();
     
    // Media Session API: declara esta reproducción ante el SO para que
    // siga sonando con pantalla bloqueada y muestre controles nativos
    // en la pantalla de bloqueo / notificaciones (como cualquier app de música).
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title:  x.T  || 'El Manijero Radio',
        artist: x.O || 'Radio en vivo',
        album:  'El Manijero · Tango 24hs',
        artwork: [
          { src: 'https://res.cloudinary.com/dwgwbdtud/image/upload/v1781838389/zcl7vri8xmrryanv6s2l.png', sizes: '512x512', type: 'image/png' }
        ]
      });

      navigator.mediaSession.setActionHandler('play', function () {
        escuchar();
      });
      navigator.mediaSession.setActionHandler('pause', function () {
        if (estadoPanel === 'playing') dejarDeEscuchar();
      });
      navigator.mediaSession.setActionHandler('previoustrack', null);
      navigator.mediaSession.setActionHandler('nexttrack', null);
    }
    // Cortina: 45 segundos con entrada y salida suaves
    if (esCortina(x) && cortinaGainNode && audioCtx) {
      const now      = audioCtx.currentTime;
      const restante = Math.max(0, CORTINA_DURACION_SEG - offsetSeg);
      const fadeIn   = Math.min(CORTINA_FADE_SEG, restante);
      const fadeOutAt = Math.max(0, restante - CORTINA_FADE_SEG);

      if (offsetSeg < CORTINA_FADE_SEG) {
        cortinaGainNode.gain.setValueAtTime(0.0001, now);
        cortinaGainNode.gain.exponentialRampToValueAtTime(1, now + fadeIn);
      }
      cortinaGainNode.gain.setValueAtTime(1, now + fadeOutAt);
      cortinaGainNode.gain.exponentialRampToValueAtTime(0.0001, now + fadeOutAt + CORTINA_FADE_SEG);

      setTimeout(pasarAlSiguiente, restante * 1000);
    }
  }, { once: true, signal: oyentesTema.signal });

  // Fin del tema
  el.addEventListener('ended', pasarAlSiguiente, opc);
  // Un tema que no carga: se reintenta una vez y si no, se espera al próximo
  el.addEventListener('error', function () {
    if (audioGenId !== miGenId) return;
    console.warn('Error de audio:', x.T);
    detenerVU();
    if (!x.reintento) { x.reintento = true; setTimeout(function () { if (audioGenId === miGenId) reproducirAudio(x); }, 3000); }
  }, opc);

  el.addEventListener('timeupdate', function () {
    if (audioGenId !== miGenId || !el.duration) return;
    const pct = (el.currentTime / el.duration) * 100;
    const pf  = document.getElementById('progress-fill');
    if (pf) pf.style.width = pct.toFixed(1) + '%';
    setEl('time-current', fmt(el.currentTime));
  }, opc);

  // Se pide reproducir acá mismo, dentro del toque de la persona
  el.play().catch(function (err) {
    if (audioGenId !== miGenId) return;
    console.warn('Error reproduciendo:', err);
    if (err && err.name === 'NotAllowedError') dejarDeEscuchar();
  });
}

function detenerAudio() {
  audioGenId++;
  if (oyentesTema) { oyentesTema.abort(); oyentesTema = null; }
  if (audioEl) {
    audioEl.pause();
    audioEl.removeAttribute('src');
    audioEl.load();
  }
  sonandoIni = 0;
}

// ══════════════════════════════════════════════════════════════════════════
// CHAT FLOTANTE
// ══════════════════════════════════════════════════════════════════════════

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

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ══════════════════════════════════════════════════════════════════════════
// RENDER UI
// ══════════════════════════════════════════════════════════════════════════

function renderTemaActual(x, i) {
  setEl('now-name', esCortina(x) ? 'Cortina' : x.T);
  setEl('now-orq',  esCortina(x) ? 'Enseguida volvemos con otra tanda' : x.O);
  setEl('now-year', x.por ? 'A pedido de ' + x.por : '');
  setEl('time-total', fmt(x.D));
  setEl('meta-lufs', '—');
  const chips = document.getElementById('now-chips');
  chips.innerHTML = '<span class="chip ch-' + x.G.toLowerCase() + '">' + escapeHtml(x.G) + '</span>' +
    (x.por ? '<span class="chip ch-gold">Pedido</span>' : '');

  // Lugar dentro de la tanda
  let a = i, b = i;
  while (a > 0 && !esCortina(prog[a - 1])) a--;
  while (b < prog.length - 1 && !esCortina(prog[b])) b++;
  const total = (esCortina(prog[b]) ? b : b + 1) - a;
  setEl('m-tanda', esCortina(x) ? 'Cortina' : (i - a + 1) + ' / ' + total);
  setEl('m-tanda-sub', esCortina(x) ? '' : x.G + (prog.slice(a, a + total).every(y => y.O === x.O) ? ' · ' + x.O : ''));
  setEl('badge-temas', hora(ahoraRadio()));
}

function renderCola(temas) {
  document.getElementById('queue-list').innerHTML = temas.map(function (x, k) {
    return '<div class="q-item ' + (k ? '' : 'q-next') + '">' +
      (k ? '<span class="q-num">' + hora(x.ini) + '</span>' : '<svg class="ti q-arrow" aria-hidden="true"><use href="#i-arrow-right"></use></svg>') +
      '<div class="q-info"><div class="q-track">' + escapeHtml(esCortina(x) ? 'Cortina' : x.T) + '</div>' +
      '<div class="q-orq">' + escapeHtml(esCortina(x) ? 'pausa entre tandas' : x.O + (x.por ? ' · pedido de ' + x.por : '')) + '</div></div>' +
      '<span class="chip ch-' + x.G.toLowerCase() + '">' + escapeHtml(x.G) + '</span></div>';
  }).join('') || '<div class="q-item"><div class="q-info"><div class="q-track">Preparando la próxima tanda…</div></div></div>';
}

function renderHistorial(i) {
  const l = prog.slice(0, i).filter(x => !esCortina(x)).reverse();
  document.getElementById('historial-lista').innerHTML = l.map(x =>
    '<div class="historial-item"><span class="historial-ts">' + hora(x.ini) + '</span>' +
    '<div class="historial-info"><div class="historial-titulo">' + escapeHtml(x.T) + '</div>' +
    '<div class="historial-orq">' + escapeHtml(x.O) + '</div></div></div>').join('') ||
    '<div class="historial-item"><span class="historial-ts">—</span><div class="historial-info"><div class="historial-titulo" style="color:var(--crema3);">Recién arrancamos</div></div></div>';
}

function actualizarBotones() {
  const b = document.getElementById('btn-escuchar');
  if (!b) return;
  const sonando = estadoPanel === 'playing';
  b.disabled = !prog.length;
  b.classList.toggle('sonando', sonando);
  b.innerHTML = '<svg class="ti" aria-hidden="true"><use href="#i-player-' + (sonando ? 'stop' : 'play') + '"></use></svg> <span>' +
    (sonando ? 'Dejar de escuchar' : 'Escuchar') + '</span>';
}

function actualizarLiveBadge() {
  const b = document.getElementById('live-badge-inline');
  if (!b) return;
  if (estadoPanel === 'playing') {
    b.innerHTML = '<div class="live-dot"></div><span>EN VIVO</span>';
  } else if (prog.length) {
    b.innerHTML = '<div class="live-dot" style="background:#c9a84c;animation:none;box-shadow:none"></div><span>Listo</span>';
  } else {
    b.innerHTML = '<div class="live-dot" style="background:#555;animation:none"></div><span>Conectando…</span>';
  }
}

// ══════════════════════════════════════════════════════════════════════════
// COPILOTO
// ══════════════════════════════════════════════════════════════════════════

const COPILOTO_MENSAJES_TANGO = [
  'Tanda en curso. Si querés pedir un tango o mandar un saludo, escribilo en el chat.',
  '¿Sabías que las tandas se arman por orquesta para que las parejas reconozcan el estilo?',
];
const COPILOTO_MENSAJES_VALS = [
  'Cambiamos a vals. Un respiro romántico entre tandas de tango.',
  'Vals en el aire. Ritmo de 3/4, ideal para los giros.',
];
const COPILOTO_MENSAJES_MILONGA = [
  'Milonga arriba. Acá se acelera todo.',
  'Tanda de milonga: el contrapunto más movido de la noche.',
];
const COPILOTO_MENSAJES_CORTINA = [
  'Cortina. 45 segundos para que las parejas se separen — así se respeta el código milonguero.',
  'Pausa corta entre tandas. Aprovechá para pedir tu próximo tango en el chat.',
  'En unos segundos volvemos con más tango.',
];
const COPILOTO_MENSAJES_GENERICOS = [
  '¿Querés escuchar algo en especial? Pedilo en el chat.',
  'El Manijero arma las tandas automáticamente, como en una milonga real.',
  'Radio sincronizada: todos los conectados escuchan el mismo tema al mismo tiempo.',
];

let copilotoPool = COPILOTO_MENSAJES_GENERICOS;
let copilotoIdx  = 0;

function setCopiloto(texto) {
  const textoEl  = document.getElementById('ia-texto');
  const bubbleEl = document.querySelector('.copiloto-bubble');
  if (!textoEl) return;
  textoEl.classList.remove('is-typing');
  if (bubbleEl) bubbleEl.classList.remove('is-pulsing');
  textoEl.innerHTML = '<span class="ia-typing-dots"><span></span><span></span><span></span></span>';
  setTimeout(function () {
    textoEl.textContent = texto;
    void textoEl.offsetWidth;
    textoEl.classList.add('is-typing');
    if (bubbleEl) { void bubbleEl.offsetWidth; bubbleEl.classList.add('is-pulsing'); }
  }, 500);
}

function actualizarCopilotoParaTema(tema, index) {
  if (esCortina(tema)) {
    copilotoPool = COPILOTO_MENSAJES_CORTINA;
  } else {
    const g = String(tema.G || '').trim().toLowerCase();
    if (g === 'vals')         copilotoPool = COPILOTO_MENSAJES_VALS;
    else if (g === 'milonga') copilotoPool = COPILOTO_MENSAJES_MILONGA;
    else                      copilotoPool = COPILOTO_MENSAJES_TANGO;
  }
  copilotoIdx = 0;
  setCopiloto(copilotoPool[0]);
  const sig = prog[index + 1];
  if (sig) setEl('rec-proxima', esCortina(sig) ? 'Cortina y cambio de tanda' : sig.T + ' · ' + sig.O);
}

function iniciarCopilotoRotativo() {
  if (copilotoTimer) return;
  copilotoTimer = setInterval(function () {
    if (estadoPanel !== 'playing') return;
    copilotoIdx++;
    if (copilotoIdx % 3 === 0) {
      setCopiloto(COPILOTO_MENSAJES_GENERICOS[Math.floor(Math.random() * COPILOTO_MENSAJES_GENERICOS.length)]);
      return;
    }
    setCopiloto(copilotoPool[copilotoIdx % copilotoPool.length]);
  }, COPILOTO_ROTACION_MS);
}

// ══════════════════════════════════════════════════════════════════════════
// KNOBS
// ══════════════════════════════════════════════════════════════════════════

function drawKnobGeneric(canvasId, value, dbMin, dbMax, dbOutId, fmtDb) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const W = canvas.width, H = canvas.height;
  const ctx = canvas.getContext('2d');
  const cx = W / 2, cy = H / 2;
  const r = W * 0.38, lw = W * 0.075;
  ctx.clearRect(0, 0, W, H);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0.75 * Math.PI, 2.25 * Math.PI);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
  const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  grad.addColorStop(0, '#5C0E0E'); grad.addColorStop(1, '#C9924A');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0.75 * Math.PI, (0.75 + (value / 100) * 1.5) * Math.PI);
  ctx.strokeStyle = grad; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
  const angle = (0.75 + (value / 100) * 1.5) * Math.PI;
  ctx.beginPath();
  ctx.arc(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, lw * 0.7, 0, Math.PI * 2);
  ctx.fillStyle = '#E8B870'; ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = '#1A1008'; ctx.fill();
  ctx.strokeStyle = 'rgba(201,146,74,0.2)'; ctx.lineWidth = 1; ctx.stroke();
  const db = dbMin + (value / 100) * (dbMax - dbMin);
  if (dbOutId) setEl(dbOutId, fmtDb(db));
}

function drawKnobVol(value)    { drawKnobGeneric('knob-canvas',        value, -40, 12, 'knob-db',   v => (v > 0 ? '+' : '') + v.toFixed(1) + ' dB'); }
function drawKnobBass(value)   { drawKnobGeneric('knob-bass-canvas',   value, -15, 15, 'bass-db',   v => (v > 0 ? '+' : '') + v.toFixed(1) + ' dB'); }
function drawKnobTreble(value) { drawKnobGeneric('knob-treble-canvas', value, -15, 15, 'treble-db', v => (v > 0 ? '+' : '') + v.toFixed(1) + ' dB'); }

function aplicarKnob(tipo, value) {
  if (tipo === 'vol') {
    knobValue = value; drawKnobVol(value);
    if (gainNode) gainNode.gain.value = value / 100;
  } else if (tipo === 'bass') {
    bassValue = value; drawKnobBass(value);
    if (bassFilter) bassFilter.gain.value = ((value - 50) / 50) * 15;
  } else if (tipo === 'treble') {
    trebleValue = value; drawKnobTreble(value);
    if (trebleFilter) trebleFilter.gain.value = ((value - 50) / 50) * 15;
  }
}

// La perilla sigue al dedo alrededor del círculo.
function bindKnob(canvasId, tipo, getValue) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  function poner(v) {
    v = Math.max(0, Math.min(100, v));
    aplicarKnob(tipo, v);
    canvas.setAttribute('aria-valuenow', Math.round(v));
  }
  function valorEn(e) {
    const r = canvas.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < 6) return null; // justo en el centro no hay dirección
    // 0° = arranque del arco (abajo a la izquierda), 270° = final (abajo a la derecha)
    const g = (Math.atan2(dy, dx) * 180 / Math.PI - 135 + 720) % 360;
    if (g > 270) return g > 315 ? 0 : 100; // hueco de abajo: se queda en la punta más cercana
    return g / 2.7;
  }
  canvas.addEventListener('pointerdown', function (e) {
    knobDragging = tipo;
    canvas.setPointerCapture(e.pointerId);
    const v = valorEn(e);
    if (v !== null) poner(v);
    e.preventDefault();
    canvas.focus({ preventScroll: true });
  });
  canvas.addEventListener('pointermove', function (e) {
    if (knobDragging !== tipo) return;
    const v = valorEn(e);
    // Sin saltos de mínimo a máximo al cruzar por abajo
    if (v === null || Math.abs(v - getValue()) > 50) return;
    poner(v);
  });
  function soltar() { if (knobDragging === tipo) knobDragging = null; }
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);
  canvas.addEventListener('keydown', function (e) {
    const paso = { ArrowUp: 4, ArrowRight: 4, ArrowDown: -4, ArrowLeft: -4 }[e.key];
    if (!paso) return;
    poner(getValue() + paso);
    e.preventDefault();
  });
  canvas.setAttribute('aria-valuenow', Math.round(getValue()));
}

function initKnobs() {
  drawKnobVol(knobValue); drawKnobBass(bassValue); drawKnobTreble(trebleValue);
  bindKnob('knob-canvas',        'vol',    () => knobValue);
  bindKnob('knob-bass-canvas',   'bass',   () => bassValue);
  bindKnob('knob-treble-canvas', 'treble', () => trebleValue);
}

// ══════════════════════════════════════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════════════════════════════════════

function esCortina(t) { return String(t.G || '').trim().toLowerCase() === 'cortina'; }
function fmt(seg) { const s = Math.max(0, Math.floor(seg)); return Math.floor(s / 60) + ':' + (s % 60).toString().padStart(2, '0'); }
function setEl(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
function activarRing(on) { const r = document.querySelector('.album-spinning-ring'); if (r) r.classList[on ? 'add' : 'remove']('active'); }

function resetProgressUI() {
  const pf = document.getElementById('progress-fill');
  if (pf) pf.style.width = '0%';
  setEl('time-current', '0:00');
}

function mostrarEstadoCarga(msg) {
  const el = document.getElementById('carga-estado');
  if (!el) return;
  el.textContent   = msg || '';
  el.style.display = msg ? 'block' : 'none';
}

function mostrarToast(msg) {
  let t = document.getElementById('manijero-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'manijero-toast';
    t.style.cssText =
      'position:fixed;bottom:24px;right:24px;background:#1A1008;color:#C9924A;' +
      'border:1px solid rgba(201,146,74,0.4);border-radius:6px;padding:10px 18px;' +
      'font-size:13px;z-index:9999;opacity:0;transition:opacity .3s;' +
      'font-family:Oswald,sans-serif;letter-spacing:1px';
    document.body.appendChild(t);
  }
  t.textContent   = msg;
  t.style.opacity = '1';
  setTimeout(function () { t.style.opacity = '0'; }, 4000);
}

function updateClock() {
  const now   = new Date();
  const dias  = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  const meses = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  setEl('evento-hora',  now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0'));
  setEl('evento-fecha', dias[now.getDay()] + ' ' + now.getDate() + ' ' + meses[now.getMonth()]);
}

console.log('El Manijero Radio v3 · lista');
