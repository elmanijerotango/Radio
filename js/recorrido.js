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
  const SECCIONES = [
    { id: 'radio', nombre: 'Estudio Tango Radio', desde: 0, lugar: 0 },
    { id: 'guia', nombre: 'Estudio Tango Guía', desde: 3.55, lugar: 4.5 },
    { id: 'orquestas', nombre: 'Estudio Tango Orquestas', desde: 7.2, lugar: 8.2 },
    { id: 'tdj', nombre: 'El Manijero · Tango DJ', desde: 9.6, lugar: 10.6 }
  ];
  const FIN = PARADAS[PARADAS.length - 1].lugar, tramo = document.getElementById('tramo'), regla = document.getElementById('regla');
  const paneles = [...document.querySelectorAll('.panel')].map(el => ({ el, p: PARADAS.find(x => x.id === el.dataset.parada) }));
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let alto = 1, seccion = '', parada = '', viaje = 0;

  function medir() { alto = regla.clientHeight || innerHeight; tramo.style.height = Math.round(alto * FIN + innerHeight) + 'px'; mover(); }
  const lugar = () => Math.max(0, Math.min(FIN, scrollY / alto));

  // Parada de la cámara según cuánto se bajó. Cerca de cada sector va más despacio
  function camara() {
    const y = lugar(); let i = 0;
    while (i < PARADAS.length - 2 && y > PARADAS[i + 1].lugar) i++;
    const a = PARADAS[i], b = PARADAS[i + 1], u = Math.max(0, Math.min(1, (y - a.lugar) / (b.lugar - a.lugar))), s = i < 3 ? u + (u * u * (3 - 2 * u) - u) * 0.75 : u;
    return a.t + (b.t - a.t) * s;
  }

  function mover() {
    const y = lugar(); let cual = '', mejor = 9;
    paneles.forEach(function (x) {
      const d = x.p.hasta && y > x.p.lugar ? Math.max(0, y - x.p.hasta) : y - x.p.lugar, q = Math.max(0, Math.min(1, (Math.abs(d) - 0.24) / 0.17));
      x.el.style.opacity = (1 - q).toFixed(3);
      x.el.style.setProperty('--corre', (-Math.sign(d) * q * 46).toFixed(1) + 'px');
      x.el.classList.toggle('fuera', q >= 1);
      if (Math.abs(d) < mejor) { mejor = Math.abs(d); cual = x.p.id; }
    });
    const s = SECCIONES.filter(z => y >= z.desde).pop();
    if (s.id !== seccion) {
      seccion = s.id;
      document.body.dataset.seccion = s.id;
      document.getElementById('evento-nombre').textContent = s.nombre;
      document.querySelectorAll('.acceso').forEach(b => { const si = b.dataset.ir === s.id; b.classList.toggle('activo', si); if (si) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }
    if (cual !== parada) { parada = cual; document.body.dataset.parada = cual; document.dispatchEvent(new CustomEvent('parada', { detail: cual })); }
  }

  function ir(id) {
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
  medir();
  return { camara, ir, lugar, FIN, parada: () => parada };
})();
