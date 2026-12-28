/* ═══ El Manijero · Orquestas.gs · la música que suben las orquestas ═══
   La ficha de cada orquesta es una publicación más de Guia.gs (tipo "o"). Acá van sus temas.
   Los mp3 van derecho a Cloudinary con un permiso firmado para cada archivo. Hacen falta tres propiedades del proyecto,
   que carga el dueño a mano: cloud_nombre, cloud_clave y cloud_secreto. Sin ellas, la subida de música no se ofrece.
   En la ficha se escuchan enseguida; a la radio y a Tango DJ entran cuando el dueño toca "Sumar a la radio". */

const OQ_HOJA = 'TEMAS_ORQUESTAS';
const OQ_COLS = ['ID', 'Estado', 'Ficha', 'Orquesta', 'Titulo', 'Genero', 'Disco', 'Anio', 'AudioURL', 'DuracionSeg', 'Permiso', 'Mail', 'Alta'];
const OQ_POR_FICHA = 80, OQ_POR_DIA = 40, OQ_MB = 25;

function oqNube() {
  const p = PropertiesService.getScriptProperties().getProperties();
  return p.cloud_nombre && p.cloud_clave && p.cloud_secreto ? { n: p.cloud_nombre.trim(), c: p.cloud_clave.trim(), s: p.cloud_secreto.trim() } : null;
}
function oqFilas() {
  const h = getHojaOCrear(OQ_HOJA, OQ_COLS), u = h.getLastRow();
  if (u < 2) return [];
  return h.getRange(2, 1, u - 1, OQ_COLS.length).getDisplayValues().map((f, i) => { const x = { fila: i + 2 }; OQ_COLS.forEach((c, j) => { x[c] = f[j]; }); return x; }).filter(x => x.ID && x.Estado !== 'BORRADO');
}
function oqEscribir(x) {
  const h = getHojaOCrear(OQ_HOJA, OQ_COLS), fila = x.fila || h.getLastRow() + 1;
  if (fila > h.getMaxRows()) h.insertRowsAfter(h.getMaxRows(), 200);
  h.getRange(fila, 1, 1, OQ_COLS.length).setNumberFormat('@').setValues([OQ_COLS.map(c => String(x[c] == null ? '' : x[c]))]);
  SpreadsheetApp.flush();
  CacheService.getScriptCache().remove('oq_' + x.Ficha); guInvalidar();
}
const oqVer = x => ({ id: x.ID, t: x.Titulo, g: x.Genero, d: x.Disco, y: x.Anio, u: x.AudioURL, s: Number(x.DuracionSeg) || 0, r: x.Estado === 'RADIO' ? 1 : 0 });
// Lo que se escucha en la ficha
function oqPublico(ficha) {
  ficha = String(ficha || '').replace(/[^\w-]/g, '').slice(0, 20);
  const cache = CacheService.getScriptCache(), k = 'oq_' + ficha, v = cache.get(k);
  if (v) return v;
  const s = JSON.stringify({ ok: true, l: guFilas().some(x => x.ID === ficha && x.Tipo === 'o') ? oqFilas().filter(x => x.Ficha === ficha).map(oqVer) : [] });
  try { cache.put(k, s, 1800); } catch (e) {}
  return s;
}
// La ficha que se quiere tocar, si es suya
function oqFicha(b) {
  const q = guQuien(b);
  if (!q) return { mal: { ok: false, vencio: true, msj: 'Pasó mucho tiempo. Pedí un código nuevo.' } };
  const x = guFilas().filter(f => f.Tipo === 'o' && f.ID === String(b.cual) && (q.solo ? f.ID === q.solo : f.Mail === q.mail || q.admin))[0];
  return x ? { x: x, q: q } : { mal: { ok: false, msj: 'Esa orquesta ya no está.' } };
}

function oqTemas(b) { const f = oqFicha(b); return f.mal || { ok: true, sube: !!oqNube(), l: oqFilas().filter(t => t.Ficha === f.x.ID).map(oqVer) }; }

// Permiso para subir un archivo: vale una hora y solo para ese nombre
function oqFirma(b) {
  const f = oqFicha(b); if (f.mal) return f.mal;
  const n = oqNube(); if (!n) return { ok: false, msj: 'Todavía no se puede subir música. Muy pronto.' };
  const cache = CacheService.getScriptCache(), k = 'oq_d' + guHuella(f.x.Mail), hoy = Number(cache.get(k) || 0);
  if (hoy >= OQ_POR_DIA) return { ok: false, msj: 'Por hoy ya subiste ' + OQ_POR_DIA + ' temas. Mañana podés seguir.' };
  if (oqFilas().filter(t => t.Ficha === f.x.ID).length >= OQ_POR_FICHA) return { ok: false, msj: 'Llegaste al máximo de ' + OQ_POR_FICHA + ' temas.' };
  const id = 'orquestas/' + f.x.ID + '/' + Utilities.getUuid().slice(0, 13), ts = Math.floor(Date.now() / 1000);
  const datos = 'allowed_formats=mp3&overwrite=false&public_id=' + id + '&timestamp=' + ts;
  const firma = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_1, datos + n.s, Utilities.Charset.UTF_8).map(x => ('0' + (x & 255).toString(16)).slice(-2)).join('');
  cache.put(k, String(hoy + 1), 21600); cache.put('oq_f' + id, '1', 7200);
  return { ok: true, url: 'https://api.cloudinary.com/v1_1/' + n.n + '/video/upload', campos: { allowed_formats: 'mp3', overwrite: 'false', public_id: id, timestamp: String(ts), api_key: n.c, signature: firma } };
}

function oqGuardar(b) {
  const f = oqFicha(b); if (f.mal) return f.mal;
  const n = oqNube(), id = String(b.pid || ''), cache = CacheService.getScriptCache();
  if (!n || !cache.get('oq_f' + id) || id.indexOf('orquestas/' + f.x.ID + '/') !== 0) return { ok: false, msj: 'Ese archivo no se pudo guardar. Subilo de nuevo.' };
  if (!b.permiso) return { ok: false, msj: 'Falta marcar que la música es de ustedes.' };
  const url = 'https://res.cloudinary.com/' + n.n + '/video/upload/v' + String(b.ver || '').replace(/\D/g, '') + '/' + id + '.mp3', titulo = guTexto(b.t, 80);
  if (!titulo) return { ok: false, msj: 'Falta el nombre del tema.' };
  // Que el archivo exista de verdad y no sea enorme
  let r; try { r = UrlFetchApp.fetch(url, { headers: { Range: 'bytes=0-1' }, muteHttpExceptions: true }); } catch (e) { return { ok: false, msj: 'No encontramos el archivo. Subilo de nuevo.' }; }
  const h = r.getHeaders(), total = Number(String(h['Content-Range'] || h['content-range'] || '').split('/')[1]) || 0;
  if (r.getResponseCode() >= 400 || total > OQ_MB * 1048576) return { ok: false, msj: 'El archivo no sirve o pesa más de ' + OQ_MB + ' MB.' };
  const x = {
    ID: Utilities.getUuid().slice(0, 8), Estado: 'FICHA', Ficha: f.x.ID, Orquesta: f.x.Nombre, Titulo: titulo, Genero: ['Tango', 'Vals', 'Milonga'].indexOf(b.g) >= 0 ? b.g : 'Tango',
    Disco: guTexto(b.d, 60), Anio: /^(19|20)\d\d$/.test(b.y) ? b.y : '', AudioURL: url, DuracionSeg: Math.max(0, Math.min(1800, Math.round(Number(b.s) || 0))),
    Permiso: 'Autorizado por ' + f.x.Publica + ' el ' + new Date().toISOString().slice(0, 10), Mail: f.x.Mail, Alta: new Date().toISOString()
  };
  const g = guConCerrojo(() => { oqEscribir(x); cache.remove('oq_f' + id); return { ok: true }; });
  return g.ok ? oqTemas(b) : g;
}

function oqQuitar(b) {
  const f = oqFicha(b); if (f.mal) return f.mal;
  const r = guConCerrojo(() => {
    const x = oqFilas().filter(t => t.ID === String(b.tema) && t.Ficha === f.x.ID)[0];
    if (!x) return { ok: true };
    if (x.Estado === 'RADIO') oqEnRadio(x, false);
    x.Estado = 'BORRADO'; oqEscribir(x); return { ok: true };
  });
  return r.ok ? oqTemas(b) : r;
}

// ── El panel: el dueño decide qué entra a la radio ──
function oqNuevos() { return oqFilas().filter(x => x.Estado === 'FICHA').map(x => Object.assign(oqVer(x), { o: x.Orquesta })); }
function oqSumar(b) {
  const q = guQuien(b);
  if (!q || !q.admin) return { ok: false, vencio: !q, msj: 'Pasó mucho tiempo. Pedí un código nuevo.' };
  const ids = (Array.isArray(b.temas) ? b.temas : []).map(String).slice(0, 80);
  const r = guConCerrojo(() => {
    oqFilas().filter(x => ids.indexOf(x.ID) >= 0 && x.Estado === 'FICHA').forEach(x => {
      if (b.si) oqEnRadio(x, true);
      x.Estado = b.si ? 'RADIO' : 'SOLO_FICHA'; oqEscribir(x);
    });
    return { ok: true };
  });
  return r.ok ? guMias(q) : r;
}
function oqEnRadio(x, si) {
  const h = getHoja(HOJAS.DESCARGAS), v = h.getDataRange().getValues(), k = v[0].map(z => String(z).trim()), id = 'ORQ_' + x.ID, c = n => k.indexOf(n);
  let i = -1; v.forEach((f, j) => { if (String(f[c('ID')]) === id) i = j; });
  if (i > 0) h.getRange(i + 1, c('Activo') + 1).setValue(si ? 'SI' : 'NO');
  else if (si) { const d = { ID: id, Titulo: x.Titulo, Orquesta: x.Orquesta, Genero: x.Genero, Anio: x.Anio, AudioURL: x.AudioURL, DuracionSeg: Number(x.DuracionSeg) || '', Activo: 'SI' }; h.appendRow(k.map(n => d[n] == null ? '' : d[n])); }
  SpreadsheetApp.flush();
  CacheService.getScriptCache().remove('rv_cat');
}
// Si se borra la ficha, su música sale también de la radio
function oqBorrarFicha(ficha) { oqFilas().filter(x => x.Ficha === ficha).forEach(x => { if (x.Estado === 'RADIO') oqEnRadio(x, false); x.Estado = 'BORRADO'; oqEscribir(x); }); }
