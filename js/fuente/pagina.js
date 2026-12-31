/* Pone el salón en la página. Si el equipo no tiene aceleración gráfica, muestra el mismo viaje con fotos (img/viaje). */
import { crear } from './salon3d.js';
const caja = document.querySelector('.bg-overlay'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, forzar = /[?&]3d=1/.test(location.search);

// En qué punto del recorrido se sacó cada foto (lo escribe viaje.py)
const enCelu = () => Recorrido.movil.matches;

// En el celular, al pasar a otra aplicación se suelta todo el salón (cientos de megas) y queda solo la música: si no, Android
// cierra la página para hacer lugar y la radio se corta. Al volver se arma de nuevo, con la foto de ese punto mientras tanto.
const esTel = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
const E = window.Estreno && window.Estreno.noche ? window.Estreno : null;   // mes de inauguración (js/estreno.js)
let soltar = null, volver = null, suelto = false, reloj = 0;
if (esTel) document.addEventListener('visibilitychange', function () {
  clearTimeout(reloj);
  if (document.hidden) reloj = setTimeout(function () { if (document.hidden && soltar && !suelto) { suelto = true; soltar(); } }, 3000);
  else if (suelto) { suelto = false; volver(); }
});
const FOTOS_T = [0.0,0.08,0.227,0.414,0.614,0.797,0.937,1.006,1.097,1.252,1.443,1.642,1.82,1.951,2.023,2.173,2.412,2.713,3.05,3.399,3.733,4.027,4.254,4.39,4.515,4.649,4.783,4.917,5.052,5.186,5.32,5.454,5.575,5.662,5.75,5.837,5.925,6.013,6.103,6.192,6.282,6.372,6.462,6.551,6.641,6.731,6.821,6.91,7.0,7.09,7.179,7.269,7.359,7.449,7.538,7.628,7.718,7.808,7.897,7.987,8.091,8.197,8.303,8.409,8.515,8.621,8.727,8.833,8.939,9.025,9.083,9.142,9.2,9.258,9.317,9.375,9.433,9.492,9.536,9.577,9.619,9.661,9.702,9.744,9.786,9.827,9.869,9.911,9.952,9.994,10.075,10.162,10.25,10.338,10.425,10.513,10.6];
function conFotos() {
  if (E) caja.classList.add('con-fotos');
  let FOTOS = FOTOS_T.length; const V = '?v=' + (window.VERSION_3D || 1), foto = document.createElement('canvas'), g = foto.getContext('2d'), L = []; let modo = '', p = -1, ultima = null;
  foto.setAttribute('aria-hidden', 'true'); caja.append(foto);
  function traer(i) { if (!L[i]) { const f = L[i] = new Image(); f.onload = () => { f.lista = 1; ultima = null; }; f.src = 'img/viaje/' + modo + '-' + String(i).padStart(2, '0') + '.webp' + V; } return L[i]; }
  function medir() {
    const w = caja.clientWidth, h = caja.clientHeight, m = enCelu() ? 'celu' : 'compu'; const n = Math.min(devicePixelRatio || 1, 2); foto.width = Math.round(w * n); foto.height = Math.round(h * n); ultima = null; p = -1;
    if (m === modo) return; modo = m; L.length = 0; FOTOS = m === 'celu' ? 161 : FOTOS_T.length;
    // Primero salteadas y después todas, para que el viaje ande enseguida
    let q = []; [8, 4, 2, 1].forEach(s => { for (let i = 0; i < FOTOS; i += s) if (!q.includes(i)) q.push(i); });
    (function sigue() { if (modo !== m || !q.length) return; const f = traer(q.shift()); const n = () => sigue(); if (f.lista) n(); else { f.addEventListener('load', n, { once: true }); f.addEventListener('error', n, { once: true }); } })();
  }
  (function cuadro() {
    requestAnimationFrame(cuadro);
    if (suelto || document.body.classList.contains('tapado')) return;
    const c = Recorrido.camara();
    if (modo === 'celu') return fundir(c / 8 * (FOTOS - 1));
    let n = 0; while (n < FOTOS - 2 && c > FOTOS_T[n + 1]) n++;
    const meta = n + Math.max(0, Math.min(1, (c - FOTOS_T[n]) / (FOTOS_T[n + 1] - FOTOS_T[n]))); p = p < 0 ? meta : p + (meta - p) * 0.16;
    let i = Math.round(p); for (let d = 0; d < FOTOS && !(L[i] && L[i].lista); d++) i = Math.max(0, Math.min(FOTOS - 1, Math.round(p) + (d % 2 ? -1 : 1) * Math.ceil(d / 2)));
    const f = L[i]; if (!f || !f.lista || f === ultima) return; ultima = f;
    const k = Math.max(foto.width / f.width, foto.height / f.height), w = f.width * k, h = f.height * k; g.drawImage(f, (foto.width - w) / 2, (foto.height - h) / 2, w, h); foto.classList.add('listo');
  })();
  // En el celular se funden las dos fotos vecinas, así el viaje no va a los saltos
  function fundir(q) {
    if (q === p && ultima) return;
    const a = Math.min(FOTOS - 2, Math.floor(q)), u = Math.max(0, Math.min(1, (q - a - 0.32) / 0.36)), va = u * u * (3 - 2 * u), pone = function (f, o) { const k = Math.max(foto.width / f.width, foto.height / f.height), w = f.width * k, h = f.height * k; g.globalAlpha = o; g.drawImage(f, (foto.width - w) / 2, (foto.height - h) / 2, w, h); };
    if (L[a] && L[a].lista && L[a + 1] && L[a + 1].lista) { pone(L[a], 1); if (va > 0.01) pone(L[a + 1], va); p = q; ultima = L[a]; }
    else { let i = Math.round(q); for (let d = 0; d < FOTOS && !(L[i] && L[i].lista); d++) i = Math.max(0, Math.min(FOTOS - 1, Math.round(q) + (d % 2 ? -1 : 1) * Math.ceil(d / 2))); if (!L[i] || !L[i].lista) return; pone(L[i], 1); ultima = null; }
    g.globalAlpha = 1; foto.classList.add('listo');
  }
  addEventListener('resize', () => { if (!suelto) medir(); }); medir();
  soltar = function () { modo = ''; L.forEach(f => { f.onload = null; f.src = ''; }); L.length = 0; ultima = null; foto.width = foto.height = 1; };
  volver = medir;
}

function hay3d() {
  try { const c = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !forzar }); if (!c) return false; const x = c.getExtension('WEBGL_lose_context'); x && x.loseContext(); return true; } catch (e) { return false; }
}

if (!hay3d()) conFotos(); else montar();

function montar() { crear(caja, function (x) { caja.style.setProperty('--carga', x); }, !!E).then(function (s) {
  const fin = new AbortController(), opc = { signal: fin.signal };
  const largar = function () { vivo = false; fin.abort(); s.lienzo.remove(); s.r.dispose(); s.r.forceContextLoss(); s.lienzo.width = s.lienzo.height = 1; s = null; soltar = null; };
  volver = function () { if (enCelu() && !E) caja.style.backgroundImage = "url('img/viaje/celu-" + String(Math.round(Math.max(0, Math.min(1, Recorrido.camara() / 8)) * 160)).padStart(2, '0') + ".webp?v=" + (window.VERSION_3D || 1) + "')"; montar(); };
  let t = Recorrido.camara(), mx = 0, my = 0, sx = 0, sy = 0, antes = 0, vivo = true, suma = 0, vistos = 0, quietos = 0, movio = 0;
  caja.append(s.lienzo); s.medir(); if (E) { const v = E.vista(); s.prender(v.prende, v.fuerza); } s.pose(t, 1, 0, 0, E && E.vista().k != null ? s.entrada(0) : null); s.dibujar(0); requestAnimationFrame(() => { s.lienzo.classList.add('listo'); caja.classList.add('lista'); });
  addEventListener('resize', function () { s.medir(); quietos = 0; }, opc);
  s.lienzo.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (!vivo) return; vivo = false; fin.abort(); s.lienzo.remove(); conFotos(); }, opc);
  if (!quieto && !enCelu()) {   // en el celular la cámara no se mueve con la inclinación
    if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true, signal: fin.signal });
    else addEventListener('deviceorientation', e => { if (e.gamma == null) return; mx = Math.max(-1, Math.min(1, e.gamma / 28)); my = Math.max(-1, Math.min(1, (e.beta - 45) / 35)); }, { passive: true, signal: fin.signal });
  }
  soltar = largar;
  if (suelto || (esTel && document.hidden)) { suelto = true; largar(); return; } // se fue mientras se armaba
  (function cuadro(ms) {
    if (!vivo) return;
    requestAnimationFrame(cuadro);
    if (document.body.classList.contains('tapado')) return; // la guía está abierta y tapa el salón
    const meta = Recorrido.camara(), pasa = ms - antes, movil = enCelu(), mueve = Math.abs(meta - t) > (movil ? 0.00001 : 0.0008) || Math.abs(mx - sx) + Math.abs(my - sy) > 0.01;
    if (E) {
      const v = E.vista(); if (mueve || v.k != null || !movio) movio = ms;
      // Los fuegos: en la compu siempre; en el celular hasta doce segundos después de que se dejó de mover, para cuidar la batería
      s.prender(v.prende, v.fuerza * (movil ? Math.max(0, Math.min(1, (12000 - ms + movio) / 1500)) : 1));
      if (v.k != null) { if (pasa < 14) return; antes = ms; t = meta; s.pose(0, 0, 0, 0, s.entrada(v.k)); s.dibujar(ms); quietos = 0; return; }
    }
    // En el celular, con la cámara quieta solo se redibuja si hay discos girando a la vista
    if (movil && !mueve) { quietos++; if (quietos > 3 && t < 6.3 && !(E && ms - movio < 12200)) return; } else quietos = 0;
    if (!mueve && pasa < 31) return;
    const dt = Math.min(0.1, pasa / 1000); antes = ms;
    // Si el equipo no llega, se baja un poco la definición en vez de trabarse. Si ni así alcanza en un celular, pasa a las fotos
    if (mueve && pasa < 400) { vistos++; suma += pasa; if (vistos >= 24) { const cada = suma / vistos; if (cada > (movil ? 45 : 34) && !s.bajarCalidad() && movil && cada > 95) { largar(); conFotos(); return; } vistos = suma = 0; } }
    if (movil) { t = meta; s.pose(t, 0, 0, 0); s.dibujar(ms); return; }
    const k = 1 - Math.exp(-dt * 7); t += (meta - t) * k; sx += (mx - sx) * k * 0.4; sy += (my - sy) * k * 0.4;
    s.pose(t, quieto ? 0 : 1, sx, sy); s.dibujar(ms);
  })(0);
  if (forzar) window.Salon = s;
}).catch(function (e) { console.warn('Salón 3D:', e); conFotos(); }); }
