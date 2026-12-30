/* ═══ El Manijero · Router.gs · lo único que se ve desde afuera ═══
   La configuración y las claves NO se exponen ni se cambian desde la web.
   Todos los oyentes comparten una misma respuesta ya armada. */

const RV_REFRESCO_MS = 8000;

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const a = String(p.action || '');
    if (a === 'getRadio') { rvPresente(p.id, p.e === '1'); if (p.n === '1') rvSumarEscucha(p.id); return rvTexto(rvRadio()); }
    if (a === 'getCatalogo') return rvTexto(rvCatalogoPublico());
    if (a === 'guia' || a === 'gTemas') return rvTexto(guiaGet(p));
    // Páginas viejas que quedaron abiertas
    if (a === 'getEstadoRadio' || a === 'avanzarTema') return ok(rvViejoEstado(a, p.ID));
    if (a === 'getBiblioteca') return ok(rvLeer('rv_prog', []).map(rvViejoTema));
    if (a === 'getChat') return ok(rvChat().map(m => ({ Usuario: m.u, MensajeOriginal: m.m, Timestamp: new Date(m.ts).toISOString(), Tipo: m.p ? 'PEDIDO' : 'CHAT' })));
    if (a === 'getHistorial') return ok(rvLeer('rv_prog', []).filter(x => x.ini < Date.now() && x.G !== 'Cortina').reverse()
      .map(x => Object.assign(rvViejoTema(x), { Timestamp: new Date(x.ini).toISOString() })));
    return error400('Acción desconocida.');
  } catch (err) { Logger.log(err); return error400('No disponible.'); }
}

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.action === 'enviarChat') return ok(rvEnviarChat(b));
    if (b.action === 'pedirTema') return ok(rvPedir(b));
    if (/^p(Hay|Subir)$/.test(b.action)) { const r = penPost(b); if (r) return ok(r); }
    if (/^g[A-Z]/.test(b.action)) { const r = guiaPost(b); if (r) return ok(r); }
    return error400('Acción desconocida.');
  } catch (err) { Logger.log(err); return error400('No disponible.'); }
}

function rvTexto(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON); }

// ── Respuesta compartida ──
function rvInvalidar() { CacheService.getScriptCache().remove('rv_resp'); }

// ── Cuántos están escuchando ──
// Cada aparato avisa al consultar. Se reparte en grupos para que muchos avisos
// juntos no se pisen, y el que deja de avisar se borra solo.
const RV_GRUPOS = 8, RV_PRESENTE_MS = 210000;
function rvPresente(id, escucha) {
  id = String(id || '').replace(/[^a-z0-9]/gi, '').slice(-10);
  if (id.length < 4) return;
  let n = 0;
  for (let i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) % 9973;
  const cache = CacheService.getScriptCache(), k = 'rv_p' + (n % RV_GRUPOS), t = Date.now();
  const g = JSON.parse(cache.get(k) || '{}');
  if (escucha ? t - (g[id] || 0) < 10000 : !g[id]) return;
  Object.keys(g).forEach(x => { if (t - g[x] > RV_PRESENTE_MS) delete g[x]; });
  if (escucha) g[id] = t; else delete g[id];
  try { cache.put(k, JSON.stringify(g), 300); } catch (e) {}
}
// ── Cuántas veces tocaron "Escuchar" ── un casillero por hora, durante 7 días
function rvSumarEscucha(id) {
  const cache = CacheService.getScriptCache(), k = 'rv_n' + rvLimpio(id, 40), hora = Math.floor(Date.now() / 3600000);
  if (!id || cache.get(k)) return;
  cache.put(k, '1', 15); // prender y apagar varias veces seguidas cuenta una sola
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return;
  try {
    const h = rvLeer('rv_escuchas', {});
    h[hora] = (h[hora] || 0) + 1;
    Object.keys(h).forEach(x => { if (Number(x) <= hora - 168) delete h[x]; });
    rvGuardar('rv_escuchas', h);
    rvDia('e', 1);
  } finally { lock.releaseLock(); }
}
function rvEscuchas(horas) {
  const h = rvLeer('rv_escuchas', {}), desde = Math.floor(Date.now() / 3600000) - horas;
  return Object.keys(h).reduce((s, x) => s + (Number(x) > desde ? h[x] : 0), 0);
}
function rvOyentes() {
  const ks = [], t = Date.now();
  for (let i = 0; i < RV_GRUPOS; i++) ks.push('rv_p' + i);
  const v = CacheService.getScriptCache().getAll(ks);
  return Object.keys(v).reduce((s, k) => { const g = JSON.parse(v[k]); return s + Object.keys(g).filter(x => t - g[x] <= RV_PRESENTE_MS).length; }, 0);
}

function rvRadio() {
  const cache = CacheService.getScriptCache();
  const ahora = Date.now();
  // Cuenta aproximada de consultas por minuto: con mucha gente, todos preguntan más espaciado
  const min = Math.floor(ahora / 60000);
  const v = cache.getAll(['rv_resp', 'rv_c' + min, 'rv_c' + (min - 1), 'rv_k' + min, 'rv_k' + (min - 1), 'rv_turno']);
  cache.put('rv_c' + min, String(Number(v['rv_c' + min] || 0) + 1), 150);
  let cada = Number(v['rv_k' + min]);
  if (!cada) {
    const oyentes = Number(v['rv_c' + (min - 1)] || 0) * Number(v['rv_k' + (min - 1)] || 15) / 60;
    cada = Math.max(15, Math.min(120, Math.round(oyentes / 10)));
    cache.put('rv_k' + min, String(cada), 150);
  }

  let r = v.rv_resp ? JSON.parse(v.rv_resp) : null;
  if (!r || (ahora - r.hecho > RV_REFRESCO_MS && !v.rv_turno)) {
    cache.put('rv_turno', '1', 6); // uno solo rearma; el resto recibe la última armada
    let prog = rvLeer('rv_prog', []);
    if (rvFin(prog) - ahora < 60000) { rvAsegurar(r ? 1 : 8000); prog = rvLeer('rv_prog', []); }
    const oy = rvOyentes(); rvPico(oy);
    r = { hecho: ahora, cuerpo: JSON.stringify({ ok: true, oy: oy, h24: rvEscuchas(24), d7: rvEscuchas(168), prog: prog, chat: rvChat(), pend: rvLeer('rv_pedidos', []).map(p => ({ t: p.t, por: p.por })) }) };
    cache.put('rv_resp', JSON.stringify(r), 300);
  }
  return '{"ahora":' + Date.now() + ',"cada":' + cada + ',' + r.cuerpo.slice(1);
}

function rvCatalogoPublico() {
  const cache = CacheService.getScriptCache();
  const g = cache.get('rv_cat');
  if (g) return Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(g), 'application/x-gzip')).getDataAsString();
  const s = JSON.stringify(rvCatalogo().filter(t => t.G !== 'Cortina').map(t => [t.ID, t.T, t.O, t.G]));
  try { cache.put('rv_cat', Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(s)).getBytes()), 21600); } catch (e) {}
  return s;
}

// ── Chat y pedidos ──
function rvLimpio(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
function rvCelda(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; } // que la planilla no lo tome como fórmula

function rvChat() {
  const h = getHoja(HOJAS.CHAT_RADIO);
  const u = h ? h.getLastRow() : 0;
  if (u < 2) return [];
  const n = Math.min(30, u - 1);
  return h.getRange(u - n + 1, 1, n, 6).getValues().filter(f => f[0] && f[3])
    .map(f => { const m = { ts: new Date(f[0]).getTime(), u: String(f[1]), m: String(f[3]) }; if (f[5] === 'PEDIDO') m.p = 1; return m; });
}
function rvAnotar(usuario, texto, tipo, extra) {
  const h = getHojaOCrear(HOJAS.CHAT_RADIO, ['Timestamp','Usuario','Idioma','MensajeOriginal','MensajeTraducido','Tipo','PedidoDetectado','DedicadoA','Frase','Peso']);
  h.appendRow([new Date(), rvCelda(usuario), 'es', rvCelda(texto), '', tipo, '', '', '', 0]);
  acAnotar(tipo, usuario, texto, extra);
  SpreadsheetApp.flush();
  rvInvalidar();
}
// Freno por persona y freno general, para que nadie inunde el chat
function rvFreno(tipo, cid, seg, maxMin) {
  const c = CacheService.getScriptCache();
  const yo = 'rv_f' + tipo + rvLimpio(cid || 'x', 40), todos = 'rv_t' + tipo + Math.floor(Date.now() / 60000);
  const n = Number(c.get(todos) || 0);
  if ((cid && c.get(yo)) || n >= maxMin) return false;
  c.put(todos, String(n + 1), 90);
  if (cid) c.put(yo, '1', seg);
  return true;
}

function rvEnviarChat(b) {
  const u = rvLimpio(b.usuario, 24) || 'Oyente', m = rvLimpio(b.mensaje, 200);
  if (!m) return { ok: false, msj: 'Escribí algo primero.' };
  if (/https?:|www\.|\.(com|net|ru)\b/i.test(m)) return { ok: false, msj: 'En el chat no se pueden poner links.' };
  if (!rvFreno('c', b.cid, 4, 60)) return { ok: false, msj: 'Esperá unos segundos y probá de nuevo.' };
  rvAnotar(u, m, 'CHAT');
  return { ok: true, chat: rvChat() };
}

function rvPedir(b) {
  const u = rvLimpio(b.usuario, 24) || 'Oyente', id = String(b.id || '');
  const t = JSON.parse(rvCatalogoPublico()).filter(x => x[0] === id)[0];
  if (!t) return { ok: false, msj: 'No encontré ese tema.' };
  const cid = rvLimpio(b.cid || 'x', 40), clave = 'rv_fp' + cid, cache = CacheService.getScriptCache();
  if (b.cid && cache.get(clave)) return { ok: false, msj: 'Ya pediste uno hace un ratito. En 10 minutos podés pedir otro.' };

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, msj: 'Hay muchos pedidos juntos. Probá de nuevo.' };
  let otra = false, dedica = '';
  try {
    const prog = rvLeer('rv_prog', []), ahora = Date.now();
    if (prog.some(x => x.ID === id && x.ini + x.D * 1000 > ahora)) return { ok: false, msj: '¡Ese ya está por sonar! Quedate escuchando.' };
    if (prog.some(x => x.ID === id)) return { ok: false, msj: 'Ese acaba de sonar. Elegí otro.' };
    const pend = rvLeer('rv_pedidos', []);
    const ya = pend.filter(p => p.id === id)[0];
    if (ya) { ya.mas = (ya.mas || 0) + 1; ya.por = ya.uno + ' y ' + ya.mas + ' más'; otra = true; }
    else {
      if (pend.length >= RV_MAX_PEDIDOS) return { ok: false, msj: 'La lista de pedidos está llena. Probá más tarde.' };
      pend.push({ id: id, t: t[1].slice(0, 60), uno: u, por: u });
    }
    rvGuardar('rv_pedidos', pend);
    const para = rvLimpio(b.para, 24), texto = rvLimpio(b.texto, 80);
    if ((para || texto) && !/https?:|www\./i.test(texto)) {
      const ded = rvLeer('rv_dedic', {}); // aparte de los pedidos, para no llenar el casillero
      ded[id] = (ded[id] || []).concat({ u: u, para: para || 'todos', texto: texto }).slice(-3);
      rvGuardar('rv_dedic', ded);
      dedica = 'para ' + (para || 'todos') + (texto ? ': “' + texto + '”' : '');
    }
  } finally { lock.releaseLock(); }
  if (b.cid) cache.put(clave, '1', 600);
  rvAnotar(u, t[1] + ' · ' + t[2], 'PEDIDO', dedica);
  return { ok: true, msj: otra ? 'También lo pidió otra persona. ¡Ya viene!' : '¡Anotado! Va a sonar en una de las próximas tandas.', chat: rvChat() };
}

// ── Formato viejo ──
function rvViejoTema(x) { return { ID: x.ID, Titulo: x.T, Orquesta: x.O, Genero: x.G, Estilo: '', Anio: '', AudioURL: x.A, DuracionSeg: x.D }; }
function rvViejoEstado(a, id) {
  const prog = rvLeer('rv_prog', []), t = Date.now() + (a === 'avanzarTema' ? 4000 : 0);
  const x = prog.filter(y => y.ini <= t).pop() || prog[0];
  if (!x) return { ok: false };
  const s = Object.assign({ ok: true, OffsetSeg: Math.max(0, Math.min(x.D, Math.floor((Date.now() - x.ini) / 1000))) }, rvViejoTema(x));
  return a === 'avanzarTema' ? { ok: true, estadoActual: s } : s;
}

// ── Actividad ── lo que hace la gente, para el panel del dueño. El chat se limpia todos los días; esto queda.
const AC_HOJA = 'ACTIVIDAD', AC_COLS = ['Fecha', 'Tipo', 'Quien', 'Que', 'Dedicatoria'];
function acHoja() {
  const estaba = getHoja(AC_HOJA), h = estaba || getHojaOCrear(AC_HOJA, AC_COLS);
  if (!estaba) { // la primera vez arranca con lo que hay en el chat de hoy
    const c = getHoja(HOJAS.CHAT_RADIO), n = c ? c.getLastRow() - 1 : 0;
    if (n > 0) h.getRange(2, 1, n, 5).setValues(c.getRange(2, 1, n, 6).getValues().map(f => [f[0], f[5], rvCelda(String(f[1])), rvCelda(String(f[3])), '']));
  }
  return h;
}
function acAnotar(tipo, quien, que, extra) {
  try {
    const nueva = !getHoja(AC_HOJA), h = acHoja();
    if (!nueva || tipo === 'APP') h.appendRow([new Date(), tipo, rvCelda(String(quien || '')), rvCelda(String(que || '')), rvCelda(String(extra || ''))]);
    if (h.getLastRow() > 5500) h.deleteRows(2, 1500);
    if (tipo === 'PEDIDO' || tipo === 'CHAT') rvDia(tipo === 'PEDIDO' ? 'p' : 'c', 1);
  } catch (e) { Logger.log(e); }
}
function rvHoy() { return Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd'); }
// Un casillero por día, los últimos 60. e: tocaron Escuchar, p: pedidos, c: mensajes, a: app, o: más gente a la vez
function rvDia(k, n, tope) {
  try {
    const d = rvLeer('rv_dias', {}), hoy = rvHoy(), x = d[hoy] = d[hoy] || {};
    if (tope) { if ((x[k] || 0) >= n) return; x[k] = n; } else x[k] = (x[k] || 0) + n;
    Object.keys(d).sort().slice(0, -60).forEach(z => { delete d[z]; });
    rvGuardar('rv_dias', d);
  } catch (e) { Logger.log(e); }
}
function rvPico(n) {
  const c = CacheService.getScriptCache(), k = 'rv_pico' + rvHoy();
  if (n > Number(c.get(k) || 0)) { c.put(k, String(n), 21600); rvDia('o', n, true); }
}
function acInstalo(b) { // la primera vez que se abre la app en un aparato
  const cid = rvLimpio(b.cid, 40), c = CacheService.getScriptCache(), k = 'ac_i' + cid;
  if (!cid || c.get(k) || !rvFreno('i', cid, 60, 30)) return { ok: true };
  c.put(k, '1', 21600);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return { ok: true };
  try { acAnotar('APP', '', b.ip ? 'iPhone' : 'Android o compu'); rvDia('a', 1); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  return { ok: true };
}
function acPanel() {
  const dias = rvLeer('rv_dias', {}), horas = rvLeer('rv_escuchas', {}), viejas = {};
  // Los días anteriores a este registro salen de lo guardado por hora
  Object.keys(horas).forEach(h => { const d = Utilities.formatDate(new Date(Number(h) * 3600000), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd'); viejas[d] = (viejas[d] || 0) + horas[h]; });
  Object.keys(viejas).forEach(d => { dias[d] = dias[d] || {}; dias[d].e = Math.max(dias[d].e || 0, viejas[d]); });
  const h = acHoja(), n = h.getLastRow() - 1, desde = Math.max(0, n - 1500), filas = n > 0 ? h.getRange(2 + desde, 1, n - desde, 5).getValues() : [];
  const cuenta = {}, mes = Date.now() - 30 * 86400000;
  filas.forEach(f => { if (f[1] === 'PEDIDO' && new Date(f[0]).getTime() > mes) cuenta[f[3]] = (cuenta[f[3]] || 0) + 1; });
  return {
    oy: rvOyentes(), h24: rvEscuchas(24), d7: rvEscuchas(168), dias: dias, espera: rvLeer('rv_pedidos', []).length,
    top: Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a]).slice(0, 5).map(k => [k, cuenta[k]]),
    l: filas.slice(-120).reverse().map(f => ({ ts: new Date(f[0]).getTime(), k: String(f[1]), u: String(f[2]), m: String(f[3]), x: String(f[4]) }))
  };
}
