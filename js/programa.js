/* El Manijero · qué suena según la hora */

function ahoraRadio() { return Date.now() + relojDif; }
function finDe(x) { return x.ini + x.D * 1000; }
function indiceActual() {
  const t = ahoraRadio();
  for (let i = 0; i < prog.length; i++) if (t < finDe(prog[i])) return i;
  return -1;
}

async function consultar() {
  clearTimeout(consultaTimer);
  const salida = Date.now(), suma = sumarEscucha;
  sumarEscucha = false;
  try {
    const res = await fetch(GAS_URL + '?action=getRadio&id=' + miId + '&e=' + (estadoPanel === 'playing' ? 1 : 0) + (suma ? '&n=1' : ''));
    const d = await res.json();
    if (!d.ok) throw new Error(d.error || 'sin datos');
    fallos = 0;
    cadaSeg = d.cada || 15;
    // Se corrige solo si la diferencia es apreciable: la red siempre demora un poco
    const dif = d.ahora - (salida + Date.now()) / 2;
    if (!prog.length || Math.abs(dif - relojDif) > 2500) relojDif = dif;
    const primera = !prog.length;
    prog = (d.prog || []).map(x => { const [O, G] = corregirTema(x.O, x.T, x.G); return Object.assign(x, { O, G }); });
    oyentes = d.oy || 0;
    escuchas = { dia: d.h24 || 0, semana: d.d7 || 0 };
    pintarOyentes();
    if (d.chat) recibirChat(d.chat);
    renderPendientes(d.pend || []);
    mostrarEstadoCarga(prog.length ? null : 'La radio está arrancando…');
    if (primera && prog.length) setCopiloto('La radio está al aire. Tocá "Escuchar" y sumate.');
    alCambiarTema();
    actualizarBotones();
    actualizarLiveBadge();
  } catch (e) {
    fallos++;
    if (suma) sumarEscucha = true;
    console.warn('No se pudo consultar:', e.message);
    if (!prog.length) mostrarEstadoCarga(fallos < 6 ? 'Reconectando…' : 'No se pudo conectar. Seguimos intentando…');
  }
  programarConsulta();
}

// Con el chat a la vista se pregunta seguido; con el chat cerrado o la pantalla
// apagada, mucho menos. El azar evita que todos pregunten en el mismo instante.
function programarConsulta() {
  clearTimeout(consultaTimer);
  let seg = cadaSeg;
  if (!chatVisible()) seg = Math.max(seg, 45);
  if (document.visibilityState !== 'visible') seg = Math.max(seg, 100);
  if (fallos) seg = Math.min(120, 5 * Math.pow(2, fallos - 1));
  consultaTimer = setTimeout(consultar, seg * 1000 * (0.8 + Math.random() * 0.4));
}

// Pone en pantalla (y en el parlante, si está escuchando) lo que corresponde a esta hora
function alCambiarTema() {
  clearTimeout(cambioTimer);
  // Escuchando: manda lo que de verdad está sonando. Si no, manda el reloj.
  const enVivo = estadoPanel === 'playing' && tx && tx.seg;
  let i = enVivo ? prog.findIndex(y => y.ini === tx.seg.x.ini) : indiceActual();
  if (i < 0) i = indiceActual();
  if (i < 0) return;
  const x = prog[i];
  if (!tx && estadoPanel === 'playing' && audioEl && !audioEl.paused) {
    // Ya pasamos al próximo un instante antes: no volver atrás
    if (sonandoIni > x.ini) { cambioTimer = setTimeout(alCambiarTema, 1000); return; }
    // Arrancó un poquito tarde: dejarlo terminar en vez de cortarle el final
    const falta = audioEl.duration - audioEl.currentTime;
    if (sonandoIni && sonandoIni < x.ini && falta < 6 && ahoraRadio() - x.ini < 8000) { cambioTimer = setTimeout(alCambiarTema, falta * 1000 + 700); return; }
  }
  if (x.ini !== temaIni) {
    temaIni = x.ini;
    renderTemaActual(x, i);
    if (estadoPanel === 'playing' && !enVivo) actualizarCopilotoParaTema(x, i);
  }
  pintarPedido(x);
  renderCola(prog.slice(i + 1, i + 6));
  renderHistorial(i);
  if (enVivo) return; // la transmisión avisa sola cuando cambia
  if (estadoPanel === 'playing' && !tx) {
    if (TxFuente) txIniciar();
    else if (sonandoIni !== x.ini) reproducirAudio(x);
  }
  cambioTimer = setTimeout(alCambiarTema, Math.max(300, finDe(x) - ahoraRadio() + 50));
}
