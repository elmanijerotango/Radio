/* El Manijero · registro de cortes. Anota en el propio aparato qué pasó cada vez que la música se frenó, para poder arreglarlo.
   No se manda a ningún lado. Se ve dejando apretado el logo un segundo y medio, o entrando con ?registro */
(function () {
  const K = 'registro_cortes', V = 'registro_vivo', N = 80;
  const lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, pone = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const suena = () => typeof estadoPanel !== 'undefined' && estadoPanel === 'playing';
  function como() {
    const a = audioEl, q = tx && tx.sb ? Math.round(txFin(tx) - a.currentTime) : -1;
    return (document.hidden ? 'en otra app' : 'a la vista') + (a ? ' · ' + (a.paused ? 'frenada' : 'sonando') + ' · guardado ' + q + 's · listo ' + a.readyState : '')
      + ' · ' + (sourceNode ? 'con efectos (' + (audioCtx && audioCtx.state) + ')' : 'original') + ' · red ' + (navigator.onLine ? 'sí' : 'no') + ' · salón ' + (document.querySelector('.bg-overlay canvas') && document.querySelector('.bg-overlay canvas').width > 1 ? 'cargado' : 'suelto') + (performance.memory ? ' · memoria ' + Math.round(performance.memory.usedJSHeapSize / 1048576) : '') + (tx && tx.seg && esCortina(tx.seg.x) ? ' · cortina' : '');
  }
  function anotar(que, solo) { const l = lee(K) || []; l.push([Date.now(), que + (solo ? '' : ' | ' + como())]); pone(K, l.slice(-N)); }

  const antes = lee(V);
  if (antes && antes.s && Date.now() - antes.t < 6 * 36e5) anotar('SE CERRÓ LA PÁGINA mientras sonaba, última señal ' + new Date(antes.t).toLocaleTimeString('es-AR') + (antes.h ? ' (en otra app)' : ' (a la vista)'), true);
  anotar('Abre ' + (app ? 'la app' : 'en el navegador') + ' · ' + navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 110), true);

  // Si estaba sonando y la app se volvió a cargar (tocaron un link nuestro) o el teléfono la cerró, sigue sola
  if (app && antes && (antes.r ? Date.now() - antes.r < 20000 : antes.s && Date.now() - antes.t < 6e5)) {
    let veces = 0;
    const sigue = setInterval(function () {
      if (++veces > 40 || suena()) return clearInterval(sigue);
      if (indiceActual() < 0) return;
      clearInterval(sigue); anotar('Sigue sola', true); escuchar();
    }, 400);
  }

  let mirado = null, ult = Date.now(), pos = 0, quieta = 0, libre = false;
  setInterval(function () {
    const ya = Date.now();
    if (suena() && ya - ult > 25000) anotar('EL TELÉFONO LA DURMIÓ ' + Math.round((ya - ult) / 1000) + 's');
    ult = ya;
    pone(V, { t: ya, s: suena(), h: document.hidden });
    const lib = document.hidden && suena() && !(document.querySelector('.bg-overlay canvas') && document.querySelector('.bg-overlay canvas').width > 1); if (lib && !libre) anotar('Salón suelto, queda solo la música'); libre = lib;
    if (typeof audioEl === 'undefined' || !audioEl) return;
    if (suena() && audioEl.currentTime === pos) { if (++quieta === 3) anotar('QUIETA hace 9s'); } else { if (quieta >= 3) anotar('Volvió a sonar'); quieta = 0; }
    pos = audioEl.currentTime;
    if (audioEl === mirado) return;
    mirado = audioEl; const el = audioEl;
    ['pause', 'playing', 'waiting', 'stalled', 'error', 'ended'].forEach(t => el.addEventListener(t, function () {
      if (el === audioEl && (suena() || t === 'error')) anotar({ pause: 'FRENÓ', playing: 'Suena', waiting: 'ESPERA datos', stalled: 'Red trabada', error: 'ERROR ' + (el.error && el.error.code + ' ' + el.error.message), ended: 'TERMINÓ' }[t]);
    }));
  }, 3000);
  document.addEventListener('visibilitychange', function () { if (suena()) anotar(document.hidden ? 'Pasa a otra app o bloquea' : 'Vuelve'); });
  ['freeze', 'resume'].forEach(t => document.addEventListener(t, () => suena() && anotar(t === 'freeze' ? 'CONGELADA' : 'Descongelada')));
  window.addEventListener('pagehide', () => { suena() && anotar('Sale de la página'); pone(V, { t: Date.now(), s: false, r: suena() ? Date.now() : 0 }); });

  function ver() {
    const t = (lee(K) || []).map(([h, q]) => new Date(h).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' ' + q).reverse().join('\n');
    const c = document.createElement('div'); c.className = 'app-caja'; c.setAttribute('data-no', '');
    c.innerHTML = '<div><h2>Registro de cortes</h2><pre class="reg-t"></pre><button type="button" class="app-ok">Copiar</button><button type="button" class="app-ya">Cerrar</button></div>';
    c.querySelector('pre').textContent = t || 'Todavía no hay nada anotado.';
    c.querySelector('.app-ya').onclick = () => c.remove();
    c.querySelector('.app-ok').onclick = async function () { try { await navigator.clipboard.writeText(t); this.textContent = 'Copiado'; } catch (e) { const r = document.createRange(); r.selectNodeContents(c.querySelector('pre')); getSelection().removeAllRanges(); getSelection().addRange(r); } };
    document.body.appendChild(c);
  }
  const logo = document.querySelector('.marca'); let ap = null;
  if (logo) {
    logo.addEventListener('pointerdown', () => { ap = setTimeout(ver, 1500); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => logo.addEventListener(t, () => clearTimeout(ap)));
    logo.addEventListener('contextmenu', e => e.preventDefault());
  }
  if (/[?&]registro\b/.test(location.search)) ver();
})();
