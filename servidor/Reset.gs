/* ═══ El Manijero · Reset.gs · limpieza diaria, sin cortar la música ═══ */

function instalarTriggerReset() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'resetDiario').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('resetDiario').timeBased().everyDays(1).atHour(RESET_HORA_BAS).inTimezone('America/Argentina/Buenos_Aires').create();
  SpreadsheetApp.getUi().alert('✅ Limpieza diaria a las ' + RESET_HORA_BAS + ':00 hs.');
}
function resetDiario() {
  limpiarHoja(HOJAS.CHAT_RADIO);
  const h = getHoja(HOJAS.HISTORIAL_RADIO);
  if (h && h.getLastRow() > 3000) h.deleteRows(2, h.getLastRow() - 2000);
  CacheService.getScriptCache().remove('rv_cat');
  rvInvalidar();
}
function resetTotal() {
  resetDiario();
  ['rv_prog', 'rv_pedidos', 'rv_dedic', 'rv_estado'].forEach(k => PropertiesService.getScriptProperties().deleteProperty(k));
  rvAsegurar(20000);
}
