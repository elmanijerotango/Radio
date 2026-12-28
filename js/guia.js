/* El Manijero · la guía milonguera
   Se abre encima del salón y la música sigue. Lista, mapa, publicar, "Mis publicaciones" y el panel.
   Sin claves: siempre un código al mail. El servidor está en servidor/Guia.gs
   ABIERTA: mientras sea false, en la web se ve "Muy pronto" y solo entra quien ponga ?guia=1 */
const Guia = (function () {
  const ABIERTA = false || /[?&]guia=1/.test(location.search) || /^#editar=/.test(location.hash);
  const V = '?v=1';
  const GRUPOS = {
    Salir: { m: 'Milongas', p: 'Prácticas', f: 'Festivales y encuentros', s: 'Shows', t: 'Teatros' },
    Aprender: { c: 'Clases', r: 'Profesores', e: 'Escuelas' },
    Comprar: { z: 'Zapatos', i: 'Indumentaria', l: 'Libros' },
    'Más': { d: 'Salas de ensayo', v: 'Streaming', x: 'Otros' }
  };
  const TITULO = { Salir: 'Para salir', Aprender: 'Para aprender', Comprar: 'Para comprar', 'Más': 'Más tango' };
  const UNO = { m: 'Milonga', p: 'Práctica', f: 'Festival', s: 'Show', t: 'Teatro', c: 'Clase', r: 'Profesor', e: 'Escuela', z: 'Zapatos', i: 'Indumentaria', l: 'Libros', d: 'Sala de ensayo', v: 'Streaming', x: 'Otro' };
  const COLOR = { m: '#8b1a1a', p: '#6b3a14', f: '#a3541c', s: '#4a1230', t: '#33204f', c: '#1f4a4a', r: '#2b3f5c', e: '#27503a', z: '#7a1f45', i: '#5a1d5a', l: '#5b4420', d: '#3c3c2a', v: '#1f3a5a', x: '#444' };
  const MOTIVOS = ['Ya no existe o cambió', 'Los datos están mal', 'Es publicidad o un engaño'];
  // Qué campos se piden según lo que se publica
  const CAMPOS = { agenda: 'mpstc', festival: 'f', milonga: 'mp', show: 's', clase: 'c', local: 'ezildv', tienda: 'zil', precio: 'mpfstcred' };
  const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

  let raiz = null, datos = [], ciudades = null, encuadre = () => {}, marcas = () => {}, dentro = false;
  let quien = {}, editando = null, listo = null, destino = '', fotoNueva = '', cuantos = {};
  const F = { grupo: 'Salir', tipo: '', dia: 0, km: 'pais' };
  let yo = guardado('gu_yo') || { n: 'Buenos Aires', p: 'AR', y: -34.613, x: -58.377 };

  // ── Ayudas ──
  function guardado(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  const $ = s => raiz.querySelector(s), $$ = s => [...raiz.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const sin = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const nombres = new Intl.DisplayNames(['es'], { type: 'region' });
  const pais = p => { try { return nombres.of(p); } catch (e) { return p; } };
  const hoy = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const mas = n => { const d = hoy(); d.setDate(d.getDate() + n); return d; };
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const fecha = s => new Date(s + 'T00:00').toLocaleDateString('es', { day: 'numeric', month: 'long' });
  const km = (a, b) => { const r = Math.PI / 180, h = Math.sin((b.y - a.y) * r / 2) ** 2 + Math.cos(a.y * r) * Math.cos(b.y * r) * Math.sin((b.x - a.x) * r / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(h))); };
  const tiene = (campo, k) => CAMPOS[campo].includes(k);
  const horario = x => x.h1 ? x.h1 + (x.h2 ? ' a ' + x.h2 : '') : '';
  const cuando = x => x.w ? horario(x) : x.desde ? (x.hasta !== x.desde ? 'Del ' + fecha(x.desde) + ' al ' + fecha(x.hasta) : 'El ' + fecha(x.desde)) : x.at || '';
  const donde = x => { const k = km(yo, x); return x.c + (k < 5 ? '' : ', a ' + k.toLocaleString('es') + ' km'); };
  const foto = (f, w) => 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(f) + '=w' + w;
  const chapas = x => [x.a && 'Con clase antes', x.j, x.k === 's' && (x.cena ? 'Con cena' : 'Sin cena'), x.niv, x.env && 'Hace envíos', x.g].filter(Boolean);
  const flyer = (x, w) => x.f ? '<img src="' + foto(x.f, w) + '" alt="' + (w > 400 ? 'Flyer de ' + esc(x.n) : '') + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML=\'<div class=af style=background:' + COLOR[x.k] + '>' + UNO[x.k] + '</div>\'">' : '<div class="af" style="background:' + COLOR[x.k] + '">' + UNO[x.k] + '</div>';

  async function pedir(d) {
    try {
      const r = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ cid: miId }, d)) });
      const j = await r.json();
      return j.ok ? j : { ok: false, msj: j.msj || 'No se pudo hacer. Probá de nuevo en un rato.', vencio: j.vencio };
    } catch (e) { return { ok: false, msj: 'No hay conexión. Probá de nuevo.' }; }
  }
  // Mientras espera, el botón lo dice y no se puede tocar dos veces
  async function esperando(b, texto, f) { const t = b.textContent; b.disabled = true; b.textContent = texto; try { return await f(); } finally { b.disabled = false; b.textContent = t; } }

  // ── La página de la guía ──
  function armar() {
    const op = Object.entries(GRUPOS).map(([g, t]) => '<optgroup label="' + g + '">' + Object.keys(t).map(k => '<option value="' + k + '">' + UNO[k] + '</option>').join('') + '</optgroup>').join('');
    raiz = document.createElement('section');
    raiz.id = 'guia'; raiz.className = 'gu'; raiz.hidden = true; raiz.setAttribute('aria-label', 'Guía milonguera');
    raiz.innerHTML = `<div class="an">
<div class="gu-cab"><h2 tabindex="-1" id="gu-tit">Guía milonguera</h2><button class="bt dos" data-h="cerrar">Volver</button></div><p>Dónde bailar, aprender y vestirse de tango, cerca tuyo o donde viajes.</p>
<div class="donde"><label>Buscar<input id="gu-q" type="search" placeholder="Milonga, salón, profe, barrio" autocomplete="off"></label>
<div class="lb elige"><label for="gu-ciu">Estoy en</label><input id="gu-ciu" autocomplete="off"><div class="ops" hidden></div></div>
<label>Hasta<select id="gu-km"><option value="30">30 km</option><option value="100">100 km</option><option value="300">300 km</option><option value="pais">Todo el país</option><option value="mundo">Todo el mundo</option></select></label></div>
<div class="bs"><button class="bt oro" data-h="ubicar">Usar mi ubicación</button><button class="bt dos" data-h="mias">Mis publicaciones</button></div><p class="nota" id="gu-aviso" role="status"></p>
<div class="fila" id="gu-gr"></div><div class="fila sub" id="gu-sb"></div><div class="fila" id="gu-ds"></div>
<div class="mapa" role="group" aria-label="Mapa de la guía"><canvas></canvas><div id="gu-mk"></div><div class="zo"><button data-z="1.8" aria-label="Acercar">+</button><button data-z="0.55" aria-label="Alejar">−</button><button data-z="0">Ver el mundo</button></div><p class="nota" id="gu-me">Cargando el mapa</p></div>
<div class="res"><h2 id="gu-t"></h2><p class="nota" id="gu-n" role="status"></p></div><div class="lista" id="gu-li"></div></div>
<div class="subir"><button class="bt" data-h="publicar">Publicar en la guía</button></div>
<dialog id="gu-ficha" aria-label="Detalle"><div class="cab"><span class="tip" id="gu-fk"></span><button data-h="salir">Cerrar</button></div><div class="cu" id="gu-fc"></div></dialog>
<dialog id="gu-pub" aria-labelledby="gu-pt"><div class="cab"><h2 id="gu-pt"></h2><button data-h="salir">Cerrar</button></div>
<form class="form" data-p="datos"><label>Qué querés publicar<select name="k">${op}</select></label>
<label>Nombre<input name="n" required maxlength="60"></label>
<label>Flyer o foto<input name="foto" type="file" accept="image/*"></label><img class="prev" alt="Vista previa del flyer" hidden>
<fieldset data-v="agenda"><legend>Qué días se hace</legend><div class="sem">${[1, 2, 3, 4, 5, 6, 0].map(i => '<label><input type="checkbox" name="w" value="' + i + '"><span>' + DIAS[i] + '</span></label>').join('')}</div></fieldset>
<div class="par" data-v="agenda"><label>Desde las<input name="h1" type="time" value="21:00"></label><label>Hasta las<input name="h2" type="time"></label></div>
<div class="par" data-v="festival"><label>Empieza<input name="desde" type="date"></label><label>Termina<input name="hasta" type="date"></label></div>
<label class="ck" data-v="milonga"><input name="a" type="checkbox">Hay clase antes</label><label data-v="milonga">DJ u orquesta en vivo<input name="j" maxlength="60"></label>
<label class="ck" data-v="show"><input name="cena" type="checkbox">Incluye cena</label>
<label data-v="clase">Nivel<select name="niv"><option>Todos los niveles</option><option>Principiantes</option><option>Intermedios</option><option>Avanzados</option></select></label>
<label data-v="local">Días y horarios<input name="at" maxlength="80" placeholder="Lunes a viernes de 10 a 18"></label><label class="ck" data-v="tienda"><input name="env" type="checkbox">Hace envíos</label>
<label data-v="precio">Entrada o precio<input name="g" maxlength="40" placeholder="Monto, gratis o a la gorra"></label>
<label>Lugar y dirección<input name="l" required maxlength="90" placeholder="Club Sur, San Martín 123"></label>
<div class="lb elige"><label for="gu-pc">Ciudad (elegila de la lista)</label><input id="gu-pc" autocomplete="off" required placeholder="Empezá a escribir"><div class="ops" hidden></div></div>
<label>WhatsApp de contacto, se ve en la guía<input name="wa" type="tel" required maxlength="24" placeholder="+54 343 555 0100"></label><label>Instagram o web<input name="ig" maxlength="80"></label>
<label>Descripción<textarea name="b" rows="3" maxlength="400"></textarea></label><p class="falta" role="alert"></p><button class="bt"></button></form>
<form class="form" data-p="mail"><p></p><label>Tu mail<input name="mail" type="email" required autocomplete="email" maxlength="80"></label><label class="solo-pub">Tu nombre<input name="de" maxlength="40" autocomplete="name"></label><p class="falta" role="alert"></p><button class="bt">Mandame el código</button><button class="bt dos solo-pub" type="button" data-h="atras">Volver</button></form>
<form class="form" data-p="codigo"><p></p><label>Código de 6 números<input name="cod" class="cod" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code"></label><p class="nota">¿No llega? Fijate en correo no deseado.</p><p class="falta" role="alert"></p><button class="bt"></button><button class="bt dos" type="button" data-h="otro">Usar otro mail o pedir otro código</button></form>
<div class="form" data-p="mis"></div></dialog>`;
    document.body.append(raiz);
    $('#gu-km').value = F.km; $('#gu-ciu').value = yo.n + ', ' + pais(yo.p);
    raiz.addEventListener('click', tocar);
    $('#gu-q').addEventListener('input', pintar);
    $('#gu-km').addEventListener('change', e => { F.km = e.target.value; pintar(); encuadre(); });
    elegirCiudad($('#gu-ciu'), c => ir(c));
    const f = $('[data-p=datos]');
    f.k.addEventListener('change', campos);
    f.foto.addEventListener('change', async () => { const a = f.foto.files[0]; fotoNueva = ''; falta(''); if (a) { try { fotoNueva = await achicar(a); } catch (e) { f.foto.value = ''; falta('Esa imagen no se puede abrir. Probá con otra.'); } } verPrevia(fotoNueva); });
    elegirCiudad($('#gu-pc'), c => { f.ciudad = c; });
    f.addEventListener('submit', enviarDatos);
    $('[data-p=mail]').addEventListener('submit', e => { e.preventDefault(); mandarCodigo(); });
    $('[data-p=codigo]').addEventListener('submit', confirmar);
    $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  }

  // Lista de ciudades del mundo: se baja una sola vez, cuando hace falta
  async function traerCiudades() { if (!ciudades) ciudades = fetch('guia/ciudades.json' + V).then(r => r.json()).then(l => l.map(c => ({ n: c[0], p: c[1], y: c[2], x: c[3], b: sin(c[0]) }))).catch(() => { ciudades = null; return []; }); return ciudades; }
  function elegirCiudad(inp, usar) {
    const ops = inp.parentElement.querySelector('.ops'); let ult = [], va = -1, quiere = false;
    const cerrar = () => { ops.hidden = true; va = -1; };
    const toma = c => { inp.value = c.n + ', ' + pais(c.p); inp.setCustomValidity(''); quiere = false; cerrar(); usar({ n: c.n, p: c.p, y: c.y, x: c.x }); };
    async function buscar() {
      const q = sin(inp.value).split(',')[0].trim(); quiere = true;
      if (q.length < 2) return cerrar();
      const l = await traerCiudades(); if (q !== sin(inp.value).split(',')[0].trim()) return;
      const a = l.filter(c => c.b.startsWith(q)), b = l.filter(c => !c.b.startsWith(q) && c.b.includes(q));
      // primero las del país donde está
      ult = a.filter(c => c.p === yo.p).concat(a.filter(c => c.p !== yo.p), b).slice(0, 7); va = -1;
      ops.innerHTML = ult.map((c, i) => '<button type="button" data-o="' + i + '">' + esc(c.n) + ', ' + esc(pais(c.p)) + '</button>').join('') || '<p>No está en la lista. Probá con la ciudad más cercana.</p>';
      ops.hidden = false;
    }
    inp.addEventListener('input', () => { if (inp.required) { usar(null); inp.setCustomValidity('Elegí la ciudad de la lista.'); } buscar(); });
    inp.addEventListener('focus', () => { inp.select(); traerCiudades(); });
    inp.addEventListener('keydown', e => {
      if (ops.hidden || !ult.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { va = (va + (e.key === 'ArrowDown' ? 1 : -1) + ult.length) % ult.length; [...ops.children].forEach((o, i) => o.classList.toggle('va', i === va)); e.preventDefault(); }
      else if (e.key === 'Enter') { e.preventDefault(); toma(ult[Math.max(0, va)]); }
      else if (e.key === 'Escape') { cerrar(); e.preventDefault(); }
    });
    ops.addEventListener('mousedown', e => e.preventDefault());
    ops.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b) toma(ult[b.dataset.o]); });
    inp.addEventListener('blur', () => setTimeout(() => { cerrar(); if (quiere && !inp.required) { inp.value = yo.n + ', ' + pais(yo.p); quiere = false; } }, 150));
  }
  function ir(c, k) { yo = c; guardar('gu_yo', yo); if (k) { F.km = String(k); $('#gu-km').value = F.km; } $('#gu-ciu').value = yo.n + (yo.p ? ', ' + pais(yo.p) : ''); pintar(); encuadre(); }
  function ubicar() {
    const a = $('#gu-aviso'); a.textContent = 'Buscando dónde estás…';
    if (!navigator.geolocation) { a.textContent = 'Este aparato no puede decir dónde está. Elegí tu ciudad arriba.'; return; }
    navigator.geolocation.getCurrentPosition(async p => {
      const aca = { y: p.coords.latitude, x: p.coords.longitude }, l = await traerCiudades(); let c = null, m = 1e9;
      l.forEach(z => { if (Math.abs(z.y - aca.y) < 6) { const k = km(aca, z); if (k < m) { m = k; c = z; } } });
      a.textContent = c ? 'Estás cerca de ' + c.n + '. Te mostramos lo que hay hasta 100 km.' : '';
      ir({ n: c ? c.n : 'Mi ubicación', p: c ? c.p : '', y: +aca.y.toFixed(3), x: +aca.x.toFixed(3) }, 100);
    }, e => { a.textContent = e.code === 1 ? 'El permiso de ubicación está bloqueado. Elegí tu ciudad arriba.' : 'No pudimos ubicarte. Elegí tu ciudad arriba.'; }, { timeout: 10000, maximumAge: 600000 });
  }

  // ── Lista ──
  function pintar() {
    const bot = (t, on, at) => '<button class="cat" aria-pressed="' + on + '" ' + at + '>' + t + '</button>';
    $('#gu-gr').innerHTML = Object.keys(GRUPOS).map(g => bot(g, g === F.grupo, 'data-g="' + g + '"')).join('');
    $('#gu-sb').innerHTML = bot('Todo', !F.tipo, 'data-s=""') + Object.entries(GRUPOS[F.grupo]).map(([k, n]) => bot(n, k === F.tipo, 'data-s="' + k + '"')).join('');
    $('#gu-ds').hidden = !(F.tipo ? tiene('agenda', F.tipo) : F.grupo === 'Salir' || F.grupo === 'Aprender');
    $('#gu-ds').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = mas(i); return '<button class="dia" data-d="' + i + '" aria-pressed="' + (i === F.dia) + '">' + (i ? DIAS[d.getDay()] : 'hoy') + '<b>' + d.getDate() + '</b></button>'; }).join('');
    const q = sin($('#gu-q').value.trim()), dia = mas(F.dia), T = datos.filter(x => GRUPOS[F.grupo][x.k] && (!F.tipo || x.k === F.tipo) && (!x.w || x.w.includes(dia.getDay())) && (!x.hasta || x.hasta >= iso(hoy())) && (!q || sin([x.n, x.l, x.c, pais(x.p), UNO[x.k], x.b, x.j].join(' ')).includes(q)));
    cuantos = {}; T.forEach(x => { const k = x.c + '|' + x.p, g = cuantos[k] = cuantos[k] || { n: x.c, p: x.p, y: x.y, x: x.x, t: 0 }; g.t++; });
    const L = T.map(x => ({ x, k: km(yo, x) })).filter(z => F.km === 'mundo' || (F.km === 'pais' ? z.x.p === yo.p : z.k <= +F.km)).sort((a, b) => (a.x.desde || '').localeCompare(b.x.desde || '') || a.k - b.k || (a.x.h1 || '').localeCompare(b.x.h1 || ''));
    $('#gu-t').textContent = F.tipo ? GRUPOS[F.grupo][F.tipo] : TITULO[F.grupo];
    $('#gu-n').textContent = (L.length === 1 ? '1 resultado' : L.length + ' resultados') + (F.km === 'mundo' ? ' en todo el mundo' : F.km === 'pais' ? ' en ' + pais(yo.p) : ' a menos de ' + F.km + ' km de ' + yo.n);
    $('#gu-li').innerHTML = L.slice(0, 200).map(({ x }) => {
      const no = x.no === iso(dia);
      return '<button class="f' + (no ? ' no' : '') + '" data-i="' + esc(x.id) + '">' + flyer(x, 240) + '<div><span class="tip">' + UNO[x.k] + '</span><h3>' + esc(x.n) + '</h3><p>' + esc(cuando(x)) + '</p><p class="nota">' + esc(donde(x)) + '</p><div class="sel">' + (no ? '<span class="x">' + (F.dia ? 'Ese día' : 'Hoy') + ' no se hace</span>' : '') + chapas(x).map(c => '<span>' + esc(c) + '</span>').join('') + '</div></div></button>';
    }).join('') || '<div class="vacio"><p>' + (datos.length ? 'Acá todavía no hay nada para lo que buscaste.' : 'La guía recién arranca. Sumá la primera milonga de tu ciudad.') + '</p>' + (datos.length && F.km !== 'mundo' ? '<button class="bt dos" data-h="ampliar">Buscar en todo el mundo</button>' : '') + '</div>';
    marcas();
  }

  function abrirFicha(id, nota) {
    const x = datos.find(z => z.id === id); if (!x) return;
    const wa = String(x.wa || '').replace(/\D/g, ''), ig = String(x.ig || '').trim();
    const web = /^https?:\/\/\S+$/i.test(ig) ? ig : /^@?[\w.]{2,30}$/.test(ig) && !/\.(com|ar|net|org|es|de|it|fr|uy|cl|br)$/i.test(ig) ? 'https://instagram.com/' + ig.replace('@', '') : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(ig) ? 'https://' + ig : '';
    const filas = [['Horario', x.w && horario(x)], ['Días', x.w && (x.w.length === 7 ? 'Todos los días' : [1, 2, 3, 4, 5, 6, 0].filter(d => x.w.includes(d)).map(d => DIAS[d]).join(', '))], ['Fechas', x.desde && cuando(x)], ['Atención', x.at], ['Clase', x.a && 'Hay clase antes'], ['Música', x.j], ['Cena', x.k === 's' && (x.cena ? 'Incluida' : 'No incluida')], ['Nivel', x.niv], ['Envíos', x.env && 'Sí'], ['Precio', x.g], ['Lugar', x.l], ['Ciudad', donde(x) + ', ' + pais(x.p)]].filter(f => f[1]).map(f => '<dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd>').join('')
      + '<dt>WhatsApp</dt><dd><a target="_blank" rel="noopener" href="https://wa.me/' + wa + '">' + esc(x.wa) + '</a></dd>' + (ig ? '<dt>Web o redes</dt><dd>' + (web ? '<a target="_blank" rel="noopener nofollow" href="' + esc(web) + '">' + esc(ig) + '</a>' : esc(ig)) + '</dd>' : '') + '<dt>Publicado por</dt><dd>' + esc(x.de) + '</dd>';
    $('#gu-fk').textContent = UNO[x.k];
    $('#gu-fc').innerHTML = (nota ? '<p class="tip" role="status">' + esc(nota) + '</p>' : '') + flyer(x, 1000) + '<h2>' + esc(x.n) + '</h2>' + (x.no === iso(hoy()) ? '<div class="sel"><span class="x">Hoy no se hace</span></div>' : '') + (x.b ? '<p class="texto">' + esc(x.b) + '</p>' : '') + '<dl>' + filas + '</dl><div class="par"><a class="bt" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(x.l + ', ' + x.c + ', ' + pais(x.p)) + '">Ver mapa</a><button class="bt dos" data-c="' + esc(x.id) + '">Compartir</button></div><div class="mots" data-x="' + esc(x.id) + '"><button class="mal" data-h="mal">Avisar que algo está mal</button></div>';
    const d = $('#gu-ficha'); if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  async function compartir(id) {
    const x = datos.find(z => z.id === id), url = location.origin + location.pathname + '#guia-' + id;
    try { if (navigator.share) await navigator.share({ title: x.n, text: x.n + ', ' + x.c, url }); else { await navigator.clipboard.writeText(url); mostrarToast('Link copiado.'); } } catch (e) { if (e.name !== 'AbortError') mostrarToast(url); }
  }

  // ── Publicar ──
  const PASOS = ['datos', 'mail', 'codigo', 'mis'];
  function paso(p, titulo) { PASOS.forEach(q => { $('[data-p=' + q + ']').hidden = q !== p; }); const d = $('#gu-pub'); d.classList.toggle('clara', p === 'mail' || p === 'codigo'); if (titulo) $('#gu-pt').textContent = titulo; $$('.falta').forEach(f => { f.textContent = ''; }); if (!d.open) d.showModal(); d.scrollTop = 0; }
  function falta(t) { const p = $('#gu-pub form:not([hidden]) .falta'); if (p) { p.textContent = t || ''; if (t) p.scrollIntoView({ block: 'center' }); } }
  function campos() { const k = $('[data-p=datos]').k.value; $$('[data-v]').forEach(e => { e.hidden = !tiene(e.dataset.v, k); }); }
  function verPrevia(src) { const i = $('.prev'); i.hidden = !src; if (src) i.src = src; }
  function limpiar() { const f = $('[data-p=datos]'); f.reset(); f.ciudad = null; $('#gu-pc').setCustomValidity(''); fotoNueva = ''; editando = null; listo = null; verPrevia(''); campos(); f.querySelector('.bt').textContent = 'Publicar'; }
  function achicar(a) {
    return new Promise((si, no) => {
      const u = URL.createObjectURL(a), i = new Image();
      i.onerror = () => { URL.revokeObjectURL(u); no(); };
      i.onload = () => {
        URL.revokeObjectURL(u);
        for (let lado = 1200; lado > 300; lado *= 0.75) {
          const k = Math.min(1, lado / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
          const s = c.toDataURL('image/jpeg', 0.82); if (s.length < 700000) return si(s);
        }
        no();
      };
      i.src = u;
    });
  }
  function leerDatos() {
    const f = $('[data-p=datos]'), k = f.k.value, v = n => f[n].value.trim(), d = { k, n: v('n'), l: v('l'), wa: v('wa'), ig: v('ig'), b: v('b') }, c = f.ciudad;
    if (!c) return falta('Elegí la ciudad de la lista.');
    Object.assign(d, { c: c.n, p: c.p, y: c.y, x: c.x });
    if (tiene('agenda', k)) { d.w = [...f.querySelectorAll('[name=w]:checked')].map(i => +i.value); d.h1 = v('h1'); d.h2 = v('h2'); if (!d.w.length) return falta('Elegí al menos un día.'); if (!d.h1) return falta('Falta el horario.'); }
    if (tiene('festival', k)) { d.desde = v('desde'); d.hasta = v('hasta') || d.desde; if (!d.desde || d.hasta < d.desde || d.hasta < iso(hoy())) return falta('Revisá las fechas de inicio y de fin.'); }
    if (tiene('milonga', k)) { d.a = f.a.checked; d.j = v('j'); }
    if (tiene('show', k)) d.cena = f.cena.checked;
    if (tiene('clase', k)) d.niv = v('niv');
    if (tiene('local', k)) d.at = v('at');
    if (tiene('tienda', k)) d.env = f.env.checked;
    if (tiene('precio', k)) d.g = v('g');
    if (d.wa.replace(/\D/g, '').length < 8) return falta('Poné el WhatsApp con código de área.');
    return d;
  }
  async function enviarDatos(e) {
    e.preventDefault(); falta('');
    const d = leerDatos(); if (!d) return;
    const b = $('[data-p=datos] .bt');
    if (!editando) { listo = { datos: d, foto: fotoNueva }; return pedirMail('publicar'); }
    const id = editando, r = await esperando(b, 'Guardando…', () => pedir(Object.assign({ action: 'gCambiar', que: 'editar', cual: id, datos: d, foto: fotoNueva }, pase())));
    if (!r.ok) return r.vencio ? otraVez(r.msj) : falta(r.msj);
    limpiar(); mias(r, 'Cambios guardados.'); traer();
  }
  const pase = () => quien.ses ? { ses: quien.ses } : { id: quien.id, llave: quien.llave };
  // Nunca hay clave: cada vez que publica o entra a lo suyo, un código al mail
  function pedirMail(para, nota) {
    destino = para; const f = $('[data-p=mail]'), pub = para === 'publicar';
    f.querySelector('p').textContent = pub ? 'Ya está todo cargado. Para que salga, confirmá tu mail.' : 'Poné el mail con el que publicaste y te mandamos un código.';
    f.querySelectorAll('.solo-pub').forEach(x => { x.hidden = !pub; }); f.de.required = pub;
    f.mail.value = f.mail.value || guardado('gu_mail') || ''; f.de.value = f.de.value || guardado('gu_de') || '';
    paso('mail', pub ? 'Publicar en la guía' : 'Mis publicaciones'); if (nota) falta(nota);
  }
  function otraVez(m) { quien = {}; pedirMail('mis', m); }
  async function mandarCodigo() {
    const f = $('[data-p=mail]'), mail = f.mail.value.trim().toLowerCase(); falta('');
    const r = await esperando(f.querySelector('.bt'), 'Enviando…', () => pedir({ action: 'gCodigo', mail, para: destino }));
    if (!r.ok) return falta(r.msj);
    guardar('gu_mail', mail); if (f.de.value.trim()) guardar('gu_de', f.de.value.trim());
    const c = $('[data-p=codigo]'); c.cod.value = '';
    c.querySelector('p').textContent = destino === 'mis' ? 'Si publicaste con ' + mail + ', te acaba de llegar un código.' : 'Te mandamos un código a ' + mail + '.';
    c.querySelector('.bt').textContent = destino === 'mis' ? 'Entrar' : 'Confirmar y publicar'; paso('codigo'); c.cod.focus();
  }
  async function confirmar(e) {
    e.preventDefault(); falta('');
    const c = $('[data-p=codigo]'), m = $('[data-p=mail]'), mail = m.mail.value.trim().toLowerCase(), b = c.querySelector('.bt'), cod = c.cod.value;
    if (destino === 'mis') {
      const r = await esperando(b, 'Entrando…', () => pedir({ action: 'gEntrar', mail, cod }));
      if (!r.ok) return falta(r.msj);
      quien = { ses: r.ses }; return mias(r);
    }
    const r = await esperando(b, 'Publicando…', () => pedir({ action: 'gPublicar', mail, cod, de: m.de.value.trim(), datos: listo.datos, foto: listo.foto }));
    if (!r.ok) return falta(r.msj);
    limpiar(); $('#gu-pub').close(); datos.push(r.x);
    F.grupo = Object.keys(GRUPOS).find(g => GRUPOS[g][r.x.k]); F.tipo = r.x.k; $('#gu-q').value = '';
    if (r.x.w) F.dia = [0, 1, 2, 3, 4, 5, 6].find(i => r.x.w.includes(mas(i).getDay()));
    ir({ n: r.x.c, p: r.x.p, y: r.x.y, x: r.x.x }, 100);
    abrirFicha(r.x.id, 'Listo, ya está en la guía.' + (r.aviso ? ' Te mandamos un mail con el botón para editarla.' : '') + (r.sinFoto ? ' El flyer no se pudo guardar: probá subirlo desde “Mis publicaciones”.' : ''));
  }

  // ── Mis publicaciones y el panel del dueño ──
  let mio = null;
  function tarjeta(x, panel, av) {
    const h = !panel && x.w && x.w.includes(hoy().getDay()), no = x.no === iso(hoy());
    return '<div class="mio' + (av ? ' av' : '') + '"><span class="tip">' + UNO[x.k] + '</span><h3>' + esc(x.n) + '</h3><p class="nota">' + esc(panel ? x.c + '. ' + x.mail : [cuando(x), x.l].filter(Boolean).join('. ')) + '</p>' + (av ? '<p class="mot">' + MOTIVOS.filter(m => x.av.includes(m)).map(m => { const n = x.av.filter(a => a === m).length; return m + (n > 1 ? ' (' + n + ' avisos)' : ''); }).join('. ') + '</p>' : '')
      + '<div class="bs">' + (av ? '<button class="bt dos" data-m="bien" data-id="' + esc(x.id) + '">Está bien, dejarla</button>' : '') + (panel ? '' : '<button class="bt dos" data-m="editar" data-id="' + esc(x.id) + '">Editar</button>') + (h ? '<button class="bt dos" data-m="' + (no ? 'sihoy' : 'nohoy') + '" data-id="' + esc(x.id) + '">' + (no ? 'Hoy sí se hace' : 'Hoy no se hace') + '</button>' : '') + '<button class="bt dos" data-m="borrar" data-id="' + esc(x.id) + '">Borrar</button></div></div>';
  }
  function mias(r, aviso) {
    mio = r; const c = $('[data-p=mis]'), A = r.admin ? r.todo.filter(x => x.av.length) : [];
    c.innerHTML = '<p class="nota">' + esc(r.mail) + '</p>' + (aviso ? '<p class="tip" role="status">' + esc(aviso) + '</p>' : '')
      + (r.admin ? '<h3>' + (A.length ? 'Para revisar' : 'No hay avisos para revisar') + '</h3>' + A.map(x => tarjeta(x, 1, 1)).join('') : '')
      + (r.l.length ? (r.admin ? '<h3>Las tuyas</h3>' : '') + r.l.map(x => tarjeta(x)).join('') : r.admin ? '' : '<p>Con este mail no hay nada publicado.</p>')
      + (r.admin ? '<h3>Todo lo publicado</h3><label>Buscar<input type="search" id="gu-tq" placeholder="Nombre, ciudad o mail" autocomplete="off"></label><p class="nota" id="gu-tn"></p><div class="ls" id="gu-tl"></div>' : '');
    if (r.admin) { const p = () => { const q = sin($('#gu-tq').value.trim()), L = r.todo.filter(x => !q || sin([x.n, x.c, pais(x.p), UNO[x.k], x.mail].join(' ')).includes(q)); $('#gu-tn').textContent = (L.length === 1 ? '1 publicación' : L.length + ' publicaciones') + ', lo último primero'; $('#gu-tl').innerHTML = L.slice(0, 100).map(x => tarjeta(x, 1)).join(''); }; $('#gu-tq').addEventListener('input', p); p(); }
    paso('mis', r.admin ? 'Tu panel' : 'Mis publicaciones');
  }
  function editar(x) {
    limpiar(); editando = x.id; const f = $('[data-p=datos]');
    f.k.value = x.k; campos();
    ['n', 'l', 'wa', 'ig', 'b', 'h1', 'h2', 'desde', 'hasta', 'j', 'at', 'g'].forEach(k => { f[k].value = x[k] || ''; });
    if (x.niv) f.niv.value = x.niv; f.a.checked = !!x.a; f.cena.checked = !!x.cena; f.env.checked = !!x.env;
    f.querySelectorAll('[name=w]').forEach(i => { i.checked = !!x.w && x.w.includes(+i.value); });
    f.ciudad = { n: x.c, p: x.p, y: x.y, x: x.x }; $('#gu-pc').value = x.c + ', ' + pais(x.p);
    if (x.f) verPrevia(foto(x.f, 600));
    f.querySelector('.bt').textContent = 'Guardar cambios'; paso('datos', 'Editar');
  }
  async function hacer(b) {
    const que = b.dataset.m, id = b.dataset.id;
    if (que === 'editar') return editar(mio.l.find(x => x.id === id));
    if (que === 'borrar' && !b.dataset.si) { b.dataset.si = 1; b.textContent = '¿Seguro? Borrar'; b.classList.add('seguro'); return; }
    const x = (mio.todo || mio.l).find(z => z.id === id), r = await esperando(b, 'Un segundo…', () => pedir(Object.assign({ action: 'gCambiar', que: que === 'sihoy' ? 'nohoy' : que, cual: id, dia: que === 'nohoy' ? iso(hoy()) : '' }, pase())));
    if (!r.ok) return r.vencio ? otraVez(r.msj) : mias(mio, r.msj);
    mias(r, que === 'borrar' ? x.n + ' ya no está en la guía.' : que === 'nohoy' ? 'Listo, la guía avisa que hoy no se hace.' : que === 'sihoy' ? 'Listo, hoy se hace.' : x.n + ' queda publicada.'); traer();
  }
  async function entrarConLlave(id, llave) {
    paso('mis', 'Mis publicaciones'); $('[data-p=mis]').innerHTML = '<p>Entrando…</p>';
    const r = await pedir({ action: 'gEntrar', id, llave });
    if (!r.ok) return otraVez(r.msj);
    quien = { id, llave }; mias(r);
  }

  // ── Botones ──
  function tocar(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.g) { F.grupo = d.g; F.tipo = ''; pintar(); } else if ('s' in d) { F.tipo = d.s; pintar(); } else if (d.d) { F.dia = +d.d; pintar(); }
    else if (d.i) abrirFicha(d.i); else if (d.c) compartir(d.c); else if (d.m) hacer(b);
    else if (d.mo) { const c = b.closest('.mots'), id = c.dataset.x; c.innerHTML = '<p class="nota">Enviando…</p>'; pedir({ action: 'gAvisar', id, motivo: +d.mo }).then(r => { c.innerHTML = '<p class="tip" role="status">' + esc(r.ok ? 'Gracias, El Manijero lo va a mirar.' : r.msj) + '</p>'; }); }
    else ({
      cerrar, ubicar, salir: () => b.closest('dialog').close(),
      ampliar: () => { F.km = 'mundo'; $('#gu-km').value = 'mundo'; $('#gu-q').value = ''; pintar(); encuadre(); },
      publicar: () => { if (editando) limpiar(); campos(); $('[data-p=datos] .bt').textContent = 'Publicar'; paso('datos', 'Publicar en la guía'); },
      mias: () => quien.ses && mio ? pedir({ action: 'gEntrar', ses: quien.ses }).then(r => r.ok ? mias(r) : otraVez(r.msj)) : pedirMail('mis'),
      atras: () => paso('datos'), otro: () => pedirMail(destino),
      mal: () => { b.parentElement.innerHTML = '<p>¿Qué pasa?</p>' + MOTIVOS.map((m, i) => '<button class="bt dos" data-mo="' + i + '">' + m + '</button>').join(''); }
    }[d.h] || (() => {}))();
  }

  // ── Mapa: países de lejos, ciudades al acercarse. Es propio, no depende de ningún servicio ──
  async function mapa() {
    if (!window.d3) await new Promise((si, no) => { const s = document.createElement('script'); s.src = 'guia/mapa-lib.js' + V; s.onload = si; s.onerror = no; document.head.append(s); });
    const el = $('.mapa'), cv = el.querySelector('canvas'), cx = cv.getContext('2d'), mk = $('#gu-mk'), P = await (await fetch('guia/paises.json' + V)).json();
    const X = o => (o + 180) / 360, Y = a => .5 - Math.log(Math.tan(Math.PI / 4 + Math.max(-84, Math.min(84, a)) * Math.PI / 360)) / (2 * Math.PI);
    P.forEach(p => { p.t = new Path2D(); p.p.forEach(a => { let u = a[0][0]; a.forEach(([o, l], i) => { while (o - u > 180) o -= 360; while (o - u < -180) o += 360; u = o; p.t[i ? 'lineTo' : 'moveTo'](X(o) * 1000, Y(l) * 1000); }); p.t.closePath(); }); });
    const en = (p, c) => p.p.some(a => { let d = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if ((a[i][1] > c.y) !== (a[j][1] > c.y) && c.x < (a[j][0] - a[i][0]) * (c.y - a[i][1]) / (a[j][1] - a[i][1]) + a[i][0]) d = !d; return d; });
    let W = 0, H = 0, t = d3.zoomIdentity, r = 0, vivos = '';
    const base = () => Math.max(W, 320), pt = c => [t.applyX(X(c.x) * base()), t.applyY(Y(c.y) * base())], quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const z = d3.zoom().scaleExtent([1, 160]).filter(e => !e.button && (e.type !== 'wheel' || e.ctrlKey) && (!e.touches || e.touches.length > 1 || t.k > 1.01)).on('zoom', e => { t = e.transform; cv.style.touchAction = t.k > 1.01 ? 'none' : 'pan-y'; pide(); });
    const S = d3.select(cv).call(z), pide = () => { r = r || requestAnimationFrame(() => { r = 0; dibujar(); }); }, va = (f, a, ms) => (quieto ? S : S.transition().duration(ms || 700)).call(f, a);
    function dibujar() {
      const d = devicePixelRatio || 1, b = base() * t.k / 1000;
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.setTransform(b * d, 0, 0, b * d, t.x * d, t.y * d); cx.lineWidth = .8 / b; cx.strokeStyle = '#0e1418';
      P.forEach(p => { cx.fillStyle = p.hay ? '#74301f' : '#3a2a22'; cx.fill(p.t); cx.stroke(p.t); });
      cx.setTransform(d, 0, 0, d, 0, 0); const [x, y] = pt(yo);
      if (+F.km) { const R = +F.km / 40075 * base() * t.k / Math.cos(yo.y * Math.PI / 180); cx.beginPath(); cx.arc(x, y, R, 0, 7); cx.fillStyle = '#e8b87026'; cx.fill(); cx.strokeStyle = '#e8b870'; cx.lineWidth = 1.5; cx.stroke(); }
      cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.fillStyle = '#e8b870'; cx.fill(); cx.strokeStyle = '#140907'; cx.lineWidth = 2; cx.stroke();
      poner();
    }
    function poner() {
      const lejos = t.k < 3.2, J = {}, G = [];
      Object.values(cuantos).forEach(c => { const k = lejos ? c.p : c.n + c.p, g = J[k] = J[k] || { cs: [], t: 0, nm: [lejos ? pais(c.p) : c.n] }; g.cs.push(c); g.t += c.t; });
      Object.values(J).forEach(g => {
        const ps = g.cs.map(pt); g.x = ps.reduce((a, p) => a + p[0], 0) / ps.length; g.y = ps.reduce((a, p) => a + p[1], 0) / ps.length;
        const o = G.find(h => Math.abs(h.x - g.x) < (h.nm.length > 1 ? 84 : 66) && Math.abs(h.y - g.y) < 44);
        if (o) { o.cs.push(...g.cs); o.t += g.t; o.nm.push(...g.nm); } else G.push(g);
      });
      const L = G.filter(g => g.x > 0 && g.x < W && g.y > 0 && g.y < H); poner.l = L;
      mk.innerHTML = L.map((g, i) => { const nm = g.nm.length > 2 ? g.nm.length + (lejos ? ' países' : ' ciudades') : g.nm.join(' y '); return '<button class="mk" data-k="' + i + '" aria-label="' + esc(nm) + ': ' + g.t + '" style="transform:translate(' + g.x.toFixed(1) + 'px,' + g.y.toFixed(1) + 'px)"><b>' + g.t + '</b><span>' + esc(nm) + '</span></button>'; }).join('');
    }
    marcas = () => { if (!W) return; const k = [...new Set(datos.map(x => x.p))].sort().join(); if (k !== vivos) { vivos = k; const uno = {}; datos.forEach(x => { (uno[x.p] = uno[x.p] || []).length < 6 && uno[x.p].push(x); }); P.forEach(p => { p.hay = Object.values(uno).some(l => l.some(c => en(p, c))); }); } pide(); };
    const caja = (cs, mx, justo) => { const xs = cs.map(c => X(c.x) * base()), ys = cs.map(c => Y(c.y) * base()), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), k = Math.max(1, Math.min(mx, justo || 1e9, .62 * W / (b - a + .01), .5 * H / (d - c + .01))); va(z.transform, d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-(a + b) / 2, -(c + d) / 2)); };
    const mundo = () => va(z.transform, d3.zoomIdentity.translate(0, H / 2 - base() * (W > 700 ? .47 : .44)));
    encuadre = () => { if (!W) return; if (F.km === 'mundo') return mundo(); if (F.km === 'pais') return caja([yo, ...datos.filter(x => x.p === yo.p)], 14); caja([yo], 160, .36 * Math.min(W, H) * 40075 * Math.cos(yo.y * Math.PI / 180) / (+F.km * base())); };
    mk.addEventListener('click', e => {
      const b = e.target.closest('.mk'); if (!b) return; const g = poner.l[b.dataset.k], c = g.cs.slice().sort((a, b) => b.t - a.t)[0], u = { n: c.n, p: c.p, y: c.y, x: c.x };
      if (t.k < 3.2 && g.nm.length === 1) return ir(yo.p === c.p ? yo : u, 'pais');
      if (g.cs.length === 1) return ir(u, 30);
      if (g.cs.every(q => km(c, q) < 60)) return ir(u, 100);
      caja(g.cs, 40);
    });
    el.querySelector('.zo').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; if (+b.dataset.z) va(z.scaleBy, +b.dataset.z, 250); else { F.km = 'mundo'; $('#gu-km').value = 'mundo'; pintar(); mundo(); } });
    new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight, p = !W, d = devicePixelRatio || 1; if (!w || (w === W && h === H)) return; W = w; H = h; cv.width = W * d; cv.height = H * d; if (p) { $('#gu-me').textContent = ''; marcas(); encuadre(); } else pide(); }).observe(el);
  }

  // ── Abrir, cerrar, traer ──
  async function traer() {
    try { const d = await (await fetch(GAS_URL + '?action=guia')).json(); if (!d.ok) throw 0; const antes = datos.length; datos = d.l; pintar(); if (!antes) encuadre(); return true; }
    catch (e) { if (!datos.length) { $('#gu-n').textContent = ''; $('#gu-li').innerHTML = '<div class="vacio"><p>No pudimos traer la guía. Fijate si tenés conexión.</p><button class="bt dos" data-h="nada" onclick="Guia.traer()">Probar de nuevo</button></div>'; } return false; }
  }
  async function abrir(cerca) {
    const nueva = !raiz; if (nueva) armar();
    if (!dentro) { dentro = true; raiz.hidden = false; document.body.classList.add('tapado'); if (!(history.state && history.state.guia)) history.pushState({ guia: 1 }, '', location.pathname + location.search + '#guia'); }
    if (nueva) { pintar(); $('#gu-n').textContent = 'Buscando…'; $('#gu-li').innerHTML = ''; mapa().catch(() => { $('#gu-me').textContent = 'No se pudo cargar el mapa. La lista de abajo anda igual.'; }); }
    if (document.body.dataset.seccion !== 'guia') Recorrido.ir('guia'); // entró por un link: el cartel de arriba también cambia
    $('#gu-tit').focus({ preventScroll: true });
    if (cerca) ubicar();
    return traer();
  }
  function tapar() { if (!dentro) return; dentro = false; $$('dialog[open]').forEach(d => d.close()); raiz.hidden = true; document.body.classList.remove('tapado'); }
  function cerrar() { if (history.state && history.state.guia) history.back(); else tapar(); }
  addEventListener('popstate', () => { if (dentro && !(history.state && history.state.guia)) tapar(); else if (!dentro && history.state && history.state.guia) abrir(); });
  // Los botones de arriba (Radio, Guía, Tango DJ) también la cierran
  document.querySelectorAll('.acceso').forEach(b => b.addEventListener('click', () => { if (dentro) { history.replaceState(null, '', location.pathname + location.search); tapar(); } }));

  (function empezar() {
    const h = location.hash, ed = /^#editar=([\w-]{4,20})\.(\w{20,80})$/.exec(h), una = /^#guia-([\w-]{4,20})$/.exec(h);
    if (ed) history.replaceState(null, '', location.pathname + location.search); // que la llave no quede en la barra
    if (!ABIERTA) return;
    const p = document.getElementById('guia-puerta');
    p.querySelector('.pronto').outerHTML = '<div class="puerta-bs"><button type="button">Abrir la guía</button><button type="button">Cerca mío</button></div>';
    const [a, c] = p.querySelectorAll('button'); a.addEventListener('click', () => abrir()); c.addEventListener('click', () => abrir(true));
    if (ed || una || h === '#guia') { if (history.state && history.state.guia) history.replaceState(null, ''); history.replaceState(null, '', location.pathname + location.search); addEventListener('DOMContentLoaded', () => abrir().then(() => { if (ed) entrarConLlave(ed[1], ed[2]); else if (una) { const x = datos.find(z => z.id === una[1]); if (x) abrirFicha(x.id); else mostrarToast('Esa publicación ya no está en la guía.'); } })); }
  })();
  return { abrir, cerrar, traer };
})();
