/* El Manijero · transmisión continua (reutilizable)
   Los temas se pegan uno detrás del otro en un solo audio que nunca termina.
   El siguiente se carga antes de que acabe el actual: así la música sigue
   aunque la persona esté en otra aplicación o con la pantalla apagada. */

const TxFuente = (function () {
  const M = window.ManagedMediaSource || window.MediaSource;
  return M && M.isTypeSupported && M.isTypeSupported('audio/mpeg') ? M : null;
})();
const TX_ANTICIPO_SEG = 80;  // cuánto antes se empieza a cargar el próximo
let tx = null;
const txMalos = {};         // temas que no se pudieron decodificar

function txIniciar() {
  txCortar();
  const el = prepararReproductor();
  const t = tx = { ms: new TxFuente(), sb: null, segs: [], seg: null, ult: null, cargando: false, corte: new AbortController(), pos: -1, avance: Date.now() };
  const opc = { signal: t.corte.signal };
  el.disableRemotePlayback = true;
  const url = URL.createObjectURL(t.ms);
  t.ms.addEventListener('sourceopen', function () {
    URL.revokeObjectURL(url);
    if (tx !== t || t.sb) return;
    t.sb = t.ms.addSourceBuffer('audio/mpeg');
    try { t.sb.mode = 'sequence'; } catch (e) {}
    txCargar(t);
  }, opc);
  el.addEventListener('timeupdate', function () { txLatido(t); }, opc);
  el.addEventListener('playing', function () { mostrarEstadoCarga(null); activarRing(true); iniciarVU(); }, opc);
  el.addEventListener('waiting', function () { activarRing(false); }, opc);
  el.addEventListener('error', function () {
    if (tx !== t) return;
    const s = t.segs[t.segs.length - 1];
    if (s) txMalos[s.x.ID] = (txMalos[s.x.ID] || 0) + 1;
    console.warn('Error de audio', s && s.x.T);
    setTimeout(function () { if (tx === t) { ultimoReenganche = 0; reenganchar(); } }, 1500);
  }, opc);
  el.src = url;
  reproducirEl(el, function () { return tx === t; });
}

function txCortar() {
  if (!tx) return;
  tx.corte.abort();
  tx = null;
  volumenCortina(1);
}

function txFin(t) { const b = t.sb && t.sb.buffered; return b && b.length ? b.end(b.length - 1) : 0; }

// Elige lo que sigue y lo pega al final de la transmisión
async function txCargar(t) {
  if (tx !== t || t.cargando) return;
  let x, salto = 0, dur = 0;
  if (!t.ult) {
    x = prog[indiceActual()];
    if (!x) return;
    salto = (ahoraRadio() - x.ini) / 1000;
    if (x.D - salto < 5 || txMalos[x.ID] > 1) { x = prog[prog.indexOf(x) + 1] || x; salto = 0; }
    if (salto < 4) salto = 0;
  } else {
    x = prog.find(y => y.ini > t.ult.ini && !(txMalos[y.ID] > 1));
    if (!x) { if (Date.now() - (t.pregunto || 0) > 15000) { t.pregunto = Date.now(); consultar(); } return; }
  }
  t.cargando = true;
  if (esCortina(x)) {
    // La cortina se estira o se acorta unos segundos y deja a todos otra vez a la par
    const arranca = ahoraRadio() + (audioEl && t.segs.length ? txFin(t) - audioEl.currentTime : 0) * 1000;
    const sig = prog.find(y => y.ini > x.ini);
    dur = Math.max(t.segs.length ? 20 : 6, Math.min(75, ((sig ? sig.ini : finDe(x)) - arranca) / 1000));
    salto = 0;
  }
  try {
    const y = conLocutor(x, dur);
    try { await txTraer(t, y, salto, dur); } catch (e) {
      if (y === x || tx !== t || t.segs.some(s => s.x === y)) throw e;
      txMalos[y.ID] = 1; // no cargó la locución: va la cortina sola
      await txTraer(t, x, salto, dur);
    }
    t.ult = x;
  } catch (e) {
    if (tx === t) console.warn('No se pudo cargar', x.T, e.message);
    if (tx === t && t.segs.some(s => s.x === x)) t.ult = x; // quedó a medias: seguir con el próximo
    else if (tx === t && t.segs.length) t.ult = x;
  }
  t.cargando = false;
  if (tx === t) txLatido(t);
}

async function txTraer(t, x, salto, dur) {
  let desde = 0;
  if (salto) {
    let largo = 0;
    try { largo = Number((await fetch(x.A, { method: 'HEAD', signal: t.corte.signal })).headers.get('content-length')); } catch (e) {}
    desde = Math.floor((largo || x.D * 20000) * salto / x.D);
  }
  let leido = desde, fallas = 0, alineado = false, junta = new Uint8Array(0), puesto = 0, lleno = false;
  const muestra = []; // pedacitos del tema para medir su volumen
  // Pasa solo cuadros de audio enteros: las etiquetas y restos del archivo se descartan
  const pegar = async function (todo) {
    let i = 0;
    if (!alineado) {
      i = mp3Inicio(junta, desde === 0);
      if (i < 0) { if (todo) throw new Error('audio ilegible'); return; }
      alineado = true;
    }
    const sale = new Uint8Array(junta.length);
    let n = 0, seg = 0;
    while (i < junta.length - 4) {
      const f = mp3Cuadro(junta, i);
      const fin = i + f;
      if (f && fin + 4 > junta.length) { if (!todo || fin > junta.length) break; }
      else if (!f || !(mp3Cuadro(junta, fin) || mp3Etiqueta(junta, fin))) { i++; continue; }
      if (dur && puesto + seg >= dur) { lleno = true; break; }
      sale.set(junta.subarray(i, fin), n);
      n += f;
      seg += mp3Seg(junta, i);
      i = fin;
    }
    junta = junta.slice(i);
    if (!n) return;
    const inicio = txFin(t);
    await txAgregar(t, sale.slice(0, n));
    if (!puesto) t.segs.push({ x: x, desde: inicio, salto: salto, dur: dur });
    puesto += seg;
    const p = puesto + salto;
    if (muestra.length < 9 && (dur || (salto > 90 && muestra.length < 4) || (p > 12 && p < 26) || (p > 55 && p < 69) || (p > 98 && p < 112))) muestra.push(sale.slice(0, n));
    if (!t.seg) txLatido(t);
  };
  for (;;) {
    try {
      const r = await fetch(x.A, { headers: leido ? { Range: 'bytes=' + leido + '-' } : {}, signal: t.corte.signal });
      if (r.status === 416) break;
      if (!r.ok || (leido && r.status !== 206)) throw new Error('HTTP ' + r.status);
      const lector = r.body.getReader();
      for (;;) {
        const p = await lector.read();
        if (p.done) break;
        fallas = 0;
        leido += p.value.length;
        const j = new Uint8Array(junta.length + p.value.length);
        j.set(junta); j.set(p.value, junta.length); junta = j;
        if (junta.length >= (puesto ? 131072 : 24576)) await pegar(false);
        if (lleno) { lector.cancel(); break; }
      }
      break;
    } catch (e) {
      if (tx !== t || ++fallas > 6 || /ilegible/.test(e.message)) throw e;
      await new Promise(r => setTimeout(r, Math.min(8000, 500 * Math.pow(2, fallas)))); // retoma donde quedó
      if (tx !== t) throw e;
    }
  }
  if (!lleno) await pegar(true);
  // Se mide sin apuro: el tema suele estar cargado mucho antes de sonar
  const todo = new Uint8Array(muestra.reduce((a, m) => a + m.length, 0));
  muestra.reduce(function (a, m) { todo.set(m, a); return a + m.length; }, 0);
  medirNivel(x.ID, todo).then(function () { if (tx === t && t.seg && t.seg.x === x) emparejar(x.ID, true); });
}

async function txAgregar(t, datos) {
  const listo = () => new Promise(function (ok) { t.sb.updating ? t.sb.addEventListener('updateend', ok, { once: true }) : ok(); });
  for (;;) {
    if (tx !== t) throw new Error('cortada');
    await listo();
    try { t.sb.appendBuffer(datos); await listo(); return; } catch (e) {
      if (e.name !== 'QuotaExceededError') throw e;
      // Memoria llena: soltar lo que ya sonó y esperar
      const hasta = audioEl.currentTime - 5;
      if (hasta > 1 && t.sb.buffered.length && t.sb.buffered.start(0) < hasta - 1) { t.sb.remove(0, hasta); await listo(); }
      else await new Promise(r => setTimeout(r, 2000));
    }
  }
}

// Late varias veces por segundo mientras hay sonido, también en segundo plano
function txLatido(t) {
  if (tx !== t || !audioEl) return;
  const ct = audioEl.currentTime;
  if (Math.abs(ct - t.pos) > 0.05) { t.pos = ct; t.avance = Date.now(); }
  let s = null;
  for (const y of t.segs) if (y.desde <= ct + 0.1) s = y;
  if (s && s !== t.seg) {
    t.seg = s;
    sonandoIni = s.x.ini;
    t.segs = t.segs.filter(y => y.desde >= s.desde);
    anunciarTema(s.x);
    emparejar(s.x.ID, !(s.x.ID in nivelesTemas));
    alCambiarTema();
    const i = prog.findIndex(y => y.ini === s.x.ini);
    if (i >= 0) actualizarCopilotoParaTema(s.x, i);
    if (esCortina(s.x)) desvanecerCortina(s.dur - (ct - s.desde), ct - s.desde < 1); else volumenCortina(1);
  }
  if (s) {
    const va = ct - s.desde + s.salto, total = s.dur || s.x.D;
    mostrarProgreso(va, total);
    if (!sourceNode) { const c = esCortina(s.x) ? Math.max(0, Math.min(1, (ct - s.desde + 0.3) / CORTINA_FADE_SEG, (total - va) / CORTINA_FADE_SEG)) : 1; if (c !== directoCortina) { directoCortina = c; volumenDirecto(); } }
    // Muy atrasado (el aparato estuvo dormido): engancharse a lo que está al aire
    if (!s.dur && (ahoraRadio() - s.x.ini) / 1000 - va > 60 ) { reenganchar(); return; }
  }
  if (t.ult && txFin(t) - ct < TX_ANTICIPO_SEG) txCargar(t);
}

// ── Formato mp3: ubicar dónde empieza un cuadro válido ──
const MP3_KBPS1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const MP3_KBPS2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
function mp3Cuadro(b, i) {
  if (b[i] !== 255 || (b[i + 1] & 0xE6) !== 0xE2) return 0; // capa III
  const v = (b[i + 1] >> 3) & 3, k = b[i + 2] >> 4, f = (b[i + 2] >> 2) & 3;
  if (v === 1 || !k || k === 15 || f === 3) return 0;
  const hz = [44100, 48000, 32000][f] / (v === 3 ? 1 : v === 2 ? 2 : 4);
  return Math.floor((v === 3 ? 144000 : 72000) * (v === 3 ? MP3_KBPS1 : MP3_KBPS2)[k] / hz) + ((b[i + 2] >> 1) & 1);
}
function mp3Seg(b, i) { // cuánto dura el cuadro
  const v = (b[i + 1] >> 3) & 3, hz = [44100, 48000, 32000][(b[i + 2] >> 2) & 3] / (v === 3 ? 1 : v === 2 ? 2 : 4);
  return (v === 3 ? 1152 : 576) / hz;
}
function mp3Etiqueta(b, i) { const e = String.fromCharCode(b[i], b[i + 1], b[i + 2]); return e === 'TAG' || e === 'APE' || e === 'LYR'; }
function mp3Inicio(b, desdeCero) {
  let i = 0;
  if (desdeCero && b[0] === 73 && b[1] === 68 && b[2] === 51) i = 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]);
  for (; i < b.length - 4; i++) {
    const n = mp3Cuadro(b, i);
    if (!n) continue;
    if (i + n + 4 > b.length) return -1;
    const m = mp3Cuadro(b, i + n);
    if (!m) continue;
    if (i + n + m + 4 > b.length) return -1;
    if (mp3Cuadro(b, i + n + m)) return i;
  }
  return -1;
}
