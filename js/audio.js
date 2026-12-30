/* El Manijero · reproductor: sonido, graves, agudos y cortinas (reutilizable) */

// ── Web Audio API ──────────────────────────────────────────────────────────
let audioCtx        = null;
let sourceNode      = null;
let bassFilter      = null;
let trebleFilter    = null;
let gainNode        = null;
let cortinaGainNode = null;
let analyserNode    = null;
let audioEl         = null;

// En el celular la música sale directo, sin ecualizador: así sigue con la pantalla bloqueada o en otra aplicación.
// El ecualizador se arma solo si la persona toca graves, agudos, un modo o la limpieza. Al volver a "Original" se saca.
const pideEfectos = () => !EN_CELU || bassValue !== 50 || trebleValue !== 50 || sonidoModo !== 'original' || sonidoLimpio;
let avisoCelu = {};
function avisarUna(k, txt) { if (!EN_CELU || avisoCelu[k]) return; avisoCelu[k] = 1; mostrarToast(txt); }
const AVISO_EFECTOS = 'Con este sonido la música puede cortarse al bloquear el teléfono. Para que siga, dejá graves y agudos en 0 y el modo en Original.';
function revisarMotor() {
  if (!EN_CELU) return;
  const pide = pideEfectos();
  if (pide) avisarUna('efectos', AVISO_EFECTOS);
  if (estadoPanel !== 'playing' || !audioEl || pide === !!sourceNode) return;
  if (pide) { prepararReproductor(); if (tx && tx.seg) emparejar(tx.seg.x.ID); return; }
  soltarMotor();
  if (TxFuente) txIniciar(); else { sonandoIni = 0; alCambiarTema(); }
}
function soltarMotor() {
  if (!sourceNode) return;
  detenerVU(); txCortar(); clearTimeout(esperaSonido);
  if (oyentesTema) { oyentesTema.abort(); oyentesTema = null; }
  audioEl.pause(); audioEl.removeAttribute('src'); audioEl.load();
  audioCtx.removeEventListener('statechange', cuidarSonido); audioCtx.close().catch(function () {});
  audioEl = audioCtx = sourceNode = bassFilter = trebleFilter = gainNode = cortinaGainNode = analyserNode = sonido = null;
  pausaPorAviso = ordenando = false;
}
// Volumen sin ecualizador: perilla, parejo entre temas y entrada y salida de la cortina
let directoTema = 1, directoCortina = 1;
function volumenDirecto() { if (audioEl && !sourceNode) audioEl.volume = Math.max(0, Math.min(1, knobValue / 100 * directoTema * directoCortina)); }

let oyentesTema  = null; // corta los avisos del tema anterior

function initAudioContext() {
  if (audioCtx) return;
  // Reserva grande de sonido: aguanta que el teléfono se ocupe de otra cosa (una notificación, abrir una aplicación)
  const Motor = window.AudioContext || window.webkitAudioContext;
  try { audioCtx = new Motor({ latencyHint: 0.25 }); } catch (e) { audioCtx = new Motor(); }
  audioCtx.addEventListener('statechange', cuidarSonido);
  gainNode = audioCtx.createGain();
  gainNode.gain.value = knobValue / 100;

  bassFilter = audioCtx.createBiquadFilter();
  bassFilter.type = 'lowshelf';
  bassFilter.frequency.value = 200;
  bassFilter.gain.value = ((bassValue - 50) / 50) * 10;

  trebleFilter = audioCtx.createBiquadFilter();
  trebleFilter.type = 'highshelf';
  trebleFilter.frequency.value = 4000;
  trebleFilter.gain.value = ((trebleValue - 50) / 50) * 10;

  cortinaGainNode = audioCtx.createGain();
  cortinaGainNode.gain.value = 1;

  analyserNode = audioCtx.createAnalyser();
  analyserNode.fftSize = 256;
  analyserNode.smoothingTimeConstant = 0.8;

  armarSonido();
}

function conectarAudioEl(el) {
  if (!audioCtx) initAudioContext();
  if (sourceNode) return; // un solo reproductor, se conecta una sola vez
  sourceNode = audioCtx.createMediaElementSource(el);
  sourceNode.connect(sonido.entrada);
}

function iniciarVU() {
  if (vuTimer) return;
  const data = new Uint8Array(analyserNode ? analyserNode.frequencyBinCount : 0);
  vuTimer = setInterval(function () {
    if (!analyserNode || document.hidden) return;
    analyserNode.getByteFrequencyData(data);
    const avg = data.reduce((a, b) => a + b, 0) / data.length;
    const db  = avg > 0 ? (20 * Math.log10(avg / 255)).toFixed(1) : '-∞';
    setEl('meta-lufs', db + ' dB');
  }, 80);
}

function detenerVU() {
  if (vuTimer) { clearInterval(vuTimer); vuTimer = null; }
  setEl('meta-lufs', '—');
}

// Un solo botón, como cualquier radio: escuchar o no escuchar.
// Al volver a escuchar se entra a lo que está al aire en ese momento.
function alternarEscucha() {
  if (estadoPanel === 'playing') dejarDeEscuchar();
  else escuchar();
}

function escuchar() {
  if (estadoPanel === 'playing' || indiceActual() < 0) return;
  estadoPanel = 'playing';
  sumarEscucha = true;
  setTimeout(consultar, 1500); // avisa que hay un oyente más
  sonandoIni = 0;
  alCambiarTema();
  actualizarCopilotoParaTema(prog[indiceActual()], indiceActual());
  actualizarBotones();
  actualizarLiveBadge();
}

function dejarDeEscuchar() {
  estadoPanel = 'stopped';
  clearTimeout(esperaSonido); pausaPorAviso = false;
  setTimeout(consultar, 1500); // y que se fue
  detenerAudio();
  detenerVU();
  activarRing(false);
  resetProgressUI();
  actualizarBotones();
  actualizarLiveBadge();
  setCopiloto('La radio sigue al aire. Cuando quieras, tocá "Escuchar" y te sumás.');
}

// Deja listo el único reproductor de la página. La primera vez tiene que ser
// dentro del toque de la persona: después el aparato lo deja seguir solo.
function prepararReproductor() {
  // Le dice al iPhone que esto es música, no un efecto de la página
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.crossOrigin = 'anonymous';
    audioEl.preload = 'auto';
  }
  if (sourceNode && !pideEfectos()) { soltarMotor(); return prepararReproductor(); }
  if (!pideEfectos()) { volumenDirecto(); return audioEl; }
  try { conectarAudioEl(audioEl); audioEl.volume = 1; } catch (e) { console.warn('Web Audio no disponible:', e); }
  if (audioCtx && audioCtx.state !== 'running') audioCtx.resume().catch(function () {});
  return audioEl;
}

function reproducirEl(el, vigente) {
  el.play().catch(function (err) {
    if (!vigente() || !err || err.name !== 'NotAllowedError') return;
    dejarDeEscuchar();
    setCopiloto('El teléfono frenó la radio. Tocá "Escuchar" y seguimos.');
  });
}

// Título y controles en la pantalla bloqueada
function anunciarTema(x) {
  // Media Session API: declara esta reproducción ante el SO para que
  // siga sonando con pantalla bloqueada y muestre controles nativos
  // en la pantalla de bloqueo / notificaciones (como cualquier app de música).
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title:  x.T  || 'Estudio Tango Radio',
      artist: x.O + (x.por ? ' · ' + tr('Pedido por {x}', x.por) : '') || tr('Radio en vivo'),
      album:  'Estudio Tango · 24 hs',
      artwork: [
        { src: 'https://res.cloudinary.com/dwgwbdtud/image/upload/v1781838389/zcl7vri8xmrryanv6s2l.png', sizes: '512x512', type: 'image/png' }
      ]
    });
    navigator.mediaSession.playbackState = 'playing';

    navigator.mediaSession.setActionHandler('play', function () {
      escuchar();
    });
    navigator.mediaSession.setActionHandler('pause', function () {
      if (estadoPanel === 'playing') dejarDeEscuchar();
    });
    navigator.mediaSession.setActionHandler('previoustrack', null);
    navigator.mediaSession.setActionHandler('nexttrack', null);
  }
}

function volumenCortina(v) {
  if (!cortinaGainNode) return;
  cortinaGainNode.gain.cancelScheduledValues(audioCtx.currentTime);
  cortinaGainNode.gain.setValueAtTime(v, audioCtx.currentTime);
}

// Entrada y salida suaves de la cortina
function desvanecerCortina(seg, conEntrada) {
  if (!cortinaGainNode || seg < CORTINA_FADE_SEG * 2) return;
  const g = cortinaGainNode.gain, t = audioCtx.currentTime;
  g.cancelScheduledValues(t);
  if (conEntrada) { g.setValueAtTime(0.0001, t); g.exponentialRampToValueAtTime(1, t + CORTINA_FADE_SEG); }
  g.setValueAtTime(1, t + seg - CORTINA_FADE_SEG);
  g.exponentialRampToValueAtTime(0.0001, t + seg);
  g.setValueAtTime(1, t + seg + 0.05);
}

function mostrarProgreso(va, total) {
  const pf = document.getElementById('progress-fill');
  if (pf) pf.style.width = Math.min(100, va / total * 100).toFixed(1) + '%';
  setEl('time-current', fmt(va));
  setEl('time-total', fmt(total));
}

// ── Notificaciones y llamadas ──
// Cuando suena un aviso, el teléfono le saca el sonido a la página un instante. Si la música sigue avanzando mientras tanto,
// después sale todo junto: ruido y acelerado. Por eso se frena, se vacía y se retoma limpio.
let ordenando = false, ultimoOrden = 0;
function reacomodarSonido() {
  if (ordenando || estadoPanel !== 'playing' || !audioEl || !audioCtx || !sonido || Date.now() - ultimoOrden < 5000) return;
  ordenando = true; ultimoOrden = Date.now();
  const g = sonido.salida.gain, el = audioEl, seguir = () => estadoPanel === 'playing' && audioEl === el;
  g.cancelScheduledValues(audioCtx.currentTime); g.setTargetAtTime(0, audioCtx.currentTime, 0.015);
  setTimeout(function () {
    if (seguir()) el.pause();
    const fin = function () {
      ordenando = false; marcaRitmo = null;
      const t = audioCtx.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(1, t + 0.5);
      if (seguir()) el.play().catch(function () {});
    };
    setTimeout(function () { audioCtx.state === 'running' ? fin() : audioCtx.resume().then(fin, fin); }, 250);
  }, 80);
}
let esperaSonido = null;
function cuidarSonido() {
  clearTimeout(esperaSonido);
  if (estadoPanel !== 'playing' || !audioEl) return;
  if (audioCtx.state === 'running') { if (audioEl.paused || pausaPorAviso) { pausaPorAviso = false; ultimoOrden = 0; reacomodarSonido(); } return; }
  if (document.hidden) { audioCtx.resume().catch(function () {}); return; } // con la pantalla bloqueada no se frena nada
  // Nos sacaron el sonido: la música espera quieta y se prueba volver cada segundo
  if (!ordenando) { pausaPorAviso = true; audioEl.pause(); }
  const volver = function () {
    if (estadoPanel !== 'playing' || audioCtx.state === 'running') return;
    audioCtx.resume().catch(function () {});
    esperaSonido = setTimeout(volver, 1000);
  };
  esperaSonido = setTimeout(volver, 400);
}
let pausaPorAviso = false, marcaRitmo = null, malRitmo = 0;
// Compara la música con el reloj: si va más rápido o más lento de lo que debe, algo se trabó
setInterval(function () {
  if (document.hidden || estadoPanel !== 'playing' || !audioEl || !audioCtx || audioEl.paused || audioEl.readyState < 3 || ordenando || audioCtx.state !== 'running') { marcaRitmo = null; malRitmo = 0; return; }
  const a = { r: performance.now() / 1000, m: audioEl.currentTime, c: audioCtx.currentTime }, b = marcaRitmo;
  marcaRitmo = a;
  if (!b) return;
  const d = a.r - b.r, musica = (a.m - b.m) / d, motor = (a.c - b.c) / d;
  if (d < 0.8 || d > 5) return;
  malRitmo = musica > 1.12 || motor < 0.88 || motor > 1.12 ? malRitmo + 1 : 0;
  if (malRitmo >= 2) { malRitmo = 0; console.log('Sonido desacomodado, se retoma limpio'); reacomodarSonido(); }
}, 1000);
if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', function () { setTimeout(reacomodarSonido, 300); });

// Vuelve a entrar a lo que está al aire en este momento
let ultimoReenganche = 0;
function reenganchar() {
  if (estadoPanel !== 'playing' || Date.now() - ultimoReenganche < 8000) return;
  ultimoReenganche = Date.now();
  console.log('Reenganchando con lo que está al aire');
  mostrarEstadoCarga('Retomando la radio…');
  if (TxFuente) txIniciar();
  else { sonandoIni = 0; alCambiarTema(); }
}

// Guardián: si debería sonar y no avanza, reengancha. Si otra aplicación
// tomó el sonido (un audio de WhatsApp), espera a que la persona vuelva.
let guardiaPos = -1, guardiaMs = 0;
setInterval(function () {
  if (estadoPanel !== 'playing' || !audioEl) return;
  if (audioEl.currentTime !== guardiaPos) { guardiaPos = audioEl.currentTime; guardiaMs = Date.now(); if (tx) txLatido(tx); return; }
  if (ordenando || pausaPorAviso) { guardiaMs = Date.now(); return; }
  if (audioEl.paused && document.visibilityState !== 'visible') return;
  if (Date.now() - guardiaMs > 12000) { guardiaMs = Date.now(); reenganchar(); }
}, 3000);

// Reproducción tema por tema: solo para navegadores sin transmisión continua
function reproducirAudio(x) {
  sonandoIni = x.ini; directoCortina = 1;
  // Los primeros segundos no se saltean: es la demora normal de carga
  let offsetSeg = (ahoraRadio() - x.ini) / 1000;
  if (offsetSeg < 4) offsetSeg = 0;

  const miGenId = ++audioGenId;

  if (oyentesTema) oyentesTema.abort();
  oyentesTema = new AbortController();
  const opc = { signal: oyentesTema.signal };
  const el = prepararReproductor();
  el.src = (offsetSeg ? x : conLocutor(x, CORTINA_DURACION_SEG)).A;

  // Terminó: sigue el próximo del programa, aunque falte un instante
  let pasado = false;
  function pasarAlSiguiente() {
    if (pasado || audioGenId !== miGenId) return;
    pasado = true;
    detenerVU();
    const sig = prog.find(y => y.ini > x.ini && ahoraRadio() < finDe(y));
    const antes = sig ? sig.ini - ahoraRadio() : 0;
    if (antes > 1500 && antes < 9000 && document.visibilityState === 'visible') { // vamos adelantados: una pausa corta y seguimos a la par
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
     
    anunciarTema(x);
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
  reproducirEl(el, function () { return audioGenId === miGenId; });
}

function detenerAudio() {
  audioGenId++;
  txCortar();
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  if (oyentesTema) { oyentesTema.abort(); oyentesTema = null; }
  if (audioEl) {
    audioEl.pause();
    audioEl.removeAttribute('src');
    audioEl.load();
  }
  sonandoIni = 0;
}
