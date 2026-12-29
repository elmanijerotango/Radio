/* El Manijero · el recorrido
   Al bajar no se mueve la página: se mueve la cámara y los sectores se van reemplazando en el mismo lugar.
   Para sumar un sector: agregar el panel en index.html con su data-parada y una línea en PARADAS. */
const Recorrido = (function () {
  // lugar: cuántas pantallas hay que bajar para llegar. t: parada de la cámara (ver js/fuente/camino.js). hasta: el panel queda fijo hasta ahí
  const PARADAS = [
    { id: 'sonido', lugar: 0, t: 0 }, { id: 'sonando', lugar: 0.8, t: 1 }, { id: 'viene', lugar: 1.6, t: 2 }, { id: 'chat', lugar: 2.7, t: 4.4 },
    { lugar: 3.7, t: 5.55 }, { id: 'guia', lugar: 4.3, t: 6, hasta: 6.5 }, { lugar: 6.9, t: 8 },
    { id: 'orquestas', lugar: 8, t: 9, hasta: 9 }, { lugar: 9, t: 9.5 }, { id: 'tdj', lugar: 10.4, t: 10, hasta: 11.7 }, { lugar: 11.2, t: 10.6 }
  ];
  // En el celular cada deslizada es un paso: la cámara hace sola el viaje hasta la sección siguiente (js/fuente/camino.js, CELU: un número por paso)
  const PASOS = ['sonido', 'sonando', 'guia', 'orquestas', 'tdj'], PASO_DE = { radio: 0, sonido: 0, sonando: 1, guia: 2, orquestas: 3, tdj: 4 };
  const SECCIONES = [
    { id: 'radio', nombre: 'Estudio Tango Radio', desde: 0, lugar: 0 },
    { id: 'guia', nombre: 'Estudio Tango Guía', desde: 3.55, lugar: 4.5 },
    { id: 'orquestas', nombre: 'Estudio Tango Orquestas', desde: 7.2, lugar: 8.2 },
    { id: 'tdj', nombre: 'Estudio Tango DJ', desde: 9.6, lugar: 10.6 }
  ];
  const movil = matchMedia('(max-width: 768px)');
  const FIN_PC = PARADAS[PARADAS.length - 1].lugar;
  let FIN = 1, meta = 0, va = 0, vel = 0, corre = 0, antes = 0;   // meta: paso elegido; va: por dónde anda la cámara
  const tramo = document.getElementById('tramo'), regla = document.getElementById('regla');
  const puntos = [...document.querySelectorAll('.puntos i')];
  const paneles = [...document.querySelectorAll('.panel')].map(el => ({ el, p: null }));
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let alto = 1, seccion = '', parada = '', viaje = 0;

  function elegir() {
    FIN = movil.matches ? PASOS.length - 1 : FIN_PC;
    paneles.forEach(x => { x.p = PARADAS.find(q => q.id === x.el.dataset.parada) || null; x.k = PASOS.indexOf(x.el.dataset.parada); x.el.style.removeProperty('--corre'); if (movil.matches && x.k < 0) { x.el.classList.add('fuera'); x.el.style.opacity = 0; } });
    document.documentElement.classList.toggle('pasos', movil.matches);
    // Los próximos temas se ven junto con lo que suena; el chat sale de su sector y se abre encima
    const cola = document.getElementById('queue-list'), chat = document.getElementById('chat-flotante'), pone = (el, d) => { if (el.parentElement !== d) d.append(el); };
    if (movil.matches) { pone(cola, document.getElementById('despues')); pone(chat, document.body); }
    else { document.querySelector('.card-tanda > .titulo').after(cola); pone(chat, document.querySelector('[data-parada=chat]')); document.body.classList.remove('charla'); }
  }
  movil.addEventListener('change', () => { const id = seccion; elegir(); medir(); ir(id); });

  function medir() {
    alto = regla.clientHeight || innerHeight;
    tramo.style.height = movil.matches ? '0' : Math.round(alto * FIN + innerHeight) + 'px';   // en el celular la página no se desplaza
    if (movil.matches) { avisar(PASOS[meta]); pintar(); } else mover();
  }
  const lugar = () => Math.max(0, Math.min(FIN, scrollY / alto));

  // Parada de la cámara según cuánto se bajó. Cerca de cada sector va más despacio
  function camara() {
    if (movil.matches) return va;
    const y = lugar(); let i = 0;
    while (i < PARADAS.length - 2 && y > PARADAS[i + 1].lugar) i++;
    const a = PARADAS[i], b = PARADAS[i + 1], u = Math.max(0, Math.min(1, (y - a.lugar) / (b.lugar - a.lugar))), s = i < 3 ? u + (u * u * (3 - 2 * u) - u) * 0.75 : u;
    return a.t + (b.t - a.t) * s;
  }

  function avisar(cual, y) {
    const id = y === undefined ? (PASO_DE[cual] < 2 ? 'radio' : cual) : SECCIONES.filter(z => y >= z.desde).pop().id, s = SECCIONES.find(z => z.id === id);
    if (s.id !== seccion) {
      seccion = s.id;
      document.body.dataset.seccion = s.id;
      document.getElementById('evento-nombre').textContent = s.nombre;
      document.querySelectorAll('.acceso').forEach(b => { const si = b.dataset.ir === s.id; b.classList.toggle('activo', si); if (si) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }
    if (cual !== parada) { parada = cual; document.body.dataset.parada = cual; document.dispatchEvent(new CustomEvent('parada', { detail: cual })); }
  }

  function mover() {
    if (movil.matches) return;
    const y = lugar(); let cual = '', mejor = 9;
    paneles.forEach(function (x) {
      if (!x.p) return;
      const d = x.p.hasta && y > x.p.lugar ? Math.max(0, y - x.p.hasta) : y - x.p.lugar, q = Math.max(0, Math.min(1, (Math.abs(d) - 0.24) / 0.17));
      x.el.style.opacity = (1 - q).toFixed(3);
      x.el.style.setProperty('--corre', (-Math.sign(d) * q * 46).toFixed(1) + 'px');
      x.el.classList.toggle('fuera', q >= 1);
      if (Math.abs(d) < mejor) { mejor = Math.abs(d); cual = x.p.id; }
    });
    avisar(cual, y);
  }

  // ── Celular ──
  function paso(k) { k = Math.max(0, Math.min(PASOS.length - 1, k)); if (k === meta) return; meta = k; avisar(PASOS[meta]); arrancar(); }
  const libre = () => movil.matches && !document.body.matches('.tapado, .charla') && document.getElementById('modal-pedido').style.display === 'none';
  let y0 = null, x0 = 0, rueda = 0;
  addEventListener('touchstart', function (e) { const t = e.touches[0]; y0 = libre() && e.touches.length === 1 && !e.target.closest('canvas[role=slider], input') ? t.clientY : null; x0 = t.clientX; }, { passive: true });
  addEventListener('touchmove', function (e) {
    if (y0 === null) return;
    const t = e.touches[0], dy = t.clientY - y0, dx = t.clientX - x0;
    if (Math.abs(dy) < 32 || Math.abs(dy) < Math.abs(dx) * 1.2) return;
    y0 = null; paso(meta + (dy < 0 ? 1 : -1));   // una deslizada, un paso
  }, { passive: true });
  addEventListener('wheel', function (e) { if (!libre() || Math.abs(e.deltaY) < 4) return; const ya = performance.now(), sigue = ya - rueda < 260; rueda = ya; if (!sigue) paso(meta + Math.sign(e.deltaY)); }, { passive: true });
  addEventListener('keydown', function (e) { if (!libre() || e.target.closest('input, canvas')) return; const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); paso(meta + d); } });
  function arrancar() { if (!corre) { antes = 0; corre = requestAnimationFrame(viajar); } }
  // Resorte sin rebote: arranca y frena suave, y nunca se pasa ni vuelve para atrás
  function viajar(ms) {
    const dt = antes ? Math.min(0.034, (ms - antes) / 1000) : 0.016, lejos = Math.abs(meta - va), w = quieto ? 60 : lejos < 1.3 && meta + va < 2 ? 2.1 : 1.55; antes = ms;
    const f = vel + w * (va - meta), e = Math.exp(-w * dt), d = va - meta;
    va = meta + (d + f * dt) * e; vel = (vel - w * f * dt) * e;
    if (Math.abs(meta - va) < 0.0006 && Math.abs(vel) < 0.002) { va = meta; vel = 0; corre = 0; } else corre = requestAnimationFrame(viajar);
    pintar();
  }
  function pintar() {
    puntos.forEach((x, k) => x.classList.toggle('va', k === meta));
    paneles.forEach(function (x) { if (x.k < 0) return; const si = x.k === meta && Math.abs(va - x.k) < 0.13; x.el.classList.toggle('fuera', !si); x.el.style.opacity = si ? 1 : 0; });
  }

  function ir(id) {
    if (movil.matches) { if (PASO_DE[id] === undefined) return; paso(PASO_DE[id]); return; }
    const z = SECCIONES.find(q => q.id === id) || PARADAS.find(q => q.id === id);
    if (!z) return;
    const de = scrollY, a = z.lugar * alto, dura = quieto ? 1 : Math.min(3600, 900 + Math.abs(a - de) / alto * 330), t0 = performance.now(), mio = ++viaje;
    (function paso(t) {
      if (mio !== viaje) return;
      const u = Math.min(1, (t - t0) / dura), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      scrollTo(0, de + (a - de) * e);
      if (u < 1) requestAnimationFrame(paso);
    })(t0);
  }
  ['wheel', 'touchstart', 'keydown'].forEach(e => addEventListener(e, () => { viaje++; }, { passive: true }));
  document.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => ir(b.dataset.ir)));
  addEventListener('scroll', mover, { passive: true });
  addEventListener('resize', medir);
  elegir(); medir();
  return { camara, ir, lugar, get FIN() { return FIN; }, movil, parada: () => parada };
})();
