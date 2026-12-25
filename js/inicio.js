/* El Manijero · arranque (va siempre último) */

document.addEventListener('DOMContentLoaded', function () {
  updateClock();
  setInterval(updateClock, 30000);
  initKnobs();
  actualizarBotones();
  mostrarEstadoCarga('Conectando con la radio…');
  consultar();
  iniciarCopilotoRotativo();

  // Cuando el celular vuelve de estar bloqueado/en segundo plano,
  // se acomoda enseguida a lo que está al aire.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      if (estadoPanel === 'playing') {
        alCambiarTema();
      }
      consultar();
    }
  });
});
