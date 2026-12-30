/* ═══ El Manijero · Guia.gs · la guía milonguera ═══
   Sin claves: para publicar o entrar a lo suyo, cada uno recibe un código en el mail.
   Las publicaciones viven en la hoja GUIA y los flyers en una carpeta de Drive.
   Quién ve todo (el panel): el mail dueño de este proyecto, o los que figuren en la propiedad guia_admin separados por coma. */

const GU_HOJA = 'GUIA';
const GU_COLS = ['ID', 'Estado', 'Tipo', 'Nombre', 'Lugar', 'Ciudad', 'Pais', 'Lat', 'Lon', 'Datos', 'Foto', 'Mail', 'Publica', 'Llave', 'Alta', 'Cambio', 'NoHoy', 'Avisos', 'Confirmada']; // NoHoy: las fechas suspendidas, separadas por coma
const GU_WEB = 'https://estudiotango.com/';
const GU_TIPOS = { m: 'Milonga', p: 'Práctica', f: 'Festival o encuentro', s: 'Show', t: 'Teatro', c: 'Clase', r: 'Profesor', e: 'Escuela', z: 'Zapatos', i: 'Indumentaria', l: 'Libros', d: 'Sala de ensayo', v: 'Streaming', x: 'Otro', o: 'Orquesta' };
const GU_MOTIVOS = ['Ya no existe o cambió', 'Los datos están mal', 'Es publicidad o un engaño'];
const GU_POR_DIA = 12;        // publicaciones por mail y por día
const GU_CODIGO_SEG = 900;    // cuánto dura un código
const GU_SESION_SEG = 21600;  // cuánto dura "Mis publicaciones" abierta: mientras dura, publicar otra no gasta mails
const GU_MAILS_RESERVA = 6;   // los últimos mails del día quedan para entrar a "Mis publicaciones"
const GU_ESPERAS = 400;       // cuántas pueden quedar guardadas esperando mail

function guiaGet(p) {
  if (p.action === 'guia') return guPublico();
  if (p.action === 'gTemas') return oqPublico(p.o);
  return null;
}
function guiaPost(b) {
  switch (b.action) {
    case 'gCodigo': return guCodigo(b);
    case 'gPublicar': return guPublicar(b);
    case 'gEspera': return guEspera(b);
    case 'gConfirmar': return guConfirmar(b);
    case 'gEntrar': return guEntrar(b);
    case 'gCambiar': return guCambiar(b);
    case 'gAvisar': return guAvisar(b);
    case 'gVio': return guVio(b);
    case 'gMusica': return oqTemas(b);
    case 'gFirma': return oqFirma(b);
    case 'gTema': return oqGuardar(b);
    case 'gQuitarTema': return oqQuitar(b);
    case 'gSumar': return oqSumar(b);
    case 'gInstalo': return acInstalo(b);
    case 'gActividad': { const q = guQuien(b); return q && q.admin ? { ok: true, act: acPanel() } : { ok: false, vencio: true, msj: 'Pasó mucho tiempo. Pedí un código nuevo.' }; }
  }
  return null;
}

// ── Planilla ──
function guHoja() {
  const h = getHojaOCrear(GU_HOJA, GU_COLS);
  return h;
}
function guFilas() { return guLeer().filter(x => x.Estado === 'ACTIVA'); }
function guLeer() {
  const h = guHoja(), u = h.getLastRow();
  if (u < 2) return [];
  return h.getRange(2, 1, u - 1, GU_COLS.length).getDisplayValues().map((f, i) => {
    const x = { fila: i + 2 };
    GU_COLS.forEach((c, j) => { x[c] = f[j]; });
    return x;
  }).filter(x => x.ID);
}
function guEscribir(x) { // con el cerrojo puesto
  const h = guHoja(), fila = x.fila || h.getLastRow() + 1;
  if (h.getLastColumn() < GU_COLS.length) h.getRange(1, 1, 1, GU_COLS.length).setValues([GU_COLS]); // la hoja venía con menos columnas
  if (fila > h.getMaxRows()) h.insertRowsAfter(h.getMaxRows(), 200);
  h.getRange(fila, 1, 1, GU_COLS.length).setNumberFormat('@').setValues([GU_COLS.map(c => String(x[c] == null ? '' : x[c]))]);
  SpreadsheetApp.flush();
  guInvalidar();
}
function guConCerrojo(f) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, msj: 'Hay mucha gente a la vez. Probá de nuevo en unos segundos.' };
  try { return f(); } finally { lock.releaseLock(); }
}

// ── Lo que ve todo el mundo (nunca incluye mails ni llaves) ──
function guVer(x) {
  const d = guJson(x.Datos, {});
  const r = { id: x.ID, k: x.Tipo, n: x.Nombre, l: x.Lugar, c: x.Ciudad, p: x.Pais, y: Number(String(x.Lat).replace(',', '.')), x: Number(String(x.Lon).replace(',', '.')), de: x.Publica };
  if (x.Foto) r.f = x.Foto;
  const no = guNo(x); if (no.length) r.no = no;
  if ('mpc'.indexOf(x.Tipo) >= 0 && x.Confirmada === 'NO') r.sc = 1; // la cargamos nosotros y su organizador todavía no la confirmó
  else if ('mpc'.indexOf(x.Tipo) >= 0 && d.w) r.cf = x.Confirmada || x.Alta;
  if (!x.Mail) r.sm = 1; // sin mail: el organizador nos escribe para manejarla
  return Object.assign(d, r);
}
// Fechas en que no se hace. Las que ya pasaron no cuentan, y se van de la planilla en el próximo cambio.
// Se deja un día de margen porque hay publicaciones de todo el mundo
function guHoy(mas) { return Utilities.formatDate(new Date(Date.now() + (mas || 0) * 86400000), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd'); }
function guLimpiarNo(l) { const ayer = guHoy(-1); return l.map(String).filter((d, i, a) => /^20\d\d-[01]\d-[0-3]\d$/.test(d) && d >= ayer && a.indexOf(d) === i).sort().slice(0, 370); }
function guNo(x) { return guLimpiarNo(String(x.NoHoy || '').split(',').map(d => d.trim())); }
function guSeHace(x, dia) { // solo se suspende un día en que se hacía
  const d = guJson(x.Datos, {});
  return d.w ? d.w.indexOf(new Date(dia + 'T12:00:00Z').getUTCDay()) >= 0 : d.fs ? d.fs.some(f => f[0] === dia) : false;
}
function guJson(s, defecto) { try { return JSON.parse(s) || defecto; } catch (e) { return defecto; } }
function guInvalidar() { CacheService.getScriptCache().remove('gu_n'); }
function guPublico() {
  // Todos comparten la misma respuesta, comprimida y en partes porque cada casillero tiene un tope
  const cache = CacheService.getScriptCache(), n = Number(cache.get('gu_n') || 0);
  if (n) {
    const ks = []; for (let i = 0; i < n; i++) ks.push('gu_' + i);
    const v = cache.getAll(ks), t = ks.map(k => v[k] || '');
    if (t.every(String)) return Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(t.join('')), 'application/x-gzip')).getDataAsString();
  }
  guMandarEsperas();
  const ayer = Utilities.formatDate(new Date(Date.now() - 86400000), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
  const mu = {}; oqFilas().forEach(t => { mu[t.Ficha] = (mu[t.Ficha] || 0) + 1; }); // cuántos temas tiene cada orquesta
  const s = JSON.stringify({ ok: true, l: guFilas().map(guVer).map(x => { if (x.k === 'o' && mu[x.id]) x.mu = mu[x.id]; return x; }).filter(x => (x.hasta || (x.fs ? x.fs[x.fs.length - 1][0] : ayer)) >= ayer) });
  try {
    const g = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(s)).getBytes()), partes = {}; let i = 0;
    for (let j = 0; j < g.length; j += 90000) partes['gu_' + i++] = g.slice(j, j + 90000);
    cache.putAll(partes, 1800); cache.put('gu_n', String(i), 1700);
  } catch (e) { Logger.log(e); }
  return s;
}

// ── Códigos y sesiones ──
function guMail(s) { s = String(s || '').trim().toLowerCase(); return s.length <= 80 && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/.test(s) ? s : ''; }
function guHuella(s) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)).slice(0, 32); }
function guLlave() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40); }
function guAdmins() {
  const p = PropertiesService.getScriptProperties().getProperty('guia_admin');
  if (p) return p.split(',').map(guMail).filter(String);
  return [guMail(Session.getEffectiveUser().getEmail())].filter(String);
}

// Los mails salen en el idioma en que la persona usa la web
const GU_MAILS = {
  es: { a: ' es tu código de Estudio Tango', t: 'Tu código', c: 'Tu código es ', v: 'Vence en 15 minutos.', no: 'Si no lo pediste, no hagas nada.', mis: 'Ponelo en la web para entrar a tus publicaciones.', pub: 'Ponelo en la web para que salga tu publicación.',
    ca: 'Confirmá tu publicación: ', ct: 'Tu publicación está guardada', h: 'Hola, ', cb: 'Tocá el botón y sale en la guía.', b: 'Publicar', cn: 'Si no la cargaste vos, no hagas nada.' },
  en: { a: ' is your Estudio Tango code', t: 'Your code', c: 'Your code is ', v: 'It expires in 15 minutes.', no: "If you didn't ask for it, just ignore this email.", mis: 'Enter it on the site to open your listings.', pub: 'Enter it on the site to publish your listing.',
    ca: 'Confirm your listing: ', ct: 'Your listing is saved', h: 'Hello ', cb: 'Tap the button and it goes live in the guide.', b: 'Publish', cn: "If you didn't create it, just ignore this email." },
  fr: { a: ' est ton code Estudio Tango', t: 'Ton code', c: 'Ton code est ', v: 'Il expire dans 15 minutes.', no: "Si tu ne l'as pas demandé, ignore cet e-mail.", mis: 'Mets-le sur le site pour ouvrir tes annonces.', pub: 'Mets-le sur le site pour publier ton annonce.',
    ca: 'Confirme ton annonce : ', ct: 'Ton annonce est enregistrée', h: 'Bonjour ', cb: 'Touche le bouton et elle sera dans le guide.', b: 'Publier', cn: "Si ce n'est pas toi, ignore cet e-mail." },
  pt: { a: ' é o seu código do Estudio Tango', t: 'Seu código', c: 'Seu código é ', v: 'Vence em 15 minutos.', no: 'Se você não pediu, ignore este e-mail.', mis: 'Coloque no site para abrir seus anúncios.', pub: 'Coloque no site para publicar seu anúncio.',
    ca: 'Confirme seu anúncio: ', ct: 'Seu anúncio está salvo', h: 'Olá, ', cb: 'Toque no botão e ele sai no guia.', b: 'Publicar', cn: 'Se não foi você, ignore este e-mail.' },
  it: { a: ' è il tuo codice di Estudio Tango', t: 'Il tuo codice', c: 'Il tuo codice è ', v: 'Scade tra 15 minuti.', no: "Se non l'hai chiesto tu, ignora questa e-mail.", mis: 'Inseriscilo nel sito per aprire i tuoi annunci.', pub: 'Inseriscilo nel sito per pubblicare il tuo annuncio.',
    ca: 'Conferma il tuo annuncio: ', ct: 'Il tuo annuncio è salvato', h: 'Ciao ', cb: 'Tocca il pulsante e sarà nella guida.', b: 'Pubblica', cn: "Se non l'hai creato tu, ignora questa e-mail." }
};
function guIdi(i) { return GU_MAILS[['en', 'fr', 'pt', 'it'].indexOf(String(i)) >= 0 ? i : 'es']; }

function guCodigo(b) {
  const mail = guMail(b.mail), cache = CacheService.getScriptCache();
  if (!mail) return { ok: false, msj: 'Revisá el mail: parece que le falta algo.' };
  const k = 'gu_c' + guHuella(mail);
  if (cache.get(k + 'e')) return { ok: false, msj: 'Recién te mandamos uno. Esperá un minuto y pedí otro.' };
  if (!rvFreno('g', b.cid, 15, 20)) return { ok: false, msj: 'Esperá unos segundos y probá de nuevo.' };
  // Para entrar a lo suyo solo se manda si ese mail publicó algo; la respuesta es siempre la misma
  const entra = b.para === 'mis';
  if (entra && guAdmins().indexOf(mail) < 0 && !guFilas().some(x => x.Mail === mail)) { cache.put(k + 'e', '1', 60); return { ok: true }; }
  const quedan = MailApp.getRemainingDailyQuota();
  if (!entra && quedan < GU_MAILS_RESERVA) return { ok: false, lleno: true, msj: 'Por hoy se nos terminaron los envíos de mail. Cerrá la web, volvé a entrar y la guardamos.' };
  if (quedan < 1) return { ok: false, msj: 'Por hoy se nos terminaron los envíos de mail. Probá de nuevo mañana.' };
  const cod = String(parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 12), 16) % 1000000).padStart(6, '0');
  const T = guIdi(b.idi);
  MailApp.sendEmail({
    to: mail, name: 'Estudio Tango', subject: cod + T.a,
    body: T.c + cod + '\n\n' + T.v + ' ' + T.no,
    htmlBody: guCarta(T.t, '<p style="font-size:38px;font-weight:bold;letter-spacing:8px;margin:18px 0;color:#8b1a1a">' + cod + '</p><p>' + (entra ? T.mis : T.pub) + ' ' + T.v + '</p><p style="color:#6a574c;font-size:14px">' + T.no + '</p>')
  });
  cache.put(k, JSON.stringify({ h: guHuella(cod + mail), n: 0 }), GU_CODIGO_SEG);
  cache.put(k + 'e', '1', 60);
  return { ok: true };
}
function guCodigoBien(mail, cod, gastar) {
  const cache = CacheService.getScriptCache(), k = 'gu_c' + guHuella(mail), g = guJson(cache.get(k), null);
  if (!g) return 'Ese código ya venció. Pedí uno nuevo.';
  if (g.n >= 5) { cache.remove(k); return 'Demasiados intentos. Pedí un código nuevo.'; }
  if (g.h !== guHuella(String(cod || '').replace(/\D/g, '') + mail)) { g.n++; cache.put(k, JSON.stringify(g), GU_CODIGO_SEG); return 'Ese código no es. Fijate en el último mail que te llegó.'; }
  if (gastar) cache.remove(k);
  return '';
}
function guSesion(mail) { const s = guLlave(); CacheService.getScriptCache().put('gu_s' + s, mail, GU_SESION_SEG); return s; }
// Quién es: por la sesión que abrió con el código, o por la llave del botón del mail (sirve solo para esa publicación)
function guQuien(b) {
  if (b.ses) { const m = CacheService.getScriptCache().get('gu_s' + String(b.ses).slice(0, 60)); if (m) return { mail: m, admin: guAdmins().indexOf(m) >= 0 }; }
  if (b.id && b.llave) { const x = guFilas().filter(f => f.ID === String(b.id) && f.Llave && f.Llave === guHuella(b.llave))[0]; if (x) return { solo: x.ID, mail: x.Mail }; }
  return null;
}

// ── Publicar ──
function guTexto(s, n) { return rvLimpio(String(s == null ? '' : s).replace(/^[\s=+@\-]+/, ''), n); } // sin signos al principio, para que la planilla no lo tome como fórmula
function guDatos(d) {
  d = d || {};
  const k = String(d.k || ''), r = { Tipo: k, Nombre: guTexto(d.n, 60), Lugar: guTexto(d.l, 90), Ciudad: guTexto(d.c, 60), Pais: String(d.p || '').toUpperCase().slice(0, 2), Lat: Number(d.y), Lon: Number(d.x) }, o = {};
  if (!GU_TIPOS[k]) return { msj: 'Elegí qué querés publicar.' };
  if (r.Nombre.length < 2) return { msj: 'Falta el nombre.' };
  if (!r.Lugar && k !== 'o' && k !== 'v') return { msj: 'Falta el lugar.' };
  if (!r.Ciudad || !/^[A-Z]{2}$/.test(r.Pais) || !(Math.abs(r.Lat) <= 90) || !(Math.abs(r.Lon) <= 180)) return { msj: 'Elegí la ciudad de la lista.' };
  const hora = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : '', dia = s => /^20\d\d-[01]\d-[0-3]\d$/.test(s) ? s : '';
  if ('mpstc'.indexOf(k) >= 0) {
    if (Array.isArray(d.fs) && d.fs.length) { // fechas puntuales: [día, desde, hasta]
      const v = {};
      o.fs = d.fs.slice(0, 30).map(f => [dia(String(f[0])), hora(String(f[1])), hora(String(f[2] || ''))]).filter(f => f[0] && !v[f[0] + f[1]] && (v[f[0] + f[1]] = 1)).sort();
      if (!o.fs.length || o.fs.some(f => !f[1])) return { msj: 'Revisá las fechas: cada una lleva día y hora.' };
    } else {
    o.w = (Array.isArray(d.w) ? d.w : []).map(Number).filter((n, i, a) => n >= 0 && n <= 6 && n % 1 === 0 && a.indexOf(n) === i).sort();
    o.h1 = hora(d.h1); o.h2 = hora(d.h2);
    if (!o.w.length) return { msj: 'Elegí al menos un día.' };
    if (!o.h1) return { msj: 'Falta el horario.' };
    }
  }
  if (k === 'f') { o.desde = dia(d.desde); o.hasta = dia(d.hasta) || o.desde; if (!o.desde || o.hasta < o.desde) return { msj: 'Revisá las fechas de inicio y de fin.' }; o.h1 = hora(d.h1); o.h2 = hora(d.h2); if (!o.h1) return { msj: 'Falta la hora de comienzo.' }; }
  if (k === 'o') { // orquesta: formación, hasta dónde viaja y videos
    const f = rvLimpio(d.fo, 80); if (f) o.fo = f;
    o.vi = Math.max(0, Math.min(2, Math.floor(Number(d.vi) || 0)));
    o.vs = (Array.isArray(d.vs) ? d.vs : []).map(v => String(v || '').trim()).filter(v => /^https:\/\/[^\s<>"']{6,190}$/.test(v)).slice(0, 4);
    if (!o.vs.length) return { msj: 'Falta el link de un video tocando.' };
  }
  if (d.a) o.a = 1;
  if (d.env) o.env = 1;
  if (k === 's') o.cena = d.cena ? 1 : 0;
  [['j', 60], ['g', 40], ['niv', 20], ['at', 80], ['ig', k === 'v' ? 190 : 80]].forEach(c => { const v = rvLimpio(d[c[0]], c[1]); if (v) o[c[0]] = v; });
  if (k === 'v' && !o.ig) return { msj: 'Falta el link donde se ve la transmisión.' };
  o.wa = String(d.wa || '').trim().replace(/[^\d+() -]/g, '').slice(0, 24);
  if (!/^\+[1-9]/.test(o.wa) || o.wa.replace(/\D/g, '').length < 8) return { msj: 'El WhatsApp va con + y el código de tu país. En Argentina: +54 9 y el código de área.' };
  o.wa = o.wa.replace(/^\+54\s*(?!\s*9)/, '+54 9 '); // sin el 9, WhatsApp abre otro número
  const b = String(d.b || '').replace(/[<>\u0000-\u0009\u000b-\u001f]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 400);
  if (b) o.b = b;
  r.Datos = JSON.stringify(o);
  return { r: r };
}
// La ubicación exacta sale de la dirección. Si cae lejos de la ciudad elegida, queda la de la ciudad
function guUbicar(r) {
  if (!r.Lugar) return;
  try {
    const g = Maps.newGeocoder().setLanguage('es').setRegion(r.Pais.toLowerCase()).geocode(r.Lugar + ', ' + r.Ciudad + ', ' + r.Pais);
    const p = g && g.status === 'OK' && g.results[0] && g.results[0].geometry.location;
    if (p && Math.abs(p.lat - r.Lat) < 0.7 && Math.abs(p.lng - r.Lon) < 1) { r.Lat = p.lat.toFixed(5); r.Lon = p.lng.toFixed(5); }
  } catch (e) { Logger.log(e); }
}
function guFoto(s, id) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(s || ''));
  if (!m || m[1].length > 900000) return '';
  const by = Utilities.base64Decode(m[1]);
  if ((by[0] & 255) !== 255 || (by[1] & 255) !== 216) return '';
  const nom = 'El Manijero - flyers de la guía', it = DriveApp.getFoldersByName(nom), car = it.hasNext() ? it.next() : DriveApp.createFolder(nom);
  const a = car.createFile(Utilities.newBlob(by, 'image/jpeg', id + '.jpg'));
  a.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return a.getId();
}
function guBorrarFoto(id) { try { if (id) DriveApp.getFileById(id).setTrashed(true); } catch (e) { Logger.log(e); } }

function guPublicar(b) {
  // Si ya entró a "Mis publicaciones" con su código, no hace falta otro
  const q = b.ses ? guQuien({ ses: b.ses }) : null;
  if (b.ses && !q) return { ok: false, vencio: true, msj: 'Pasó mucho tiempo. Pedí un código nuevo.' };
  const mail = q ? q.mail : guMail(b.mail), de = guTexto(b.de, 40);
  if (!mail || !de) return { ok: false, msj: 'Faltan tu mail o tu nombre.' };
  const v = guDatos(b.datos); // primero los datos, para no gastar el código si falta algo
  if (!v.r) return { ok: false, msj: v.msj };
  const hoy = new Date().toISOString();
  if (guFilas().filter(x => x.Mail === mail && x.Alta.slice(0, 10) === hoy.slice(0, 10)).length >= GU_POR_DIA) return { ok: false, msj: 'Por hoy ya publicaste bastante. Mañana podés seguir.' };
  const mal = q ? { ok: true } : guConCerrojo(() => { const e = guCodigoBien(mail, b.cod, true); return { ok: !e, msj: e, cod: 1 }; });
  if (!mal.ok) return mal;
  const x = v.r;
  x.ID = Utilities.getUuid().slice(0, 8);
  guUbicar(x);
  let sinFoto = false;
  if (b.foto) { try { x.Foto = guFoto(b.foto, x.ID); } catch (e) { Logger.log(e); } sinFoto = !x.Foto; }
  else if (b.fotoDe) { // "Repetir": se copia el flyer de la otra, si es suya
    const o = guFilas().filter(z => z.ID === String(b.fotoDe) && z.Mail === mail && z.Foto)[0];
    if (o) { try { const a = DriveApp.getFileById(o.Foto).makeCopy(x.ID + '.jpg'); a.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); x.Foto = a.getId(); } catch (e) { Logger.log(e); } sinFoto = !x.Foto; }
  }
  Object.assign(x, { Estado: 'ACTIVA', Mail: mail, Publica: de, Llave: '', Alta: hoy, Cambio: hoy, Confirmada: hoy });
  const r = guConCerrojo(() => { guEscribir(x); return { ok: true }; });
  if (!r.ok) { guBorrarFoto(x.Foto); return r; }
  guNovedad('Publicaron', x);
  const s = { ok: true, x: guVer(x), sinFoto: sinFoto };
  if (!q) s.ses = guSesion(mail); // para publicar otra, corregir o subir música sin gastar otro código
  return s;
}

// ── Cuando se terminan los mails del día ── la publicación queda guardada, sin salir a la guía,
// y apenas vuelve a haber mails le llega un botón para confirmarla
function guEspera(b) {
  const mail = guMail(b.mail), de = guTexto(b.de, 40);
  if (!mail || !de) return { ok: false, msj: 'Faltan tu mail o tu nombre.' };
  if (MailApp.getRemainingDailyQuota() >= GU_MAILS_RESERVA) return { ok: false, msj: 'Ya volvió a haber mails. Tocá otra vez para recibir el código.' };
  if (!rvFreno('w', b.cid, 10, 20)) return { ok: false, msj: 'Esperá unos segundos y probá de nuevo.' };
  const v = guDatos(b.datos);
  if (!v.r) return { ok: false, msj: v.msj };
  const hay = guLeer().filter(x => x.Estado === 'ESPERA');
  if (hay.length >= GU_ESPERAS || hay.filter(x => x.Mail === mail).length >= 3) return { ok: false, msj: 'Por hoy no entra ninguna más. Probá mañana.' };
  const x = v.r, hoy = new Date().toISOString();
  x.ID = Utilities.getUuid().slice(0, 8);
  if (guIdi(b.idi) !== GU_MAILS.es) { const o = guJson(x.Datos, {}); o.i = String(b.idi); x.Datos = JSON.stringify(o); } // para mandarle el mail en su idioma
  guUbicar(x);
  if (b.foto) { try { x.Foto = guFoto(b.foto, x.ID); } catch (e) { Logger.log(e); } }
  Object.assign(x, { Estado: 'ESPERA', Mail: mail, Publica: de, Llave: '', Alta: hoy, Cambio: hoy });
  const r = guConCerrojo(() => { guEscribir(x); return { ok: true }; });
  if (!r.ok) guBorrarFoto(x.Foto);
  return r;
}
function guMandarEsperas() { // se llama sola cada tanto, cuando alguien mira la guía
  const cache = CacheService.getScriptCache();
  if (cache.get('gu_esp')) return;
  cache.put('gu_esp', '1', 600);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(500)) return;
  try {
    const l = guLeer().filter(x => x.Estado === 'ESPERA'); let q = l.length ? MailApp.getRemainingDailyQuota() - 30 : 0;
    l.slice(0, 8).forEach(x => {
      if (q-- <= 0) return;
      const llave = guLlave(), T = guIdi(guJson(x.Datos, {}).i), link = GU_WEB + '#confirmar=' + x.ID + '.' + llave;
      x.Estado = 'CONFIRMAR'; x.Llave = guHuella(llave); guEscribir(x);
      try {
        MailApp.sendEmail({
          to: x.Mail, name: 'Estudio Tango', subject: T.ca + x.Nombre,
          body: T.h + x.Publica + ':\n\n' + T.ct + ': ' + x.Nombre + '\n\n' + T.b + ': ' + link + '\n\n' + T.cn,
          htmlBody: guCarta(T.ct, '<p>' + T.h + guEsc(x.Publica) + ':</p><p style="font-size:24px;font-weight:bold;margin:14px 0 4px">' + guEsc(x.Nombre) + '</p><p>' + T.cb + '</p><p style="margin:22px 0"><a href="' + link + '" style="background:#a32020;color:#ffffff;text-decoration:none;padding:14px 26px;border-radius:10px;font-weight:bold;display:inline-block">' + T.b + '</a></p><p style="color:#6a574c;font-size:14px">' + T.cn + '</p>')
        });
      } catch (e) { Logger.log(e); x.Estado = 'ESPERA'; x.Llave = ''; guEscribir(x); }
    });
  } catch (e) { Logger.log(e); } finally { lock.releaseLock(); }
}
function guConfirmar(b) {
  let nueva = null;
  const r = guConCerrojo(() => {
    const x = guLeer().filter(f => f.ID === String(b.id) && f.Llave && f.Llave === guHuella(b.llave))[0];
    if (!x || (x.Estado !== 'CONFIRMAR' && x.Estado !== 'ACTIVA')) return { ok: false, msj: 'Ese botón ya no sirve: la publicación se borró.' };
    if (x.Estado === 'CONFIRMAR') { x.Estado = 'ACTIVA'; x.Alta = x.Cambio = x.Confirmada = new Date().toISOString(); guEscribir(x); nueva = x; }
    return { ok: true, x: guVer(x), mail: x.Mail };
  });
  if (nueva) guNovedad('Publicaron', nueva);
  if (r.ok) { r.ses = guSesion(r.mail); delete r.mail; }
  return r;
}
function guEsc(s) { return String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); }
function guCarta(titulo, cuerpo) {
  return '<div style="background:#f3e7d2;padding:24px 12px;font-family:Arial,sans-serif"><div style="max-width:480px;margin:auto;background:#ffffff;border-radius:14px;overflow:hidden;color:#241510;font-size:16px;line-height:1.5"><div style="background:#2a120b;color:#e8b870;padding:16px 22px;font-size:20px;font-weight:bold">Estudio Tango</div><div style="padding:22px"><p style="font-size:19px;font-weight:bold;margin:0 0 10px">' + titulo + '</p>' + cuerpo + '</div></div></div>';
}

// ── Mis publicaciones y el panel ──
function guMias(q) {
  const l = guFilas().filter(x => q.solo ? x.ID === q.solo : x.Mail === q.mail).map(guVer).reverse();
  const r = { ok: true, mail: q.mail, l: l };
  if (q.admin) {
    r.admin = true;
    r.temas = oqNuevos();
    try { r.act = acPanel(); } catch (e) { Logger.log(e); }
    const vis = guVistas();
    r.todo = guFilas().map(x => Object.assign(guVer(x), { mail: x.Mail, vis: vis[x.ID] || null, av: guJson(x.Avisos, []).map(a => a.m) })).reverse();
  }
  return r;
}
function guEntrar(b) {
  if (b.llave || b.ses) { const q = guQuien(b); return q ? guMias(q) : { ok: false, vencio: true, msj: b.llave ? 'Ese botón ya no sirve: la publicación se borró.' : 'Pasó mucho tiempo. Pedí un código nuevo.' }; }
  const mail = guMail(b.mail);
  const r = guConCerrojo(() => { const e = guCodigoBien(mail, b.cod, true); return { ok: !e, msj: e, cod: 1 }; });
  if (!r.ok) return r;
  const ses = guSesion(mail); guEntro(mail);
  return Object.assign(guMias({ mail: mail, admin: guAdmins().indexOf(mail) >= 0 }), { ses: ses });
}
function guCambiar(b) {
  const q = guQuien(b);
  if (!q) return { ok: false, vencio: true, msj: 'Pasó mucho tiempo. Pedí un código nuevo.' };
  const puede = x => x.ID === String(b.cual) && (q.admin || (q.solo ? x.ID === q.solo : x.Mail === q.mail));
  if (!guFilas().some(puede)) return { ok: false, msj: 'Esa publicación ya no está.' };
  let v = null, foto = '';
  if (b.que === 'editar') {
    v = guDatos(b.datos);
    if (!v.r) return { ok: false, msj: v.msj };
    guUbicar(v.r);
    if (b.foto) { try { foto = guFoto(b.foto, String(b.cual)); } catch (e) { Logger.log(e); } if (!foto) return { ok: false, msj: 'No pudimos guardar el flyer. Probá con otra foto.' }; }
  }
  const r = guConCerrojo(() => {
    const x = guFilas().filter(puede)[0]; // se vuelve a leer: pudo haber cambiado de fila
    if (!x) return { ok: false, msj: 'Esa publicación ya no está.' };
    let vieja = '';
    const ahora = new Date().toISOString(), suya = x.Mail === q.mail; // lo que toca el dueño del panel en lo ajeno no la confirma
    x.NoHoy = guNo(x).join(',');
    if (b.que === 'editar') { if (foto) { vieja = x.Foto; x.Foto = foto; } const era = guJson(x.Datos, {}), nd = guJson(v.r.Datos, {}); ['des', 'aud', 'org'].forEach(c => { if (era[c]) nd[c] = era[c]; }); v.r.Datos = JSON.stringify(nd); Object.assign(x, v.r); x.NoHoy = guNo(x).filter(d => guSeHace(x, d)).join(','); if (suya) x.Confirmada = ahora; }
    else if (b.que === 'borrar') { if (x.Tipo === 'o') oqBorrarFicha(x.ID); x.Estado = 'BORRADA'; x.Llave = ''; vieja = x.Foto; x.Foto = ''; }
    else if (b.que === 'fechas') x.NoHoy = guLimpiarNo(Array.isArray(b.dias) ? b.dias : []).filter(d => guSeHace(x, d)).join(',');
    else if (b.que === 'nohoy') x.NoHoy = (b.dia ? guLimpiarNo(guNo(x).concat(b.dia)) : guNo(x).filter(d => d > guHoy())).join(','); // páginas viejas que quedaron abiertas
    else if (b.que === 'sigue' && suya) x.Confirmada = ahora;
    else if (b.que === 'bien' && q.admin) x.Avisos = '';
    else return { ok: false, msj: 'No se pudo hacer.' };
    x.Cambio = ahora;
    guEscribir(x);
    return { ok: true, vieja: vieja, x: x };
  });
  if (!r.ok) { guBorrarFoto(foto); return r; }
  if (!q.admin) guNovedad({ editar: 'Editaron', borrar: 'Borraron', sigue: 'Confirmaron' }[b.que] || 'Cambiaron las fechas de', r.x);
  guBorrarFoto(r.vieja);
  return q.solo && b.que === 'borrar' ? { ok: true, mail: q.mail, l: [] } : guMias(q);
}

// ── Novedades para el dueño ── un mail en el momento y, en su panel, cuántas veces abrieron cada ficha. Nada de esto sale en la guía
const GU_VISTAS = ['ID', 'Veces', 'PorLink', 'Ultima', 'Entro'];
function guNovedad(que, x) {
  try {
    const c = CacheService.getScriptCache(), k = 'gu_no' + guHuella(que + x.ID).slice(0, 20);
    if (c.get(k) || guAdmins().indexOf(x.Mail) >= 0 || MailApp.getRemainingDailyQuota() <= 40) return; // los últimos mails del día son para los códigos
    c.put(k, '1', 900);
    MailApp.sendEmail({ to: guAdmins().join(','), name: 'Estudio Tango', subject: que + ' ' + x.Nombre, body: que + ' ' + x.Nombre + ' (' + x.Ciudad + ').\nLo hizo: ' + x.Mail + (que === 'Borraron' ? '' : '\n\nVerla: ' + GU_WEB + 'm/#' + x.ID) });
  } catch (e) { Logger.log(e); }
}
function guVistas() {
  const h = getHojaOCrear('GUIA_VISTAS', GU_VISTAS), u = h.getLastRow(), r = {};
  if (u > 1) h.getRange(2, 1, u - 1, 5).getDisplayValues().forEach((f, i) => { if (f[0]) r[f[0]] = { fila: i + 2, n: Number(f[1]) || 0, l: Number(f[2]) || 0, u: f[3], e: f[4] }; });
  return r;
}
function guAnotar(ids, como) { // con el cerrojo puesto
  const v = guVistas(), h = getHojaOCrear('GUIA_VISTAS', GU_VISTAS); let sig = h.getLastRow() + 1;
  ids.forEach(id => { const x = v[id] || { fila: sig++, n: 0, l: 0, u: '', e: '' }; como(x); h.getRange(x.fila, 1, 1, 5).setNumberFormat('@').setValues([[id, String(x.n), String(x.l), x.u, x.e]]); });
  SpreadsheetApp.flush();
}
function guVio(b) {
  const id = String(b.id || ''), cid = rvLimpio(b.cid, 40), c = CacheService.getScriptCache();
  if (!/^[\w-]{4,20}$/.test(id) || !cid) return { ok: true };
  const k = 'gu_vi' + guHuella(cid + id).slice(0, 24);
  if (c.get(k)) return { ok: true };
  c.put(k, '1', 1800); // la misma persona cuenta una vez cada media hora
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return { ok: true };
  try { if (guFilas().some(x => x.ID === id)) guAnotar([id], x => { x.n++; if (b.link) x.l++; x.u = new Date().toISOString(); }); } catch (e) { Logger.log(e); } finally { lock.releaseLock(); }
  return { ok: true };
}
function guEntro(mail) {
  try {
    if (guAdmins().indexOf(mail) >= 0) return;
    const l = guFilas().filter(x => x.Mail === mail); if (!l.length) return;
    guConCerrojo(() => { guAnotar(l.map(x => x.ID), x => { x.e = new Date().toISOString(); }); return { ok: true }; });
    if (l.some(x => x.Confirmada === 'NO')) guNovedad('Entró a ver lo suyo:', l[0]);
  } catch (e) { Logger.log(e); }
}

// ── "Avisar que algo está mal" ── al dueño le llega un mail por el primer aviso de cada publicación
function guAvisar(b) {
  const m = GU_MOTIVOS[Number(b.motivo)], cid = rvLimpio(b.cid, 40);
  if (!m || !cid) return { ok: false, msj: 'No se pudo enviar.' };
  if (!rvFreno('v', cid, 10, 20)) return { ok: false, msj: 'Esperá unos segundos y probá de nuevo.' };
  let nueva = null;
  const r = guConCerrojo(() => {
    const x = guFilas().filter(f => f.ID === String(b.id))[0];
    if (!x) return { ok: false, msj: 'Esa publicación ya no está.' };
    const a = guJson(x.Avisos, []), yo = guHuella(cid).slice(0, 8);
    if (a.some(z => z.c === yo) || a.length >= 40) return { ok: true };
    if (!a.length) nueva = x;
    a.push({ m: m, c: yo });
    x.Avisos = JSON.stringify(a);
    guEscribir(x);
    return { ok: true };
  });
  if (nueva && MailApp.getRemainingDailyQuota() > 25) {
    try { MailApp.sendEmail({ to: guAdmins().join(','), name: 'Estudio Tango', subject: 'Avisaron algo en la guía: ' + nueva.Nombre, body: nueva.Nombre + ' (' + nueva.Ciudad + ')\n' + m + '\n\nPara mirarlo, entrá a la guía, tocá "Mis publicaciones" y poné tu mail: ' + GU_WEB + '#guia' }); } catch (e) { Logger.log(e); }
  }
  return r;
}

// Se corre una sola vez a mano: Google pide los permisos de mail, Drive y mapas, y deja la hoja lista
function guiaPreparar() {
  guHoja(); getHojaOCrear(OQ_HOJA, OQ_COLS);
  const it = DriveApp.getFoldersByName('El Manijero - flyers de la guía');
  if (!it.hasNext()) DriveApp.createFolder('El Manijero - flyers de la guía');
  const g = Maps.newGeocoder().geocode('Obelisco, Buenos Aires');
  MailApp.sendEmail({ to: guAdmins().join(','), name: 'Estudio Tango', subject: 'La guía está lista', body: 'Los mails de la guía andan bien. Mapa: ' + g.status });
}

// Se corre a mano: pone en la radio los temas restaurados (restauracion/limpios.json: link viejo -> link limpio). Antes guarda una copia de la planilla
function ponerLimpios() {
  const mapa = JSON.parse(UrlFetchApp.fetch(GU_WEB + 'restauracion/limpios.json?x=' + Date.now()).getContentText());
  const h = getHoja(HOJAS.DESCARGAS), v = h.getDataRange().getValues(), c = v[0].map(x => String(x).trim()).indexOf('AudioURL');
  if (c < 0) throw new Error('No encuentro la columna AudioURL');
  const copia = 'DESCARGAS antes de limpios', ss = SpreadsheetApp.openById(SS_ID);
  if (!ss.getSheetByName(copia)) h.copyTo(ss).setName(copia).hideSheet();
  let n = 0;
  v.forEach((f, i) => { const u = mapa[String(f[c]).trim()]; if (i && u) { h.getRange(i + 1, c + 1).setValue(u); n++; } });
  SpreadsheetApp.flush();
  CacheService.getScriptCache().remove('rv_cat');
  Logger.log('Cambiados: ' + n + ' de ' + Object.keys(mapa).length);
}

// Se corre a mano: saca de la radio los temas que están cortados al final. No borra nada: para volver a ponerlos, SI en la columna Activo
function sacarCortados() {
  const ids = ['Juan_DArienzo_De_Puro_Curda', 'Juan_DArienzo_Garronero', 'Juan_DArienzo_Tango_8_30s', 'Donato_Racciatti_Murga_De_Pibes'];
  const h = getHoja(HOJAS.DESCARGAS), v = h.getDataRange().getValues(), k = v[0].map(x => String(x).trim()), a = k.indexOf('Activo'), d = k.indexOf('ID');
  if (a < 0 || d < 0) throw new Error('No encuentro las columnas');
  const copia = 'DESCARGAS antes de cortados', ss = SpreadsheetApp.openById(SS_ID);
  if (!ss.getSheetByName(copia)) h.copyTo(ss).setName(copia).hideSheet();
  let n = 0;
  v.forEach((f, i) => { if (i && ids.indexOf(String(f[d]).trim()) >= 0) { h.getRange(i + 1, a + 1).setValue('NO'); n++; } });
  SpreadsheetApp.flush();
  CacheService.getScriptCache().remove('rv_cat');
  Logger.log('Sacados: ' + n + '. Quedan: ' + rvCatalogo().length + '. En la programación de ahora: ' + rvLeer('rv_prog', []).filter(x => ids.indexOf(x.ID) >= 0 && x.ini > Date.now()).length);
}
