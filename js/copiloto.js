/* El Manijero · frases de El Manijero */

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
  if (tema.por) {
    const ds = dedicatoriasDe(tema), mia = ds.find(esParaMi);
    setCopiloto(mia ? 'Este tango es para vos, ' + mia.para + '. Te lo dedica ' + mia.u + (mia.texto ? ': "' + mia.texto + '"' : '.')
      : 'Este lo pidió ' + tema.por + (ds.length ? '. ' + ds.map(textoDedicatoria).join(' · ') : '.'));
    return;
  }
  setCopiloto(copilotoPool[0]);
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
