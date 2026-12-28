/* Pone el salón en la página. Si el equipo no tiene aceleración gráfica, muestra el mismo viaje con fotos (img/viaje). */
import { crear } from './salon3d.js';
const caja = document.querySelector('.bg-overlay'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, forzar = /[?&]3d=1/.test(location.search);

function conFotos() {
  const FOTOS = 97, V = '?v=' + (window.VERSION_3D || 1), foto = document.createElement('canvas'), g = foto.getContext('2d'), L = []; let modo = '', p = -1, ultima = null;
  foto.setAttribute('aria-hidden', 'true'); caja.append(foto);
  function traer(i) { if (!L[i]) { const f = L[i] = new Image(); f.onload = () => { f.lista = 1; ultima = null; }; f.src = 'img/viaje/' + modo + '-' + String(i).padStart(2, '0') + '.webp' + V; } return L[i]; }
  function medir() {
    const w = caja.clientWidth, h = caja.clientHeight, m = w / h < 0.9 ? 'celu' : 'compu'; foto.width = w; foto.height = h; ultima = null;
    if (m === modo) return; modo = m; L.length = 0;
    // Primero salteadas y después todas, para que el viaje ande enseguida
    let q = []; [8, 4, 2, 1].forEach(s => { for (let i = 0; i < FOTOS; i += s) if (!q.includes(i)) q.push(i); });
    (function sigue() { if (modo !== m || !q.length) return; const f = traer(q.shift()); const n = () => sigue(); if (f.lista) n(); else { f.addEventListener('load', n, { once: true }); f.addEventListener('error', n, { once: true }); } })();
  }
  (function cuadro() {
    requestAnimationFrame(cuadro);
    if (document.body.classList.contains('tapado')) return;
    const meta = Recorrido.lugar() / Recorrido.FIN * (FOTOS - 1); p = p < 0 ? meta : p + (meta - p) * 0.16;
    let i = Math.round(p); for (let d = 0; d < FOTOS && !(L[i] && L[i].lista); d++) i = Math.max(0, Math.min(FOTOS - 1, Math.round(p) + (d % 2 ? -1 : 1) * Math.ceil(d / 2)));
    const f = L[i]; if (!f || !f.lista || f === ultima) return; ultima = f;
    const k = Math.max(foto.width / f.width, foto.height / f.height), w = f.width * k, h = f.height * k; g.drawImage(f, (foto.width - w) / 2, (foto.height - h) / 2, w, h); foto.classList.add('listo');
  })();
  addEventListener('resize', medir); medir();
}

function hay3d() {
  try { const c = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !forzar }); if (!c) return false; const x = c.getExtension('WEBGL_lose_context'); x && x.loseContext(); return true; } catch (e) { return false; }
}

if (!hay3d()) conFotos();
else crear(caja, function (x) { caja.style.setProperty('--carga', x); }).then(function (s) {
  let t = Recorrido.camara(), mx = 0, my = 0, sx = 0, sy = 0, antes = 0, vivo = true, lentos = 0, vistos = 0;
  caja.append(s.lienzo); s.medir(); s.pose(t, 1, 0, 0); s.dibujar(0); requestAnimationFrame(() => { s.lienzo.classList.add('listo'); caja.classList.add('lista'); });
  addEventListener('resize', s.medir);
  s.lienzo.addEventListener('webglcontextlost', function (e) { e.preventDefault(); vivo = false; s.lienzo.remove(); conFotos(); });
  if (!quieto) {
    if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    else addEventListener('deviceorientation', e => { if (e.gamma == null) return; mx = Math.max(-1, Math.min(1, e.gamma / 28)); my = Math.max(-1, Math.min(1, (e.beta - 45) / 35)); }, { passive: true });
  }
  (function cuadro(ms) {
    if (!vivo) return;
    requestAnimationFrame(cuadro);
    if (document.body.classList.contains('tapado')) return; // la guía está abierta y tapa el salón
    const meta = Recorrido.camara(), pasa = ms - antes, mueve = Math.abs(meta - t) > 0.0008 || Math.abs(mx - sx) + Math.abs(my - sy) > 0.01;
    if (!mueve && pasa < 31) return;
    const dt = Math.min(0.1, pasa / 1000); antes = ms;
    // Si el equipo no llega, se baja un poco la definición en vez de trabarse
    if (mueve && pasa < 200) { vistos++; if (pasa > 36) lentos++; if (vistos >= 50) { if (lentos > 28) s.bajarCalidad(); vistos = lentos = 0; } }
    const k = 1 - Math.exp(-dt * 7); t += (meta - t) * k; sx += (mx - sx) * k * 0.4; sy += (my - sy) * k * 0.4;
    s.pose(t, quieto ? 0 : 1, sx, sy); s.dibujar(ms);
  })(0);
  if (forzar) window.Salon = s;
}).catch(function (e) { console.warn('Salón 3D:', e); conFotos(); });
