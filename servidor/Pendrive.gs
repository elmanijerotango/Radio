/* ═══ El Manijero · Pendrive.gs · el pen drive virtual ═══
   Quien tiene el link (estudiotango.com/pendrive/#clave) sube música derecho al Drive de El Manijero, sin cuenta ni clave propia.
   El archivo no pasa por acá: Google da un permiso de subida para cada uno y el navegador lo manda directo.
   La clave está en la propiedad pen_clave. Se crea sola la primera vez con penLink(); para cortar el acceso, se borra. */

const PEN_CARPETA = 'Pen drive de El Manijero';
const PEN_RESERVA = 2 * 1073741824;   // lugar que siempre queda libre, para los mails y los flyers
const PEN_MAX = 400 * 1048576;        // tope por archivo
const PEN_TIPOS = /\.(flac|wav|aiff?|alac|m4a|aac|ape|wv|mp3|ogg|opus|wma|cue|jpe?g|png|txt|pdf)$/i;

function penPost(b) {
  const c = PropertiesService.getScriptProperties().getProperty('pen_clave');
  if (!c || String(b.clave || '') !== c) return { ok: false, clave: true, msj: 'Este link ya no sirve. Pedile uno nuevo a quien te lo pasó.' };
  if (b.action === 'pHay') return penHay();
  if (b.action === 'pSubir') return penSubir(b);
  return null;
}
function penApi(url, op) {
  op = op || {};
  op.headers = Object.assign({ Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, op.headers || {});
  op.muteHttpExceptions = true;
  const r = UrlFetchApp.fetch(url, op);
  if (r.getResponseCode() >= 300) throw new Error('Drive ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 300));
  return r;
}
function penLibre() {
  const q = JSON.parse(penApi('https://www.googleapis.com/drive/v3/about?fields=storageQuota').getContentText()).storageQuota;
  return q.limit ? Math.max(0, Number(q.limit) - Number(q.usage) - PEN_RESERVA) : 1e13;
}
// Lo que ya se subió, para no repetirlo si se corta y vuelve a entrar
function penHay() {
  const l = []; let sig = '';
  do {
    const r = JSON.parse(penApi('https://www.googleapis.com/drive/v3/files?pageSize=1000&fields=nextPageToken,files(name,size,appProperties)&q=' + encodeURIComponent("appProperties has { key='pen' and value='1' } and trashed=false") + (sig ? '&pageToken=' + encodeURIComponent(sig) : '')).getContentText());
    r.files.forEach(f => l.push(f.name.replace(/\.[^.]+$/, '') + '|' + (f.appProperties.o || f.size))); sig = r.nextPageToken;
  } while (sig && l.length < 20000);
  return { ok: true, libre: penLibre(), hay: l };
}
function penCarpeta(dir) { // una carpeta por cada carpeta de quien sube
  const cache = CacheService.getScriptCache(), k = 'pen_' + guHuella(dir), v = cache.get(k); if (v) return v;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const otra = cache.get(k); if (otra) return otra;
    const busca = (padre, n) => { const it = padre.getFoldersByName(n); return it.hasNext() ? it.next() : padre.createFolder(n); };
    const raiz = busca(DriveApp.getRootFolder(), PEN_CARPETA), id = (dir ? busca(raiz, dir) : raiz).getId();
    cache.put(k, id, 21600); return id;
  } finally { lock.releaseLock(); }
}
function penSubir(b) {
  const limpio = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
  const limpioTags = s => String(s || '').replace(/[<>\u0000-\u0009\u000b-\u001f]/g, ' ').slice(0, 1500);
  const nombre = limpio(b.n, 180), dir = limpio(b.dir, 200), t = Number(b.t);
  if (!nombre || !PEN_TIPOS.test(nombre)) return { ok: false, msj: 'Ese tipo de archivo no va.' };
  if (!(t > 0) || t > PEN_MAX) return { ok: false, msj: 'Pesa demasiado.' };
  const cache = CacheService.getScriptCache(); let libre = Number(cache.get('pen_libre') || -1);
  if (libre < 0) libre = penLibre();
  if (t > libre) { cache.remove('pen_libre'); return { ok: false, lleno: true, msj: 'El pen drive se llenó.' }; }
  const r = penApi('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,size', {
    method: 'post', contentType: 'application/json; charset=UTF-8',
    headers: { 'X-Upload-Content-Length': String(t), 'X-Upload-Content-Type': 'application/octet-stream', Origin: 'https://estudiotango.com' },
    payload: JSON.stringify({ name: nombre, parents: [penCarpeta(dir)], appProperties: { pen: '1', o: String(Math.floor(Number(b.o) || t)) }, description: limpioTags(b.tags) })
  });
  cache.put('pen_libre', String(libre - t), 120);
  const h = r.getHeaders();
  return { ok: true, url: h.Location || h.location };
}
// Se corre a mano: muestra el link para pasar. Si no había clave, la crea
function penLink() {
  const p = PropertiesService.getScriptProperties(); let c = p.getProperty('pen_clave');
  if (!c) { c = Utilities.getUuid().replace(/-/g, '').slice(0, 12); p.setProperty('pen_clave', c); }
  Logger.log('LINK ' + GU_WEB + 'pendrive/#' + c);
  Logger.log('LIBRE ' + (penLibre() / 1073741824).toFixed(1) + ' GB');
}

// ── Del pen drive a la radio ── pasa de a tandas los temas de herramientas/lote.json a Cloudflare (servicio "musica") y los activa.
// El primer dato de cada tema es su archivo en Drive, o un link si viene de la biblioteca de antes.
// Corre solo cada hora porque Google limita cuánto se puede subir por día, y después revisa si hay temas o correcciones nuevas en la lista.
// Los temas de antes quedan con Activo = GUARDADO: para volver a pasarlos se cambia a SI.
const PEN_MUSICA = 'https://musica.elmanijerotango.workers.dev/';
function penCompletar() {
  const P = PropertiesService.getScriptProperties(), ini = Date.now(), H = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  const L = JSON.parse(UrlFetchApp.fetch('https://raw.githubusercontent.com/elmanijerotango/Radio/main/herramientas/lote.json').getContentText());
  let i = Number(P.getProperty('r2_i') || 0), nota = '';
  try {
    while (i < L.length && Date.now() - ini < 240000) {
      const g = L.slice(i, i + 8);
      const b = UrlFetchApp.fetchAll(g.map(x => x[0].indexOf('http') === 0 ? { url: x[0] } : { url: 'https://www.googleapis.com/drive/v3/files/' + x[0] + '?alt=media', headers: H })).map(r => r.getBlob());
      const s = UrlFetchApp.fetchAll(g.map((x, j) => ({ url: PEN_MUSICA + x[1] + '.mp3', method: 'post', contentType: 'audio/mpeg', headers: { 'x-clave': P.getProperty('r2_clave') }, payload: b[j] })));
      if (s.some(r => Number(r.getContentText()) < 200000)) throw new Error('incompleto');
      i += g.length; P.setProperty('r2_i', String(Math.min(i, L.length)));
    }
  } catch (e) { nota = String(e).slice(0, 90); }
  const n = penActivar(L, Math.min(i, L.length));
  Logger.log('PASADOS ' + Math.min(i, L.length) + ' de ' + L.length + ' · activados ahora ' + n + ' ' + nota);
}
function penActivar(L, hasta) {
  const h = getHoja(HOJAS.DESCARGAS), v = h.getDataRange().getValues(), k = v[0].map(x => String(x).trim()), estan = {};
  v.forEach(f => { estan[String(f[k.indexOf('ID')])] = 1; });
  const filas = L.slice(0, hasta).filter(x => !estan[x[1]]).map(x => { const d = { ID: x[1], Titulo: x[2], Orquesta: x[3], Genero: x[4], AudioURL: PEN_MUSICA + x[1] + '.mp3', Activo: 'SI', DuracionSeg: x[6] }; return k.map(c => c in d ? d[c] : ''); });
  // Las correcciones de nombre y de género hechas en lote.json (tango, vals, milonga, cortina) pasan solas a la planilla
  const gen = {}; L.forEach(x => { gen[x[1]] = x; });
  v.forEach((f, n) => { const x = gen[String(f[k.indexOf('ID')])]; if (!n || !x) return; [['Genero', 4], ['Titulo', 2]].forEach(c => { const q = k.indexOf(c[0]); if (String(f[q]) !== x[c[1]]) h.getRange(n + 1, q + 1).setValue(x[c[1]]); }); });
  if (filas.length) h.getRange(h.getLastRow() + 1, 1, filas.length, k.length).setValues(filas);
  CacheService.getScriptCache().remove('rv_cat');
  return filas.length;
}
// Una sola vez: guarda los tangos de antes (las cortinas siguen) y deja andando el pase de los que faltan
function penEstrenar() {
  const h = getHoja(HOJAS.DESCARGAS), v = h.getDataRange().getValues(), k = v[0].map(x => String(x).trim()), a = k.indexOf('Activo'), g = k.indexOf('Genero'), u = k.indexOf('AudioURL');
  h.copyTo(SpreadsheetApp.openById(SS_ID)).setName('DESCARGAS copia 31-12').hideSheet();
  penCompletar();
  const col = v.slice(1).map(f => [String(f[a]).trim().toUpperCase() === 'SI' && String(f[g]).trim().toLowerCase() !== 'cortina' && String(f[u]).indexOf(PEN_MUSICA) !== 0 ? 'GUARDADO' : f[a]]);
  h.getRange(2, a + 1, col.length, 1).setValues(col); SpreadsheetApp.flush();
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'penCompletar') && Number(PropertiesService.getScriptProperties().getProperty('r2_i')) < 672) ScriptApp.newTrigger('penCompletar').timeBased().everyHours(6).create();
  CacheService.getScriptCache().remove('rv_cat');
  const c = {}; rvCatalogo().forEach(t => { c[t.G] = (c[t.G] || 0) + 1; }); Logger.log('ACTIVOS ' + JSON.stringify(c)); Logger.log('FIN');
}
