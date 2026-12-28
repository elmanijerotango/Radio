/* El Manijero · la voz al aire
   En cada cortina dice el nombre de la radio y la orquesta de la tanda que viene. Nunca pisa los temas.
   Todo sale del reloj, así que todos escuchan la misma frase al mismo tiempo.
   Para sumar una orquesta: subir el mp3 a voz/, agregarla en VOZ_FRASES y su nombre (como figura en los temas) en VOZ_ORQUESTAS. */

const VOZ_FONDO = 0.28; // cuánto queda de música mientras habla
const VOZ_FRASES = {
  "marca": "El Manijero Radio.",
  "darienzo": "El Manijero Radio. Juan D'Arienzo.",
  "troilo": "El Manijero Radio. Aníbal Troilo.",
  "pugliese": "El Manijero Radio. Osvaldo Pugliese.",
  "colortango": "El Manijero Radio. Color Tango.",
  "deangelis": "El Manijero Radio. Alfredo De Angelis.",
  "biagi": "El Manijero Radio. Rodolfo Biagi.",
  "disarli": "El Manijero Radio. Carlos Di Sarli.",
  "racciatti": "El Manijero Radio. Donato Racciatti.",
  "fresedo": "El Manijero Radio. Osvaldo Fresedo.",
  "dagostino": "El Manijero Radio. Ángel D'Agostino, con Ángel Vargas.",
  "komatsu": "El Manijero Radio. Ryota Komatsu.",
  "canaro": "El Manijero Radio. Francisco Canaro.",
  "sassone": "El Manijero Radio. Florindo Sassone.",
  "pontier": "El Manijero Radio. Armando Pontier.",
  "gobbi": "El Manijero Radio. Alfredo Gobbi.",
  "merello": "El Manijero Radio. Tita Merello.",
  "arranque": "El Manijero Radio. El Arranque.",
  "chicana": "El Manijero Radio. La Chicana.",
  "ledesma": "El Manijero Radio. Jorge Dragone, con Argentino Ledesma.",
  "belusi": "El Manijero Radio. Alfredo Belusi.",
  "tanturi": "El Manijero Radio. Ricardo Tanturi, con Alberto Castillo.",
  "abasto": "El Manijero Radio. Las del Abasto.",
  "fierro": "El Manijero Radio. Orquesta Típica Fernández Fierro.",
  "reyes": "El Manijero Radio. Los Reyes del Tango.",
  "dipaulo": "El Manijero Radio. Alberto Di Paulo.",
  "tangox2": "El Manijero Radio. Tango por Dos.",
  "mayor": "El Manijero Radio. Sexteto Mayor.",
  "grela": "El Manijero Radio. Roberto Grela y sus guitarras.",
  "laurenz": "El Manijero Radio. Pedro Laurenz.",
  "rotundo": "El Manijero Radio. Francisco Rotundo."
};
const VOZ_ORQUESTAS = {
  "Juan D'Arienzo": "darienzo",
  "Anibal Troilo": "troilo",
  "Osvaldo Pugliese": "pugliese",
  "Color Tango": "colortango",
  "Alfredo de Angelis": "deangelis",
  "Rodolfo Biagi": "biagi",
  "Carlos Di Sarli": "disarli",
  "Donato Racciatti": "racciatti",
  "Osvaldo Fresedo": "fresedo",
  "D'Agostino - Vargas": "dagostino",
  "Ryota Komatsu": "komatsu",
  "Francisco Canaro": "canaro",
  "Florindo Sassone": "sassone",
  "Armando Pontier": "pontier",
  "Alfredo Gobbi": "gobbi",
  "Tita Merello": "merello",
  "El Arranque": "arranque",
  "La Chicana": "chicana",
  "Jorge Dragone - Argentino Ledesma": "ledesma",
  "Alfredo Belusi": "belusi",
  "Ricardo Tanturi y Alberto Castillo": "tanturi",
  "Las del Abasto": "abasto",
  "2003 - Destruccion Masiva": "fierro",
  "2004 - Vivo en Europa": "fierro",
  "2001 - Envasado en origen": "fierro",
  "2006 - Mucha Mierda": "fierro",
  "Los Reyes del Tango": "reyes",
  "Alberto Di Paulo": "dipaulo",
  "Tango X 2": "tangox2",
  "Sexteto Mayor": "mayor",
  "Roberto Grela (guitarras)": "grela",
  "Pedro Laurenz": "laurenz",
  "Francisco Rotundo": "rotundo"
};
const vozSiempre = /[?&]voz=1/.test(location.search); // para probar: habla en todos los temas
const vozAudios = {};
let vozSuena = null;

function vozElegir(x) {
  if (!esCortina(x) && !vozSiempre) return null;
  let i = prog.findIndex(y => y.ini === x.ini) + (esCortina(x) ? 1 : 0), j = i;
  while (j < prog.length && !esCortina(prog[j])) j++;
  const tanda = prog.slice(i, j), igual = tanda.length && tanda.every(y => y.O === tanda[0].O);
  return (igual && VOZ_ORQUESTAS[tanda[0].O]) || 'marca'; // tanda mezclada (pedidos): solo el nombre de la radio
}

function vozTraer(f) {
  if (!vozAudios[f]) vozAudios[f] = fetch('voz/' + f + '.mp3?v=7').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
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
