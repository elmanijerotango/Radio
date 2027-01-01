/* El Manijero · Mes de inauguración
   La puerta de calle, la entrada al salón y la noche de estreno (guirnaldas, Obelisco iluminado y fuegos artificiales).
   Se prende y se apaga solo con las fechas de abajo. Para verlo en cualquier momento: ?estreno */
window.Estreno = (function () {
  const LISTO = true, DE = Date.parse('2027-01-01T00:00:00-03:00'), HASTA = Date.parse('2027-02-01T00:00:00-03:00');
  const prueba = /[?&]estreno/.test(location.search), ya = Date.now(), noche = prueba || (LISTO && ya >= DE && ya < HASTA);
  if (!noche) return { noche: false };
  const K = 'estreno_visto', hoy = new Date().toDateString(), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visto = '', abierta = ''; try { visto = localStorage.getItem(K); abierta = sessionStorage.getItem(K); } catch (e) {}
  // Quien llega por el link de una milonga o de una orquesta va derecho a su ficha, y la puerta se abre cada vez que se entra a la web o a la app (al recargar, no)
  const conPuerta = prueba ? !/^#(guia|orquesta)-/.test(location.hash) : !location.hash && !abierta;
  document.documentElement.classList.add('de-noche'); if (conPuerta) document.documentElement.classList.add('con-puerta');
  // Segundos desde que se abre: la cámara entra, las luces se prenden en ola, y al final queda la radio
  const T = { hojas: 1.5, camara: 1.9, llega: 13.2, luces: 1.6, todas: 7.2, fuegos: 4.2, app: 11.6 };
  let t0 = conPuerta ? 0 : -1, adentro = !conPuerta, caja = null, clip = null, sonando = false, fin = false;
  const seg = () => t0 > 0 ? (performance.now() - t0) / 1000 : 0, tramo = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

  function vista() {
    if (adentro) return { k: null, prende: 1, fuerza: 1 };
    const t = seg(), k = Math.max(0, Math.min(1, (t - T.camara) / (T.llega - T.camara)));
    return { k: k >= 1 ? null : k, prende: .38 + .62 * tramo(T.luces, T.todas, t), fuerza: tramo(T.fuegos, T.fuegos + .4, t) };
  }

  function armar() {
    document.body.classList.add('en-puerta');
    caja = document.createElement('div'); caja.className = 'estreno'; caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-label', 'Mes de inauguración');
    const hoja = l => '<div class="es-hoja ' + l + '"><img src="img/estreno/hoja.webp" alt=""><div class="es-vidrio"><i></i></div></div>';
    caja.innerHTML = '<div class="es-casa"><div class="es-hojas">' + hoja('izq') + hoja('der') + '</div><img class="es-frente" src="img/estreno/fachada.webp" alt=""></div><div class="es-sombra"></div>'
      + '<div class="es-pie"><p>Mes de inauguración</p><button type="button" class="es-entrar"><span>Entrar</span></button></div><button type="button" class="es-saltar" hidden>Saltar</button>';
    try { sessionStorage.setItem(K, '1'); } catch (e) {}
    if (visto === hoy) caja.querySelector('.es-saltar').hidden = false; // el que ya la vio hoy puede pasar directo
    document.body.append(caja); document.documentElement.classList.remove('con-puerta'); medir(); addEventListener('resize', medir);
    caja.querySelector('.es-entrar').addEventListener('click', entrar); caja.querySelector('.es-saltar').addEventListener('click', terminar);
    clip = new Audio('voz/estreno.mp3?v=1'); clip.preload = 'auto';
    // La página de abajo no se mueve mientras está la puerta
    caja.addEventListener('wheel', e => e.preventDefault(), { passive: false }); caja.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    requestAnimationFrame(() => caja.classList.add('lista'));
  }
  // La puerta entra entera en cualquier pantalla: manda el alto o el ancho, lo que quede más justo
  function medir() { const w = innerWidth, h = innerHeight; caja.style.setProperty('--m', Math.max(Math.min(h * .80 / 4.55, w * .86 / 2.9), w / 9.9, h / 5.95).toFixed(2) + 'px'); }

  function entrar() {
    if (t0 > 0) return;
    try { localStorage.setItem(K, hoy); } catch (e) {}
    // Este toque también habilita el reproductor de la radio, que arranca solo cuando termina la bienvenida
    try { const el = prepararReproductor(); el.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='; el.play().catch(() => {}); } catch (e) {}
    const va = () => { if (t0 > 0) return; t0 = performance.now(); caja.classList.add('abre'); setTimeout(() => { if (!fin) caja.querySelector('.es-saltar').hidden = false; }, 4200); seguir(); };
    clip.addEventListener('playing', va, { once: true }); clip.play().catch(va); setTimeout(va, 1200);
    caja.querySelector('.es-entrar').disabled = true; caja.classList.add('toco');
  }
  function seguir() {
    if (fin) return;
    const t = seg();
    if (t > T.app) { document.body.classList.remove('en-puerta'); caja.querySelector('.es-saltar').hidden = true; caja.style.pointerEvents = 'none'; }
    if (!adentro && t > T.llega) adentro = true;
    if (!sonando && (clip.ended || (t > T.llega && clip.duration && clip.currentTime > clip.duration - 1.6) || t > 30 || (clip.paused && t > T.llega))) radio();
    if (adentro && sonando) return cerrar();
    setTimeout(seguir, 100);
  }
  function radio() { if (sonando) return; if (typeof escuchar === 'function' && indiceActual() < 0 && seg() < 40) return; sonando = true; try { if (estadoPanel !== 'playing') escuchar(); } catch (e) {} }
  function terminar() {
    if (fin) return; adentro = true; let v = 1; const c = clip, b = setInterval(() => { v -= .12; if (v <= 0) { clearInterval(b); c.pause(); } else c.volume = v; }, 60);
    document.body.classList.remove('en-puerta'); radio(); caja.classList.add('chau'); setTimeout(cerrar, 500);
  }
  function cerrar() { if (fin) return; fin = true; document.body.classList.remove('en-puerta'); removeEventListener('resize', medir); caja.remove(); }

  if (conPuerta) { if (document.body) armar(); else document.addEventListener('DOMContentLoaded', armar); }
  return { noche: true, vista, get puerta() { return !adentro; } };
})();
