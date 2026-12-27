/* El Manijero · lo que se ve: tema actual, cola, recién sonaron */

// Números reales. Cada uno aparece recién cuando pasa su mínimo;
// agregando ?numeros=1 a la dirección se ven siempre.
const MINIMOS = { ahora: 5, dia: 20, semana: 50 };
const verNumeros = /[?&]numeros=1/.test(location.search);
function pintarOyentes() {
  const n = v => v.toLocaleString('es-AR'), va = (v, min) => verNumeros || v >= min;
  setEl('oyentes-txt', va(oyentes, MINIMOS.ahora)
    ? n(oyentes) + (oyentes === 1 ? ' persona' : ' personas') + ' escuchando ahora' : 'En vivo para oyentes de todo el mundo');
  const l = [];
  if (va(escuchas.dia, MINIMOS.dia)) l.push(n(escuchas.dia) + ' en 24 hs');
  if (va(escuchas.semana, MINIMOS.semana)) l.push(n(escuchas.semana) + ' en 7 días');
  const el = document.getElementById('escuchas-txt');
  el.style.display = l.length ? 'block' : 'none';
  el.textContent = 'Veces que la pusieron: ' + l.join(' · ');
}

// Quién lo pidió y para quién
function pintarPedido(x) {
  setEl('now-year', x.por ? 'Pedido por ' + x.por : '');
  const ds = dedicatoriasDe(x), el = document.getElementById('now-dedic');
  el.style.display = ds.length ? 'block' : 'none';
  el.textContent = ds.length ? DEDIC + ' ' + ds.map(textoDedicatoria).join(' · ') : '';
  el.classList.toggle('para-mi', ds.some(esParaMi));
}

function renderTemaActual(x, i) {
  setEl('now-name', esCortina(x) ? 'Cortina' : x.T);
  setEl('now-orq',  esCortina(x) ? 'Enseguida volvemos con otra tanda' : x.O);
  pintarPedido(x);
  setEl('time-total', fmt(x.D));
  setEl('meta-lufs', '—');
  const chips = document.getElementById('now-chips');
  chips.innerHTML = '<span class="chip ch-' + x.G.toLowerCase() + '">' + escapeHtml(x.G) + '</span>' +
    (x.por ? '<span class="chip ch-gold">Pedido</span>' : '');

  // Lugar dentro de la tanda
  let a = i, b = i;
  while (a > 0 && !esCortina(prog[a - 1])) a--;
  while (b < prog.length - 1 && !esCortina(prog[b])) b++;
  const total = (esCortina(prog[b]) ? b : b + 1) - a;
  setEl('m-tanda', esCortina(x) ? 'Cortina' : (i - a + 1) + ' / ' + total);
  setEl('m-tanda-sub', esCortina(x) ? '' : x.G + (prog.slice(a, a + total).every(y => y.O === x.O) ? ' · ' + x.O : ''));
  const sig = prog[i + 1];
  setEl('rec-proxima', !sig ? 'Preparando la próxima tanda…' : esCortina(sig) ? 'Cortina y cambio de tanda' : sig.T + ' · ' + sig.O);
}

function renderCola(temas) {
  document.getElementById('queue-list').innerHTML = temas.map(function (x, k) {
    return '<div class="q-item ' + (k ? '' : 'q-next') + '">' +
      (k ? '<span class="q-num">' + hora(x.ini) + '</span>' : '<svg class="ti q-arrow" aria-hidden="true"><use href="#i-arrow-right"></use></svg>') +
      '<div class="q-info"><div class="q-track">' + escapeHtml(esCortina(x) ? 'Cortina' : x.T) + '</div>' +
      '<div class="q-orq">' + escapeHtml(esCortina(x) ? 'pausa entre tandas' : x.O + (x.por ? ' · pedido por ' + x.por : '')) + '</div>' +
      dedicatoriasDe(x).map(d => '<div class="q-dedic">' + DEDIC + ' ' + escapeHtml(textoDedicatoria(d)) + '</div>').join('') + '</div>' +
      '<span class="chip ch-' + x.G.toLowerCase() + '">' + escapeHtml(x.G) + '</span></div>';
  }).join('') || '<div class="q-item"><div class="q-info"><div class="q-track">Preparando la próxima tanda…</div></div></div>';
}

function renderHistorial(i) {
  const l = prog.slice(0, i).filter(x => !esCortina(x)).reverse();
  document.getElementById('historial-lista').innerHTML = l.map(x =>
    '<div class="historial-item"><span class="historial-ts">' + hora(x.ini) + '</span>' +
    '<div class="historial-info"><div class="historial-titulo">' + escapeHtml(x.T) + '</div>' +
    '<div class="historial-orq">' + escapeHtml(x.O) + '</div></div></div>').join('') ||
    '<div class="historial-item"><span class="historial-ts">—</span><div class="historial-info"><div class="historial-titulo" style="color:var(--crema3);">Recién arrancamos</div></div></div>';
}

function actualizarBotones() {
  const b = document.getElementById('btn-escuchar');
  if (!b) return;
  const sonando = estadoPanel === 'playing';
  b.disabled = !prog.length;
  b.classList.toggle('sonando', sonando);
  b.innerHTML = '<svg class="ti" aria-hidden="true"><use href="#i-player-' + (sonando ? 'stop' : 'play') + '"></use></svg> <span>' +
    (sonando ? 'Dejar de escuchar' : 'Escuchar') + '</span>';
}

function actualizarLiveBadge() {
  const b = document.getElementById('live-badge-inline');
  if (!b) return;
  if (estadoPanel === 'playing') {
    b.innerHTML = '<div class="live-dot"></div><span>EN VIVO</span>';
  } else if (prog.length) {
    b.innerHTML = '<div class="live-dot" style="background:#c9a84c;animation:none;box-shadow:none"></div><span>Listo</span>';
  } else {
    b.innerHTML = '<div class="live-dot" style="background:#555;animation:none"></div><span>Conectando…</span>';
  }
}
