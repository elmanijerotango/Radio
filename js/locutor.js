/* El Manijero · la voz al aire
   Dice solo el nombre de la radio, una vez por cortina. Nunca pisa los temas.
   Todo sale del reloj, así que todos escuchan la misma frase al mismo tiempo.
   Para sumar una frase: subir el mp3 a voz/ y agregarla en VOZ_FRASES. */

const VOZ_FONDO = 0.28; // cuánto queda de música mientras habla
const VOZ_FRASES = {
  "marca": "El Manijero Radio."
};
const vozSiempre = /[?&]voz=1/.test(location.search); // para probar: habla en todos los temas
const vozAudios = {};
let vozSuena = null;

function vozElegir(x) {
  if (!esCortina(x) && !vozSiempre) return null;
  const l = Object.keys(VOZ_FRASES);
  return l[Math.floor(x.ini / 600000) % l.length];
}

function vozTraer(f) {
  if (!vozAudios[f]) vozAudios[f] = fetch('voz/' + f + '.mp3?v=6').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
    .then(b => new Promise((ok, mal) => audioCtx.decodeAudioData(b, ok, mal)))
    .catch(function (e) { delete vozAudios[f]; throw e; });
  return vozAudios[f];
}

// Avisa la transmisión cada vez que empieza algo. "va" es cuántos segundos lleva sonando
function vozAlAire(x, va) {
  vozCallar();
  if (!audioCtx || !sonido || !sonido.baja) return;
  const sig = prog.find(y => y.ini > x.ini), fs = sig && vozElegir(sig);
  if (fs) vozTraer(fs).catch(function () {}); // la próxima ya queda lista
  const f = vozElegir(x), entra = esCortina(x) ? 7 : 1.2, desde = audioCtx.currentTime - va;
  if (!f || (va > 5 && !vozSiempre)) return;
  const turno = vozSuena = {};
  vozTraer(f).then(function (b) {
    if (vozSuena !== turno || estadoPanel !== 'playing') return;
    const t = audioCtx.currentTime, cuando = Math.max(t + 0.9, desde + entra);
    if (cuando - desde > entra + 6 && !vozSiempre) return; // llegó tarde: mejor callado
    const n = audioCtx.createBufferSource(), g = sonido.baja.gain;
    n.buffer = b;
    n.connect(sonido.voz1);
    n.start(cuando);
    turno.n = n;
    // La música nunca se corta: baja, queda de fondo y vuelve de a poco
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, Math.max(t, cuando - 0.8));
    g.linearRampToValueAtTime(VOZ_FONDO, cuando);
    g.setValueAtTime(VOZ_FONDO, cuando + b.duration - 1.6);
    g.linearRampToValueAtTime(1, cuando + b.duration + 0.8);
    turno.aviso = setTimeout(function () { setCopiloto(VOZ_FRASES[f]); }, (cuando - t) * 1000);
  }).catch(function (e) { console.warn('Sin locución:', e.message); });
}

function vozCallar() {
  const v = vozSuena;
  vozSuena = null;
  if (!v) return;
  clearTimeout(v.aviso);
  if (v.n) try { v.n.stop(); } catch (e) {}
  if (sonido && sonido.baja) { const g = sonido.baja.gain, t = audioCtx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(1, t, 0.3); }
}
