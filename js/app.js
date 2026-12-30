/* El Manijero · descargar la app (la web instalada en el teléfono o la computadora; sin tiendas y siempre al día).
   Android y compu: el botón aparece recién cuando el navegador ya deja instalar (Chrome pide un toque y unos 30 segundos
   en la página), así un toque descarga de verdad. Instalada, se va solo.
   iPhone: Apple no permite instalar con un botón; ahí se muestran los pasos.
   Dentro de Instagram y parecidos no se puede instalar: en Android el botón abre Chrome. */
(function () {
  const btn = document.getElementById('btn-app'), ua = navigator.userAgent;
  if (!btn) return;
  const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, guardar = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} };
  const enApp = navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia('(display-mode: ' + m + ')').matches);
  function contar() { // suma uno a las descargas, una sola vez por aparato
    if (leer('app_contada')) return; guardar('app_contada', '1');
    fetch(GAS_URL, { method: 'POST', body: JSON.stringify({ action: 'gInstalo', cid: miId, ip: /iPhone|iPad|iPod/.test(ua) ? 1 : 0 }) }).catch(function () { guardar('app_contada', ''); });
  }
  if (enApp) { guardar('app_instalada', '1'); contar(); return; }
  const iphone = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
  const adentro = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly/i.test(ua); // navegador metido en otra aplicación: ahí no se puede
  // En teléfonos bajitos va adentro del cuadro de Sonido, al lado del idioma, para no tapar el chat
  const casa = btn.parentNode, bajito = matchMedia('(max-width: 768px) and (max-height: 680px)'), lugar = () => (bajito.matches ? document.querySelector('.card-audio .titulo-fila') : casa).appendChild(btn);
  lugar(); if (bajito.addEventListener) bajito.addEventListener('change', lugar);
  const deUnToque = 'onbeforeinstallprompt' in window && !adentro, android = /Android/.test(ua), rotulo = btn.querySelector('span');
  if (deUnToque && navigator.serviceWorker) navigator.serviceWorker.register('/sw.js').catch(function () {});
  let oferta = null;
  const ver = si => { btn.hidden = !si || !!leer('app_ya'); };

  function listo(e) { oferta = e; guardar('app_instalada', ''); rotulo.textContent = 'Descargar la app'; btn.disabled = false; ver(true); setTimeout(ofrecer, 1500); }
  if (window.ofertaApp) listo(window.ofertaApp); // llegó antes que este archivo (ver el encabezado de index.html)
  window.addEventListener('beforeinstallprompt', function (e) { // el navegador avisa que se puede y que no está instalada
    e.preventDefault(); listo(e);
  });
  window.addEventListener('appinstalled', function () {
    oferta = null; guardar('app_instalada', '1'); contar(); ver(false); cerrar(); const pide = document.querySelector('.app-pide'); if (pide) pide.remove();
    mostrarToast(tr('Listo. Si no ves el ícono en la pantalla principal, está en tu lista de aplicaciones: mantenelo apretado y arrastralo.'));
  });

  if (deUnToque) {
    // Viene de Instagram a descargarla: que sepa que ya sale
    if (/[?&]bajar\b/.test(location.search) && !oferta && !leer('app_instalada')) {
      rotulo.textContent = 'Preparando la descarga…'; btn.disabled = true; ver(true);
      mostrarToast(tr('Tocá Escuchar: en unos segundos ya la podés descargar.'));
      setTimeout(function () { if (!oferta) { btn.disabled = false; ver(false); } }, 90000);
    }
  } else if (EN_CELU && !leer('app_instalada')) ver(true);

  btn.addEventListener('click', async function () {
    if (!oferta && adentro && android) { location.href = 'intent://estudiotango.com/?bajar#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Festudiotango.com%2F;end'; return; }
    if (!oferta) return pasos();
    const o = oferta; oferta = null;
    try { o.prompt(); const r = await o.userChoice; ver(false); } catch (e) { pasos(); }
  });

  // Lo ofrece una vez, cuando ya se puede: si dice que no, recién vuelve a preguntar a los 7 días
  function ofrecer() {
    if (!oferta || caja || document.querySelector('.app-pide') || leer('app_ya') || Date.now() - Number(leer('app_luego') || 0) < 6048e5) return;
    if (document.hidden || document.querySelector('[aria-modal="true"]')) return void setTimeout(ofrecer, 20000);
    const c = document.createElement('div'); c.className = 'app-pide'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', tr('Descargar la app'));
    c.innerHTML = '<img src="img/app-192.png" alt="" width="52" height="52"><p>¿Querés tener a El Manijero en tu pantalla principal?</p><div><button type="button" class="app-ok">Sí, agregar</button><button type="button" class="app-no">Ahora no</button></div>';
    c.querySelector('.app-ok').onclick = function () { c.remove(); btn.click(); };
    c.querySelector('.app-no').onclick = function () { guardar('app_luego', String(Date.now())); c.remove(); };
    document.body.appendChild(c);
  }

  let caja = null;
  function cerrar() { if (caja) { caja.remove(); caja = null; btn.focus(); } }
  function pasos() {
    const l = adentro ? ['Tocá los tres puntitos de arriba.', 'Elegí “Abrir en el navegador”.', 'Ahí volvé a tocar “Descargar la app”.']
      : iphone ? ['Tocá Compartir: el cuadradito con la flecha para arriba. Si no lo ves, está en los tres puntitos.', 'Bajá y elegí “Agregar a inicio”.', 'Tocá “Agregar”. Listo, queda con tus aplicaciones.']
      : ['Tocá el menú del navegador: los tres puntitos.', 'Elegí “Instalar aplicación” o “Agregar a la pantalla principal”.', 'Confirmá. Listo, queda con tus aplicaciones.'];
    cerrar(); caja = document.createElement('div'); caja.className = 'app-caja';
    caja.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="app-t"><img src="img/app-192.png" alt="" width="64" height="64"><h2 id="app-t">El Manijero en tu teléfono</h2><ol>'
      + l.map(p => '<li>' + p + '</li>').join('') + '</ol><button type="button" class="app-ok">Entendido</button><button type="button" class="app-ya">Ya la tengo, no mostrar más</button></div>';
    caja.addEventListener('click', function (e) {
      if (e.target.closest('.app-ya')) { guardar('app_ya', '1'); cerrar(); ver(false); }
      else if (e.target === caja || e.target.closest('.app-ok')) cerrar();
    });
    caja.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
    document.body.appendChild(caja); caja.querySelector('.app-ok').focus();
  }
})();
