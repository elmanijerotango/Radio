/* El Manijero · la voz al aire
   De 8 a 20 (hora argentina) es una radio: presenta la orquesta al empezar la tanda y charla en el medio.
   De 20 a 8 es una milonga: habla solo en las cortinas y no pisa los temas.
   Todo sale del reloj, así que todos escuchan la misma frase al mismo tiempo.
   Para sumar una frase: subir el mp3 a voz/ y agregarla acá. */

const VOZ_FONDO = 0.28; // cuánto queda de música mientras habla
const VOZ_ORQUESTAS = {
  "Juan D'Arienzo": "darienzo",
  "Carlos Di Sarli": "disarli",
  "Anibal Troilo": "troilo",
  "Osvaldo Pugliese": "pugliese",
  "Rodolfo Biagi": "biagi",
  "Alfredo de Angelis": "deangelis",
  "D'Agostino - Vargas": "dagostino",
  "Osvaldo Fresedo": "fresedo",
  "Francisco Canaro": "canaro",
  "Ricardo Tanturi y Alberto Castillo": "tanturi",
  "Color Tango": "colortango",
  "Donato Racciatti": "racciatti",
  "Florindo Sassone": "sassone",
  "Alfredo Gobbi": "gobbi",
  "Armando Pontier": "pontier",
  "Tita Merello": "merello",
  "Ryota Komatsu": "komatsu",
  "Jorge Dragone - Argentino Ledesma": "ledesma",
  "Alfredo Belusi": "belusi",
  "Pedro Laurenz": "laurenz",
  "Roberto Grela (guitarras)": "grela",
  "El Arranque": "arranque",
  "La Chicana": "chicana",
  "Sexteto Mayor": "mayor",
  "Los Reyes del Tango": "reyes",
  "Las del Abasto": "abasto"
};
const VOZ_FRASES = {
  "darienzo-d": "Che, ¿estás sentado? Bueno... parate. Ahora viene el rey del compás. Juan D'Arienzo.",
  "disarli-d": "Esto que viene es pura elegancia. El señor del tango... Carlos Di Sarli. Subí un poquito el volumen.",
  "troilo-d": "Quedate un ratito más. Lo que viene ahora es Aníbal Troilo... y con Pichuco no se habla. Se escucha.",
  "pugliese-d": "Ahora sí... respirá hondo. Viene don Osvaldo Pugliese. Esto se escucha con el cuerpo.",
  "pedi-d": "Che, ¿y vos? ¿Ya pediste tu tango? Escribime en el chat... que yo te lo pongo.",
  "quedate-d": "Estás escuchando El Manijero Radio. Tango, las veinticuatro horas. Quedate... que recién empezamos.",
  "dedica-d": "Si estás pensando en alguien... dedicale un tango. Lo pedís en el chat, ponés el nombre... y listo.",
  "pedido-d": "Este no lo elegí yo, eh. Este lo pidieron ustedes. Fijate en la pantalla quién fue.",
  "pedido-n": "Este tango... lo pidió alguien que está del otro lado. Mirá la pantalla. Quizás... es para vos."
};
const vozSiempre = /[?&]voz=1/.test(location.search); // para probar: habla en todos los temas
const vozAudios = {};
let vozSuena = null;

function vozElegir(x) {
  const i = prog.findIndex(y => y.ini === x.ini);
  if (i < 0) return null;
  const hora = new Date(x.ini - 3 * 3600000).getUTCHours(), dia = hora >= 8 && hora < 20;
  const una = function () { const l = Array.from(arguments).filter(f => VOZ_FRASES[f]); return l[Math.floor(x.ini / 60000) % l.length]; };
  const de = (y, s) => { const f = (VOZ_ORQUESTAS[y.O] || '') + s; return VOZ_FRASES[f] ? f : null; };
  if (!dia) {
    if (!esCortina(x)) return x.por ? una('pedido-n') : vozSiempre ? de(x, '-n') || una('noche1-n', 'noche2-n', 'noche3-n') : null;
    let j = i + 1;
    while (j < prog.length && !esCortina(prog[j])) j++;
    const tanda = prog.slice(i + 1, j), igual = tanda.length && tanda.every(y => y.O === tanda[0].O);
    return (igual && de(tanda[0], '-n')) || una('noche1-n', 'noche2-n', 'noche3-n');
  }
  if (esCortina(x)) return null;
  if (x.por && !(i && prog[i - 1].por)) return una('pedido-d');
  let a = i;
  while (a > 0 && !esCortina(prog[a - 1])) a--;
  const lugar = a > 0 ? i - a : -1; // sin cortina a la vista no se sabe en qué parte de la tanda va
  if (lugar === 0 || vozSiempre) return de(x, '-d') || una('quedate-d');
  return lugar === 2 ? una('pedi-d', 'quedate-d', 'dedica-d') : null;
}

function vozTraer(f) {
  if (!vozAudios[f]) vozAudios[f] = fetch('voz/' + f + '.mp3').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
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
