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
  "pedido-n": "Este tango... lo pidió alguien que está del otro lado. Mirá la pantalla. Quizás... es para vos.",
  "noche1-n": "La noche es larga... y la pista está abierta. Quedate conmigo. Ya viene otra tanda.",
  "noche2-n": "Descansá un ratito... tomá algo. Enseguida seguimos bailando. Acá, en El Manijero.",
  "noche3-n": "Si no podés dormir... no estás solo. Acá hay música, y estoy yo. Pedime un tango.",
  "darienzo-n": "Y ahora, milongueros... a buscar pareja. La próxima tanda es de Juan D'Arienzo.",
  "disarli-n": "La que viene es para caminarla despacio... bien abrazados. Carlos Di Sarli.",
  "troilo-n": "Cerrá los ojos un segundo... Ahora viene Pichuco. Aníbal Troilo.",
  "pugliese-n": "A esta hora... no hay nada como esto. Osvaldo Pugliese. Abrazala fuerte.",
  "biagi-d": "¿Escuchás ese piano? Le decían Manos Brujas... y vas a entender por qué. Rodolfo Biagi.",
  "biagi-n": "Ahora viene un piano que no te deja quieto... Manos Brujas. Rodolfo Biagi.",
  "deangelis-d": "Con esta orquesta se enamoró medio Buenos Aires. Alfredo De Angelis.",
  "deangelis-n": "Para bailar bien juntitos... La próxima tanda es de Alfredo De Angelis.",
  "dagostino-d": "Dos Ángeles, una sola orquesta. D'Agostino... y Vargas. Escuchá cómo canta este hombre.",
  "dagostino-n": "Bajito... sin apuro. Ahora vienen los dos Ángeles. D'Agostino y Vargas.",
  "fresedo-d": "Ahora, un poco de finura. El pibe de La Paternal... Osvaldo Fresedo.",
  "fresedo-n": "Para esta hora de la noche... algo suave. Osvaldo Fresedo.",
  "canaro-d": "Este viene de lejos, eh. De cuando el tango era joven. Francisco Canaro.",
  "canaro-n": "Una tanda de las de antes... Francisco Canaro.",
  "tanturi-d": "Se viene el cantor de los cien barrios porteños. Alberto Castillo... con la orquesta de Tanturi.",
  "tanturi-n": "Ahora, a la pista... Ricardo Tanturi, y la voz de Alberto Castillo.",
  "colortango-d": "Si te gusta Pugliese... esto te va a gustar. Color Tango. Escuchá.",
  "racciatti-d": "Cruzamos el charco un ratito. Desde Uruguay... Donato Racciatti.",
  "sassone-d": "Esta orquesta suena a teatro, a luces... a noche grande. Florindo Sassone.",
  "gobbi-d": "El violín romántico del tango. Así le decían... Alfredo Gobbi.",
  "pontier-d": "Bandoneonista y compositor de los grandes. Armando Pontier... y su orquesta.",
  "merello-d": "Ahora viene una que no le pedía permiso a nadie... Tita Merello.",
  "komatsu-d": "Escuchá esto. Un bandoneón... que viene de Japón. Ryota Komatsu.",
  "ledesma-d": "La voz de Argentino Ledesma... con la orquesta de Jorge Dragone. Quedate acá.",
  "belusi-d": "Ahora, una voz con mucho carácter. Alfredo Belusi.",
  "laurenz-d": "Uno de los grandes bandoneones de la historia... Pedro Laurenz.",
  "grela-d": "Ahora mandan las guitarras... Roberto Grela. Escuchá qué lindo.",
  "arranque-d": "Tango de nuestra época. Ellos son... El Arranque.",
  "chicana-d": "Ahora algo distinto... con mucha calle. La Chicana.",
  "mayor-d": "Esto es para escuchar con ganas. El Sexteto Mayor.",
  "reyes-d": "Puro ritmo, eh. Ahora vienen... Los Reyes del Tango.",
  "abasto-d": "Ellas son... Las del Abasto. Dale volumen."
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
  if (!vozAudios[f]) vozAudios[f] = fetch('voz/' + f + '.mp3?v=2').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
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
