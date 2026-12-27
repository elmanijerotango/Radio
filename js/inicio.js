/* El Manijero · arranque (va siempre último) */

document.addEventListener('DOMContentLoaded', function () {
  updateClock();
  setInterval(updateClock, 30000);
  initKnobs();
  initSonido();
  initChat();
  actualizarBotones();
  mostrarEstadoCarga('Conectando con la radio…');
  consultar();
  iniciarCopilotoRotativo();

  // Cuando el celular vuelve de estar bloqueado/en segundo plano,
  // se acomoda enseguida a lo que está al aire.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      if (audioCtx && audioCtx.state !== 'running') audioCtx.resume().catch(function () {});
      if (estadoPanel === 'playing') {
        const s = tx && tx.seg, va = s ? audioEl.currentTime - s.desde + s.salto : 0;
        const lejos = s && !s.dur && Math.abs((ahoraRadio() - s.x.ini) / 1000 - va) > 20;
        if (!audioEl || audioEl.paused || lejos) reenganchar();
        else alCambiarTema();
      }
      consultar();
    }
  });
});

// La escena de fondo: se oscurece al bajar, para leer bien, y se mueve apenas con el mouse
(function () {
  const f = document.querySelector('.bg-overlay').style;
  const sombra = () => f.setProperty('--sombra', Math.min(0.62, window.scrollY / (window.innerHeight * 0.9) * 0.62).toFixed(3));
  window.addEventListener('scroll', sombra, { passive: true });
  sombra();
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) window.addEventListener('pointermove', function (e) {
    f.setProperty('--px', ((0.5 - e.clientX / window.innerWidth) * 22).toFixed(1) + 'px');
    f.setProperty('--py', ((0.5 - e.clientY / window.innerHeight) * 12).toFixed(1) + 'px');
  }, { passive: true });
})();
