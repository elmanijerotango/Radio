/* El Manijero · utilidades: textos, horas, avisos */

/* Discos que en la planilla figuran como si fueran la orquesta, y con el género mal cargado */
const DISCOS_FIERRO = /^(2001 - Envasado en origen|2003 - Destruccion Masiva|2004 - Vivo en Europa|2006 - Mucha Mierda)$/;
function corregirTema(orq, titulo, genero) {
  if (!DISCOS_FIERRO.test(orq)) return [orq, genero];
  return ['Orquesta Típica Fernández Fierro', /^taquito militar/i.test(titulo) ? 'Milonga' : 'Tango'];
}

function esCortina(t) { return String(t.G || '').trim().toLowerCase() === 'cortina'; }
function fmt(seg) { const s = Math.max(0, Math.floor(seg)); return Math.floor(s / 60) + ':' + (s % 60).toString().padStart(2, '0'); }
function setEl(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
function activarRing(on) { const r = document.querySelector('.album-spinning-ring'); if (r) r.classList[on ? 'add' : 'remove']('active'); }

function resetProgressUI() {
  const pf = document.getElementById('progress-fill');
  if (pf) pf.style.width = '0%';
  setEl('time-current', '0:00');
}

function mostrarEstadoCarga(msg) {
  const el = document.getElementById('carga-estado');
  if (!el) return;
  el.textContent   = msg || '';
  el.style.display = msg ? 'block' : 'none';
}

function mostrarToast(msg) {
  let t = document.getElementById('manijero-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'manijero-toast';
    t.style.cssText =
      'position:fixed;top:16px;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);pointer-events:none;text-align:center;background:#1A1008;color:#C9924A;' +
      'border:1px solid rgba(201,146,74,0.4);border-radius:6px;padding:10px 18px;' +
      'font-size:15px;z-index:9999;opacity:0;transition:opacity .3s;' +
      'font-family:Inter,sans-serif';
    document.body.appendChild(t);
  }
  t.textContent   = msg;
  t.style.opacity = '1';
  clearTimeout(t._irse);
  t._irse = setTimeout(function () { t.style.opacity = '0'; }, 5000);
}

function updateClock() {
  const now   = new Date();
  const dias  = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  const meses = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  setEl('evento-hora',  now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0'));
  if (IDI !== 'es') { const f = o => now.toLocaleDateString(LOC, o).replace(/\./g, ''), d = f({ weekday: 'short' }); setEl('evento-fecha', d[0].toUpperCase() + d.slice(1) + ' ' + now.getDate() + ' ' + f({ month: 'short' })); return; }
  setEl('evento-fecha', dias[now.getDay()] + ' ' + now.getDate() + ' ' + meses[now.getMonth()]);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
