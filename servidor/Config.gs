/* ═══ El Manijero · Config.gs · nombres de hojas, ayudas y menú ═══ */

const SS_ID = SpreadsheetApp.getActiveSpreadsheet().getId();
const HOJAS = {
  DESCARGAS:       'DESCARGAS',        // catálogo de temas
  HISTORIAL_RADIO: 'HISTORIAL_RADIO',  // lo que fue sonando
  CHAT_RADIO:      'CHAT_RADIO',       // mensajes y pedidos del día (borrar una fila la saca del chat)
};
const RESET_HORA_BAS = 14;

function ok(datos) {
  return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(ContentService.MimeType.JSON);
}
function error400(msg) { return ok({ ok: false, error: msg }); }

function getHoja(nombre) { return SpreadsheetApp.openById(SS_ID).getSheetByName(nombre); }
function getHojaOCrear(nombre, cabecera) {
  let hoja = getHoja(nombre);
  if (!hoja) {
    hoja = SpreadsheetApp.openById(SS_ID).insertSheet(nombre);
    hoja.appendRow(cabecera);
    hoja.setFrozenRows(1);
  }
  return hoja;
}
function limpiarHoja(nombre) {
  const hoja = getHoja(nombre);
  if (hoja && hoja.getLastRow() > 1) hoja.deleteRows(2, hoja.getLastRow() - 1);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('🎵 El Manijero')
    .addItem('📊 Cómo está la radio', 'menuEstado')
    .addItem('▶ Armar programación de nuevo', 'arranqueInicial')
    .addSeparator()
    .addItem('⏰ Reinstalar el reloj', 'instalarTriggerReloj')
    .addItem('🧹 Reinstalar la limpieza diaria', 'instalarTriggerReset')
    .addToUi();
}
function menuEstado() {
  const cat = rvCatalogo(), prog = rvLeer('rv_prog', []), t = Date.now(), n = {};
  cat.forEach(x => { n[x.G] = (n[x.G] || 0) + 1; });
  const x = prog.filter(y => y.ini <= t).pop();
  SpreadsheetApp.getUi().alert('Suena: ' + (x ? x.T + ' · ' + x.O : 'nada') +
    '\nProgramado por delante: ' + Math.max(0, Math.round((rvFin(prog) - t) / 60000)) + ' min' +
    '\n\nEscuchando ahora: ' + rvOyentes() +
    '\nTocaron Escuchar: ' + rvEscuchas(24) + ' veces en 24 hs · ' + rvEscuchas(168) + ' en 7 días' +
    '\n\nPedidos en espera: ' + rvLeer('rv_pedidos', []).length +
    '\n\nTemas: ' + Object.keys(n).map(k => k + ' ' + n[k]).join(' · '));
}
