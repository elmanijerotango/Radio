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
