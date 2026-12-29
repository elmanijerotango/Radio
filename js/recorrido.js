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
  // En el celular es un solo travelling (js/fuente/camino.js): la cámara sigue siempre una línea y cada cartel queda puesto todo su tramo
  const TRAMOS = [['sonido', 0, 1.2], ['sonando', 1.2, 2.4], ['guia', 2.4, 4.85], ['orquestas', 4.85, 6.85], ['tdj', 6.85, 9]], FIN_CELU = 8;
  const VA_A = { radio: 0, sonido: 0, sonando: 1.75, guia: 2.7, orquestas: 5.6, tdj: 7.95 };
  const SECCIONES = [
    { id: 'radio', nombre: 'Estudio Tango Radio', desde: 0, lugar: 0 },
    { id: 'guia', nombre: 'Estudio Tango Guía', desde: 3.55, lugar: 4.5 },
    { id: 'orquestas', nombre: 'Estudio Tango Orquestas', desde: 7.2, lugar: 8.2 },
    { id: 'tdj', nombre: 'Estudio Tango DJ', desde: 9.6, lugar: 10.6 }
  ];
  const movil = matchMedia('(max-width: 768px)');
  const FIN_PC = PARADAS[PARADAS.length - 1].lugar;
  let FIN = 1, meta = 0, va = 0, vel = 0, corre = 0, antes = 0;   // meta: hasta dónde se bajó; va: por dónde anda la cámara, que lo sigue suave
  const tramo = document.getElementById('tramo'), regla = document.getElementById('regla');
  const puntos = [...document.querySelectorAll('.puntos i')];
  const paneles = [...document.querySelectorAll('.panel')].map(el => ({ el, p: null }));
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let alto = 1, seccion = '', parada = '', viaje = 0;

  function elegir() {
    FIN = movil.matches ? FIN_CELU : FIN_PC;
    paneles.forEach(x => { x.p = PARADAS.find(q => q.id === x.el.dataset.parada) || null; x.k = TRAMOS.findIndex(q => q[0] === x.el.dataset.parada); x.el.style.removeProperty('--corre'); if (movil.matches && x.k < 0) { x.el.classList.add('fuera'); x.el.style.opacity = 0; } });
    document.documentElement.classList.toggle('pasos', movil.matches);
    // Los próximos temas se ven junto con lo que suena; el chat sale de su sector y se abre encima
    const cola = document.getElementById('queue-list'), chat = document.getElementById('chat-flotante'), pone = (el, d) => { if (el.parentElement !== d) d.append(el); };
    if (movil.matches) { pone(cola, document.getElementById('despues')); pone(chat, document.body); }
    else { document.querySelector('.card-tanda > .titulo').after(cola); pone(chat, document.querySelector('[data-parada=chat]')); document.body.classList.remove('charla'); }
  }
  movil.addEventListener('change', () => { const id = seccion; elegir(); medir(); ir(id); });

  function medir() {
    alto = regla.clientHeight || innerHeight;
    tramo.style.height = Math.round(alto * FIN + innerHeight) + 'px';
    if (movil.matches) { if (!parada) va = lugar(); meta = lugar(); pintar(); arrancar(); } else mover();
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
    const id = y === undefined ? (cual === 'sonido' || cual === 'sonando' ? 'radio' : cual) : SECCIONES.filter(z => y >= z.desde).pop().id, s = SECCIONES.find(z => z.id === id);
    if (s.id !== seccion) {
      seccion = s.id;
      document.body.dataset.seccion = s.id;
      document.getElementById('evento-nombre').textContent = s.nombre;
      document.querySelectorAll('.acceso').forEach(b => { const si = b.dataset.ir === s.id; b.classList.toggle('activo', si); if (si) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }
    if (cual !== parada) { parada = cual; document.body.dataset.parada = cual; document.dispatchEvent(new CustomEvent('parada', { detail: cual })); }
  }

  function mover() {
    if (movil.matches) { meta = lugar(); arrancar(); return; }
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
  function arrancar() { if (!corre) { antes = 0; corre = requestAnimationFrame(viajar); } }
  // La cámara sigue al dedo como un carro sobre rieles: arranca y frena suave, con velocidad tope, y nunca se pasa
  function viajar(ms) {
    const dt = antes ? Math.min(0.034, (ms - antes) / 1000) : 0.016, w = quieto ? 60 : 3; antes = ms;
    const d = va - meta, f = vel + w * d, e = Math.exp(-w * dt), tope = (quieto ? 99 : 0.62 * Math.max(1, Math.abs(d) / 1.3)) * dt;
    const paso = Math.max(-tope, Math.min(tope, d + f * dt === 0 ? -d : (d + f * dt) * e - d));
    if ((d + paso) * d < 0) { va = meta; vel = 0; } else { va += paso; vel = paso / dt; }   // nunca se pasa
    if (Math.abs(meta - va) < 0.0006 && Math.abs(vel) < 0.002) { va = meta; vel = 0; corre = 0; } else corre = requestAnimationFrame(viajar);
    pintar();
  }
  function pintar() {
    let k = TRAMOS.findIndex(q => va < q[2]); if (k < 0) k = TRAMOS.length - 1;
    puntos.forEach((x, n) => x.classList.toggle('va', n === k));
    paneles.forEach(function (x) { if (x.k < 0) return; const si = x.k === k; x.el.classList.toggle('fuera', !si); x.el.style.opacity = si ? 1 : 0; });
    avisar(TRAMOS[k][0]);
  }

  function ir(id) {
    if (movil.matches) {
      const a = VA_A[id], fondo = document.querySelector('.bg-overlay'); if (a === undefined) return;
      const llegar = () => { scrollTo({ top: Math.round(a * alto), behavior: 'instant' }); meta = lugar(); };
      if (Math.abs(a - va) < 1.4) { llegar(); arrancar(); return; }
      // De una sección a otra lejana no se cruza todo el salón: se funde, como un corte de película
      const mio = ++viaje; fondo.classList.add('corte');
      setTimeout(function () { if (mio !== viaje) return; llegar(); va = meta; vel = 0; pintar(); arrancar(); setTimeout(() => fondo.classList.remove('corte'), 90); }, quieto ? 0 : 320);
      return;
    }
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
