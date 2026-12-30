/* El Manijero · descargar la app (la web instalada en el teléfono o la computadora; sin tiendas y siempre al día).
   El botón aparece solo si se puede instalar y todavía no está. En Android y la compu instala con un toque;
   en iPhone, Apple obliga a hacerlo a mano: se muestran los pasos. */
(function () {
  const btn = document.getElementById('btn-app'), ua = navigator.userAgent;
  if (!btn) return;
  const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, guardar = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} };
  const enApp = navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia('(display-mode: ' + m + ')').matches);
  if (enApp) { guardar('app_instalada', '1'); return; }
  const iphone = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
  const adentro = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly/i.test(ua); // navegador metido en otra aplicación: ahí no se puede
  // En teléfonos bajitos va adentro del cuadro de Sonido, al lado del idioma, para no tapar el chat
  const casa = btn.parentNode, bajito = matchMedia('(max-width: 768px) and (max-height: 680px)'), lugar = () => (bajito.matches ? document.querySelector('.card-audio .titulo-fila') : casa).appendChild(btn);
  lugar(); if (bajito.addEventListener) bajito.addEventListener('change', lugar);
  let oferta = null;
  const ver = si => { btn.hidden = !si || !!leer('app_ya'); };

  window.addEventListener('beforeinstallprompt', function (e) { // el navegador avisa que se puede y que no está instalada
    e.preventDefault(); oferta = e; guardar('app_instalada', ''); ver(true);
  });
  window.addEventListener('appinstalled', function () {
    oferta = null; guardar('app_instalada', '1'); ver(false); cerrar();
    mostrarToast(tr('Listo: El Manijero ya está en tu pantalla de inicio.'));
  });

  if (EN_CELU && !leer('app_instalada')) {
    const mirar = navigator.getInstalledRelatedApps ? navigator.getInstalledRelatedApps().catch(() => []) : Promise.resolve([]);
    mirar.then(l => { if (l.length && !oferta) guardar('app_instalada', '1'); else ver(true); });
  }

  btn.addEventListener('click', async function () {
    if (!oferta) return pasos();
    const o = oferta; oferta = null;
    try { o.prompt(); const r = await o.userChoice; if (r.outcome === 'accepted') ver(false); } catch (e) { pasos(); }
  });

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
