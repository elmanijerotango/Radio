/* El Manijero · Para clases y prácticas
   Arma y pasa una noche entera: tandas por orquesta, cortinas y La cumparsita al final. Con los temas elegidos en practica/temas.json
   o con la música de la persona (js/biblioteca.js). El buscador usa practica/todos.json, toda la biblioteca de la radio.
   Suena aparte de la radio, solo en este aparato. Baja por adelantado los temas que vienen, para aguantar un corte de internet. */
const Practica = (function () {
  const V = '?v=11', LLAVE = 'pra_1', CORTINA_SEG = 60, ADELANTO = 6;
  // Qué tandas entran en cada estilo (la letra de cada tema): m movida, t tranquila, v media, p Pugliese, x milongas. w valses. Se repite en orden, y la que no hay se saltea
  const ESTILOS = {
    tranquila: { n: 'Tranquila', d: 'Di Sarli, Caló, De Angelis. Para principiantes o para trabajar el abrazo.', o: 'ttwttvtxt' },
    variada: { n: 'Variada', d: 'Dos de tango, una de vals, dos de tango, una de milonga. Como en la milonga.', o: 'tmwvtxmpwtvx' },
    movida: { n: 'Movida', d: 'D’Arienzo, Biagi, Tanturi. Con ritmo.', o: 'mmwvmxmmwmvx' }
  };
  const TIEMPOS = [[60, '1 hora'], [90, '1 hora y media'], [120, '2 horas'], [180, '3 horas']];
  const nuevoEl = () => { const a = new Audio(); a.preload = 'auto'; a.crossOrigin = 'anonymous'; return a; };
  let el = nuevoEl();
  let raiz = null, datos = null, dentro = false, plan = [], i = -1, sonando = false, bajados = {}, bajando = false, fallos = 0, pedido = 0, repetir = false, todos = null, leyendo = '', fichas = null, ritAntes = 0, carpetaVieja = false;
  let gusto = leer('pra_gusto') || { min: 90, estilo: 'variada', cor: true }; if (!gusto.de) gusto.de = 'manijero'; let nada = 0, noVan = leer('pra_novan') || {};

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
    try { fichas = await (await fetch('practica/fichas.json' + V)).json(); } catch (e) {} // sin las fichas, arma solo por orquesta
    d.temas = d.temas.map(t => ({ id: t[0], t: t[1], o: d.orq[t[2]], e: t[3], d: t[4], v: t[5], u: d.base + t[6] }));
    d.cortinas = mezclar(d.cortinas.map(c => ({ u: d.base + c[0], t: c[1] }))); return datos = d;
  }
  const mia = () => gusto.de === 'mia', fuente = () => mia() ? Biblioteca.temas() : datos.temas;
  async function traerTodos() { // toda la biblioteca de la radio, para el buscador
    if (!todos) { const d = await (await fetch('practica/todos.json' + V)).json(); todos = d.temas.map(t => ({ id: t[0], t: t[1], o: d.orq[t[2]], e: t[3], d: t[4], v: t[5], u: d.base + t[6] })); }
    return todos;
  }
  const esCumparsita = t => /cumparsita/i.test(t.t);
  // Una tanda: cuatro tangos (o tres milongas) de una sola orquesta que peguen entre sí, sin repetir temas
  function tanda(clase, usados, ultimas) {
    const cant = clase === 'x' ? 3 : 4, viejos = leer('pra_ya') || [], por = {};
    fuente().forEach(t => { if (t.e === clase && !usados[t.id] && !usados[t.t.toLowerCase()] && !noVan[t.id] && !esCumparsita(t)) (por[t.o] = por[t.o] || []).push(t); });
    let ops = Object.keys(por).filter(o => por[o].length >= cant);
    if (!ops.length) { // biblioteca chica: si no alcanza de una sola orquesta, se mezclan
      const s = Object.values(por).flat(); if ((!mia() && clase !== 'x' && clase !== 'w') || s.length < cant) return null;
      const l = mezclar(s).slice(0, cant); l.forEach(marcar(usados)); ultimas.push('Varias'); return l;
    }
    // primero las orquestas que hace más que no suenan; entre iguales, más chance a la que tiene más temas
    const hace = o => { const p = ultimas.lastIndexOf(o); return p < 0 ? 99 : ultimas.length - p; }, lejos = Math.max(...ops.map(hace));
    const otras = mezclar(ops.filter(o => hace(o) !== lejos && hace(o) > 1)); ops = ops.filter(o => hace(o) === lejos); if (lejos < 2 && ultimas.length) return null;
    const bolsa = []; ops.forEach(o => por[o].forEach(() => bolsa.push(o)));
    if (fichas && !mia()) { // tanda pareja (js/tandas.js); de dos posibles, la que más contrasta con la anterior
      const r = [], ver = [...new Set(mezclar(bolsa))].concat(otras);
      for (const tope of [3.6, 5, 7]) {
        for (const q of ver) { if (r.length > 1) break; const l = por[q].map(t => ({ ID: t.id, T: t.t, O: t.o, x: t })), n = l.filter(t => !viejos.includes(t.ID)), a = tdElegir(n, fichas, cant, tope) || (tope > 4 && tdElegir(l, fichas, cant, tope)); if (a) r.push(a); }
        if (r.length) break;
      }
      if (r.length) { const a = r.sort((a, b) => Math.abs(b.rit - ritAntes) - Math.abs(a.rit - ritAntes))[0], l = a.l.map(t => t.x); ritAntes = a.rit; l.forEach(marcar(usados)); ultimas.push(l[0].o); return l; }
    }
    const o = bolsa[Math.floor(Math.random() * bolsa.length)], l = mezclar(por[o]).sort((a, b) => viejos.includes(a.id) - viejos.includes(b.id)).slice(0, cant);
    l.forEach(t => { usados[t.id] = usados[t.t.toLowerCase()] = 1; }); ultimas.push(o);
    return l;
  }
  function marcar(usados) { return t => { usados[t.id] = usados[t.t.toLowerCase()] = 1; }; }
  const cortina = n => { const c = datos.cortinas[n % datos.cortinas.length]; return { cor: 1, t: c.t, o: '', d: CORTINA_SEG, v: .5, u: c.u, n }; };
  function armar() {
    const cors = mia() ? mezclar(Biblioteca.temas().filter(t => t.e === 'c')) : [];
    const usados = {}, ultimas = [], orden = ESTILOS[gusto.estilo].o, fin = mezclar(fuente().filter(t => t.e !== 'c' && esCumparsita(t) && !noVan[t.id]))[0], meta = gusto.min * 60 - (fin ? fin.d : 0);
    let total = 0, n = 0; plan = [];
    for (let k = 0; k < 160 && total < meta - 300; k++) {
      const que = orden[k % orden.length]; let l = tanda(que, usados, ultimas); if (!l && (que === 'w' || que === 'x')) continue;
      l = l || tanda('t', usados, ultimas) || tanda('m', usados, ultimas) || tanda('v', usados, ultimas) || tanda('p', usados, ultimas);
      if (!l) break;
      if (plan.length && gusto.cor) { plan.push(cors.length ? Object.assign({}, cors[n % cors.length], { cor: 1, d: CORTINA_SEG, n }) : cortina(n)); total += CORTINA_SEG; }
      n++; while (l.length > 2 && total + l.reduce((a, t) => a + t.d, 0) > meta + 150) l.pop(); // que no se pase
      l.forEach(t => { plan.push(Object.assign({ n }, t)); total += t.d; });
    }
    if (fin) plan.push(Object.assign({ n: n + 1, ult: 1 }, fin));
    i = 0;
  }

  // ── Perillas ── El volumen va directo. Graves y agudos pasan por el ecualizador, que se arma recién cuando hace falta:
  // sin él, el teléfono aguanta mejor con la pantalla apagada
  const PLANO = { vol: 85, bass: 50, treble: 50 };
  let per = Object.assign({}, PLANO, leer('pra_per'), EN_CELU ? { bass: 50, treble: 50 } : {}), eco = null, base = 1;
  const db = v => (v - 50) / 5;
  function nivel(v) {
    base = v; const f = v * per.vol / 100;
    if (eco) { el.volume = 1; const g = Math.max(0, db(per.bass)), a = Math.max(0, db(per.treble)); eco.g.gain.value = f * Math.pow(10, -(g * .6 + a * .35) / 20); } else el.volume = f;
  }
  function ecualizador() {
    const falta = per.bass !== 50 || per.treble !== 50;
    if (!eco && falta && plan.length) {
      try {
        const c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }), F = (t, h) => { const f = c.createBiquadFilter(); f.type = t; f.frequency.value = h; return f; };
        eco = { c, b: F('lowshelf', 200), t: F('highshelf', 4000), g: c.createGain(), l: c.createDynamicsCompressor() };
        eco.l.threshold.value = -3; eco.l.knee.value = 2; eco.l.ratio.value = 20; eco.l.attack.value = .002; eco.l.release.value = .2;
        c.createMediaElementSource(el).connect(eco.b); eco.b.connect(eco.t); eco.t.connect(eco.g); eco.g.connect(eco.l); eco.l.connect(c.destination);
        c.addEventListener('statechange', () => { if (sonando && c.state !== 'running') c.resume().catch(() => {}); });
      } catch (e) { eco = null; }
    }
    if (eco) { eco.b.gain.value = db(per.bass); eco.t.gain.value = db(per.treble); if (sonando && eco.c.state !== 'running') eco.c.resume().catch(() => {}); }
    nivel(base);
  }
  let cajaPer = null;
  const VERDE = ['#e08a2e', '#ffd994', '#fff3d6', '#f3d9a4', 'rgba(0,0,0,.38)'], signo = v => (v > 0 ? '+' : '') + v.toFixed(0) + ' dB';
  function dibujarPer() {
    drawKnobGeneric('pra-kv', per.vol, 0, 100, 'pra-kvt', v => Math.round(v) + '%', VERDE); drawKnobGeneric('pra-kb', per.bass, -10, 10, 'pra-kbt', signo, VERDE); drawKnobGeneric('pra-kt', per.treble, -10, 10, 'pra-ktt', signo, VERDE);
    const b = $('[data-h=plano]'); if (b) b.hidden = per.bass === 50 && per.treble === 50;
  }
  function perilla(q, v) { if (q !== 'vol' && Math.abs(v - 50) < 2.5) v = 50; per[q] = Math.round(v); anotar('pra_per', per); dibujarPer(); if (q === 'vol' && SIN_VOLUMEN && !eco) avisarUna('vol', 'En el iPhone, el volumen se maneja con los botones del teléfono.'); ecualizador(); }
  // Celular: con graves y agudos en 0 se saca el ecualizador, para que siga con la pantalla bloqueada
  function soltar() {
    if (!EN_CELU) return; if (per.bass !== 50 || per.treble !== 50) return;
    if (!eco) return; const viejo = el, s = viejo.currentTime, iba = sonando, c = eco.c; eco = null; el = nuevoEl(); escuchas(el); if (iba && plan[i]) poner(i, s); else if (plan[i]) { el.src = bajados[plan[i].u] || plan[i].u; el.currentTime = s; nivel(base); } viejo.pause(); viejo.removeAttribute('src'); viejo.load(); c.close().catch(() => {});
  }
  function ponerPer() { // las mismas tres perillas se mudan de una pantalla a la otra
    const h = $('#pra-per'); if (!h) return; const nueva = !cajaPer;
    if (nueva) { cajaPer = document.createElement('div'); const k = (id, n) => '<div class="knob-wrap"><div class="knob-label">' + n + '</div><div class="knob-container"><canvas id="' + id + '" tabindex="0" role="slider" aria-label="' + n + '" aria-valuemin="0" aria-valuemax="100" width="84" height="84"></canvas><div class="knob-db" id="' + id + 't"></div></div></div>'; cajaPer.innerHTML = '<div class="knobs-row">' + k('pra-kv', 'Volumen') + k('pra-kb', 'Graves') + k('pra-kt', 'Agudos') + '</div><button class="mal" data-h="plano" hidden>Volver al sonido original</button>'; }
    h.append(cajaPer); if (nueva) { bindKnob('pra-kv', 'pra-vol', () => per.vol); bindKnob('pra-kb', 'pra-bass', () => per.bass); bindKnob('pra-kt', 'pra-treble', () => per.treble); } dibujarPer();
  }

  // ── Sonido ──
  async function bajar() {
    if (bajando) return; bajando = true;
    try {
      for (let k = Math.max(0, i); k < Math.min(plan.length, i + ADELANTO + 1); k++) {
        const u = plan[k].u, f = plan[k].mia && Biblioteca.archivo(u); if (bajados[u] && !f) continue;
        if (f) { suyo(u); if (!plan[k].med && k > i) { const t = plan[k]; t.med = 1; try { const m = await Biblioteca.volumen(f); t.v = m.v; if (!t.cor && m.d) t.d = Math.round(m.d); } catch (e) {} } continue; }
        const r = await fetch(u); if (!r.ok) throw 0;
        bajados[u] = URL.createObjectURL(await r.blob());
      }
    } catch (e) { setTimeout(() => { if (plan.length) bajar(); }, 15000); }
    bajando = false;
    const sirven = plan.slice(Math.max(0, i - 1), i + ADELANTO + 1).map(t => t.u);
    Object.keys(bajados).forEach(u => { if (!sirven.includes(u)) { URL.revokeObjectURL(bajados[u]); delete bajados[u]; } });
  }
  function suyo(u) { const f = !bajados[u] && Biblioteca.archivo(u); if (f) bajados[u] = URL.createObjectURL(f); }
  function poner(k, desde) {
    i = k; const t = plan[i]; if (!t) return terminar(true);
    if (t.mia) suyo(t.u); pedido++; nivel(t.v); el.src = bajados[t.u] || t.u; if (desde) el.currentTime = desde;
    ecualizador(); tocar(); guardar(); pintar(); setTimeout(bajar, bajados[t.u] ? 0 : 4000);
    if (t.mia && !t.med && Biblioteca.archivo(t.u)) { t.med = 1; const mio = pedido; Biblioteca.volumen(Biblioteca.archivo(t.u)).then(m => { t.v = m.v; if (mio === pedido && !t.cor) nivel(m.v); }).catch(() => {}); }
    if (!t.cor) { const y = (leer('pra_ya') || []).filter(x => x !== t.id).concat(t.id).slice(-80); anotar('pra_ya', y); }
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.t, artist: t.o || 'Estudio Tango', album: tr('El Manijero, en Estudio Tango') });
      [['play', tocar], ['pause', pausar], ['nexttrack', saltear], ['previoustrack', null], ['stop', pausar]].forEach(a => { try { navigator.mediaSession.setActionHandler(a[0], a[1]); } catch (e) {} });
    }
  }
  function tocar() {
    if (typeof estadoPanel !== 'undefined' && estadoPanel === 'playing') dejarDeEscuchar(); // la radio se calla: no suenan las dos
    sonando = true; const mio = pedido; if (eco && eco.c.state !== 'running') eco.c.resume().catch(() => {});
    const p = el.play(); if (p) p.then(() => { fallos = 0; }).catch(e => { if (mio !== pedido) return; if (e.name === 'NotAllowedError') { sonando = false; estado(); } });
    estado();
  }
  function pausar() { if (!sonando) return; sonando = false; el.pause(); guardar(); estado(); }
  function buscado(t, ya) { // un tango del buscador: ahora mismo, o cuando termine este
    if (!plan.length) { if (!datos && !mia()) return; if (mia() && !Biblioteca.temas().length) { plan = []; i = 0; } else armar(); plan = [Object.assign({ n: 0, suelto: 1 }, t)].concat(plan); return poner(0); }
    plan.splice(i + 1, 0, Object.assign({ n: plan[i].n, suelto: 1 }, t)); if (ya) poner(i + 1); else { pintar(); bajar(); mostrarToast('Después de este suena “' + t.t + '”.'); }
  }
  function saltear() { if (i < plan.length - 1) poner(i + 1); else terminar(true); }
  function noEstaTanda() { // se cambia lo que queda de esta tanda por otra del mismo estilo
    const t = plan[i], a = t.cor ? t.n + 1 : t.n, ini = t.cor ? i + 1 : i; let fin = ini; while (plan[fin] && plan[fin].n === a && !plan[fin].cor) fin++;
    if (!plan[ini] || plan[ini].ult) return saltear();
    const usados = {}; plan.forEach(marcar(usados));
    const l = tanda(plan[ini].e, usados, [plan[ini].o]) || ['t', 'm', 'v', 'p'].reduce((a, c) => a || tanda(c, usados, [plan[ini].o]), null);
    if (!l) { mostrarToast('No quedan tandas distintas para cambiar.'); return; }
    plan.splice(ini, fin - ini, ...l.slice(0, Math.max(2, fin - ini)).map(x => Object.assign({ n: a }, x))); poner(ini);
  }
  function noVa() {
    const t = plan[i]; if (t.cor) return saltear();
    noVan[t.id] = t.t + ', ' + t.o; anotar('pra_novan', noVan);
    mostrarToast('Listo, “' + t.t + '” no te suena más.');
    plan = plan.filter((x, k) => k <= i || x.id !== t.id); saltear();
  }
  function terminar(solo) {
    pedido++; sonando = repetir = false; el.pause(); el.removeAttribute('src'); el.load(); plan = []; i = -1; anotar(LLAVE, null);
    Object.values(bajados).forEach(u => URL.revokeObjectURL(u)); bajados = {};
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
    puerta(); if (raiz) inicio(solo ? 'Terminó. ¡Hasta la próxima!' : '');
  }
  function guardar() { if (i >= 0) anotar(LLAVE, { plan, i, s: Math.floor(el.currentTime || 0), c: Date.now() }); }
  let marca = 0;
  function escuchas(yo) { // si cambió el reproductor, el viejo ya no cuenta
  yo.addEventListener('ended', () => { if (yo !== el) return; if (!sonando) return; if (repetir && plan[i] && !plan[i].cor) { el.currentTime = 0; tocar(); } else saltear(); });
  yo.addEventListener('pause', () => { if (yo !== el) return; if (sonando && !el.ended && el.src && el.currentTime && !el.seeking) setTimeout(() => { if (sonando && el.paused && !el.ended) { sonando = false; guardar(); estado(); } }, 400); });
  yo.addEventListener('playing', () => { if (yo !== el) return; fallos = 0; });
  yo.addEventListener('error', () => { if (yo !== el) return; // si un tema no se puede traer, sigue con el próximo que ya esté bajado
    if (!sonando || !plan.length) return; if (++fallos > 8) { pausar(); mostrarToast('Se cortó internet. Cuando vuelva, tocá Seguir.'); fallos = 0; return; }
    let k = i + 1; for (let q = i + 1; q < plan.length; q++) if (bajados[plan[q].u] && !plan[q].cor) { k = q; break; }
    const mio = pedido; setTimeout(() => { if (mio === pedido && sonando) poner(k); }, 1200);
  });
  yo.addEventListener('timeupdate', () => { if (yo !== el) return;
    const t = plan[i]; if (!t) return;
    if (t.cor) { const q = CORTINA_SEG - el.currentTime; nivel(Math.max(0, Math.min(t.v, t.v * q / 4))); if (q <= 0) return saltear(); }
    if (Date.now() - marca > 5000) { marca = Date.now(); guardar(); }
    if (dentro && $('.pra-barra i')) { const d = t.cor ? CORTINA_SEG : el.duration || t.d; $('.pra-barra i').style.transform = 'scaleX(' + Math.min(1, el.currentTime / d) + ')'; $('#pra-s').textContent = min(el.currentTime); $('#pra-q').textContent = falta(); }
  });
  }
  escuchas(el);
  const falta = () => 'Quedan ' + largo(plan.slice(i).reduce((a, t) => a + t.d, 0) - (el.currentTime || 0));

  // ── Pantalla ──
  function armarPagina() {
    raiz = document.createElement('section'); raiz.id = 'practica'; raiz.className = 'gu pra'; raiz.hidden = true; raiz.setAttribute('aria-label', 'Para clases y prácticas');
    raiz.innerHTML = '<div class="an"><div class="gu-cab"><h2 tabindex="-1" id="pra-tit">Para clases y prácticas</h2><button class="bt dos" data-h="cerrar">Volver</button></div><div id="pra-c"></div></div>';
    document.body.append(raiz); raiz.addEventListener('click', clic);
    raiz.addEventListener('input', e => { if (e.target.id === 'pra-q-in') buscar(); });
    raiz.addEventListener('change', e => { if (e.target.id === 'pra-arch' || e.target.id === 'pra-carp') { const l = [...e.target.files].map(f => [f, f.webkitRelativePath || f.name]); if (l.length) conBiblioteca(a => Biblioteca.leer(l, a)); } });
  }
  function inicio(nota) {
    const g = leer(LLAVE), sigue = g && Date.now() - g.c < 43200000 && g.plan && g.plan[g.i] && g.plan.slice(g.i).every(t => !t.mia || Biblioteca.archivo(t.u)), no = Object.keys(noVan).length;
    const op = (a, v, t, d) => '<button class="pra-op" data-' + a + '="' + v + '" aria-pressed="' + (String(gusto[a]) === String(v)) + '">' + t + (d ? '<small>' + d + '</small>' : '') + '</button>';
    $('#pra-c').innerHTML = (nota ? '<p class="tip" role="status">' + nota + '</p>' : '<div class="pra-yo"><img src="img/manijero.png" alt="El Manijero"><p>Soy El Manijero, el tango DJ de Estudio Tango. Decime cómo la querés y yo te armo las tandas, con cortina para cambiar de pareja.</p></div>')
      + (sigue ? '<div class="pra-sigue"><p>Te quedó una por la mitad.</p><button class="bt oro" data-h="seguir">Seguir donde estaba</button></div>' : '')
      + '<h3>¿Con qué música?</h3><div class="pra-g dos">' + op('de', 'manijero', 'Con mis tangos', 'Elegidos para bailar') + op('de', 'mia', 'Con tu biblioteca', 'Elegís tu carpeta y te armo las tandas') + '</div>' + (mia() ? suBiblioteca() : '')
      + '<h3>¿Cuánto dura?</h3><div class="pra-g">' + TIEMPOS.map(t => op('min', t[0], t[1])).join('') + '</div><h3>¿Cómo la querés?</h3><div class="pra-g tres">' + Object.keys(ESTILOS).map(k => op('estilo', k, ESTILOS[k].n, ESTILOS[k].d)).join('') + '</div>'
      + '<label class="ck"><input type="checkbox" id="pra-cor"' + (gusto.cor ? ' checked' : '') + '>Con cortina entre las tandas, para cambiar de pareja</label><button class="bt pra-dale" data-h="empezar"' + (mia() && Biblioteca.temas().length < 8 ? ' disabled' : '') + '>Armar y empezar</button>'
      + '<h3>¿Buscás uno en particular?</h3>' + buscador()
      + (no ? '<div class="pra-no"><p class="nota">' + (no === 1 ? 'Marcaste un tema que no va.' : 'Marcaste ' + no + ' temas que no van.') + '</p><div class="bs"><button class="bt dos" data-h="mandar">Mandar la lista</button><button class="bt dos" data-h="olvidar">Que vuelvan a sonar</button></div></div>' : '');
  }
  function suBiblioteca() {
    const l = Biblioteca.temas(), c = k => l.filter(t => k.includes(t.e)).length, compu = 'webkitdirectory' in document.createElement('input') && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    return '<div class="pra-no" id="pra-bib">' + (leyendo ? '<p role="status">' + leyendo + '</p>' : (l.length ? '<p class="tip" role="status">Encontré ' + l.length + ' temas: ' + c('mtvp') + ' tangos, ' + c('w') + ' valses y ' + c('x') + ' milongas' + (c('c') ? ', y ' + c('c') + ' cortinas' : '') + '.</p>' : '') + (l.length && l.length < 8 ? '<p>Son pocos para armar tandas. Elegí una carpeta con más.</p>' : '') + (nada ? '<p class="nota">' + nada + '</p>' : '')
      + '<div class="bs">' + (!l.length && carpetaVieja ? '<button class="bt" data-h="vieja">Usar la misma carpeta de la otra vez</button>' : '') + (window.showDirectoryPicker && compu ? '<button class="bt oro" data-h="carpeta">Elegir mi carpeta</button>' : '<label class="bt oro">' + (compu ? 'Elegir mi carpeta' : 'Elegir mis temas') + '<input class="oculto" type="file" ' + (compu ? 'id="pra-carp" webkitdirectory' : 'id="pra-arch" accept="audio/*,.mp3,.m4a,.flac" multiple') + '></label>') + '</div><p class="nota">Tu música no se sube a ningún lado: suena desde tu aparato, aunque no haya internet.</p>') + '</div>';
  }
  async function conBiblioteca(f) {
    nada = 0; leyendo = 'Mirando tu música…'; inicio();
    try { const r = await f((h, n) => { leyendo = n ? 'Mirando tu música: ' + h + ' de ' + n : 'Buscando los temas en tu carpeta…'; const p = $('#pra-bib p'); if (p) p.textContent = leyendo; }); if (r && !r.n) nada = 'Ahí no encontré música que pueda sonar.'; if (r && r.wma) nada = (nada || '') + ' Hay ' + r.wma + ' en formato WMA, que el navegador no puede tocar.'; }
    catch (e) { if (e.name !== 'AbortError') nada = 'No pude abrir esa carpeta. Probá de nuevo.'; }
    leyendo = ''; if (!plan.length) inicio();
  }
  const buscador = () => '<div class="pra-busca"><input id="pra-q-in" type="search" placeholder="Nombre u orquesta" aria-label="Buscar un tango" autocomplete="off"><div id="pra-res" role="status"></div></div>';
  let vistos = [];
  async function buscar() {
    const n = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), q = n($('#pra-q-in').value).split(/\s+/).filter(Boolean), r = $('#pra-res'); if (q.join('').length < 2) { r.innerHTML = ''; return; }
    let l = Biblioteca.temas().filter(t => t.e !== 'c'); try { l = l.concat(await traerTodos()); } catch (e) {}
    if (!$('#pra-q-in') || n($('#pra-q-in').value).split(/\s+/).filter(Boolean).join() !== q.join()) return;
    vistos = l.filter(t => { const x = n(t.t + ' ' + t.o); return sinRelleno(q).every(p => x.includes(p)); }).slice(0, 30);
    $('#pra-res').innerHTML = vistos.map((t, k) => '<div class="pra-h"><p>' + esc(t.t) + '<small>' + esc(t.o) + (t.mia ? ', de tu biblioteca' : '') + '</small></p>' + (plan.length ? '<button class="bt dos" data-b="' + k + '">Que siga</button><button class="bt" data-b="' + k + '" data-ya="1">Ahora</button>' : '<button class="bt" data-b="' + k + '" data-ya="1">Empezar con este</button>') + '</div>').join('') || '<p class="nota">No está ese tango.</p>';
  }
  function pintar() {
    puerta(); if (!raiz) return; const t = plan[i]; if (!t) return inicio();
    const T = {}; plan.slice(i + 1).forEach(x => { if (!x.cor) (T[x.n] = T[x.n] || []).push(x); });
    const clase = x => x.ult ? 'Para cerrar' : x.e === 'x' ? 'Milongas' : x.e === 'w' ? 'Valses' : 'Tangos', de = plan.filter(x => x.n === t.n && !x.cor);
    $('#pra-c').innerHTML = '<div class="pra-ya"><p class="tip">' + (t.cor ? 'Cambio de pareja' : t.suelto ? 'Lo elegiste vos' : t.ult ? 'El último tango' : clase(t) + ', ' + (de.indexOf(t) + 1) + ' de ' + de.length) + '</p><h3>' + esc(t.t) + '</h3><p class="pra-o">' + (t.cor ? 'Ya viene ' + esc((plan[i + 1] || {}).o || '') : esc(t.o)) + '</p><div class="pra-barra"><i></i></div><div class="pra-t"><span id="pra-s">' + min(el.currentTime || 0) + '</span><span id="pra-q">' + falta() + '</span></div>'
      + '<div class="pra-bs"><button class="bt" data-h="pausa" id="pra-p"></button><button class="bt dos" data-h="saltear">Saltear</button><button class="bt dos" data-h="tanda">Cambiar la tanda</button><button class="bt dos" data-h="repite" aria-pressed="' + repetir + '">Repetir este</button><button class="bt dos pra-an" data-h="nova"' + (t.cor ? ' disabled' : '') + '>No me sirve, que no suene más</button></div></div>' + '<div id="pra-per" class="pra-per"></div><h3>Buscar un tango</h3>' + buscador()
      + '<h3>Lo que viene</h3><ol class="pra-l">' + Object.values(T).map(l => '<li><b>' + esc(l.every(x => x.o === l[0].o) ? l[0].o : 'Varias orquestas') + '</b><span>' + clase(l[0]) + '</span><p>' + l.map(x => esc(x.t)).join(', ') + '</p></li>').join('') + '</ol><button class="mal" data-h="fin">Terminar</button>';
    ponerPer(); estado();
  }
  function estado() { puerta(); const b = raiz && $('#pra-p'); if (b) b.textContent = sonando ? 'Pausar' : 'Seguir'; }
  function puerta() { const b = document.getElementById('pra-abrir'); if (b) b.textContent = plan.length ? (sonando ? 'Está sonando: ver' : 'Seguir donde estaba') : 'Para clases y prácticas'; }
  function clic(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.b) { const t = vistos[d.b]; if (t) buscado(t, d.ya); return; }
    if (d.de) { gusto.de = d.de; gusto.cor = $('#pra-cor').checked; anotar('pra_gusto', gusto); inicio(); $('[data-de="' + d.de + '"]').focus({ preventScroll: true }); return; }
    if (d.min || d.estilo) { if (d.min) gusto.min = +d.min; else gusto.estilo = d.estilo; gusto.cor = $('#pra-cor').checked; anotar('pra_gusto', gusto); const s = raiz.scrollTop; inicio(); raiz.scrollTop = s; const f = $('[data-' + (d.min ? 'min="' + d.min : 'estilo="' + d.estilo) + '"]'); if (f) f.focus({ preventScroll: true }); return; }
    if (d.h === 'fin' && !d.si) { d.si = 1; b.textContent = '¿Seguro? Terminar'; return; }
    ({
      cerrar, pausa: () => sonando ? pausar() : tocar(), saltear, tanda: noEstaTanda, nova: noVa, fin: () => { terminar(); raiz.scrollTop = 0; },
      empezar: () => { gusto.cor = $('#pra-cor').checked; anotar('pra_gusto', gusto); if (!mia() && !datos) return; armar(); if (!plan.length) { mostrarToast('No alcanzan los temas para armar tandas.'); return; } poner(0); raiz.scrollTop = 0; $('#pra-tit').focus({ preventScroll: true }); },
      carpeta: () => conBiblioteca(a => Biblioteca.abrirCarpeta(false, a)), vieja: () => conBiblioteca(a => Biblioteca.abrirCarpeta(true, a)),
      plano: () => { per.bass = per.treble = 50; anotar('pra_per', per); dibujarPer(); ecualizador(); soltar(); },
      repite: () => { repetir = !repetir; b.setAttribute('aria-pressed', repetir); },
      seguir: () => { const g = leer(LLAVE); plan = g.plan; poner(g.i, g.s); raiz.scrollTop = 0; },
      mandar: async () => { const x = tr('No van para bailar:') + '\n' + Object.values(noVan).join('\n'); try { if (navigator.share) await navigator.share({ text: x }); else { await navigator.clipboard.writeText(x); mostrarToast('Lista copiada. Pegala en un mensaje.'); } } catch (er) {} },
      olvidar: () => { noVan = {}; anotar('pra_novan', null); inicio(); }
    }[d.h] || (() => {}))();
  }

  // ── Abrir y cerrar. Al volver al salón, la práctica sigue sonando ──
  async function abrir() {
    if (!raiz) { armarPagina(); Biblioteca.guardada().then(d => { carpetaVieja = !!d; if (d && mia() && !plan.length && datos) inicio(); }); }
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
  return { abrir, pausar, perilla, soltar, _: () => ({ plan, i, sonando, bajados, el, eco, per }) };
})();
