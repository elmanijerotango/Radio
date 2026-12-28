/* El Manijero · Para practicar
   Arma y pasa una práctica entera con los temas elegidos en practica/temas.json: tandas por orquesta, cortinas y La cumparsita al final.
   Suena aparte de la radio, solo en este aparato. Baja por adelantado los temas que vienen, para aguantar un corte de internet. */
const Practica = (function () {
  const V = '?v=1', LLAVE = 'pra_1', CORTINA_SEG = 30, ADELANTO = 6;
  // Qué tandas entran en cada estilo (la letra de cada tema): m movida, t tranquila, v media, p Pugliese, x milongas. Se repite en orden
  const ESTILOS = {
    tranquila: { n: 'Tranquila', d: 'Di Sarli, D’Agostino, Canaro. Para principiantes o para trabajar el abrazo.', o: 'tttvttt' },
    variada: { n: 'Variada', d: 'Un poco de todo, como en una milonga.', o: 'tmvtxmpt' },
    movida: { n: 'Movida', d: 'D’Arienzo, Biagi, Tanturi. Con ritmo.', o: 'mmvmxm' }
  };
  const TIEMPOS = [[60, '1 hora'], [90, '1 hora y media'], [120, '2 horas'], [180, '3 horas']];
  const el = new Audio(); el.preload = 'auto';
  let raiz = null, datos = null, dentro = false, plan = [], i = -1, sonando = false, bajados = {}, bajando = false, fallos = 0, pedido = 0;
  let gusto = leer('pra_gusto') || { min: 90, estilo: 'variada', cor: true }, noVan = leer('pra_novan') || {};

  function leer(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function anotar(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  const $ = s => raiz.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const min = s => Math.floor(s / 60) + ':' + String(Math.floor(s) % 60).padStart(2, '0');
  const largo = s => { const m = Math.max(1, Math.round(s / 60)), h = Math.floor(m / 60); return h ? h + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min'; };
  const mezclar = l => { l = l.slice(); for (let a = l.length - 1; a > 0; a--) { const b = Math.floor(Math.random() * (a + 1)); [l[a], l[b]] = [l[b], l[a]]; } return l; };

  // ── Armado ──
  async function traer() {
    if (datos) return datos;
    const d = await (await fetch('practica/temas.json' + V)).json();
    d.temas = d.temas.map(t => ({ id: t[0], t: t[1], o: d.orq[t[2]], e: t[3], d: t[4], v: t[5], u: d.base + t[6] }));
    return datos = d;
  }
  const esCumparsita = t => /cumparsita/i.test(t.t);
  // Una tanda: cuatro tangos (o tres milongas) de una sola orquesta, sin repetir temas
  function tanda(clase, usados, ultimas) {
    const cant = clase === 'x' ? 3 : 4, viejos = leer('pra_ya') || [], por = {};
    datos.temas.forEach(t => { if (t.e === clase && !usados[t.id] && !usados[t.t.toLowerCase()] && !noVan[t.id] && !esCumparsita(t)) (por[t.o] = por[t.o] || []).push(t); });
    let ops = Object.keys(por).filter(o => por[o].length >= cant); if (!ops.length) return null;
    // primero las orquestas que hace más que no suenan; entre iguales, más chance a la que tiene más temas
    const hace = o => { const p = ultimas.lastIndexOf(o); return p < 0 ? 99 : ultimas.length - p; }, lejos = Math.max(...ops.map(hace));
    ops = ops.filter(o => hace(o) === lejos); if (lejos < 2 && ultimas.length) return null;
    const bolsa = []; ops.forEach(o => por[o].forEach(() => bolsa.push(o)));
    const o = bolsa[Math.floor(Math.random() * bolsa.length)], l = mezclar(por[o]).sort((a, b) => viejos.includes(a.id) - viejos.includes(b.id)).slice(0, cant);
    l.forEach(t => { usados[t.id] = usados[t.t.toLowerCase()] = 1; }); ultimas.push(o);
    return l;
  }
  function marcar(usados) { return t => { usados[t.id] = usados[t.t.toLowerCase()] = 1; }; }
  const cortina = n => ({ cor: 1, t: 'Cortina', o: '', d: CORTINA_SEG, v: .6, u: datos.cortina, n });
  function armar() {
    const usados = {}, ultimas = [], orden = ESTILOS[gusto.estilo].o, fin = mezclar(datos.temas.filter(t => esCumparsita(t) && !noVan[t.id]))[0], meta = gusto.min * 60 - (fin ? fin.d : 0);
    let total = 0, n = 0; plan = [];
    for (let k = 0; k < 60 && total < meta - 300; k++) {
      const l = tanda(orden[k % orden.length], usados, ultimas) || tanda('t', usados, ultimas) || tanda('m', usados, ultimas) || tanda('v', usados, ultimas);
      if (!l) break;
      if (plan.length && gusto.cor) { plan.push(cortina(n)); total += CORTINA_SEG; }
      n++; while (l.length > 2 && total + l.reduce((a, t) => a + t.d, 0) > meta + 150) l.pop(); // que no se pase
      l.forEach(t => { plan.push(Object.assign({ n }, t)); total += t.d; });
    }
    if (fin) plan.push(Object.assign({ n: n + 1, ult: 1 }, fin));
    i = 0;
  }

  // ── Sonido ──
  async function bajar() {
    if (bajando) return; bajando = true;
    try {
      for (let k = Math.max(0, i); k < Math.min(plan.length, i + ADELANTO + 1); k++) {
        const u = plan[k].u; if (bajados[u]) continue;
        const r = await fetch(u); if (!r.ok) throw 0;
        bajados[u] = URL.createObjectURL(await r.blob());
      }
    } catch (e) { setTimeout(() => { if (plan.length) bajar(); }, 15000); }
    bajando = false;
    const sirven = plan.slice(Math.max(0, i - 1), i + ADELANTO + 1).map(t => t.u);
    Object.keys(bajados).forEach(u => { if (!sirven.includes(u)) { URL.revokeObjectURL(bajados[u]); delete bajados[u]; } });
  }
  function poner(k, desde) {
    i = k; const t = plan[i]; if (!t) return terminar(true);
    pedido++; el.volume = t.v; el.src = bajados[t.u] || t.u; if (desde) el.currentTime = desde;
    tocar(); guardar(); pintar(); setTimeout(bajar, bajados[t.u] ? 0 : 4000);
    if (!t.cor) { const y = (leer('pra_ya') || []).filter(x => x !== t.id).concat(t.id).slice(-80); anotar('pra_ya', y); }
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.t, artist: t.o || 'El Manijero', album: 'Para practicar' });
      [['play', tocar], ['pause', pausar], ['nexttrack', saltear], ['previoustrack', null], ['stop', pausar]].forEach(a => { try { navigator.mediaSession.setActionHandler(a[0], a[1]); } catch (e) {} });
    }
  }
  function tocar() {
    if (typeof estadoPanel !== 'undefined' && estadoPanel === 'playing') dejarDeEscuchar(); // la radio se calla: no suenan las dos
    sonando = true; const mio = pedido;
    const p = el.play(); if (p) p.then(() => { fallos = 0; }).catch(e => { if (mio !== pedido) return; if (e.name === 'NotAllowedError') { sonando = false; estado(); } });
    estado();
  }
  function pausar() { if (!sonando) return; sonando = false; el.pause(); guardar(); estado(); }
  function saltear() { if (i < plan.length - 1) poner(i + 1); else terminar(true); }
  function noEstaTanda() { // se cambia lo que queda de esta tanda por otra del mismo estilo
    const t = plan[i], a = t.cor ? t.n + 1 : t.n, ini = t.cor ? i + 1 : i; let fin = ini; while (plan[fin] && plan[fin].n === a && !plan[fin].cor) fin++;
    if (!plan[ini] || plan[ini].ult) return saltear();
    const usados = {}; plan.forEach(marcar(usados));
    const l = tanda(plan[ini].e, usados, [plan[ini].o]) || tanda('t', usados, [plan[ini].o]) || tanda('m', usados, [plan[ini].o]);
    if (!l) { mostrarToast('No quedan tandas distintas para cambiar.'); return; }
    plan.splice(ini, fin - ini, ...l.slice(0, Math.max(2, fin - ini)).map(x => Object.assign({ n: a }, x))); poner(ini);
  }
  function noVa() {
    const t = plan[i]; if (t.cor) return saltear();
    noVan[t.id] = t.t + ', ' + t.o; anotar('pra_novan', noVan);
    mostrarToast('Listo, “' + t.t + '” no vuelve a sonar en tus prácticas.');
    plan = plan.filter((x, k) => k <= i || x.id !== t.id); saltear();
  }
  function terminar(solo) {
    pedido++; sonando = false; el.pause(); el.removeAttribute('src'); el.load(); plan = []; i = -1; anotar(LLAVE, null);
    Object.values(bajados).forEach(u => URL.revokeObjectURL(u)); bajados = {};
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
    puerta(); if (raiz) inicio(solo ? 'Terminó la práctica. ¡Hasta la próxima!' : '');
  }
  function guardar() { if (i >= 0) anotar(LLAVE, { plan, i, s: Math.floor(el.currentTime || 0), c: Date.now() }); }
  el.addEventListener('ended', () => { if (sonando) saltear(); });
  el.addEventListener('pause', () => { if (sonando && !el.ended && el.src && el.currentTime && !el.seeking) setTimeout(() => { if (sonando && el.paused && !el.ended) { sonando = false; guardar(); estado(); } }, 400); });
  el.addEventListener('playing', () => { fallos = 0; });
  el.addEventListener('error', () => { // si un tema no se puede traer, sigue con el próximo que ya esté bajado
    if (!sonando || !plan.length) return; if (++fallos > 8) { pausar(); mostrarToast('Se cortó internet. Cuando vuelva, tocá Seguir.'); fallos = 0; return; }
    let k = i + 1; for (let q = i + 1; q < plan.length; q++) if (bajados[plan[q].u] && !plan[q].cor) { k = q; break; }
    const mio = pedido; setTimeout(() => { if (mio === pedido && sonando) poner(k); }, 1200);
  });
  let marca = 0;
  el.addEventListener('timeupdate', () => {
    const t = plan[i]; if (!t) return;
    if (t.cor) { const q = CORTINA_SEG - el.currentTime; el.volume = Math.max(0, Math.min(t.v, t.v * q / 4)); if (q <= 0) return saltear(); }
    if (Date.now() - marca > 5000) { marca = Date.now(); guardar(); }
    if (dentro && $('.pra-barra i')) { const d = t.cor ? CORTINA_SEG : el.duration || t.d; $('.pra-barra i').style.transform = 'scaleX(' + Math.min(1, el.currentTime / d) + ')'; $('#pra-s').textContent = min(el.currentTime); $('#pra-q').textContent = falta(); }
  });
  const falta = () => 'Quedan ' + largo(plan.slice(i).reduce((a, t) => a + t.d, 0) - (el.currentTime || 0));

  // ── Pantalla ──
  function armarPagina() {
    raiz = document.createElement('section'); raiz.id = 'practica'; raiz.className = 'gu pra'; raiz.hidden = true; raiz.setAttribute('aria-label', 'Para practicar');
    raiz.innerHTML = '<div class="an"><div class="gu-cab"><h2 tabindex="-1" id="pra-tit">Para practicar</h2><button class="bt dos" data-h="cerrar">Volver</button></div><div id="pra-c"></div></div>';
    document.body.append(raiz); raiz.addEventListener('click', clic);
  }
  function inicio(nota) {
    const g = leer(LLAVE), sigue = g && Date.now() - g.c < 43200000 && g.plan && g.plan[g.i], no = Object.keys(noVan).length;
    const op = (a, v, t, d) => '<button class="pra-op" data-' + a + '="' + v + '" aria-pressed="' + (String(gusto[a]) === String(v)) + '">' + t + (d ? '<small>' + d + '</small>' : '') + '</button>';
    $('#pra-c').innerHTML = (nota ? '<p class="tip" role="status">' + nota + '</p>' : '<p>Elegí y dale play. Las tandas y las cortinas van solas.</p>')
      + (sigue ? '<div class="pra-sigue"><p>Te quedó una práctica por la mitad.</p><button class="bt oro" data-h="seguir">Seguir donde estaba</button></div>' : '')
      + '<h3>¿Cuánto dura?</h3><div class="pra-g">' + TIEMPOS.map(t => op('min', t[0], t[1])).join('') + '</div><h3>¿Cómo la querés?</h3><div class="pra-g tres">' + Object.keys(ESTILOS).map(k => op('estilo', k, ESTILOS[k].n, ESTILOS[k].d)).join('') + '</div>'
      + '<label class="ck"><input type="checkbox" id="pra-cor"' + (gusto.cor ? ' checked' : '') + '>Con cortinas entre las tandas</label><button class="bt pra-dale" data-h="empezar">Empezar la práctica</button>'
      + (no ? '<div class="pra-no"><p class="nota">' + (no === 1 ? 'Marcaste un tema que no va.' : 'Marcaste ' + no + ' temas que no van.') + '</p><div class="bs"><button class="bt dos" data-h="mandar">Mandarle la lista a El Manijero</button><button class="bt dos" data-h="olvidar">Que vuelvan a sonar</button></div></div>' : '');
  }
  function pintar() {
    puerta(); if (!raiz) return; const t = plan[i]; if (!t) return inicio();
    const T = {}; plan.slice(i + 1).forEach(x => { if (!x.cor) (T[x.n] = T[x.n] || []).push(x); });
    const clase = x => x.ult ? 'Para cerrar' : x.e === 'x' ? 'Milongas' : 'Tangos', de = plan.filter(x => x.n === t.n && !x.cor);
    $('#pra-c').innerHTML = '<div class="pra-ya"><p class="tip">' + (t.cor ? 'Cambio de tanda' : t.ult ? 'El último tango' : clase(t) + ', ' + (de.indexOf(t) + 1) + ' de ' + de.length) + '</p><h3>' + esc(t.t) + '</h3><p class="pra-o">' + (t.cor ? 'Ya viene ' + esc((plan[i + 1] || {}).o || '') : esc(t.o)) + '</p><div class="pra-barra"><i></i></div><div class="pra-t"><span id="pra-s">' + min(el.currentTime || 0) + '</span><span id="pra-q">' + falta() + '</span></div>'
      + '<div class="pra-bs"><button class="bt" data-h="pausa" id="pra-p"></button><button class="bt dos" data-h="saltear">Saltear</button><button class="bt dos" data-h="tanda">Cambiar la tanda</button><button class="bt dos" data-h="nova"' + (t.cor ? ' disabled' : '') + '>No va para practicar</button></div></div>'
      + '<h3>Lo que viene</h3><ol class="pra-l">' + Object.values(T).map(l => '<li><b>' + esc(l[0].o) + '</b><span>' + clase(l[0]) + '</span><p>' + l.map(x => esc(x.t)).join(', ') + '</p></li>').join('') + '</ol><button class="mal" data-h="fin">Terminar la práctica</button>';
    estado();
  }
  function estado() { puerta(); const b = raiz && $('#pra-p'); if (b) b.textContent = sonando ? 'Pausar' : 'Seguir'; }
  function puerta() { const b = document.getElementById('pra-abrir'); if (b) b.textContent = plan.length ? (sonando ? 'Está sonando: ver la práctica' : 'Volver a la práctica') : 'Para practicar'; }
  function clic(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.min || d.estilo) { if (d.min) gusto.min = +d.min; else gusto.estilo = d.estilo; gusto.cor = $('#pra-cor').checked; anotar('pra_gusto', gusto); const s = raiz.scrollTop; inicio(); raiz.scrollTop = s; const f = $('[data-' + (d.min ? 'min="' + d.min : 'estilo="' + d.estilo) + '"]'); if (f) f.focus({ preventScroll: true }); return; }
    if (d.h === 'fin' && !d.si) { d.si = 1; b.textContent = '¿Seguro? Terminar'; return; }
    ({
      cerrar, pausa: () => sonando ? pausar() : tocar(), saltear, tanda: noEstaTanda, nova: noVa, fin: () => { terminar(); raiz.scrollTop = 0; },
      empezar: () => { gusto.cor = $('#pra-cor').checked; anotar('pra_gusto', gusto); if (!datos) return; armar(); poner(0); raiz.scrollTop = 0; $('#pra-tit').focus({ preventScroll: true }); },
      seguir: () => { const g = leer(LLAVE); plan = g.plan; poner(g.i, g.s); raiz.scrollTop = 0; },
      mandar: async () => { const x = 'No van para practicar:\n' + Object.values(noVan).join('\n'); try { if (navigator.share) await navigator.share({ text: x }); else { await navigator.clipboard.writeText(x); mostrarToast('Lista copiada. Pegala en un mensaje.'); } } catch (er) {} },
      olvidar: () => { noVan = {}; anotar('pra_novan', null); inicio(); }
    }[d.h] || (() => {}))();
  }

  // ── Abrir y cerrar. Al volver al salón, la práctica sigue sonando ──
  async function abrir() {
    if (!raiz) armarPagina();
    if (!dentro) { dentro = true; raiz.hidden = false; document.body.classList.add('tapado'); if (!(history.state && history.state.pra)) history.pushState({ pra: 1 }, '', location.pathname + location.search + '#practicar'); }
    if (document.body.dataset.seccion !== 'tdj') Recorrido.ir('tdj');
    if (plan.length) pintar(); else { $('#pra-c').innerHTML = '<p>Buscando los tangos…</p>'; try { await traer(); if (!plan.length) inicio(); } catch (e) { $('#pra-c').innerHTML = '<p>No pudimos traer los tangos. Fijate si tenés conexión y volvé a entrar.</p>'; } }
    raiz.scrollTop = 0; $('#pra-tit').focus({ preventScroll: true });
  }
  function tapar() { if (!dentro) return; dentro = false; raiz.hidden = true; document.body.classList.remove('tapado'); }
  function cerrar() { if (history.state && history.state.pra) history.back(); else tapar(); }
  addEventListener('popstate', () => { const p = history.state && history.state.pra; if (dentro && !p) tapar(); else if (!dentro && p) abrir(); });
  document.querySelectorAll('.acceso').forEach(b => b.addEventListener('click', () => { if (dentro) { history.replaceState(null, '', location.pathname + location.search); tapar(); } }));
  document.getElementById('pra-abrir').addEventListener('click', abrir);
  addEventListener('pagehide', guardar);
  // Si ponen la radio, la práctica se pausa
  if (typeof escuchar === 'function') { const antes = window.escuchar; window.escuchar = function () { pausar(); return antes.apply(this, arguments); }; }
  if (location.hash === '#practicar') { history.replaceState(null, '', location.pathname + location.search); addEventListener('DOMContentLoaded', abrir); }
  return { abrir, pausar, _: () => ({ plan, i, sonando, bajados, el }) };
})();
