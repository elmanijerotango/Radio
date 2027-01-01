/* ═══ El Manijero · RadioClock.gs · la programación corre sola, por reloj ═══
   El programa es una lista de temas con hora exacta de inicio. Nadie "avisa"
   cuando termina un tema: cada oyente mira la hora y sabe qué suena.
   Un activador por minuto agrega la tanda siguiente cuando falta poco. */

const RV_ADELANTO_MS = 5 * 60 * 1000;
const RV_CORTINA_SEG = 60;
const RV_PATRON = ['Tango','Tango','Tango','Tango','Vals','Tango','Tango','Tango','Tango','Milonga'];
const RV_MAX_PEDIDOS = 30;
// Las orquestas de ahora tienen prioridad: se llevan más de la mitad de las tandas mientras les queden temas sin repetir
const RV_AHORA = ['Tango Bardo', 'Misteriosa Buenos Aires', 'Gente de Tango', 'Forever Tango', 'Ariel Ardit', 'Sexteto Milonguero', 'Romántica Milonguera', 'Sans Souci', 'Sexteto Cristal', 'Sexteto Neotango', 'Sexteto Obsesión', 'Los Mancifesta', 'Cortando Clavos', 'Color Tango', 'El Arranque', 'Los Reyes del Tango', 'Sexteto Mayor', 'Las del Abasto'];
const RV_PRIORIDAD = 0.72;
const RV_MEMORIA_AHORA = 540;
const RV_MEMORIA = 850; // cuántos temas se recuerdan para no repetir: unos dos días de radio

function rvLeer(clave, defecto) {
  const v = PropertiesService.getScriptProperties().getProperty(clave);
  return v ? JSON.parse(v) : defecto;
}
function rvGuardar(clave, valor) {
  PropertiesService.getScriptProperties().setProperty(clave, JSON.stringify(valor));
}
function rvFin(prog) {
  const u = prog[prog.length - 1];
  return u ? u.ini + u.D * 1000 : 0;
}

function tickRelojRadio() {
  if (rvFin(rvLeer('rv_prog', [])) - Date.now() > RV_ADELANTO_MS) return;
  rvAsegurar(10000);
}

// ── Brindis de fin de año ── suena clavado a las 00:00 del 1/1 (hora de Buenos Aires): los tangos de antes se eligen
// para terminar un ratito antes, y la cortina se estira hasta la medianoche.
const RV_BRINDIS = { ini: Date.parse('2027-01-01T00:00:00-03:00'), ID: 'brindis2027', T: 'Brindis de Año Nuevo', O: 'El Manijero', G: 'Tango', A: 'https://estudiotango.com/voz/redes/enero/brindis.mp3', D: 39.9 };
function rvHastaBrindis(t, meta) {
  const falta = (meta - t) / 1000;
  if (falta <= 0 || falta > 1260) return null; // todavía entra una tanda común
  const cat = rvCatalogo(), est = rvLeer('rv_estado', { num: 0, orq: [], rec: [], cor: [] }), rec = {}, ids = {}; (est.rec || []).forEach(n => { rec[n] = 1; });
  rvLeer('rv_pedidos', []).forEach(p => { ids[p.id] = 1; });
  const porOrq = {}; cat.forEach(x => { if (x.G === 'Tango' && x.D > 100 && x.D < 260 && !rec[x.n] && !ids[x.ID]) (porOrq[x.O] = porOrq[x.O] || []).push(x); });
  const orqs = Object.keys(porOrq).filter(o => porOrq[o].length >= 8);
  let mejor = [];
  // Tiene que sobrar entre 25 y 60 segundos, que es lo que dura la cortina
  for (let k = 0; k < 3000 && falta > 130 && orqs.length; k++) {
    const l = [], nuevas = orqs.filter(o => RV_AHORA.indexOf(o) >= 0), pool = rvMezclar(porOrq[rvAzar(k < 1500 && nuevas.length ? nuevas : orqs)]).slice(0, 12); let s = 0;
    pool.forEach(x => { if (falta - s - x.D - 0.7 >= 25) { l.push(x); s += x.D + 0.7; } });
    if (falta - s <= 60) { mejor = l; break; }
  }
  const cor = rvAzar(cat.filter(x => x.G === 'Cortina'));
  let u = t;
  const salida = mejor.map(x => { const y = { ID: x.ID, T: x.T, O: x.O, G: x.G, A: x.A, D: Math.round(x.D * 10) / 10, ini: Math.round(u) }; u += y.D * 1000 + 700; return y; });
  if (cor && meta - u > 6000) salida.push({ ID: cor.ID, T: cor.T, O: cor.O, G: 'Cortina', A: cor.A, D: Math.round((meta - u - 200) / 100) / 10, ini: Math.round(u) });
  est.rec = (est.rec || []).concat(mejor.map(x => x.n)).slice(-RV_MEMORIA);
  salida.push(Object.assign({}, RV_BRINDIS, { ini: meta }));
  return { salida: salida, est: est };
}

function rvAsegurar(esperaMs) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(esperaMs)) return;
  try {
    let prog = rvLeer('rv_prog', []);
    for (let i = 0; i < 4 && rvFin(prog) - Date.now() < RV_ADELANTO_MS; i++) {
      const bri = rvHastaBrindis(Math.max(rvFin(prog) + 700, Date.now() + 2000), RV_BRINDIS.ini);
      if (bri) { rvGuardar('rv_estado', bri.est); prog = prog.concat(bri.salida); continue; }
      const tanda = rvArmarTanda();
      if (!tanda.length) break;
      let t = Math.max(rvFin(prog) + 700, Date.now() + 2000);
      if (t < RV_BRINDIS.ini) while (tanda.length > 1 && t + tanda.reduce((a, x) => a + x.D * 1000 + 700, 0) > RV_BRINDIS.ini - 150000) tanda.splice(tanda.length - 2, 1); // un tema larguísimo no puede tapar el brindis
      tanda.forEach(x => { x.ini = Math.round(t); t += x.D * 1000 + 700; });
      prog = prog.concat(tanda);
    }
    const ahora = Date.now();
    const pasados = prog.filter(x => x.ini + x.D * 1000 <= ahora).slice(-9);
    rvGuardar('rv_prog', pasados.concat(prog.filter(x => x.ini + x.D * 1000 > ahora)));
    rvInvalidar();
  } finally { lock.releaseLock(); }
}

// ── Catálogo ──
function rvGenero(g) {
  g = String(g || '').trim().toLowerCase();
  return { tango: 'Tango', vals: 'Vals', milonga: 'Milonga', cortina: 'Cortina' }[g] || '';
}
function rvCatalogo() {
  const datos = getHoja(HOJAS.DESCARGAS).getDataRange().getValues();
  const k = datos[0].map(x => String(x).trim());
  const c = n => k.indexOf(n);
  return datos.slice(1).map((f, i) => ({
    n: i, ID: String(f[c('ID')]).trim(), T: String(f[c('Titulo')]).trim(), O: String(f[c('Orquesta')]).trim(),
    G: rvGenero(f[c('Genero')]), A: String(f[c('AudioURL')]).trim(),
    D: c('DuracionSeg') >= 0 ? Number(f[c('DuracionSeg')]) || 0 : 0,
    ok: String(f[c('Activo')]).trim().toUpperCase() === 'SI',
  })).filter(t => t.ID && t.ok && t.G && t.A.indexOf('http') === 0);
}

// Tema nuevo sin duración cargada: se calcula leyendo el comienzo del mp3 y queda anotada
function rvMedir(t) {
  try {
    const pedir = r => UrlFetchApp.fetch(t.A, { headers: { Range: r }, muteHttpExceptions: true });
    const a = pedir('bytes=0-9'), b = a.getContent().map(x => x & 255), h = a.getHeaders();
    const total = Number(String(h['Content-Range'] || h['content-range'] || '').split('/')[1]);
    const id3 = b[0] === 73 && b[1] === 68 && b[2] === 51 ? 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) : 0;
    const f = pedir('bytes=' + id3 + '-' + (id3 + 3)).getContent().map(x => x & 255);
    const kbps = [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320][f[2] >> 4];
    const seg = f[0] === 255 && (f[1] & 0x1E) === 0x1A && kbps ? (total - id3) * 8 / (kbps * 1000) : 0;
    if (!(seg > 30 && seg < 900)) return 210;
    const hoja = getHoja(HOJAS.DESCARGAS);
    const col = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0].indexOf('DuracionSeg') + 1;
    if (col) hoja.getRange(t.n + 2, col).setValue(Math.round(seg * 10) / 10);
    return seg;
  } catch (e) { return 210; }
}

// ── Armado de tandas ──
// La ficha de cada tema (pulso, cantado o no, huella de sonido). Si no se puede traer, la radio sigue armando por orquesta
function rvFichas() {
  try { const r = UrlFetchApp.fetch('https://raw.githubusercontent.com/elmanijerotango/Radio/main/practica/fichas.json', { muteHttpExceptions: true }); return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : null; } catch (e) { return null; }
}
function rvAzar(l) { return l[Math.floor(Math.random() * l.length)]; }
function rvMezclar(l) {
  l = l.slice();
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const x = l[i]; l[i] = l[j]; l[j] = x; }
  return l;
}

function rvArmarTanda() {
  const cat = rvCatalogo();
  const est = rvLeer('rv_estado', { num: 0, orq: [], rec: [], cor: [] });
  let pend = rvLeer('rv_pedidos', []).filter(p => cat.some(t => t.ID === p.id));
  const porID = {}; cat.forEach(t => { porID[t.ID] = t; });
  const rec = {}; est.rec.forEach(n => { rec[n] = 1; });
  const elegidos = [], por = {};
  let genero, orq = '';

  if (pend.length) {
    // Primero los pedidos. Pocos: tanda completa de esa orquesta. Muchos: tanda de los oyentes.
    genero = porID[pend[0].id].G;
    orq = porID[pend[0].id].O;
    const grupos = {}; pend.forEach(p => { const t = porID[p.id]; grupos[t.O + '|' + t.G] = 1; });
    const muchos = Object.keys(grupos).length > 4;
    const cupo = genero === 'Milonga' ? 3 : 4;
    pend.forEach(p => {
      const t = porID[p.id];
      if (elegidos.length < cupo && t.G === genero && (muchos || t.O === orq)) { elegidos.push(t); por[t.ID] = p.por; }
    });
    pend = pend.filter(p => !(p.id in por));
    if (muchos) orq = '';
  } else {
    genero = RV_PATRON[est.num % RV_PATRON.length];
    est.num++;
  }

  const cant = genero === 'Milonga' ? 3 : 4;
  const libres = cat.filter(t => t.G === genero && !(t.ID in por));
  // Las orquestas de ahora pueden volver un poco antes (más de un día igual), para que suenen más
  const rec2 = {}; est.rec.slice(-RV_MEMORIA_AHORA).forEach(n => { rec2[n] = 1; });
  const frescos = libres.filter(t => !(RV_AHORA.indexOf(t.O) >= 0 ? rec2 : rec)[t.n]);
  const F = rvFichas();
  if (!orq && !elegidos.length && genero !== 'Tango') {
    // Valses y milongas hay pocos: van los que hace más que no suenan. Si con los más descansados sale una tanda pareja
    // de una sola orquesta, va ella; si no, se arma mezclando orquestas que peguen entre sí.
    const ult = {}; est.rec.forEach((n, i) => { ult[n] = i; });
    const edad = t => t.n in ult ? est.rec.length - ult[t.n] : 9999;
    const orden = rvMezclar(libres).sort((a, b) => edad(b) - edad(a)), g = {};
    const listos = orden.slice(0, Math.max(cant, Math.ceil(orden.length * 0.35)));
    listos.forEach(t => (g[t.O] = g[t.O] || []).push(t));
    let va = null;
    if (F) {
      rvMezclar(Object.keys(g)).forEach(o => { if (!va) va = tdElegir(g[o], F, cant, 5); });
      [6, 9, 14].forEach(tope => { for (let k = 10; !va && k <= listos.length + 5; k += 5) va = tdElegir(listos.slice(0, k), F, cant, tope, true); });
    }
    if (va) { va.l.forEach(t => elegidos.push(t)); if (va.l.every(t => t.O === va.l[0].O)) orq = va.l[0].O; est.rit = va.rit; }
    else {
      const ops = Object.keys(g).filter(o => g[o].length >= cant);
      orq = ops.length ? rvAzar(ops) : '';
      (orq ? g[orq] : orden).slice(0, cant).forEach(t => elegidos.push(t));
    }
  }
  if (!orq && !elegidos.length) {
    const cuenta = l => { const o = {}; l.forEach(t => { o[t.O] = (o[t.O] || 0) + 1; }); return o; };
    const armar = (l, evitar) => { const o = cuenta(l); return Object.keys(o).filter(x => o[x] >= cant && evitar.indexOf(x) < 0); };
    let ops = armar(frescos, est.orq);
    if (!ops.length) ops = armar(frescos, est.orq.slice(-2));
    if (F) {
      // Tanda pareja (js de Tandas.gs). Después de una rítmica, mejor una más melódica, y al revés
      const ahora = Math.random() < RV_PRIORIDAD, es = o => RV_AHORA.indexOf(o) >= 0, bolsa = [];
      const nuevas = armar(frescos, est.orq.slice(-2)).filter(es), lista = rvMezclar(ahora ? nuevas : ops.filter(o => !es(o))).concat(rvMezclar(ops));
      for (const tope of [3.6, 5]) {
        for (const o of lista) {
          if (bolsa.length >= 3) break;
          const r = tdElegir(frescos.filter(t => t.O === o), F, cant, tope); if (r) bolsa.push(r);
          if (r && ahora && nuevas.length && !es(o) && bolsa.length === 1) break;
        }
        if (bolsa.length) break;
      }
      if (bolsa.length) {
        const antes = est.rit || 0; bolsa.sort((a, b) => Math.abs(b.rit - antes) - Math.abs(a.rit - antes));
        bolsa[0].l.forEach(t => elegidos.push(t)); orq = bolsa[0].l[0].O; est.rit = bolsa[0].rit;
      }
    }
    if (!elegidos.length) {
      if (!ops.length) ops = armar(libres, est.orq.slice(-1));
      if (!ops.length) ops = armar(libres, []);
      orq = ops.length ? rvAzar(ops) : '';
    }
  } else if (F && orq && elegidos.length && elegidos.length < cant && F[elegidos[0].ID]) {
    // Un pedido: la tanda se completa con los que más se le parecen
    for (const l of [frescos, libres]) {
      const r = elegidos.length === 1 && tdDesde(elegidos[0], l.filter(t => t.O === orq), F, cant);
      if (r) { r.l.forEach(t => { if (elegidos.indexOf(t) < 0) elegidos.push(t); }); break; }
    }
  }
  [frescos.filter(t => t.O === orq), libres.filter(t => t.O === orq), frescos, libres].forEach(l => {
    rvMezclar(l).forEach(t => { if (elegidos.length < cant && elegidos.indexOf(t) < 0) elegidos.push(t); });
  });
  if (!elegidos.length) return [];

  const cortinas = cat.filter(t => t.G === 'Cortina');
  const cor = rvAzar(cortinas.filter(t => est.cor.indexOf(t.n) < 0)) || rvAzar(cortinas);
  if (orq) est.orq = est.orq.concat(orq).slice(-5);
  est.rec = est.rec.concat(elegidos.map(t => t.n)).slice(-RV_MEMORIA);
  if (cor) est.cor = est.cor.concat(cor.n).slice(-20);
  rvGuardar('rv_estado', est);
  rvGuardar('rv_pedidos', pend);
  const todas = rvLeer('rv_dedic', {}), ded = {}, quedan = {};
  Object.keys(por).forEach(id => { if (todas[id]) ded[id] = todas[id]; });
  pend.forEach(p => { if (todas[p.id]) quedan[p.id] = todas[p.id]; });
  if (Object.keys(todas).length) rvGuardar('rv_dedic', quedan);

  const salida = elegidos.map(t => {
    const x = { ID: t.ID, T: t.T, O: t.O, G: t.G, A: t.A, D: Math.round((t.D || rvMedir(t)) * 10) / 10 };
    if (por[t.ID]) x.por = por[t.ID];
    if (ded[t.ID]) x.ded = ded[t.ID];
    return x;
  });
  if (cor) salida.push({ ID: cor.ID, T: cor.T, O: cor.O, G: 'Cortina', A: cor.A, D: RV_CORTINA_SEG });

  const filas = elegidos.map(t => [new Date(), t.ID, t.T, t.O, t.G, '', t.A]);
  const hist = getHojaOCrear(HOJAS.HISTORIAL_RADIO, ['Timestamp','ID','Titulo','Orquesta','Genero','Estilo','AudioURL']);
  hist.getRange(hist.getLastRow() + 1, 1, filas.length, 7).setValues(filas);
  return salida;
}

// ── Utilidades del menú ──
function instalarTriggerReloj() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'tickRelojRadio').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('tickRelojRadio').timeBased().everyMinutes(1).create();
  SpreadsheetApp.getUi().alert('✅ Reloj instalado. La radio corre sola.');
}
function arranqueInicial() { rvGuardar('rv_prog', []); rvAsegurar(20000); }
function forzarUltimaTanda() { arranqueInicial(); }
