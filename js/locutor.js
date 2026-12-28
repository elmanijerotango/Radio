/* El Manijero · la voz al aire
   Habla solo en las cortinas, con unas pocas frases que se van repitiendo. Nunca pisa los temas.
   Todo sale del reloj, así que todos escuchan la misma frase al mismo tiempo.
   Para sumar una frase: subir el mp3 a voz/ y agregarla en VOZ_FRASES. */

const VOZ_FONDO = 0.28; // cuánto queda de música mientras habla
const VOZ_FRASES = {
  "casa": "A esta hora hay gente volviendo a su casa... y otros que recién llegan al bulín. Para los dos hay un tango. El Manijero Radio.",
  "dedos": "Dicen que el tango se baila de a dos. Es mentira. Siempre hay alguien más... del que uno se acuerda.",
  "mensaje": "Si estás por mandar ese mensaje, esperá tres minutos. Escuchá este tango. Después... hacé lo que quieras."
};
const VOZ_NOCHE = ['casa']; // estas solo de 20 a 8
const vozSiempre = /[?&]voz=1/.test(location.search); // para probar: habla en todos los temas
const vozAudios = {};
let vozSuena = null;

function vozElegir(x) {
  if (!esCortina(x) && !vozSiempre) return null;
  const hora = new Date(x.ini - 3 * 3600000).getUTCHours(), noche = hora < 8 || hora >= 20;
  const l = Object.keys(VOZ_FRASES).filter(f => noche || !VOZ_NOCHE.includes(f));
  return l[Math.floor(x.ini / 600000) % l.length]; // cambia cada diez minutos, más o menos una por cortina
}

function vozTraer(f) {
  if (!vozAudios[f]) vozAudios[f] = fetch('voz/' + f + '.mp3?v=5').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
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
    g.setValueAtTime(VOZ_FONDO, cuando + b.duration + 0.15);
    g.linearRampToValueAtTime(1, cuando + b.duration + 2.2);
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
