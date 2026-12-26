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
