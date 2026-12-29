/* El Manijero · tecnología de sonido (reutilizable)
   Volumen parejo entre temas, limpieza de discos viejos, modos de escucha
   y un limitador que evita la distorsión. Todo lo hace el aparato del oyente. */

const MODOS_SONIDO = {
  original:    { corte: 10,  cuerpo: 0,  voz: 0,   brillo: 0,   ancho: 1,    sala: 0,    nivel: 1 },
  auriculares: { corte: 10,  cuerpo: 1,  voz: 0.5, brillo: 1,   ancho: 1.35, sala: 0.24, cola: 0.28, nivel: 0.94 },
  celular:     { corte: 140, cuerpo: 3,  voz: 4,   brillo: 2,   ancho: 1,    sala: 0,    nivel: 0.92 },
  salon:       { corte: 10,  cuerpo: 1,  voz: 0,   brillo: -2,  ancho: 1.15, sala: 0.42, cola: 1.8,  nivel: 0.86 },
};
const NIVEL_META = -16;       // sonoridad a la que se lleva cada tema
const nivelesTemas = {};      // ajuste ya medido de cada tema
let sonido = null;
let sonidoModo = EN_CELU ? 'original' : leerGusto('modo', 'original'); // en el celular siempre arranca directo
let sonidoLimpio = !EN_CELU && leerGusto('limpio', '') === '1';
if (!MODOS_SONIDO[sonidoModo]) sonidoModo = 'original';

function leerGusto(k, defecto) { try { return localStorage.getItem('manijero_' + k) || defecto; } catch (e) { return defecto; } }
function guardarGusto(k, v) { try { localStorage.setItem('manijero_' + k, v); } catch (e) {} }

// música: entrada → limpieza → volumen parejo → tono del disco → modo → graves y agudos → cortina → limitador → baja cuando hablan → volumen
// voz de El Manijero: va aparte, directo al volumen, así las perillas y los modos no la tocan
function armarSonido() {
  const c = audioCtx, s = sonido = {};
  const ganancia = v => { const g = c.createGain(); g.gain.value = v; return g; };
  const filtro = (tipo, hz, q) => { const f = c.createBiquadFilter(); f.type = tipo; f.frequency.value = hz; f.gain.value = 0; if (q) f.Q.value = q; return f; };
  const unir = function () { for (let i = 0; i < arguments.length - 1; i++) arguments[i].connect(arguments[i + 1]); };

  s.entrada = ganancia(1);
  s.entrada.channelCount = 2; s.entrada.channelCountMode = 'explicit';
  // Tono de la limpieza: saca el retumbe del plato y le da cuerpo a voz y bandoneón
  s.limRumor = filtro('highpass', 60, 0.7); s.limCuerpo = filtro('peaking', 260, 0.8); s.limVoz = filtro('peaking', 1900, 0.8);
  s.limCuerpo.gain.value = 1.5; s.limVoz.gain.value = 2;
  unir(s.limRumor, s.limCuerpo, s.limVoz);
  s.parejo = ganancia(1);
  s.corte = filtro('highpass', 10, 0.7); s.cuerpo = filtro('peaking', 280, 0.7); s.voz = filtro('peaking', 2700, 0.8); s.brillo = filtro('highshelf', 7000);
  // Corrección propia de cada disco (ver medirTono)
  s.tono = TONO.map(b => filtro(b.tipo, b.hz, b.q));
  unir.apply(null, [s.parejo].concat(s.tono, [s.corte, s.cuerpo, s.voz, s.brillo]));

  // Amplitud del estéreo
  const parte = c.createChannelSplitter(2), junta = c.createChannelMerger(2);
  s.propio = [ganancia(1), ganancia(1)]; s.cruce = [ganancia(0), ganancia(0)];
  s.brillo.connect(parte);
  [0, 1].forEach(function (i) {
    parte.connect(s.propio[i], i); s.propio[i].connect(junta, 0, i);
    parte.connect(s.cruce[i], i);  s.cruce[i].connect(junta, 0, 1 - i);
  });
  s.modo = ganancia(1);
  junta.connect(s.modo);
  s.sala = c.createConvolver();
  s.salaNivel = ganancia(0);
  unir(s.sala, s.salaNivel, bassFilter);
  unir(s.modo, bassFilter, trebleFilter, cortinaGainNode);

  s.limite = c.createDynamicsCompressor();
  s.limite.threshold.value = -4; s.limite.knee.value = 3; s.limite.ratio.value = 20;
  s.limite.attack.value = 0.002; s.limite.release.value = 0.2;
  s.tope = ganancia(0.84); // compensa lo que el limitador sube solo
  s.salida = ganancia(1); // para frenar y retomar sin chasquidos (ver reacomodarSonido)
  s.perillas = ganancia(1); // lugar para lo que suman graves y agudos, así no distorsiona
  unir(cortinaGainNode, s.perillas, s.limite, s.tope, gainNode, analyserNode, s.salida, c.destination);
  lugarPerillas();
  conectarLimpieza();
  aplicarModo(true);
}

// Al subir graves o agudos se baja un poco el total: cambia el color, no la fuerza
function lugarPerillas() {
  if (!sonido || !sonido.perillas) return;
  const g = Math.max(0, bassFilter.gain.value), a = Math.max(0, trebleFilter.gain.value);
  sonido.perillas.gain.value = Math.pow(10, -(g * 0.6 + a * 0.35) / 20);
}

function conectarLimpieza() {
  const s = sonido;
  if (!s) return;
  s.entrada.disconnect(); s.limVoz.disconnect();
  if (s.limpia) s.limpia.disconnect();
  if (!sonidoLimpio) { s.entrada.connect(s.parejo); return; }
  if (s.limpia) { s.entrada.connect(s.limpia); s.limpia.connect(s.limRumor); } else s.entrada.connect(s.limRumor);
  s.limVoz.connect(s.parejo);
  if (!s.limpia && !s.pidio && audioCtx.audioWorklet) {
    s.pidio = true;
    audioCtx.audioWorklet.addModule('js/limpieza.js?v=8').then(function () {
      s.limpia = new AudioWorkletNode(audioCtx, 'limpieza', { outputChannelCount: [2] });
      conectarLimpieza();
    }).catch(function (e) { console.warn('Limpieza básica:', e.message); });
  }
}

function aplicarModo(yaMismo) {
  const s = sonido;
  if (!s) return;
  const m = MODOS_SONIDO[sonidoModo], t = audioCtx.currentTime;
  const poner = (p, v) => { if (yaMismo) p.value = v; else { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, 0.06); } };
  poner(s.corte.frequency, m.corte);
  poner(s.cuerpo.gain, m.cuerpo); poner(s.voz.gain, m.voz); poner(s.brillo.gain, m.brillo);
  [0, 1].forEach(function (i) { poner(s.propio[i].gain, (1 + m.ancho) / 2); poner(s.cruce[i].gain, (1 - m.ancho) / 2); });
  poner(s.modo.gain, m.nivel);
  poner(s.salaNivel.gain, m.sala);
  try { s.modo.disconnect(s.sala); } catch (e) {}
  if (m.sala) { s.sala.buffer = crearSala(m.cola); s.modo.connect(s.sala); }
}

// El eco de un ambiente: ruido que se apaga, distinto en cada oído y sin agudos filosos
const salas = {};
function crearSala(seg) {
  if (salas[seg]) return salas[seg];
  const hz = audioCtx.sampleRate, n = Math.floor(hz * seg), b = audioCtx.createBuffer(2, n, hz);
  const previo = Math.floor(hz * (seg > 1 ? 0.018 : 0.007));
  for (let q = 0; q < 2; q++) {
    const d = b.getChannelData(q);
    let suave = 0;
    for (let i = previo; i < n; i++) {
      const v = (i - previo) / (n - previo);
      suave += (Math.random() * 2 - 1 - suave) * (0.55 - 0.42 * v);
      d[i] = suave * Math.exp(-6.2 * v);
    }
  }
  return salas[seg] = b;
}

// ── Tono de cada disco ──
// Hay grabaciones empastadas, chillonas o flacas. Se mide el color de cada una y se la acerca, sin exagerar, a un tango bien grabado.
// ideal: cuánto debería sonar esa zona respecto del centro. baja y sube: lo máximo que se corrige
const TONO = [
  { hz: 75, tipo: 'lowshelf', ideal: -9, baja: -6, sube: 3 }, { hz: 170, tipo: 'peaking', q: 0.9, ideal: -3, baja: -6, sube: 3 }, { hz: 420, tipo: 'peaking', q: 0.8, ideal: 0, baja: -4, sube: 2 },
  { hz: 1100, tipo: 'peaking', q: 0.8, ideal: -2, baja: -4, sube: 4 }, { hz: 2600, tipo: 'peaking', q: 0.8, ideal: -6.5, baja: -4, sube: 5 }, { hz: 6500, tipo: 'highshelf', ideal: -14, baja: -4, sube: 4 }
];
const tonosTemas = {};
async function medirTono(id, a) {
  const o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(TONO.length, a.length, a.sampleRate), f = o.createBufferSource(), junta = o.createChannelMerger(TONO.length), uno = o.createGain();
  uno.channelCount = 1; uno.channelCountMode = 'explicit';
  f.buffer = a; f.connect(uno);
  TONO.forEach(function (b, i) {
    const x = o.createBiquadFilter(), y = o.createBiquadFilter();
    x.type = y.type = 'bandpass'; x.frequency.value = y.frequency.value = b.hz; x.Q.value = y.Q.value = 1.2;
    uno.connect(x); x.connect(y); y.connect(junta, 0, i);
  });
  junta.connect(o.destination); f.start();
  const r = await o.startRendering();
  const db = TONO.map(function (b, i) { const d = r.getChannelData(i); let e = 0; for (let j = 0; j < d.length; j += 2) e += d[j] * d[j]; return 10 * Math.log10(e / (d.length / 2) + 1e-12); });
  if (Math.max.apply(null, db) < -55) return;
  const centro = db.reduce((m, v, i) => m + v - TONO[i].ideal, 0) / db.length;
  tonosTemas[id] = TONO.map((b, i) => Math.max(b.baja, Math.min(b.sube, (centro + b.ideal - db[i]) * 0.7)));
}

// ── Volumen parejo ──
// Mide cuánto suena de verdad un tema (como lo oye el oído) con unos segundos de muestra
async function medirNivel(id, mp3) {
  if (id in nivelesTemas || mp3.length < 20000) return;
  try {
    const a = await (audioCtx || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 44100, 44100)).decodeAudioData(mp3.buffer.slice(mp3.byteOffset, mp3.byteOffset + mp3.length));
    await medirTono(id, a).catch(function () {});
    const o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(a.numberOfChannels, a.length, a.sampleRate);
    const f = o.createBufferSource(), p = o.createBiquadFilter(), g = o.createBiquadFilter();
    f.buffer = a;
    p.type = 'highshelf'; p.frequency.value = 1680; p.gain.value = 4;
    g.type = 'highpass'; g.frequency.value = 38; g.Q.value = 0.5;
    f.connect(p); p.connect(g); g.connect(o.destination); f.start();
    const r = await o.startRendering(), paso = Math.floor(a.sampleRate * 0.4), bl = [];
    const cs = Array.from({ length: r.numberOfChannels }, (_, i) => r.getChannelData(i));
    for (let i = 0; i + paso <= r.length; i += paso) {
      let e = 0;
      for (const d of cs) for (let j = i; j < i + paso; j += 2) e += d[j] * d[j];
      bl.push(e / (paso / 2) * (cs.length === 1 ? 2 : 1));
    }
    const media = l => l.reduce((x, y) => x + y, 0) / Math.max(1, l.length), db = e => -0.691 + 10 * Math.log10(e + 1e-12);
    const oye = bl.filter(e => db(e) > -60), corte = db(media(oye)) - 10;
    const nivel = db(media(oye.filter(e => db(e) > corte)));
    if (nivel > -55) nivelesTemas[id] = Math.max(-12, Math.min(10, NIVEL_META - nivel));
  } catch (e) { console.warn('No se pudo medir el volumen:', e.message); }
}
function emparejar(id, despacio) {
  if (!sonido) { directoTema = Math.pow(10, Math.min(3, nivelesTemas[id] || 0) / 20); volumenDirecto(); return; }
  const g = sonido.parejo.gain, t = audioCtx.currentTime;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(Math.pow(10, (nivelesTemas[id] || 0) / 20), t, despacio ? 1.2 : 0.03);
  const c = tonosTemas[id] || [];
  sonido.tono.forEach(function (f, i) { f.gain.cancelScheduledValues(t); f.gain.setTargetAtTime(c[i] || 0, t, despacio ? 1.2 : 0.03); });
}

// ── Botones ──
function pintarSonido() {
  document.querySelectorAll('[data-modo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === sonidoModo)));
  document.getElementById('btn-limpiar').setAttribute('aria-pressed', String(sonidoLimpio));
}
function initSonido() {
  document.querySelectorAll('[data-modo]').forEach(function (b) {
    b.addEventListener('click', function () { sonidoModo = b.dataset.modo; guardarGusto('modo', sonidoModo); aplicarModo(); revisarMotor(); pintarSonido(); });
  });
  document.getElementById('btn-limpiar').addEventListener('click', function () {
    sonidoLimpio = !sonidoLimpio; guardarGusto('limpio', sonidoLimpio ? '1' : '0'); conectarLimpieza(); revisarMotor(); pintarSonido();
  });
  pintarSonido();
}
