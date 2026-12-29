/* El Manijero · perillas que siguen el dedo (reutilizable) */

// ── Knobs ──────────────────────────────────────────────────────────────────
let knobValue    = 72;
let bassValue    = 50;
let trebleValue  = 50;
let knobDragging = null;

function drawKnobGeneric(canvasId, value, dbMin, dbMax, dbOutId, fmtDb, color) { // color: [arranque, final, punto, centro, fondo del aro]
  color = color || ['#e08a2e', '#ffd994', '#fff3d6', '#f3d9a4', 'rgba(0,0,0,.38)'];
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  if (!canvas.dataset.lado) { const l = canvas.width, n = Math.max(1, Math.min(3, window.devicePixelRatio || 1)); canvas.dataset.lado = l; canvas.style.width = canvas.style.height = l + 'px'; canvas.width = canvas.height = Math.round(l * n); }   // nítida en cualquier pantalla
  const W = canvas.width, H = canvas.height;
  const ctx = canvas.getContext('2d');
  const cx = W / 2, cy = H / 2;
  const r = W * 0.38, lw = W * 0.075;
  ctx.clearRect(0, 0, W, H);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0.75 * Math.PI, 2.25 * Math.PI);
  ctx.strokeStyle = color[4];
  ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
  const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  grad.addColorStop(0, color[0]); grad.addColorStop(1, color[1]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0.75 * Math.PI, (0.75 + (value / 100) * 1.5) * Math.PI);
  ctx.strokeStyle = grad; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
  const angle = (0.75 + (value / 100) * 1.5) * Math.PI;
  ctx.beginPath();
  ctx.arc(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, lw * 0.7, 0, Math.PI * 2);
  ctx.fillStyle = color[2]; ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = color[3]; ctx.fill();
  ctx.strokeStyle = color[4]; ctx.lineWidth = W / 74; ctx.stroke();
  const db = dbMin + (value / 100) * (dbMax - dbMin);
  if (dbOutId) setEl(dbOutId, fmtDb(db));
}

function drawKnobVol(value)    { drawKnobGeneric('knob-canvas',        value, -40, 12, 'knob-db',   v => (v > 0 ? '+' : '') + v.toFixed(1) + ' dB'); }
function drawKnobBass(value)   { drawKnobGeneric('knob-bass-canvas',   value, -10, 10, 'bass-db',   v => (v > 0 ? '+' : '') + v.toFixed(1) + ' dB'); }
function drawKnobTreble(value) { drawKnobGeneric('knob-treble-canvas', value, -10, 10, 'treble-db', v => (v > 0 ? '+' : '') + v.toFixed(1) + ' dB'); }

function aplicarKnob(tipo, value) {
  if (tipo.startsWith('pra-')) return Practica.perilla(tipo.slice(4), value); // las de clases y prácticas van aparte
  if (tipo === 'vol') {
    knobValue = value; drawKnobVol(value);
    if (gainNode) gainNode.gain.value = value / 100; else volumenDirecto();
    if (SIN_VOLUMEN && !gainNode) avisarUna('vol', 'En el iPhone, el volumen se maneja con los botones del teléfono.');
  } else if (tipo === 'bass') {
    if (EN_CELU && Math.abs(value - 50) < 3) value = 50;
    bassValue = value; drawKnobBass(value);
    if (bassFilter) { bassFilter.gain.value = ((value - 50) / 50) * 10; lugarPerillas(); }
  } else if (tipo === 'treble') {
    if (EN_CELU && Math.abs(value - 50) < 3) value = 50;
    trebleValue = value; drawKnobTreble(value);
    if (trebleFilter) { trebleFilter.gain.value = ((value - 50) / 50) * 10; lugarPerillas(); }
  }
}

// La perilla sigue al dedo alrededor del círculo.
function bindKnob(canvasId, tipo, getValue) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  function poner(v) {
    v = Math.max(0, Math.min(100, v));
    aplicarKnob(tipo, v);
    canvas.setAttribute('aria-valuenow', Math.round(v));
  }
  function valorEn(e) {
    const r = canvas.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < 6) return null; // justo en el centro no hay dirección
    // 0° = arranque del arco (abajo a la izquierda), 270° = final (abajo a la derecha)
    const g = (Math.atan2(dy, dx) * 180 / Math.PI - 135 + 720) % 360;
    if (g > 270) return g > 315 ? 0 : 100; // hueco de abajo: se queda en la punta más cercana
    return g / 2.7;
  }
  // Con el dedo: pasar rápido baja la página; apoyar un instante, o arrancar de costado, agarra la perilla
  let espera = null, ult = null;
  function agarrar() { clearTimeout(espera); espera = null; knobDragging = tipo; canvas.classList.add('agarrada'); const v = valorEn(ult); if (v !== null) poner(v); }
  canvas.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') { ult = { clientX: e.clientX, clientY: e.clientY, x0: e.clientX, y0: e.clientY }; espera = setTimeout(() => { agarrar(); if (navigator.vibrate) navigator.vibrate(8); }, 130); return; }
    knobDragging = tipo;
    canvas.setPointerCapture(e.pointerId);
    const v = valorEn(e);
    if (v !== null) poner(v);
    e.preventDefault();
    canvas.focus({ preventScroll: true });
  });
  canvas.addEventListener('pointermove', function (e) {
    if (espera) { ult.clientX = e.clientX; ult.clientY = e.clientY; const dx = Math.abs(e.clientX - ult.x0); if (dx > 5 && dx > Math.abs(e.clientY - ult.y0)) agarrar(); }
    if (knobDragging !== tipo) return;
    const v = valorEn(e);
    // Sin saltos de mínimo a máximo al cruzar por abajo
    if (v === null || Math.abs(v - getValue()) > 50) return;
    poner(v);
  });
  canvas.addEventListener('touchmove', e => { if (knobDragging === tipo && e.cancelable) e.preventDefault(); }, { passive: false });
  function soltar() { clearTimeout(espera); espera = null; canvas.classList.remove('agarrada'); if (knobDragging === tipo) { knobDragging = null; if (tipo === 'bass' || tipo === 'treble') revisarMotor(); if (tipo.startsWith('pra-')) Practica.soltar(); } }
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);
  canvas.addEventListener('keydown', function (e) {
    const paso = { ArrowUp: 4, ArrowRight: 4, ArrowDown: -4, ArrowLeft: -4 }[e.key];
    if (!paso) return;
    poner(getValue() + paso);
    e.preventDefault();
  });
  canvas.setAttribute('aria-valuenow', Math.round(getValue()));
}

function initKnobs() {
  drawKnobVol(knobValue); drawKnobBass(bassValue); drawKnobTreble(trebleValue);
  bindKnob('knob-canvas',        'vol',    () => knobValue);
  bindKnob('knob-bass-canvas',   'bass',   () => bassValue);
  bindKnob('knob-treble-canvas', 'treble', () => trebleValue);
}
