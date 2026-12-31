/* El Manijero · la guía milonguera y las orquestas (es la misma página con otro vestido: ver vestir)
   Se abre encima del salón y la música sigue. Lista, mapa, publicar, "Mis publicaciones" y el panel.
   Sin claves: siempre un código al mail. El servidor está en servidor/Guia.gs
   ABIERTA: con false, en la web se ve "Muy pronto" */
const Guia = (function () {
  const ABIERTA = true;
  const V = '?v=1', MAS = 'mas'; // MAS: el casillero "Próximas"
  const GRUPOS = {
    Salir: { m: 'Milongas', p: 'Prácticas', f: 'Festivales y encuentros', s: 'Shows', t: 'Teatros' },
    Aprender: { c: 'Clases', r: 'Profesores', e: 'Escuelas' },
    Comprar: { z: 'Zapatos', i: 'Indumentaria', l: 'Libros' },
    'Más': { j: 'Tango DJ', d: 'Salas de ensayo', x: 'Otros' },
    Orquestas: { o: 'Orquestas' }
  };
  const TITULO = { Salir: 'Para salir', Aprender: 'Para aprender', Comprar: 'Para comprar', 'Más': 'Más tango', Orquestas: 'Orquestas' };
  const UNO = { m: 'Milonga', p: 'Práctica', f: 'Festival', s: 'Show', t: 'Teatro', c: 'Clase', r: 'Profesor', e: 'Escuela', z: 'Zapatos', i: 'Indumentaria', l: 'Libros', d: 'Sala de ensayo', j: 'Tango DJ', x: 'Otro', o: 'Orquesta' };
  const COLOR = { m: '#8b1a1a', p: '#6b3a14', f: '#a3541c', s: '#4a1230', t: '#33204f', c: '#1f4a4a', r: '#2b3f5c', e: '#27503a', z: '#7a1f45', i: '#5a1d5a', l: '#5b4420', d: '#3c3c2a', j: '#2a120b', v: '#1f3a5a', x: '#444', o: '#5a2440' };
  const VIAJA = ['Toca en su ciudad y alrededores', 'Viaja por su país', 'Viaja por todo el mundo'];
  const MOTIVOS = ['Ya no existe o cambió', 'Los datos están mal', 'Es publicidad o un engaño'];
  // Qué campos se piden según lo que se publica
  const CAMPOS = { agenda: 'mpstc', horas: 'mpstcf', festival: 'f', milonga: 'mp', show: 's', clase: 'c', local: 'ezildv', tienda: 'zil', precio: 'mpfstcred', lugar: 'mpfstcrezildx', orquesta: 'o' };
  const DIAS = IDI === 'es' ? ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'] : [4, 5, 6, 7, 8, 9, 10].map(d => new Date(2026, 0, d).toLocaleDateString(LOC, { weekday: 'short' }).replace('.', '')); // el 4 de enero de 2026 fue domingo

  let modo = 'guia', sale = ''; // sale: filtro de las orquestas
  const deOrq = () => modo === 'orquestas';
  let raiz = null, datos = [], ciudades = null, encuadre = () => {}, marcas = () => {}, achicarMapa = () => {}, dentro = false;
  let avisado = false, quien = {}, editando = null, repite = null, listo = null, destino = '', fotoNueva = '', cuantos = {}, enMapa = [];
  const F = { grupo: 'Salir', tipo: '', dia: 0, km: 'pais' };
  let yo = guardado('gu_yo') || { n: 'Buenos Aires', p: 'AR', y: -34.613, x: -58.377 };

  // ── Ayudas ──
  function guardado(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  const $ = s => raiz.querySelector(s), $$ = s => [...raiz.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const sin = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const nombres = new Intl.DisplayNames([LOC], { type: 'region' });
  const pais = p => { try { return nombres.of(p); } catch (e) { return p; } };
  const hoy = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const mas = n => { const d = hoy(); d.setDate(d.getDate() + n); return d; };
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const fecha = s => new Date(s + 'T00:00').toLocaleDateString(LOC, { day: 'numeric', month: 'long' });
  const km = (a, b) => { const r = Math.PI / 180, h = Math.sin((b.y - a.y) * r / 2) ** 2 + Math.cos(a.y * r) * Math.cos(b.y * r) * Math.sin((b.x - a.x) * r / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(h))); };
  const tiene = (campo, k) => CAMPOS[campo].includes(k);
  const A = IDI === 'es' ? ' a ' : '–', Y = { es: ' y ', en: ' and ', fr: ' et ', pt: ' e ', it: ' e ' }[IDI], Y_TEXTO = Y;
  const horario = x => x.h1 ? x.h1 + (x.h2 ? A + x.h2 : '') : '';
  const corta = s => { const d = new Date(s + 'T00:00'); if (IDI !== 'es') return DIAS[d.getDay()] + ' ' + fecha(s); return DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + d.toLocaleDateString('es', { month: 'long' }); };
  const hs = (a, b) => a ? a + (b ? A + b : '') : '';
  const quedan = x => (x.fs || []).filter(f => f[0] >= iso(hoy())); // fechas puntuales que todavía no pasaron
  const nos = x => [].concat(x.no || []).filter(d => d >= iso(hoy())); // las fechas en que no se hace, de hoy en adelante
  const firmes = x => quedan(x).filter(f => !nos(x).includes(f[0]));
  const suspendida = x => !!x.fs && !!quedan(x).length && !firmes(x).length; // tenía fechas y se suspendieron todas
  const verNos = x => { const l = nos(x); return l.slice(0, 6).map(corta).join('\n') + (l.length > 6 ? '\n' + (l.length > 7 ? tr('y {n} fechas más', l.length - 6) : tr('y una fecha más')) : ''); };
  // Hace cuánto la confirmó su organizador. Solo lo que se hace todas las semanas
  const VIEJA = 30, dias = x => { if (!x.cf || !x.w) return -1; const d = new Date(x.cf); d.setHours(0, 0, 0, 0); return Math.max(0, Math.round((hoy() - d) / 864e5)); };
  // Las que cargamos nosotros van rotando cada día: ninguna queda siempre primera
  const turno = x => { let h = +iso(hoy()).replace(/-/g, ''); for (const c of x.id) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };
  const vieja = x => !!x.sc || dias(x) > VIEJA; // sc: la cargamos nosotros, falta que la confirme
  const confirmada = x => { if (x.sc) return x.k === 'o' ? 'Sin confirmar por la orquesta' : 'mpfst'.includes(x.k) ? 'Sin confirmar por el organizador' : 'crev'.includes(x.k) ? 'Sin confirmar por quien da las clases' : 'Sin confirmar por el dueño'; const n = dias(x); return n < 0 ? '' : n > VIEJA ? 'Sin confirmar hace más de un mes' : 'Confirmada ' + (n ? 'hace ' + n + (n > 1 ? ' días' : ' día') : 'hoy'); };
  const sello = x => confirmada(x) ? '<p class="cf' + (vieja(x) ? ' vj' : '') + '">' + confirmada(x) + '</p>' : '';
  // La próxima vez que se hace, salteando los días suspendidos. Lo que no tiene agenda va al final
  const proxima = x => { if (x.w) { for (let i = 0; i < 70; i++) { const d = iso(mas(i)); if (seHace(x, d) && !nos(x).includes(d)) return d; } return '9999'; } return puntual(x) || '9999'; };
  const puntual = x => x.fs ? (firmes(x)[0] || quedan(x)[0] || x.fs[x.fs.length - 1])[0] : x.desde ? (x.desde < iso(hoy()) ? iso(hoy()) : x.desde) : '';
  // dia: la fecha que se está mirando. Si es una fecha puntual, muestra la hora de ese día
  function cuando(x, dia) {
    if (x.k === 'o') return x.fo || '';
    if (x.w) return horario(x);
    if (x.desde && IDI !== 'es') return x.hasta !== x.desde ? fecha(x.desde) + (x.h1 ? ', ' + x.h1 : '') + ' – ' + fecha(x.hasta) + (x.h2 ? ', ' + x.h2 : '') : corta(x.desde) + (x.h1 ? ', ' + horario(x) : '');
    if (x.desde) return x.hasta !== x.desde ? 'Del ' + fecha(x.desde) + (x.h1 ? ', ' + x.h1 + ',' : '') + ' al ' + fecha(x.hasta) + (x.h2 ? ', ' + x.h2 : '') : corta(x.desde) + (x.h1 ? ', ' + horario(x) : '');
    if (!x.fs) return x.at || '';
    const f = x.fs.filter(z => z[0] === dia); if (f.length) return f.map(z => hs(z[1], z[2])).join(Y);
    const l = firmes(x).length ? firmes(x) : quedan(x); if (!l.length) return 'Ya pasó';
    return corta(l[0][0]) + ', ' + hs(l[0][1], l[0][2]) + (l.length > 1 ? ' ' + (l.length === 2 ? tr('y una fecha más') : tr('y {n} fechas más', l.length - 1)) : '');
  }
  const seHace = (x, d) => x.w ? x.w.includes(new Date(d + 'T00:00').getDay()) : x.fs ? x.fs.some(f => f[0] === d) : x.desde ? x.desde <= d && x.hasta >= d : true;
  const donde = x => { const k = km(yo, x); return ciudadIdi(x.c, x.p) + (k < 5 ? '' : ', ' + tr('a {n} km', k.toLocaleString(LOC))); };
  const foto = (f, w) => 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(f) + '=w' + w;
  const chapas = x => [x.a && 'Con clase antes', x.j, x.k === 's' && (x.cena ? 'Con cena' : 'Sin cena'), x.niv, x.env && 'Hace envíos', x.g, x.vi && VIAJA[x.vi], x.mu && (x.mu > 1 ? x.mu + ' temas para escuchar' : 'Un tema para escuchar')].filter(Boolean);
  const flyer = (x, w) => x.f ? '<img src="' + foto(x.f, w) + '" alt="' + (w > 400 ? 'Flyer de ' + esc(x.n) : '') + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML=\'<div class=af style=background:' + COLOR[x.k] + '>' + UNO[x.k] + '</div>\'">' : '<div class="af" style="background:' + COLOR[x.k] + '">' + UNO[x.k] + '</div>';

  async function pedir(d) {
    try {
      const r = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ cid: miId, idi: IDI }, d)) });
      const j = await r.json();
      return j.ok ? j : { ok: false, msj: j.msj || 'No se pudo hacer. Probá de nuevo en un rato.', vencio: j.vencio, lleno: j.lleno };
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
<div class="gu-cab"><h2 tabindex="-1" id="gu-tit"></h2><button class="bt dos" data-h="cerrar">Volver</button></div><p id="gu-sub"></p>
<div class="donde"><label>Buscar<input id="gu-q" type="search" placeholder="Milonga, salón, profe, barrio" autocomplete="off"></label>
<div class="lb elige"><label for="gu-ciu">Estoy en</label><input id="gu-ciu" autocomplete="off"><div class="ops" hidden></div></div>
<label>Hasta<select id="gu-km"><option value="30">30 km</option><option value="100">100 km</option><option value="300">300 km</option><option value="pais">Todo el país</option><option value="mundo">Todo el mundo</option></select></label></div>
<div class="bs"><button class="bt oro" data-h="ubicar">Usar mi ubicación</button><button class="bt dos" data-h="mias">Mis publicaciones</button></div><p class="nota" id="gu-aviso" role="status"></p>
<div class="fila" id="gu-gr"></div><div class="fila sub" id="gu-sb"></div><div class="fila" id="gu-ds"></div>
<div class="mapa" role="group" aria-label="Mapa de la guía"><canvas></canvas><div id="gu-mk"></div><div class="zo"><button data-z="1.8" aria-label="Acercar">+</button><button data-z="0.55" aria-label="Alejar">−</button><button data-z="0">Ver el mundo</button><button data-z="g" hidden>Agrandar</button></div><div class="tarj" hidden></div><p class="nota" id="gu-me">Cargando el mapa</p></div>
<div class="res"><h2 id="gu-t"></h2><p class="nota" id="gu-n" role="status"></p></div><div class="lista" id="gu-li"></div></div>
<div class="subir"><button class="bt" data-h="publicar" id="gu-mas"></button></div>
<dialog id="gu-ficha" aria-label="Detalle"><div class="cab"><span class="tip" id="gu-fk"></span><button data-h="salir">Cerrar</button></div><div class="cu" id="gu-fc"></div></dialog>
<dialog id="gu-mapa" aria-labelledby="gu-mt"><div class="cab"><h2 id="gu-mt"></h2><button data-h="salir">Cerrar</button></div><p id="gu-ml2"></p><div id="gu-mi"></div></dialog>
<dialog id="gu-pub" aria-labelledby="gu-pt"><div class="cab"><h2 id="gu-pt"></h2><button data-h="salir">Cerrar</button></div>
<form class="form" data-p="datos"><label id="gu-que">Qué querés publicar<select name="k">${op}</select></label>
<label><span id="gu-ln">Nombre</span><input name="n" required maxlength="60"></label>
<label><span id="gu-lf">Flyer o foto</span><input name="foto" type="file" accept="image/*"></label><img class="prev" alt="Vista previa del flyer" hidden>
<label data-v="agenda">Cuándo se hace<select name="modo"><option value="w">Todas las semanas</option><option value="fs">Días puntuales</option></select></label>
<div class="ls" data-v="agenda" data-modo="fs"><p>Tocá los días que se hace. Puede ser uno solo o varios.</p><div class="alm" id="gu-fs"></div><p class="nota" id="gu-fr" role="status"></p></div>
<fieldset data-v="agenda" data-modo="w"><legend>Qué días</legend><div class="sem">${[1, 2, 3, 4, 5, 6, 0].map(i => '<label><input type="checkbox" name="w" value="' + i + '"><span>' + DIAS[i] + '</span></label>').join('')}</div></fieldset>
<div class="par" data-v="festival"><label>Empieza el<input name="desde" type="date"></label><label>Termina el<input name="hasta" type="date"></label></div>
<div class="par" data-v="horas"><label><span id="gu-h1">Desde las</span><input name="h1" type="time" value="21:00"></label><label><span id="gu-h2">Hasta las</span><input name="h2" type="time"></label></div>
<div class="ls" data-v="agenda" data-modo="fs"><label class="ck" id="gu-fo" hidden><input name="otro" type="checkbox"><span>Algún día es en otro horario</span></label><div class="ls" id="gu-fl" hidden></div></div>
<label class="ck" data-v="milonga"><input name="a" type="checkbox">Hay clase antes</label><label data-v="milonga">DJ u orquesta en vivo<small>¿Quién pasa música? Muchos eligen por el DJ</small><input name="j" maxlength="60"></label>
<label class="ck" data-v="show"><input name="cena" type="checkbox">Incluye cena</label>
<label data-v="clase">Nivel<select name="niv"><option value="Todos los niveles">Todos los niveles</option><option value="Principiantes">Principiantes</option><option value="Intermedios">Intermedios</option><option value="Avanzados">Avanzados</option></select></label>
<label data-v="local">Días y horarios<input name="at" maxlength="80" placeholder="Lunes a viernes de 10 a 18"></label><label class="ck" data-v="tienda"><input name="env" type="checkbox">Hace envíos</label>
<label data-v="precio">Entrada o precio<small>¿Cuánto sale? Es lo primero que preguntan</small><input name="g" maxlength="40" placeholder="Monto, gratis o a la gorra"></label>
<label data-v="orquesta">Formación<input name="fo" maxlength="80" placeholder="Sexteto: dos bandoneones, violín, piano…"></label><label data-v="orquesta">Dónde tocan<select name="vi">${VIAJA.map((v, i) => '<option value="' + i + '">' + v + '</option>').join('')}</select></label>
<label data-v="orquesta">Link de un video tocando<input name="v1" maxlength="190" placeholder="El link de YouTube"></label><label data-v="orquesta">Otro video, si quieren<input name="v2" maxlength="190"></label>
<label data-v="lugar">Lugar y dirección<input name="l" required maxlength="90" placeholder="Club Sur, San Martín 123"></label>
<div class="lb elige"><label for="gu-pc">Ciudad (elegila de la lista)</label><input id="gu-pc" autocomplete="off" required placeholder="Empezá a escribir"><div class="ops" hidden></div></div>
<label>WhatsApp de contacto, lo ve todo el mundo<input name="wa" type="tel" required maxlength="24" placeholder="Con código de área" autocomplete="tel"></label><p class="nota" id="gu-wa" role="status"></p><label><span id="gu-lw">Instagram o web</span><input name="ig" maxlength="80"></label>
<label>Descripción<textarea name="b" rows="3" maxlength="400"></textarea></label><p class="falta" role="alert"></p><div class="olvido" role="alert" hidden><p></p><div class="par"><button type="button" class="bt" data-h="completar">Completar</button><button type="button" class="bt dos" data-h="igual">Publicar igual</button></div></div><button class="bt ppal"></button></form>
<form class="form" data-p="mail"><p></p><label>Tu mail<input name="mail" type="email" required autocomplete="email" maxlength="80"></label><label class="solo-pub">Tu nombre<input name="de" maxlength="40" autocomplete="name"></label><p class="falta" role="alert"></p><button class="bt">Mandame el código</button><button class="bt dos solo-pub" type="button" data-h="atras">Volver</button></form>
<form class="form" data-p="codigo"><p></p><label>Código de 6 números<input name="cod" class="cod" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="one-time-code"></label><p class="nota">¿No llega? Fijate en correo no deseado.</p><p class="falta" role="alert"></p><button class="bt"></button><button class="bt dos" type="button" data-h="otro">Usar otro mail o pedir otro código</button></form>
<div class="form" data-p="mis"></div>
<form class="form" data-p="musica"><p class="nota" id="gu-mq"></p><div class="ls" id="gu-ml"></div><label class="bt oro">Elegir los mp3<input type="file" name="mp3" accept=".mp3,audio/mpeg" multiple class="oculto"></label>
<div class="ls" id="gu-mn" hidden><div class="par"><label>Disco<input name="disco" maxlength="60"></label><label>Año<input name="anio" inputmode="numeric" maxlength="4" pattern="(19|20)[0-9]{2}"></label></div><div class="ls" id="gu-mf"></div><label class="ck"><input name="permiso" type="checkbox" required><span>La grabación es nuestra. Regalamos estos temas para que suenen en Estudio Tango, en la radio y en las tandas de El Manijero.</span></label><button class="bt ppal">Subir</button></div><p class="falta" role="alert"></p><button type="button" class="bt dos" data-h="amias">Volver a mis publicaciones</button></form></dialog>`;
    document.body.append(raiz);
    $('#gu-km').value = F.km; $('#gu-ciu').value = ciudadIdi(yo.n, yo.p) + ', ' + pais(yo.p);
    raiz.addEventListener('click', tocar);
    $('#gu-fc').addEventListener('click', e => { const b = e.target.closest('[data-mapa]'); if (b) verMapa(b.dataset.mapa); }); $('#gu-mapa').addEventListener('close', () => { $('#gu-mi').innerHTML = ''; });
    $('#gu-ficha').addEventListener('close', callar); $('#gu-pub').addEventListener('close', callar);
    const mu = $('[data-p=musica]'); mu.mp3.addEventListener('change', elegidos); mu.addEventListener('submit', subirMusica);
    $('#gu-q').addEventListener('input', pintar);
    $('#gu-km').addEventListener('change', e => { F.km = e.target.value; pintar(); encuadre(); });
    elegirCiudad($('#gu-ciu'), c => ir(c));
    const f = $('[data-p=datos]');
    f.k.addEventListener('change', campos); f.modo.addEventListener('change', campos);
    $('#gu-fs').addEventListener('click', marcarDia); $('#gu-fl').addEventListener('click', otroHorario); $('#gu-fl').addEventListener('input', e => { const i = e.target, z = fx[+i.closest('.una').dataset.n]; z[1] = z[1] || f.h1.value; z[2] = z[2] == null ? f.h2.value : z[2]; z[+i.dataset.h] = i.value; });
    f.otro.addEventListener('change', () => { if (!f.otro.checked) fx = fx.filter((z, i) => fx.findIndex(w => w[0] === z[0]) === i).map(z => [z[0], '', null]); almanaque(); }); f.h1.addEventListener('change', almanaque); f.h2.addEventListener('change', almanaque);
    f.foto.addEventListener('change', async () => { const a = f.foto.files[0]; fotoNueva = ''; falta(''); if (a) { try { fotoNueva = await achicar(a); } catch (e) { f.foto.value = ''; falta('Esa imagen no se puede abrir. Probá con otra.'); } } verPrevia(fotoNueva); });
    elegirCiudad($('#gu-pc'), c => { f.ciudad = c; verWa(); });
    f.wa.addEventListener('focus', traerTel); f.wa.addEventListener('input', verWa);
    f.addEventListener('submit', enviarDatos);
    $('[data-p=mail]').addEventListener('submit', e => { e.preventDefault(); mandarCodigo(); });
    $('[data-p=codigo]').addEventListener('submit', confirmar);
    $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  }

  // El WhatsApp: cada uno lo escribe como sabe y queda con el código de su país (en Argentina, con el 9)
  let tel = null;
  function traerTel() { if (!tel) tel = new Promise((si, no) => { const s = document.createElement('script'); s.src = 'guia/telefonos.js' + V; s.onload = () => si(window.libphonenumber); s.onerror = () => { tel = null; no(); }; document.head.append(s); }).then(l => { setTimeout(verWa); return l; }, () => null); return tel; }
  function numero(t, p, lib) {
    t = String(t || '').trim(); const cod = lib.getCountryCallingCode(p || 'AR'), d = t.replace(/\D/g, '').replace(/^(00)?521(\d{10})$/, '52$2'); // México ya no lleva el 1
    const lee = z => { try { const n = lib.parsePhoneNumber(z, p || 'AR'); return n && n.isValid() ? n : null; } catch (e) { return null; } };
    let n = /^\s*(\+|00)/.test(t) ? lee('+' + d.replace(/^00/, '')) : lee(d);
    if (!n && !/^\s*(\+|00)/.test(t) && d.startsWith(cod)) n = lee('+' + d); // puso el código del país sin el +
    if (!n && /^\s*\+0?/.test(t)) n = lee(d.replace(/^0*/, '0')) || lee(d); // un + de más
    if (!n) return '';
    let x = n.number;
    if (/^\+54(?!9)/.test(x)) x = '+549' + x.slice(3);
    let v = x; try { v = lib.parsePhoneNumber(x).formatInternational(); } catch (e) {}
    return v;
  }
  async function verWa() {
    const f = $('[data-p=datos]'), a = $('#gu-wa'), t = f.wa.value; if (t.replace(/\D/g, '').length < 6) { a.textContent = ''; return; }
    const lib = await traerTel(); if (!lib || t !== f.wa.value) return;
    if (!f.ciudad && !/^\s*(\+|00)/.test(t)) { a.textContent = 'Elegí tu ciudad y le ponemos el código del país.'; return; }
    const n = numero(t, f.ciudad && f.ciudad.p, lib);
    a.innerHTML = n ? 'Te van a escribir al <b data-no>' + esc(n) + '</b>. <a target="_blank" rel="noopener" href="https://wa.me/' + n.replace(/\D/g, '') + '">Probalo</a>' : 'Ese número no parece completo. Va con código de área.';
  }

  // Lista de ciudades del mundo: se baja una sola vez, cuando hace falta
  async function traerCiudades() { if (!ciudades) ciudades = fetch('guia/ciudades.json' + V).then(r => r.json()).then(l => l.map(c => ({ n: c[0], p: c[1], y: c[2], x: c[3], b: sin(c[0] + (IDI === 'es' || ciudadIdi(c[0], c[1]) === c[0] ? '' : '|' + ciudadIdi(c[0], c[1]))) }))).catch(() => { ciudades = null; return []; }); return ciudades; }
  function elegirCiudad(inp, usar) {
    const ops = inp.parentElement.querySelector('.ops'); let ult = [], va = -1, quiere = false;
    const cerrar = () => { ops.hidden = true; va = -1; };
    const toma = c => { inp.value = ciudadIdi(c.n, c.p) + ', ' + pais(c.p); inp.setCustomValidity(''); quiere = false; cerrar(); usar({ n: c.n, p: c.p, y: c.y, x: c.x }); };
    async function buscar() {
      const q = sin(inp.value).split(',')[0].trim(); quiere = true;
      if (q.length < 2) return cerrar();
      const l = await traerCiudades(); if (q !== sin(inp.value).split(',')[0].trim()) return;
      const a = l.filter(c => c.b.startsWith(q) || c.b.includes('|' + q)), b = l.filter(c => !a.includes(c) && c.b.includes(q));
      // primero las del país donde está
      ult = a.filter(c => c.p === yo.p).concat(a.filter(c => c.p !== yo.p), b).slice(0, 7); va = -1;
      ops.innerHTML = ult.map((c, i) => '<button type="button" data-o="' + i + '">' + esc(ciudadIdi(c.n, c.p)) + ', ' + esc(pais(c.p)) + '</button>').join('') || '<p>No está en la lista. Probá con la ciudad más cercana.</p>';
      ops.hidden = false;
    }
    inp.addEventListener('input', () => { if (inp.required) { usar(null); inp.setCustomValidity(tr('Elegí la ciudad de la lista.')); } buscar(); });
    inp.addEventListener('focus', () => { inp.select(); traerCiudades(); });
    inp.addEventListener('keydown', e => {
      if (ops.hidden || !ult.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { va = (va + (e.key === 'ArrowDown' ? 1 : -1) + ult.length) % ult.length; [...ops.children].forEach((o, i) => o.classList.toggle('va', i === va)); e.preventDefault(); }
      else if (e.key === 'Enter') { e.preventDefault(); toma(ult[Math.max(0, va)]); }
      else if (e.key === 'Escape') { cerrar(); e.preventDefault(); }
    });
    ops.addEventListener('mousedown', e => e.preventDefault());
    ops.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b) toma(ult[b.dataset.o]); });
    inp.addEventListener('blur', () => setTimeout(() => { cerrar(); if (quiere && !inp.required) { inp.value = ciudadIdi(yo.n, yo.p) + ', ' + pais(yo.p); quiere = false; } }, 150));
  }
  function ir(c, k) { yo = c; guardar('gu_yo', yo); if (k) { F.km = String(k); $('#gu-km').value = F.km; } $('#gu-ciu').value = ciudadIdi(yo.n, yo.p) + (yo.p ? ', ' + pais(yo.p) : ''); pintar(); encuadre(); }
  function ubicar() {
    const a = $('#gu-aviso'); a.textContent = 'Buscando dónde estás…';
    if (!navigator.geolocation) { a.textContent = 'Este aparato no puede decir dónde está. Elegí tu ciudad arriba.'; return; }
    navigator.geolocation.getCurrentPosition(async p => {
      const aca = { y: p.coords.latitude, x: p.coords.longitude }, l = await traerCiudades(); let c = null, m = 1e9;
      l.forEach(z => { if (Math.abs(z.y - aca.y) < 6) { const k = km(aca, z); if (k < m) { m = k; c = z; } } });
      a.textContent = c ? 'Estás cerca de ' + ciudadIdi(c.n, c.p) + '. Te mostramos lo que hay hasta 100 km.' : '';
      ir({ n: c ? c.n : tr('Mi ubicación'), p: c ? c.p : '', y: +aca.y.toFixed(3), x: +aca.x.toFixed(3) }, 100);
    }, e => { a.textContent = e.code === 1 ? 'El permiso de ubicación está bloqueado. Elegí tu ciudad arriba.' : 'No pudimos ubicarte. Elegí tu ciudad arriba.'; }, { timeout: 10000, maximumAge: 600000 });
  }

  // ── Lista ──
  const horaDe = (x, dia) => { const f = (x.fs || []).find(z => z[0] === dia); return (f ? f[1] : x.h1) || ''; };
  function pintar() {
    const bot = (t, on, at) => '<button class="cat" aria-pressed="' + on + '" ' + at + '>' + t + '</button>';
    $('#gu-gr').innerHTML = Object.keys(GRUPOS).filter(g => g !== 'Orquestas').map(g => bot(g, g === F.grupo, 'data-g="' + g + '"')).join('');
    if (deOrq()) $('#gu-sb').innerHTML = [['', 'Todas'], ['1', 'Viajan por su país'], ['2', 'Viajan por el mundo'], ['m', 'Con música']].map(o => bot(o[1], o[0] === sale, 'data-sale="' + o[0] + '"')).join('');
    else $('#gu-sb').innerHTML = bot('Todo', !F.tipo, 'data-s=""') + Object.entries(GRUPOS[F.grupo]).map(([k, n]) => bot(n, k === F.tipo, 'data-s="' + k + '"')).join('');
    $('#gu-ds').hidden = !(F.tipo ? tiene('agenda', F.tipo) : F.grupo === 'Salir' || F.grupo === 'Aprender');
    $('#gu-ds').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = mas(i); return '<button class="dia" data-d="' + i + '" aria-pressed="' + (i === F.dia) + '">' + (i ? DIAS[d.getDay()] : 'hoy') + '<b>' + d.getDate() + '</b></button>'; }).join('') + '<button class="dia" data-d="mas" aria-pressed="' + (F.dia === MAS) + '">ver todo<b>Próximas</b></button>';
    const q = sin($('#gu-q').value.trim()), conDia = !$('#gu-ds').hidden, prox = conDia && F.dia === MAS, dia = iso(mas(prox ? 0 : F.dia === MAS ? 0 : F.dia)), T = datos.filter(x => GRUPOS[F.grupo][x.k] && (!F.tipo || x.k === F.tipo) && (!deOrq() || !sale || (sale === 'm' ? x.mu : x.vi >= +sale)) && (prox || !conDia || seHace(x, dia)) && (!x.hasta || x.hasta >= iso(hoy())) && (!x.fs || quedan(x).length) && (!q || sin([x.n, x.l, x.c, ciudadIdi(x.c, x.p), pais(x.p), UNO[x.k], tr(UNO[x.k]), x.b, x.j, x.fo].join(' ')).includes(q)));
    enMapa = T.filter(x => !/^consultar/i.test(x.l || '')).map(x => ({ x, no: !prox && conDia ? nos(x).includes(dia) : suspendida(x), h: conDia && !prox ? horaDe(x, dia) : '', dia: conDia && !prox ? dia : '' }));
    cuantos = {}; T.forEach(x => { const k = x.c + '|' + x.p, g = cuantos[k] = cuantos[k] || { n: x.c, p: x.p, y: x.y, x: x.x, t: 0 }; g.t++; });
    const prx = new Map(prox ? T.map(x => [x, proxima(x)]) : []);
    const L = T.map(x => ({ x, k: km(yo, x) })).filter(z => F.km === 'mundo' || (F.km === 'pais' ? z.x.p === yo.p : z.k <= +F.km)).sort((a, b) => !!b.x.des - !!a.x.des || (prox ? prx.get(a.x).localeCompare(prx.get(b.x)) : 0) || vieja(a.x) - vieja(b.x) || (conDia ? 0 : proxima(a.x).localeCompare(proxima(b.x))) || (deOrq() || F.grupo === 'Comprar' || F.grupo === 'Más' ? Math.round(a.k / 25) - Math.round(b.k / 25) || turno(a.x) - turno(b.x) : a.k - b.k) || (a.x.h1 || '').localeCompare(b.x.h1 || ''));
    $('#gu-t').textContent = F.tipo ? GRUPOS[F.grupo][F.tipo] : TITULO[F.grupo];
    $('#gu-n').textContent = (L.length === 1 ? '1 resultado' : L.length + ' resultados') + (F.km === 'mundo' ? ' en todo el mundo' : F.km === 'pais' ? ' en ' + pais(yo.p) : ' a menos de ' + F.km + ' km de ' + ciudadIdi(yo.n, yo.p));
    if (prox) $('#gu-t').textContent = 'Próximas fechas';
    $('#gu-li').innerHTML = L.slice(0, 200).map(({ x }) => {
      const no = prox && x.w ? prx.get(x) === '9999' : !prox && conDia ? nos(x).includes(dia) : suspendida(x), cual = prox || !conDia ? '' : F.dia ? 'Ese día no' : 'Hoy no';
      return '<button class="f' + (no ? ' no' : '') + (x.des ? ' des' : '') + '" data-i="' + esc(x.id) + '">' + flyer(x, x.des ? 1000 : 240) + '<div><span class="tip">' + (x.des ? '<b class="dst">Destacada</b> ' : '') + UNO[x.k] + '</span><h3>' + esc(x.n) + '</h3><p>' + esc((prox && x.w && prx.get(x) < '9999' ? corta(prx.get(x)) + ', ' : '') + cuando(x, conDia && !prox ? dia : '') + (prox && x.w ? '. ' + (x.w.length === 7 ? tr('Todos los días') : x.w.length === 1 ? tr('Todas las semanas') : [1, 2, 3, 4, 5, 6, 0].filter(d => x.w.includes(d)).map(d => DIAS[d]).join(', ')) : '')) + '</p><p class="nota">' + esc(x.des ? x.l + ', ' + donde(x) : donde(x)) + '</p>' + (x.des && x.b ? '<p class="res2">' + esc(x.b) + '</p>' : '') + sello(x) + '<div class="sel">' + (x.des && x.aud ? '<span class="oye">Escuchá su aviso</span>' : '') + (no ? '<span class="x">' + (cual || 'No') + ' se hace</span>' : '') + chapas(x).map(c => '<span>' + esc(c) + '</span>').join('') + '</div></div></button>';
    }).join('') || '<div class="vacio"><p>' + (datos.some(x => (x.k === 'o') === deOrq()) ? 'Acá todavía no hay nada para lo que buscaste.' : deOrq() ? '¿Tocás en una orquesta? La tuya puede ser la primera.' : 'La guía recién arranca. Sumá la primera milonga de tu ciudad.') + '</p>' + (datos.length && F.km !== 'mundo' ? '<button class="bt dos" data-h="ampliar">Buscar en todo el mundo</button>' : '') + '</div>';
    marcas();
  }

  // Cuántas veces se abrió cada ficha: lo ve solo el dueño, en su panel, y lo que mira él no cuenta
  const vistas = {};
  function vio(id, link) {
    let mio = 0; try { mio = localStorage.getItem('gu_dueno'); } catch (e) {}
    if (vistas[id] || mio) return; vistas[id] = 1; pedir({ action: 'gVio', id, link: link ? 1 : 0 });
  }
  const cuandoVio = s => { const d = new Date(s); return d.toLocaleDateString(LOC, { day: 'numeric', month: 'numeric' }) + ' ' + d.toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }); };
  const visitas = v => !v ? 'Todavía no la abrió nadie' : (v.n ? (v.n === 1 ? 'La abrieron 1 vez' : 'La abrieron ' + v.n + ' veces') + (v.l ? ', ' + v.l + ' por el link directo' : '') + '. Última: ' + cuandoVio(v.u) : 'Todavía no la abrió nadie') + (v.e ? '. Entró a lo suyo: ' + cuandoVio(v.e) : '');
  function abrirFicha(id, nota, link) {
    const x = datos.find(z => z.id === id); if (!x) return;
    if (!nota) vio(id, link);
    if (!conTarjeta[id]) fetch('/m/' + id + '/', { method: 'HEAD' }).then(r => { if (r.ok) conTarjeta[id] = 1; }).catch(() => {});
    const wa = String(x.wa || '').replace(/\D/g, ''), ig = String(x.ig || '').trim();
    const web = /^https?:\/\/\S+$/i.test(ig) ? ig : /^@?[\w.]{2,30}$/.test(ig) && !/\.(com|ar|net|org|es|de|it|fr|uy|cl|br)$/i.test(ig) ? 'https://instagram.com/' + ig.replace('@', '') : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(ig) ? 'https://' + ig : '';
    if (x.k === 'o') return fichaOrq(x, nota, wa, ig, web);
    const filas = [['Horario', x.w && horario(x)], ['Días', x.w && (x.w.length === 7 ? 'Todos los días' : [1, 2, 3, 4, 5, 6, 0].filter(d => x.w.includes(d)).map(d => DIAS[d]).join(', '))], ['Comienza', x.desde && corta(x.desde) + (x.h1 ? ', ' + x.h1 : '')], ['Termina', x.desde && (x.hasta !== x.desde || x.h2) && corta(x.hasta) + (x.h2 ? ', ' + x.h2 : '')], ['Fechas', x.fs && (quedan(x).length ? (firmes(x).length ? firmes(x) : quedan(x)).map(f => corta(f[0]) + ', ' + hs(f[1], f[2])).join('\n') : 'Ya pasó')], ['No se hace', verNos(x)], ['Atención', x.at], ['Organizan', x.org], ['Clase', x.a && 'Hay clase antes'], ['Música', x.j], ['Cena', x.k === 's' && (x.cena ? 'Incluida' : 'No incluida')], ['Nivel', x.niv], ['Envíos', x.env && 'Sí'], ['Precio', x.g], ['Lugar', x.l], ['Ciudad', donde(x) + ', ' + pais(x.p)]].filter(f => f[1]).map(f => '<dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd>').join('')
      + (wa ? '<dt>WhatsApp</dt><dd><a target="_blank" rel="noopener" href="https://wa.me/' + wa + '">' + esc(x.wa) + '</a></dd>' : '') + (ig ? '<dt>Web o redes</dt><dd>' + (web ? '<a target="_blank" rel="noopener nofollow" href="' + esc(web) + '">' + (/facebook\.com/i.test(ig) ? 'Facebook' : esc(ig)) + '</a>' : esc(ig)) + '</dd>' : '') + '<dt>Publicado por</dt><dd>' + esc(x.de) + '</dd>';
    $('#gu-fk').innerHTML = (x.des ? '<b class="dst">Destacada</b> ' : '') + UNO[x.k]; $('#gu-ficha').classList.toggle('fdes', !!x.des);
    $('#gu-fc').innerHTML = (nota ? '<p class="tip" role="status">' + esc(nota) + '</p>' : '') + flyer(x, 1000) + '<h2>' + esc(x.n) + '</h2>' + sello(x) + (x.des && x.aud ? '<div class="tm avz"><button type="button" class="tocar" data-tema="' + esc(x.aud) + '" aria-pressed="false" aria-label="Escuchar el aviso"></button><p>Escuchá su aviso<small>En la voz de El Manijero</small></p></div>' : '') + (nos(x).includes(iso(hoy())) ? '<div class="sel"><span class="x">Hoy no se hace</span></div>' : '') + (x.b ? '<p class="texto">' + esc(x.b) + '</p>' : '') + '<dl>' + filas + '</dl>' + (x.des && wa ? '<a class="bt" target="_blank" rel="noopener" href="https://wa.me/' + wa + '">Escribirles por WhatsApp</a>' : '') + '<div class="par">' + (x.k === 'v' && web ? '<a class="bt" target="_blank" rel="noopener nofollow" href="' + esc(web) + '">Ver la transmisión</a>' : x.l && !/^consultar/i.test(x.l) ? '<button class="bt" data-mapa="' + esc(x.id) + '">Ver mapa</button>' : '') + '<button class="bt dos" data-c="' + esc(x.id) + '">Compartir</button></div><div class="mots" data-x="' + esc(x.id) + '">' + (x.sm ? '<a class="bt dos" target="_blank" rel="noopener" href="https://ig.me/m/elmanijerotango">¿Es tuya? Escribinos</a>' : '<button class="bt dos" data-h="suya">¿Es tuya? Editala</button>') + '<button class="mal" data-h="mal">Avisar que algo está mal</button></div>';
    const d = $('#gu-ficha'); if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  // El mapa del lugar se ve acá adentro: nadie se va de la web y la música sigue
  function verMapa(id) {
    const x = datos.find(z => z.id === id); if (!x) return;
    $('#gu-mt').textContent = x.n; $('#gu-ml2').textContent = x.l + ', ' + x.c;
    $('#gu-mi').innerHTML = '<iframe title="' + esc(x.n) + '" src="https://maps.google.com/maps?q=' + encodeURIComponent(x.l + ', ' + x.c + ', ' + pais(x.p)) + '&z=16&hl=' + (document.documentElement.lang || 'es') + '&output=embed" allow="fullscreen" referrerpolicy="no-referrer-when-downgrade"></iframe>';
    $('#gu-mapa').showModal();
  }
  // Cada publicación tiene su página (m/ID/) para que WhatsApp muestre su flyer. Las arma herramientas/tarjetas.py; si es muy nueva y todavía no está, va el link de siempre
  const conTarjeta = {};
  async function compartir(id) {
    const x = datos.find(z => z.id === id), url = location.origin + (conTarjeta[id] ? '/m/' + id + '/' : location.pathname + (x.k === 'o' ? '#orquesta-' : '#guia-') + id);
    try { if (navigator.share) await navigator.share({ title: x.n, text: x.n + ', ' + x.c, url }); else { await navigator.clipboard.writeText(url); mostrarToast('Link copiado.'); } } catch (e) { if (e.name !== 'AbortError') mostrarToast(url); }
  }

  // ── La ficha de una orquesta: videos, música y contacto ──
  const yt = u => (/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/.exec(u) || [])[1];
  const min = s => Math.floor(s / 60) + ':' + String(Math.round(s) % 60).padStart(2, '0');
  const uno = new Audio(); let paroRadio = false, sonandoB = null; uno.preload = 'none';
  // La radio espera mientras se mira un video o se escucha un tema, y vuelve sola al cerrar
  function callarRadio() { if (typeof Practica !== 'undefined') Practica.pausar(); if (estadoPanel === 'playing') { paroRadio = true; dejarDeEscuchar(); } }
  function pararTema() { uno.pause(); if (sonandoB) sonandoB.setAttribute('aria-pressed', 'false'); sonandoB = null; }
  function callar() { pararTema(); $('#gu-fc').querySelectorAll('iframe').forEach(f => f.remove()); if (paroRadio && !raiz.querySelector('dialog[open]')) { paroRadio = false; if (estadoPanel !== 'playing') escuchar(); } }
  uno.addEventListener('ended', () => { const s = sonandoB && sonandoB.closest('.tm').nextElementSibling; pararTema(); if (s && s.querySelector('[data-tema]')) s.querySelector('[data-tema]').click(); });
  function tocarTema(b) { const era = b === sonandoB; pararTema(); if (era) return; callarRadio(); uno.src = b.dataset.tema; uno.play().catch(() => { if (sonandoB === b) { pararTema(); mostrarToast('Ese tema no se pudo escuchar.'); } }); sonandoB = b; b.setAttribute('aria-pressed', 'true'); }
  const tema = (t, extra) => '<div class="tm"><button type="button" class="tocar" data-tema="' + esc(t.u) + '" aria-pressed="false" aria-label="Escuchar ' + esc(t.t) + '"></button><p>' + esc(t.t) + '<small>' + esc([t.g, t.s ? min(t.s) : '', t.r ? 'Suena en la radio' : ''].filter(Boolean).join(', ')) + '</small></p>' + (extra || '') + '</div>';
  const porDisco = (l, extra) => { const d = {}; l.forEach(t => { const k = [t.d, t.y].filter(Boolean).join(', '); (d[k] = d[k] || []).push(t); }); return Object.entries(d).map(([k, v]) => (k ? '<h4>' + esc(k) + '</h4>' : '') + '<div class="tms">' + v.map(t => tema(t, extra && extra(t))).join('') + '</div>').join(''); };
  function fichaOrq(x, nota, wa, ig, web) {
    const igu = (/instagram\.com\/([\w.]+)/i.exec(web) || [])[1], em = /^[\w.+-]+@[\w.-]+$/.test(x.em || '') ? x.em : '';
    const vs = (x.vs || []).map(u => { const i = yt(u); return i ? '<button type="button" class="vid" data-yt="' + i + '" aria-label="Ver el video de ' + esc(x.n) + '"><img src="https://i.ytimg.com/vi/' + i + '/hqdefault.jpg" alt="" loading="lazy"></button>' : '<a class="bt oro" target="_blank" rel="noopener nofollow" href="' + esc(u) + '">Ver video</a>'; }).join('');
    const filas = [['Formación', x.fo], ['Dónde tocan', (x.vi || !x.sc) && VIAJA[x.vi || 0]], ['Son de', ciudadIdi(x.c, x.p) + ', ' + pais(x.p)]].filter(f => f[1]).map(f => '<dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd>').join('') + (ig ? '<dt>Web o redes</dt><dd>' + (web ? '<a target="_blank" rel="noopener nofollow" href="' + esc(web) + '">' + (/facebook\.com/i.test(ig) ? 'Facebook' : esc(ig)) + '</a>' : esc(ig)) + '</dd>' : '') + (wa ? '<dt>WhatsApp</dt><dd><a target="_blank" rel="noopener" href="https://wa.me/' + wa + '">' + esc(x.wa) + '</a></dd>' : '') + (em ? '<dt>Mail</dt><dd><a href="mailto:' + em + '">' + em + '</a></dd>' : '');
    $('#gu-fk').textContent = UNO.o; $('#gu-ficha').classList.remove('fdes');
    $('#gu-fc').innerHTML = (nota ? '<p class="tip" role="status">' + esc(nota) + '</p>' + (quien.ses ? '<button class="bt oro" data-m="musica" data-id="' + esc(x.id) + '">Subir nuestra música</button>' : '') : '') + (x.f ? flyer(x, 1000) : '') + '<h2>' + esc(x.n) + '</h2>' + sello(x) + (x.b ? '<p class="texto">' + esc(x.b) + '</p>' : '') + vs + '<div id="gu-mus"' + (x.mu ? '><p class="nota">Buscando su música…</p>' : ' hidden>') + '</div><dl>' + filas + '</dl><div class="par">' + (wa ? '<a class="bt" target="_blank" rel="noopener" href="https://wa.me/' + wa + '?text=' + encodeURIComponent(tr('Hola, los vi en Estudio Tango y quiero consultar por un show.')) + '">Contratar</a>' : igu ? '<a class="bt" target="_blank" rel="noopener" href="https://ig.me/m/' + igu + '">Escribirles por Instagram</a>' : /facebook\.com/i.test(web) ? '<a class="bt" target="_blank" rel="noopener" href="' + esc(web) + '">Escribirles por Facebook</a>' : em ? '<a class="bt" href="mailto:' + em + '">Mandarles un mail</a>' : '') + '<button class="bt dos" data-c="' + esc(x.id) + '">Compartir</button></div><div class="mots" data-x="' + esc(x.id) + '">' + (x.sm ? '<a class="bt dos" target="_blank" rel="noopener" href="https://ig.me/m/elmanijerotango">¿Es tuya? Escribinos</a>' : '<button class="bt dos" data-h="suya">¿Es tuya? Editala</button>') + '<button class="mal" data-h="mal">Avisar que algo está mal</button></div>';
    const d = $('#gu-ficha'); d.dataset.id = x.id; if (!d.open) d.showModal(); d.scrollTop = 0;
    if (x.mu) fetch(GAS_URL + '?action=gTemas&o=' + encodeURIComponent(x.id)).then(r => r.json()).then(r => { if (d.dataset.id !== x.id) return; const m = $('#gu-mus'); m.hidden = !r.l.length; m.innerHTML = '<h3>Su música</h3>' + porDisco(r.l); }).catch(() => { const m = $('#gu-mus'); if (m && d.dataset.id === x.id) m.innerHTML = '<p class="nota">No pudimos traer su música. Probá de nuevo en un rato.</p>'; });
  }

  // ── Subir la música: cada mp3 va derecho a donde vive la biblioteca de la radio ──
  let orq = '', archivos = [], subiendo = false;
  async function verMusica(id, b) {
    const x = ((mio && (mio.todo || mio.l)) || datos).find(z => z.id === id) || datos.find(z => z.id === id);
    const r = await esperando(b, 'Un segundo…', () => pedir(Object.assign({ action: 'gMusica', cual: id }, pase())));
    if (!r.ok) return r.vencio ? otraVez(r.msj) : mostrarToast(r.msj);
    orq = id; archivos = []; const f = $('[data-p=musica]'); f.reset(); $('#gu-mn').hidden = true; if ($('#gu-ficha').open) $('#gu-ficha').close();
    listaMusica(r); paso('musica', x ? 'Música de ' + x.n : 'Música');
  }
  function listaMusica(r) {
    $('#gu-mq').textContent = r.sube ? (r.l.length ? 'Se escucha en su ficha. El Manijero elige qué suena también en la radio.' : 'Suban un disco completo o temas sueltos, en mp3. Se escuchan en su ficha, y El Manijero los puede sumar a la radio.') : 'La subida de música se abre muy pronto. Mientras tanto, su video ya se ve en la ficha.';
    $('[data-p=musica] .bt.oro').hidden = !r.sube;
    $('#gu-ml').innerHTML = porDisco(r.l, t => '<button type="button" class="mal" data-quitar="' + esc(t.id) + '">Quitar</button>');
  }
  function elegidos() {
    const f = $('[data-p=musica]'), L = [...f.mp3.files]; falta('');
    const mal = L.filter(a => !/\.mp3$/i.test(a.name) || a.size > 25 * 1048576); archivos = L.filter(a => !mal.includes(a)).slice(0, 40);
    $('#gu-mn').hidden = !archivos.length;
    $('#gu-mf').innerHTML = archivos.map((a, i) => { const n = a.name.replace(/\.mp3$/i, '').replace(/_/g, ' ').replace(/^\s*\d{1,3}\s*[-.)]*\s*/, '').trim() || a.name, g = /\bvals/i.test(n) ? 'Vals' : /\bmilonga\b/i.test(n) ? 'Milonga' : 'Tango'; return '<div class="nt" data-n="' + i + '"><input aria-label="Nombre del tema" required maxlength="80" value="' + esc(n) + '"><select aria-label="Género">' + ['Tango', 'Vals', 'Milonga'].map(o => '<option' + (o === g ? ' selected' : '') + '>' + o + '</option>').join('') + '</select><p class="nota" role="status"></p></div>'; }).join('');
    f.querySelector('.ppal').textContent = archivos.length > 1 ? 'Subir ' + archivos.length + ' temas' : 'Subir el tema';
    if (mal.length) falta((mal.length > 1 ? mal.length + ' archivos quedaron afuera' : 'Un archivo quedó afuera') + ': tienen que ser mp3 de hasta 25 MB.');
  }
  const mandar = (url, d, va) => new Promise((si, no) => { const x = new XMLHttpRequest(); x.open('POST', url); x.upload.onprogress = e => { if (e.lengthComputable) va(e.loaded / e.total); }; x.onload = () => { try { const j = JSON.parse(x.responseText); x.status < 300 ? si(j) : no(j); } catch (e) { no(e); } }; x.onerror = no; x.send(d); });
  async function subirMusica(e) {
    e.preventDefault(); if (subiendo) return; subiendo = true; falta('');
    const f = $('[data-p=musica]'), b = f.querySelector('.ppal'), era = b.textContent, cual = orq; let mal = 0, corte = '', ult = null; b.disabled = f.mp3.disabled = true;
    const quedate = ev => { ev.preventDefault(); }; addEventListener('beforeunload', quedate);
    for (const u of $('#gu-mf').querySelectorAll('.nt:not(.ya)')) {
      const est = u.querySelector('.nota'), a = archivos[+u.dataset.n]; b.textContent = 'Subiendo, no cierres…';
      try {
        est.textContent = 'Preparando…'; const p = await pedir(Object.assign({ action: 'gFirma', cual }, pase()));
        if (!p.ok) { corte = p.msj; if (p.vencio) quien = {}; est.textContent = ''; break; }
        const d = new FormData(); Object.entries(p.campos).forEach(c => d.append(c[0], c[1])); d.append('file', a);
        const j = await mandar(p.url, d, k => { est.textContent = 'Subiendo ' + Math.round(k * 100) + '%'; }); est.textContent = 'Guardando…';
        const r = await pedir(Object.assign({ action: 'gTema', cual, pid: j.public_id, ver: j.version, s: j.duration || 0, t: u.querySelector('input').value.trim(), g: u.querySelector('select').value, d: f.disco.value.trim(), y: f.anio.value.trim(), permiso: 1 }, pase()));
        if (!r.ok) throw r; ult = r; u.classList.add('ya'); est.textContent = 'Listo';
      } catch (x) { mal++; est.textContent = x && x.msj ? x.msj : 'No se pudo subir.'; }
    }
    removeEventListener('beforeunload', quedate); subiendo = false; b.disabled = f.mp3.disabled = false; b.textContent = era;
    if (ult && orq === cual) listaMusica(ult); if (ult) traer();
    if (corte) return quien.ses || quien.llave ? falta(corte) : otraVez(corte);
    if (mal) { b.textContent = 'Probar de nuevo'; return falta(mal > 1 ? mal + ' temas no se pudieron subir.' : 'Un tema no se pudo subir.'); }
    f.reset(); archivos = []; $('#gu-mn').hidden = true; $('#gu-mq').textContent = '¡Gracias por la música! Ya se escucha en su ficha.'; $('#gu-pub').scrollTop = 0;
  }
  async function quitarTema(b) {
    if (!b.dataset.si) { b.dataset.si = 1; b.textContent = '¿Seguro?'; return; }
    const r = await esperando(b, '…', () => pedir(Object.assign({ action: 'gQuitarTema', cual: orq, tema: b.dataset.quitar }, pase())));
    if (!r.ok) return r.vencio ? otraVez(r.msj) : falta(r.msj); pararTema(); listaMusica(r); traer();
  }
  // En el panel: la música nueva, por orquesta. Suena en la radio solo lo que el dueño suma
  function nuevas(l) {
    const o = {}; (l || []).forEach(t => { (o[t.o] = o[t.o] || []).push(t); });
    return Object.entries(o).map(([n, v]) => '<div class="mio nueva"><span class="tip">Música nueva</span><h3>' + esc(n) + '</h3>' + porDisco(v, t => '<input type="checkbox" checked aria-label="Elegir ' + esc(t.t) + '" value="' + esc(t.id) + '">') + '<div class="bs"><button class="bt" data-sumar="1">Sumar a la radio</button><button class="bt dos" data-sumar="0">Dejar solo en su ficha</button></div></div>').join('');
  }
  async function sumar(b) {
    const temas = [...b.closest('.mio').querySelectorAll('input:checked')].map(i => i.value), si = b.dataset.sumar === '1'; if (!temas.length) return mostrarToast('Marcá al menos un tema.');
    const r = await esperando(b, 'Un segundo…', () => pedir(Object.assign({ action: 'gSumar', temas, si }, pase())));
    if (!r.ok) return r.vencio ? otraVez(r.msj) : mias(mio, r.msj);
    pararTema(); mias(r, si ? (temas.length > 1 ? temas.length + ' temas ya son' : 'El tema ya es') + ' parte de la radio.' : 'Quedaron solo en su ficha.');
  }

  // ── Publicar ──
  const PASOS = ['datos', 'mail', 'codigo', 'mis', 'musica'];
  function paso(p, titulo) { PASOS.forEach(q => { $('[data-p=' + q + ']').hidden = q !== p; }); const d = $('#gu-pub'); d.classList.toggle('clara', p === 'mail' || p === 'codigo'); if (titulo) $('#gu-pt').textContent = titulo; $$('.falta').forEach(f => { f.textContent = ''; }); if (!d.open) d.showModal(); d.scrollTop = 0; }
  function falta(t) { const p = $('#gu-pub form:not([hidden]) .falta'); if (p) { p.textContent = t || ''; if (t) p.scrollIntoView({ block: 'center' }); } }
  function campos() { const k = $('[data-p=datos]').k.value; const ag = tiene('agenda', k), m = $('[data-p=datos]').modo.value;
    $$('[data-v]').forEach(e => { e.hidden = !tiene(e.dataset.v, k) || (ag && !!e.dataset.modo && e.dataset.modo !== m); });
    const o = k === 'o'; $('#gu-que').hidden = o && deOrq(); $('[data-p=datos]').l.required = tiene('lugar', k); const vivo = k === 'v'; $('#gu-lw').textContent = vivo ? 'Link para verlo' : 'Instagram o web'; $('[data-p=datos]').ig.required = vivo; $('[data-p=datos]').ig.maxLength = vivo ? 190 : 80; $('[data-p=datos]').v1.required = o;
    $('#gu-ln').textContent = o ? 'Nombre de la orquesta' : 'Nombre'; $('#gu-lf').textContent = o ? 'Foto de la orquesta' : 'Flyer o foto';
    $('#gu-h1').textContent = k === 'f' ? 'Comienza a las' : 'Desde las'; $('#gu-h2').textContent = k === 'f' ? 'Cierra a las' : 'Hasta las';
    if (ag && m === 'fs') almanaque(); }
  // Los días puntuales se marcan en un calendario. fx: [día, desde, hasta]; sin hora propia, vale la de todos
  let fx = [], mesA = 0; const TOPE = 30;
  function almanaque() {
    const f = $('[data-p=datos]'), h = hoy(), p = new Date(h.getFullYear(), h.getMonth() + mesA, 1), fin = new Date(p.getFullYear(), p.getMonth() + 1, 0).getDate(), n = p.toLocaleDateString(LOC, { month: 'long', year: 'numeric' }), fut = fx.filter(z => z[0] >= iso(h)).sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1])), ds = [...new Set(fut.map(z => z[0]))];
    let c = ''; for (let i = 1; i <= fin; i++) { const d = new Date(p.getFullYear(), p.getMonth(), i), k = iso(d); c += '<button type="button" data-fe="' + k + '" aria-pressed="' + ds.includes(k) + '" aria-label="' + corta(k) + '"' + (d < h ? ' disabled' : '') + (i === 1 ? ' style="grid-column:' + ((d.getDay() + 6) % 7 + 1) + '"' : '') + '>' + i + '</button>'; }
    $('#gu-fs').innerHTML = '<div class="mes"><button type="button" data-va="-1" aria-label="Mes anterior"' + (mesA ? '' : ' disabled') + '>‹</button><h4>' + n[0].toUpperCase() + n.slice(1) + '</h4><button type="button" data-va="1" aria-label="Mes siguiente"' + (mesA < 12 ? '' : ' disabled') + '>›</button></div><div class="sm">' + [1, 2, 3, 4, 5, 6, 0].map(i => '<span>' + DIAS[i] + '</span>').join('') + c + '</div>';
    $('#gu-fr').innerHTML = ds.length ? '<b>' + (ds.length === 1 ? '1 día' : tr('{n} días', ds.length)) + '</b>: ' + ds.map(corta).join(', ') + '.' : 'Todavía no marcaste ninguno.';
    $('#gu-fo').hidden = !ds.length; $('#gu-fl').hidden = !f.otro.checked || !ds.length;
    if (f.otro.checked) $('#gu-fl').innerHTML = fut.map(z => { const i = fx.indexOf(z), rep = fut.filter(w => w[0] === z[0]).length > 1; return '<div class="una" data-n="' + i + '"><h4>' + corta(z[0]) + '</h4><label>Desde las<input type="time" data-h="1" value="' + esc(z[1] || f.h1.value) + '"></label><label>Hasta las<input type="time" data-h="2" value="' + esc(z[2] == null ? f.h2.value : z[2]) + '"></label><button type="button" class="mal" data-' + (rep ? 'saca' : 'suma') + '>' + (rep ? 'Quitar este horario' : 'Sumar otro horario ese día') + '</button></div>'; }).join('');
  }
  function marcarDia(e) {
    const b = e.target.closest('button'); if (!b) return; falta('');
    if (b.dataset.va) { mesA += +b.dataset.va; almanaque(); const q = $('#gu-fs [data-va="' + b.dataset.va + '"]'); (q.disabled ? $('#gu-fs [data-va]:not(:disabled)') : q).focus({ preventScroll: true }); return; }
    const k = b.dataset.fe; if (!k) return;
    if (fx.some(z => z[0] === k)) fx = fx.filter(z => z[0] !== k); else { if (fx.filter(z => z[0] >= iso(hoy())).length >= TOPE) return mostrarToast('Entran hasta 30 días por vez.'); fx.push([k, '', null]); }
    almanaque(); $('#gu-fs [data-fe="' + k + '"]').focus({ preventScroll: true });
  }
  function otroHorario(e) {
    const b = e.target.closest('button'); if (!b) return; const n = +b.closest('.una').dataset.n;
    if ('saca' in b.dataset) fx.splice(n, 1); else { if (fx.length >= TOPE) return mostrarToast('Entran hasta 30 días por vez.'); const f = $('[data-p=datos]'); fx[n][1] = fx[n][1] || f.h1.value; const h = fx[n][2] || f.h2.value; fx.push([fx[n][0], h > fx[n][1] ? h : fx[n][1], '']); }
    almanaque();
  }
  function verPrevia(src) { const i = $('.prev'); i.hidden = !src; if (src) i.src = src; }
  function limpiar() { const f = $('[data-p=datos]'); f.reset(); f.ciudad = null; $('#gu-pc').setCustomValidity(''); fotoNueva = ''; editando = null; repite = null; listo = null; avisado = false; sinOlvido(); fx = []; mesA = 0; verPrevia(''); $('#gu-wa').textContent = ''; campos(); f.querySelector('.ppal').textContent = 'Publicar'; }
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
  async function leerDatos() {
    const f = $('[data-p=datos]'), k = f.k.value, v = n => f[n].value.trim(), d = { k, n: v('n'), l: tiene('lugar', k) ? v('l') : '', wa: v('wa'), ig: v('ig'), b: v('b') }, c = f.ciudad;
    if (!c) return falta('Elegí la ciudad de la lista.');
    Object.assign(d, { c: c.n, p: c.p, y: c.y, x: c.x });
    if (tiene('agenda', k) && f.modo.value === 'fs') {
      const vig = fx.filter(z => z[0] >= iso(hoy())); d.fs = (vig.length ? vig : fx).map(z => [z[0], z[1] || v('h1'), z[2] == null ? v('h2') : z[2]]);
      if (!d.fs.length) return falta('Marcá en el calendario al menos un día.');
      if (d.fs.some(z => !z[1])) return falta('Falta el horario.');
    } else if (tiene('agenda', k)) { d.w = [...f.querySelectorAll('[name=w]:checked')].map(i => +i.value); d.h1 = v('h1'); d.h2 = v('h2'); if (!d.w.length) return falta('Elegí al menos un día.'); if (!d.h1) return falta('Falta el horario.'); }
    if (tiene('festival', k)) { d.desde = v('desde'); d.hasta = v('hasta') || d.desde; if (!d.desde || d.hasta < d.desde || d.hasta < iso(hoy())) return falta('Revisá las fechas de inicio y de fin.'); d.h1 = v('h1'); d.h2 = v('h2'); if (!d.h1) return falta('Falta la hora de comienzo.'); }
    if (tiene('milonga', k)) { d.a = f.a.checked; d.j = v('j'); }
    if (tiene('show', k)) d.cena = f.cena.checked;
    if (tiene('clase', k)) d.niv = v('niv');
    if (tiene('local', k)) d.at = v('at');
    if (tiene('tienda', k)) d.env = f.env.checked;
    if (tiene('precio', k)) d.g = v('g');
    if (k === 'o') {
      d.l = ''; d.fo = v('fo'); d.vi = +v('vi'); d.vs = [v('v1'), v('v2')].filter(Boolean).map(u => /^https?:\/\//i.test(u) ? u.replace(/^http:/i, 'https:') : 'https://' + u);
      if (!d.vs.length || d.vs.some(u => !/^https:\/\/[\w-]+(\.[\w-]+)+\/\S+$/.test(u))) return falta('Revisá el link del video: copialo entero desde YouTube.');
    }
    if (k === 'v' && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(d.ig) && !/^@[\w.]{2,30}$/.test(d.ig)) return falta('Poné el link donde se ve la transmisión.');
    const lib = await traerTel(); if (!lib) return falta('Se cortó la conexión. Probá de nuevo.');
    d.wa = numero(d.wa, d.p, lib); if (!d.wa) return falta('Revisá el WhatsApp: va completo, con código de área. Si es de otro país, empezá con + y el código.');
    return d;
  }
  async function enviarDatos(e) {
    e.preventDefault(); falta('');
    const b = $('[data-p=datos] .ppal'); if (b.disabled) return;
    const d = await leerDatos(); if (!d) return;
    if (!editando) {
      // Precio y DJ no son obligatorios: se avisa una sola vez
      const f = $('[data-p=datos]'), no = [tiene('precio', d.k) && !d.g && 'g', tiene('milonga', d.k) && !d.j && 'j'].filter(Boolean);
      if (no.length && !avisado) {
        avisado = true; const o = $('.olvido'); o.querySelector('p').textContent = no.length > 1 ? 'Te falta el precio y quién pasa música. Es lo que más preguntan.' : no[0] === 'g' ? 'Te falta el precio. Es lo primero que preguntan.' : 'Te falta quién pasa música. Muchos eligen por el DJ.';
        o.dataset.va = no[no.length - 1]; o.hidden = false; f.querySelector('.ppal').hidden = true; o.scrollIntoView({ block: 'center' }); return;
      }
      sinOlvido();
      listo = { datos: d, foto: fotoNueva, fotoDe: fotoNueva ? '' : repite || '' };
      if (!quien.ses) return pedirMail('publicar');
      const r = await esperando(b, 'Publicando…', () => pedir(Object.assign({ action: 'gPublicar', ses: quien.ses, de: guardado('gu_de') || (mio && mio.l[0] && mio.l[0].de) || 'Estudio Tango' }, listo)));
      return r.ok ? salio(r) : r.vencio ? (quien = {}, pedirMail('publicar', r.msj)) : falta(r.msj);
    }
    const id = editando, r = await esperando(b, 'Guardando…', () => pedir(Object.assign({ action: 'gCambiar', que: 'editar', cual: id, datos: d, foto: fotoNueva }, pase())));
    if (!r.ok) return r.vencio ? otraVez(r.msj) : falta(r.msj);
    limpiar(); mias(r, 'Cambios guardados.'); traer();
  }
  function sinOlvido() { $('.olvido').hidden = true; $('[data-p=datos] .ppal').hidden = false; }
  const pase = () => quien.ses ? { ses: quien.ses } : { id: quien.id, llave: quien.llave };
  // Nunca hay clave: cada vez que publica o entra a lo suyo, un código al mail
  function pedirMail(para, nota) {
    destino = para; const f = $('[data-p=mail]'), pub = para === 'publicar';
    f.querySelector('p').textContent = pub ? 'Ya está todo cargado. Para que salga, confirmá tu mail.' : suya ? 'Poné el mail de la organización y te mandamos un código para entrar.' : 'Poné el mail con el que publicaste y te mandamos un código.';
    f.querySelectorAll('.solo-pub').forEach(x => { x.hidden = !pub; }); f.de.required = pub;
    f.mail.value = f.mail.value || guardado('gu_mail') || ''; f.de.value = f.de.value || guardado('gu_de') || '';
    paso('mail', pub ? 'Último paso' : suya ? 'Editar' : 'Mis publicaciones'); if (nota) falta(nota);
  }
  function otraVez(m) { quien = {}; pedirMail('mis', m); }
  async function mandarCodigo() {
    const f = $('[data-p=mail]'), mail = f.mail.value.trim().toLowerCase(); falta('');
    const r = await esperando(f.querySelector('.bt'), 'Enviando…', () => pedir({ action: 'gCodigo', mail, para: destino }));
    if (r.lleno && destino !== 'mis') { // hoy no quedan mails: se guarda y la confirma mañana desde el mail
      const e = await esperando(f.querySelector('.bt'), 'Guardando…', () => pedir({ action: 'gEspera', mail, de: f.de.value.trim(), datos: listo.datos, foto: listo.foto }));
      if (!e.ok) return falta(e.msj);
      guardar('gu_mail', mail); guardar('gu_de', f.de.value.trim()); limpiar();
      $('[data-p=mis]').innerHTML = '<p class="tip" role="status">Ya la guardamos, no hace falta cargarla de nuevo.</p><p>Hoy hubo muchas publicaciones. Mañana te llega un mail a ' + esc(mail) + ' con un botón: lo tocás y sale en la guía.</p><button class="bt" data-h="salir">Listo</button>';
      return paso('mis', 'Falta un toque');
    }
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
      quien = { ses: r.ses }; return entro(r);
    }
    const r = await esperando(b, 'Publicando…', () => pedir({ action: 'gPublicar', mail, cod, de: m.de.value.trim(), datos: listo.datos, foto: listo.foto, fotoDe: listo.fotoDe }));
    if (!r.ok) return falta(r.msj);
    salio(r);
  }
  function salio(r) {
    limpiar(); $('#gu-pub').close(); datos.push(r.x); if (r.ses) quien = { ses: r.ses };
    const o = r.x.k === 'o'; if (o !== deOrq()) { modo = o ? 'orquestas' : 'guia'; vestir(); history.replaceState({ guia: modo }, '', location.pathname + location.search + '#' + modo); Recorrido.ir(modo); }
    F.grupo = Object.keys(GRUPOS).find(g => GRUPOS[g][r.x.k]); F.tipo = o ? '' : r.x.k; sale = ''; $('#gu-q').value = '';
    if (r.x.w || r.x.fs) { const n = [0, 1, 2, 3, 4, 5, 6].find(i => seHace(r.x, iso(mas(i)))); F.dia = n === undefined ? MAS : n; }
    ir({ n: r.x.c, p: r.x.p, y: r.x.y, x: r.x.x }, o ? 'mundo' : 100);
    abrirFicha(r.x.id, (o ? 'Listo, la orquesta ya está publicada.' : 'Listo, ya está en la guía.') + ' Para cambiarla o borrarla, entrá a “Mis publicaciones” con tu mail.' + (r.sinFoto ? ' La foto no se pudo guardar: probá subirla desde “Mis publicaciones”.' : ''));
  }

  // ── Mis publicaciones y el panel del dueño ──
  let mio = null, suya = ''; // suya: la ficha desde la que tocó "¿Es tuya? Editala"
  function tarjeta(x, panel, av) {
    const h = !panel && (x.w || x.fs) && seHace(x, iso(hoy())), no = nos(x).includes(iso(hoy())), sem = !panel && (x.w || x.fs), at = ' data-id="' + esc(x.id) + '"';
    return '<div class="mio' + (av ? ' av' : '') + '"><span class="tip">' + UNO[x.k] + '</span><h3>' + esc(x.n) + '</h3><p class="nota">' + esc(panel ? x.c + '. ' + x.mail : [cuando(x), x.l || x.c].filter(Boolean).join('. ')) + '</p>' + (panel ? '<p class="nota">' + esc(visitas(x.vis)) + (x.sc ? '. Sin confirmar' : '') + '</p>' : '') + (av ? '<p class="mot">' + MOTIVOS.filter(m => x.av.includes(m)).map(m => { const n = x.av.filter(a => a === m).length; return m + (n > 1 ? ' (' + n + ' avisos)' : ''); }).join('. ') + '</p>' : '')
      + (panel ? '' : sello(x) + (nos(x).length ? '<p class="mot">No se hace: ' + esc(verNos(x).replace(/\n/g, ', ').replace(', y ', ' y ')) + '</p>' : ''))
      + '<div class="bs">' + (!panel && x.w ? '<button class="bt" data-m="sigue"' + at + '>Sigue en pie</button>' : '') + (av ? '<button class="bt dos" data-m="bien" data-id="' + esc(x.id) + '">Está bien, dejarla</button>' : '') + (panel ? '' : '<button class="bt dos" data-m="editar" data-id="' + esc(x.id) + '">Editar</button><button class="bt dos" data-m="' + (x.k === 'o' ? 'musica' : 'repetir') + '" data-id="' + esc(x.id) + '">' + (x.k === 'o' ? 'Nuestra música' : 'Repetir en otra fecha o lugar') + '</button>') + (h ? '<button class="bt dos" data-m="' + (no ? 'sihoy' : 'nohoy') + '" data-id="' + esc(x.id) + '">' + (no ? 'Hoy sí se hace' : 'Hoy no se hace') + '</button>' : '') + (sem ? '<button class="bt dos" data-m="elegir"' + at + '>Fechas que no se hace</button>' : '') + '<button class="bt dos" data-m="borrar" data-id="' + esc(x.id) + '">Borrar</button></div><div class="cal" hidden></div></div>';
  }
  // Elegir las fechas en que no se hace: se ven solo los días en que se hace, mes por mes
  function calendario(b, x) {
    const c = b.closest('.mio').querySelector('.cal'); if (!c.hidden) { c.hidden = true; return; }
    const S = new Set(nos(x)); let meses = 3;
    const dibujar = () => {
      const fin = hoy(); fin.setMonth(fin.getMonth() + meses, 0); const ult = [...S].sort().pop(), M = {};
      for (let i = 0; i < 366; i++) { const d = mas(i), f = iso(d); if (!x.fs && d > fin && !(ult >= f)) break; if (seHace(x, f)) (M[f.slice(0, 7)] = M[f.slice(0, 7)] || []).push(f); }
      c.innerHTML = '<p>Tocá los días que no se hace. Si te arrepentís, tocalos de nuevo.</p>' + Object.entries(M).map(([m, l]) => { const n = new Date(l[0] + 'T00:00').toLocaleDateString(LOC, { month: 'long' }); return '<div class="mes"><h4>' + n[0].toUpperCase() + n.slice(1) + ' ' + m.slice(0, 4) + '</h4>' + (l.length > 1 ? '<button type="button" class="mal" data-mes="' + m + '">' + (l.every(f => S.has(f)) ? 'Ninguno' : 'Todo el mes') + '</button>' : '') + '</div><div class="fch">' + l.map(f => '<button type="button" data-fe="' + f + '" aria-pressed="' + S.has(f) + '" aria-label="' + corta(f) + '">' + DIAS[new Date(f + 'T00:00').getDay()] + '<b>' + +f.slice(8) + '</b></button>').join('') + '</div>'; }).join('')
        + (!x.fs && meses < 12 ? '<button type="button" class="mal" data-masmeses>Ver más meses</button>' : '') + '<button type="button" class="bt" data-m="fechas" data-id="' + esc(x.id) + '">Guardar fechas</button>';
      c.dataset.f = JSON.stringify([...S]);
    };
    c.onclick = e => {
      const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
      if (d.fe) { S.has(d.fe) ? S.delete(d.fe) : S.add(d.fe); }
      else if (d.mes) { const l = [...c.querySelectorAll('[data-fe^="' + d.mes + '"]')].map(z => z.dataset.fe), todo = l.every(f => S.has(f)); l.forEach(f => todo ? S.delete(f) : S.add(f)); }
      else if ('masmeses' in d) meses += 3; else return;
      dibujar(); const q = c.querySelector(d.fe ? '[data-fe="' + d.fe + '"]' : d.mes ? '[data-mes="' + d.mes + '"]' : '[data-masmeses]'); if (q) q.focus({ preventScroll: true });
    };
    dibujar(); c.hidden = false; c.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  // Entró desde una ficha: esa va primera, con lo que puede hacer
  function entro(r) {
    const id = suya, x = r.l.find(z => z.id === id); suya = ''; if (!id) return mias(r);
    if (x) r.l = [x, ...r.l.filter(z => z !== x)];
    mias(r, !x ? 'Esa publicación figura con otro mail.' : x.w ? 'Tocá Editar para sumar el flyer o cambiar algo. Si está todo bien, tocá Sigue en pie.' : 'Tocá Editar para sumar el flyer o cambiar algo.');
  }
  // Actividad de la radio, arriba de todo en el panel del dueño. Se actualiza sola cada 30 segundos mientras está a la vista
  let actQue = '', actReloj = 0, actCuantos = 25;
  function actividad(a) {
    const c = $('#gu-act'); if (!c) return;
    const hoy = new Date(Date.now() - 108e5).toISOString().slice(0, 10), D = a.dias, h = D[hoy] || {}, num = (n, t) => '<div><b>' + (n || 0) + '</b><span>' + t + '</span></div>', un = (n, x, y) => n + ' ' + (n === 1 ? x : y);
    const L = []; for (let i = 13; i >= 0; i--) { const d = new Date(Date.parse(hoy) - i * 864e5).toISOString().slice(0, 10); L.push([d, (D[d] || {}).e || 0, (D[d] || {}).o || 0]); } const max = Math.max(1, ...L.map(x => x[1]));
    const l = a.l.filter(x => !actQue || x.k === actQue), hora = t => { const d = new Date(t), z = { timeZone: 'America/Argentina/Buenos_Aires' }, dia = d.toLocaleDateString('en-CA', z); return (dia === hoy ? '' : dia.slice(8) + '/' + dia.slice(5, 7) + ' ') + d.toLocaleTimeString('es-AR', { ...z, hour: '2-digit', minute: '2-digit', hour12: false }); };
    const fila = x => '<li><time>' + hora(x.ts) + '</time><p>' + (x.k === 'PEDIDO' ? '<b>' + esc(x.u) + '</b> pidió <b>' + esc(x.m) + '</b>' + (x.x ? ', ' + esc(x.x) : '') : x.k === 'APP' ? 'Alguien se bajó la app (' + esc(x.m) + ')' : '<b>' + esc(x.u) + '</b> en el chat: ' + esc(x.m)) + '</p></li>';
    c.innerHTML = '<h3>Actividad de la radio</h3><div class="act-n">' + num(a.oy, 'escuchando ahora') + num(a.h24, 'escuchas en 24 hs') + num(a.d7, 'escuchas en 7 días') + num(h.p, 'pedidos hoy') + num(h.c, 'mensajes hoy') + num(h.a, 'bajaron la app hoy') + '</div>'
      + '<div class="act-b" role="img" aria-label="Escuchas por día, últimas dos semanas">' + L.map(x => '<div title="' + x[0] + ': ' + un(x[1], 'escucha', 'escuchas') + (x[2] ? ', hasta ' + x[2] + ' a la vez' : '') + '"><em>' + (x[1] || '') + '</em><i style="height:' + Math.round(x[1] / max * 60) + 'px"></i><span>' + Number(x[0].slice(8)) + '</span></div>').join('') + '</div>'
      + '<p class="nota">Cuántas veces tocaron Escuchar cada día.' + (h.o ? ' Hoy llegaron a ser ' + h.o + ' a la vez.' : '') + (a.espera ? ' En espera para sonar: ' + un(a.espera, 'pedido', 'pedidos') + '.' : '') + '</p>'
      + (a.top.length ? '<h4>Lo más pedido del mes</h4><ol class="act-t">' + a.top.map(x => '<li>' + esc(x[0]) + ' <span>' + un(x[1], 'vez', 'veces') + '</span></li>').join('') + '</ol>' : '')
      + '<h4>Lo último</h4><div class="act-f">' + [['', 'Todo'], ['PEDIDO', 'Pedidos'], ['CHAT', 'Chat'], ['APP', 'App']].map(x => '<button type="button" data-ac="' + x[0] + '" aria-pressed="' + (x[0] === actQue) + '">' + x[1] + '</button>').join('') + '</div>'
      + (l.length ? '<ul class="act-l">' + l.slice(0, actCuantos).map(fila).join('') + '</ul>' + (l.length > actCuantos ? '<button type="button" class="bt dos" data-ac="mas">Ver más</button>' : '') : '<p class="nota">Todavía no hay nada.</p>');
    c.setAttribute('data-no', '');
    c.onclick = function (e) { const b = e.target.closest('[data-ac]'); if (!b) return; if (b.dataset.ac === 'mas') actCuantos += 40; else { actQue = b.dataset.ac; actCuantos = 25; } actividad(a); };
    clearInterval(actReloj);
    actReloj = setInterval(async function () {
      if (!c.isConnected) return clearInterval(actReloj);
      if (document.hidden || !c.offsetWidth || !quien.ses) return;
      try { const r = await pedir({ action: 'gActividad', ses: quien.ses }); if (r.ok && c.isConnected) actividad(r.act); else if (!r.ok) clearInterval(actReloj); } catch (e) {}
    }, 30000);
  }
  function mias(r, aviso) {
    if (r.admin) try { localStorage.setItem('gu_dueno', '1'); } catch (e) {}
    mio = r; const c = $('[data-p=mis]'), A = r.admin ? r.todo.filter(x => x.av.length) : [];
    c.innerHTML = '<p class="nota">' + esc(r.mail) + '</p>' + (aviso ? '<p class="tip" role="status">' + esc(aviso) + '</p>' : '')
      + (r.act ? '<div id="gu-act"></div>' : '') + (r.admin ? nuevas(r.temas) : '') + (r.admin ? '<h3>' + (A.length ? 'Para revisar' : 'No hay avisos para revisar') + '</h3>' + A.map(x => tarjeta(x, 1, 1)).join('') : '')
      + (r.l.length ? (r.admin ? '<h3>Las tuyas</h3>' : '') + r.l.map(x => tarjeta(x)).join('') : r.admin ? '' : '<p>Con este mail no hay nada publicado.</p>')
      + (r.admin ? '<h3>Todo lo publicado</h3><p class="nota">' + [r.todo.filter(x => x.vis && x.vis.l).length + ' abiertas por su link', r.todo.filter(x => x.vis && x.vis.e).length + ' con el organizador adentro', r.todo.filter(x => !x.sc).length + ' confirmadas'].join(', ') + '. Esto lo ves solo vos.</p><label>Buscar<input type="search" id="gu-tq" placeholder="Nombre, ciudad o mail" autocomplete="off"></label><p class="nota" id="gu-tn"></p><div class="ls" id="gu-tl"></div>' : '');
    if (r.admin) { const mov = x => !x.vis ? '' : [x.vis.u, x.vis.e].sort().pop() || '', p = () => { const q = sin($('#gu-tq').value.trim()), L = r.todo.slice().sort((a, b) => mov(b).localeCompare(mov(a))).filter(x => !q || sin([x.n, x.c, pais(x.p), UNO[x.k], x.mail].join(' ')).includes(q)); $('#gu-tn').textContent = (L.length === 1 ? '1 publicación' : L.length + ' publicaciones') + ', lo que se movió último primero'; $('#gu-tl').innerHTML = L.slice(0, 100).map(x => tarjeta(x, 1)).join(''); }; $('#gu-tq').addEventListener('input', p); p(); }
    if (r.act) actividad(r.act);
    paso('mis', r.admin ? 'Tu panel' : 'Mis publicaciones');
  }
  function editar(x, copia) {
    limpiar(); if (copia) repite = x.id; else editando = x.id; const f = $('[data-p=datos]');
    f.k.value = x.k; f.modo.value = x.fs ? 'fs' : 'w';
    campos();
    ['n', 'l', 'wa', 'ig', 'b', 'h1', 'h2', 'desde', 'hasta', 'j', 'at', 'g', 'fo'].forEach(k => { f[k].value = x[k] || ''; });
    if (x.fs) { // la hora que más se repite es la de todos
      const m = {}; x.fs.forEach(z => { const k = z[1] + '|' + (z[2] || ''); m[k] = (m[k] || 0) + 1; }); const [a, b] = Object.keys(m).sort((p, q) => m[q] - m[p])[0].split('|');
      f.h1.value = a; f.h2.value = b; fx = copia ? [] : x.fs.map(z => z[1] === a && (z[2] || '') === b ? [z[0], '', null] : [z[0], z[1], z[2] || '']); f.otro.checked = fx.some(z => z[1]);
      const p = quedan(x)[0]; if (!copia && p) { const h = hoy(), d = new Date(p[0] + 'T00:00'); mesA = Math.min(12, (d.getFullYear() - h.getFullYear()) * 12 + d.getMonth() - h.getMonth()); } almanaque();
    }
    f.vi.value = x.vi || 0; f.v1.value = (x.vs || [])[0] || ''; f.v2.value = (x.vs || [])[1] || '';
    if (x.niv) f.niv.value = x.niv; f.a.checked = !!x.a; f.cena.checked = !!x.cena; f.env.checked = !!x.env;
    f.querySelectorAll('[name=w]').forEach(i => { i.checked = !!x.w && x.w.includes(+i.value); });
    f.ciudad = { n: x.c, p: x.p, y: x.y, x: x.x }; $('#gu-pc').value = ciudadIdi(x.c, x.p) + ', ' + pais(x.p);
    if (x.f) verPrevia(foto(x.f, 600)); verWa();
    if (copia) { f.desde.value = f.hasta.value = ''; f.querySelector('button.ppal').textContent = 'Publicar'; paso('datos', 'Repetir'); return; }
    f.querySelector('button.ppal').textContent = 'Guardar cambios'; paso('datos', 'Editar');
  }
  async function hacer(b) {
    const que = b.dataset.m, id = b.dataset.id;
    if (que === 'musica') return verMusica(id, b);
    if (que === 'editar' || que === 'repetir') return editar(mio.l.find(x => x.id === id), que === 'repetir');
    if (que === 'elegir') return calendario(b, mio.l.find(x => x.id === id));
    if (que === 'borrar' && !b.dataset.si) { b.dataset.si = 1; b.textContent = '¿Seguro? Borrar'; b.classList.add('seguro'); return; }
    const x = (mio.todo || mio.l).find(z => z.id === id), hy = iso(hoy()), fe = que === 'nohoy' ? nos(x).concat(hy) : que === 'sihoy' ? nos(x).filter(d => d !== hy) : que === 'fechas' ? JSON.parse(b.closest('.cal').dataset.f) : null,
      r = await esperando(b, 'Un segundo…', () => pedir(Object.assign({ action: 'gCambiar', que: fe ? 'fechas' : que, cual: id, dias: fe || undefined }, pase())));
    if (!r.ok) return r.vencio ? otraVez(r.msj) : mias(mio, r.msj);
    mias(r, que === 'borrar' ? x.n + ' ya no está publicada.' : que === 'nohoy' ? 'Listo, la guía avisa que hoy no se hace.' : que === 'sihoy' ? 'Listo, hoy se hace.' : que === 'fechas' ? (fe.length ? 'Listo, la guía avisa que esos días no se hace.' : 'Listo, no queda ninguna fecha suspendida.') : que === 'sigue' ? x.n + ' figura como confirmada hoy.' : x.n + ' queda publicada.'); traer();
  }
  async function entrarConLlave(id, llave) {
    paso('mis', 'Mis publicaciones'); $('[data-p=mis]').innerHTML = '<p>Entrando…</p>';
    const r = await pedir({ action: 'gEntrar', id, llave });
    if (!r.ok) return otraVez(r.msj);
    quien = { id, llave }; mias(r);
  }

  async function confirmarLlave(id, llave) {
    paso('mis', 'Tu publicación'); $('[data-p=mis]').innerHTML = '<p>Publicando…</p>';
    const r = await pedir({ action: 'gConfirmar', id, llave });
    if (!r.ok) { $('[data-p=mis]').innerHTML = '<p>' + esc(r.msj) + '</p>'; return; }
    datos = datos.filter(x => x.id !== r.x.id); salio(r);
  }

  // ── Botones ──
  function tocar(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.g) { F.grupo = d.g; F.tipo = ''; pintar(); } else if ('s' in d) { F.tipo = d.s; pintar(); } else if (d.d) { F.dia = d.d === MAS ? MAS : +d.d; pintar(); }
    else if ('sale' in d) { sale = d.sale; pintar(); } else if (d.tema) tocarTema(b); else if (d.quitar) quitarTema(b); else if (d.sumar) sumar(b);
    else if (d.yt) { pararTema(); callarRadio(); b.outerHTML = '<iframe class="vid" src="https://www.youtube-nocookie.com/embed/' + d.yt + '?autoplay=1&playsinline=1&rel=0" title="Video de la orquesta" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>'; }
    else if (d.i) abrirFicha(d.i); else if (d.c) compartir(d.c); else if (d.m) hacer(b);
    else if (d.mo) { const c = b.closest('.mots'), id = c.dataset.x; c.innerHTML = '<p class="nota">Enviando…</p>'; pedir({ action: 'gAvisar', id, motivo: +d.mo }).then(r => { c.innerHTML = '<p class="tip" role="status">' + esc(r.ok ? 'Gracias, El Manijero lo va a mirar.' : r.msj) + '</p>'; }); }
    else ({
      cerrar, ubicar, salir: () => b.closest('dialog').close(),
      ampliar: () => { F.km = 'mundo'; $('#gu-km').value = 'mundo'; $('#gu-q').value = ''; pintar(); encuadre(); },
      publicar: () => { suya = ''; const f = $('[data-p=datos]'); if (editando || repite || (f.k.value === 'o') !== deOrq()) { limpiar(); f.k.value = deOrq() ? 'o' : 'm'; } campos(); f.querySelector('.ppal').textContent = 'Publicar'; paso('datos', deOrq() ? 'Sumar mi orquesta' : 'Publicar en la guía'); },
      amias: () => { if (subiendo) return falta('Todavía se está subiendo.'); if (mio && quien.ses) mias(mio); else pedir(Object.assign({ action: 'gEntrar' }, pase())).then(r => r.ok ? mias(r) : otraVez(r.msj)); },
      suya: () => { const id = b.parentElement.dataset.x; $('#gu-ficha').close(); suya = id; if (!quien.ses) return pedirMail('mis'); paso('mis', 'Mis publicaciones'); $('[data-p=mis]').innerHTML = '<p>Entrando…</p>'; pedir({ action: 'gEntrar', ses: quien.ses }).then(r => r.ok ? entro(r) : otraVez(r.msj)); },
      mias: () => (suya = '', quien.ses) ? pedir({ action: 'gEntrar', ses: quien.ses }).then(r => r.ok ? mias(r) : otraVez(r.msj)) : pedirMail('mis'),
      atras: () => paso('datos'), completar: () => { const i = $('[data-p=datos]')[$('.olvido').dataset.va]; sinOlvido(); i.focus({ preventScroll: true }); i.scrollIntoView({ block: 'center' }); }, igual: () => { sinOlvido(); $('[data-p=datos]').requestSubmit(); }, otro: () => pedirMail(destino),
      mal: () => { b.parentElement.innerHTML = '<p>¿Qué pasa?</p>' + MOTIVOS.map((m, i) => '<button class="bt dos" data-mo="' + i + '">' + m + '</button>').join(''); }
    }[d.h] || (() => {}))();
  }

  // ── El mapa con calles: un cartelito con la hora por publicación; al tocarlo sale su tarjeta. Las calles vienen de OpenStreetMap (OpenFreeMap) ──
  const traerJs = (u, listo) => listo() ? Promise.resolve() : new Promise((si, no) => { const s = document.createElement('script'); s.src = u; s.onload = si; s.onerror = no; document.head.append(s); });
  async function calles() {
    const el = $('.mapa'), caja = document.createElement('div'), tj = el.querySelector('.tarj'), gr = el.querySelector('[data-z=g]'), me = $('#gu-me');
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'guia/calles/maplibre-gl.css'; document.head.append(css);
    const [est] = await Promise.all([fetch('https://tiles.openfreemap.org/styles/bright').then(r => { if (!r.ok) throw 0; return r.json(); }), traerJs('guia/calles/maplibre-gl.js', () => window.maplibregl)]);
    caja.className = 'calles'; el.classList.add('con-calles'); el.prepend(caja);
    let mp; try {
      mp = new maplibregl.Map({ container: caja, style: vestirCalles(est), center: [yo.x, yo.y], zoom: 10, minZoom: .6, maxZoom: 18, dragRotate: false, pitchWithRotate: false, attributionControl: { compact: true }, cooperativeGestures: true, fadeDuration: 0,
        locale: { 'CooperativeGesturesHandler.WindowsHelpText': tr('Para acercar, usá Ctrl y la rueda'), 'CooperativeGesturesHandler.MacHelpText': tr('Para acercar, usá ⌘ y la rueda'), 'CooperativeGesturesHandler.MobileHelpText': tr('Mové el mapa con dos dedos') } });
    } catch (e) { caja.remove(); el.classList.remove('con-calles'); throw e; }
    mp.touchZoomRotate.disableRotation(); mp.keyboard.disableRotation();
    el.querySelector(':scope > canvas').hidden = true; $('#gu-mk').hidden = true; me.textContent = ''; gr.hidden = false;
    let pines = [], elegido = '', cola = 0, armado = false;
    const cerrarT = () => { tj.hidden = true; elegido = ''; caja.querySelectorAll('.pin.on').forEach(p => p.classList.remove('on')); };
    function tarjetas(L, pin) {
      cerrarT(); elegido = L[0].x.id; if (pin) pin.classList.add('on');
      tj.innerHTML = '<button type="button" class="ce" aria-label="Cerrar">×</button><div class="tls">' + L.map(({ x, no, dia }) => '<button type="button" class="tl' + (no ? ' no' : '') + '" data-id="' + esc(x.id) + '">' + flyer(x, 240) + '<span class="td"><b>' + esc(x.n) + '</b><span>' + esc(cuando(x, dia)) + '</span><small>' + esc(x.l || ciudadIdi(x.c, x.p)) + '</small>' + (no ? '<em>No se hace</em>' : '<em>Ver más</em>') + '</span></button>').join('') + '</div>';
      tj.hidden = false;
    }
    tj.addEventListener('click', e => { if (e.target.closest('.ce')) return cerrarT(); const b = e.target.closest('.tl'); if (b) abrirFicha(b.dataset.id); });
    const mismo = L => { const a = L[0].x; return L.every(z => Math.abs(z.x.y - a.y) < .0004 && Math.abs(z.x.x - a.x) < .0004); };
    const rotulo = x => '★ ' + x.n.replace(/ Tango Club$/i, ''), subir = (q, v = [0, 0]) => { if (String(q.v || [0, 0]) === String(v)) return; q.v = v; q.m.setOffset(v); q.b.classList.toggle('sube', !v[0] && v[1] < 0); q.b.classList.toggle('baja', !v[0] && v[1] > 0); };
    function poner() {
      cola = 0; const G = [];
      enMapa.forEach(z => { const p = mp.project([z.x.x, z.x.y]), g = !z.x.des && G.find(h => !h.l[0].x.des && Math.abs(h.p.x - p.x) < 46 && Math.abs(h.p.y - p.y) < 34); if (g) g.l.push(z); else G.push({ p, l: [z] }); });
      // La destacada nunca tapa a las demás: si hay un número u otro pin en su lugar, sube (o baja) como un cartelito
      G.forEach(g => { if (!g.l[0].x.des) return; const an = 16 + rotulo(g.l[0].x).length * 4.7, la = Math.round(an + 26);
        const pisa = ([a, b]) => G.filter(h => h !== g && Math.abs(h.p.x + (h.v ? h.v[0] : 0) - g.p.x - a) < an + (h.l[0].x.des ? an : h.l.length > 1 ? 21 : 44) && Math.abs(h.p.y + (h.v ? h.v[1] : 0) - g.p.y - b) < 40).length;
        const van = [[0, 0], [0, -46], [0, 46], [la, 0], [-la, 0], [la, -46], [-la, -46], [la, 46], [-la, 46], [0, -88], [0, 88]], n = van.map(pisa); g.v = van[n.indexOf(Math.min(...n))]; });
      const eran = new Map(pines.map(q => [q.k, q])); pines = G.map(g => {
        const k = g.l.map(z => z.x.id + (z.no ? '-' : '') + z.h).join(); if (eran.has(k)) { const q = eran.get(k); eran.delete(k); subir(q, g.v); return q; }
        const b = document.createElement('button'), n = g.l.length, una = g.l[0], dice = n > 1 ? g.l.slice(0, 4).map(z => z.x.n).join(', ') : una.x.n + (una.h ? ', ' + una.h : '');
        b.type = 'button'; b.className = 'pin' + (n > 1 ? ' gr' : '') + (g.l.every(z => z.no) ? ' no' : '') + (g.l.some(z => z.x.id === elegido) ? ' on' : '') + (una.x.des ? ' des' : ''); b.textContent = n > 1 ? n : una.x.des ? rotulo(una.x) : una.h || UNO[una.x.k];
        b.addEventListener('click', e => { e.stopPropagation(); if (n === 1 || mismo(g.l) || mp.getZoom() > 16.5) return tarjetas(g.l, b); cerrarT(); const c = new maplibregl.LngLatBounds(); g.l.forEach(z => c.extend([z.x.x, z.x.y])); mp.fitBounds(c, { padding: 70, maxZoom: 17 }); });
        const m = new maplibregl.Marker({ element: b, anchor: 'center' }).setLngLat([una.x.x, una.x.y]).addTo(mp); b.setAttribute('aria-label', dice); const q = { k, m, b }; subir(q, g.v); return q;
      });
      eran.forEach(q => q.m.remove());
    }
    const pide = () => { cola = cola || requestAnimationFrame(poner); };
    mp.on('zoom', pide); mp.on('moveend', pide); mp.on('click', cerrarT);
    const encajar = (L, mx) => { const c = new maplibregl.LngLatBounds(); L.forEach(q => c.extend(q)); mp.fitBounds(c, { padding: { top: 84, bottom: 40, left: 45, right: 45 }, maxZoom: mx || 14, duration: armado ? 600 : 0 }); };
    marcas = () => { pide(); encuadre(); };
    encuadre = () => {
      cerrarT(); const L = enMapa.filter(z => F.km === 'mundo' || z.x.p === yo.p).map(z => [z.x.x, z.x.y]);
      if (F.km === 'mundo' || F.km === 'pais') return L.length ? encajar(L) : mp.easeTo({ center: [yo.x, yo.y], zoom: F.km === 'mundo' ? 1 : 10 });
      const d = +F.km / 111, e = d / Math.cos(yo.y * Math.PI / 180); encajar([[yo.x - e, yo.y - d], [yo.x + e, yo.y + d]]);
    };
    const grande = si => { el.classList.toggle('grande', si); document.body.classList.toggle('mapa-grande', si); gr.textContent = si ? 'Cerrar el mapa' : 'Agrandar'; mp.cooperativeGestures[si ? 'disable' : 'enable'](); mp.resize(); };
    el.querySelector('.zo').addEventListener('click', e => { const z = (e.target.closest('[data-z]') || { dataset: {} }).dataset.z; if (!z) return; if (z === 'g') return grande(!el.classList.contains('grande')); if (+z) return +z > 1 ? mp.zoomIn() : mp.zoomOut(); F.km = 'mundo'; $('#gu-km').value = 'mundo'; pintar(); mp.easeTo({ center: [-30, 15], zoom: .8 }); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('grande') && !raiz.querySelector('dialog[open]')) grande(false); });
    achicarMapa = () => { if (el.classList.contains('grande')) grande(false); };
    mp.on('load', () => caja.querySelectorAll('.maplibregl-compact-show').forEach(a => a.classList.remove('maplibregl-compact-show'))); pide(); encuadre(); armado = true;
  }
  // Los colores del mapa van con la guía: papel viejo, calles claras y agua apagada
  function vestirCalles(e) {
    e.layers = e.layers.filter(l => l.type !== 'fill-extrusion' && !/^poi|airport|housenumber|one_way|oneway|shield/i.test(l.id));
    const C = [[/^background$/, '#f4e8cf'], [/^landuse-(residential|suburb)/, '#efe0c2'], [/^landuse-(hospital|school|commercial|industrial|railway)/, '#ecdcbb'], [/^water|^waterway/, '#a9c4c0'], [/^park|grass|wood|cemetery/, '#cfd3a4'], [/^building/, '#e4d1ab'], [/minor-casing|service-track-casing/, '#d9c49b'], [/^highway-(primary|trunk|secondary)[a-z-]*(?<!casing)$|^bridge-(trunk|secondary)[a-z-]*(?<!casing)$/, '#fbd98c'], [/motorway[a-z-]*(?<!casing)$/, '#f0ad62']];
    e.layers.forEach(l => { const c = C.find(z => z[0].test(l.id)), k = { fill: 'fill-color', line: 'line-color', background: 'background-color' }[l.type]; if (c && k && l.paint) { l.paint[k] = c[1]; delete l.paint['fill-outline-color']; } }); return e;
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
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.setTransform(b * d, 0, 0, b * d, t.x * d, t.y * d); cx.lineWidth = .8 / b; cx.strokeStyle = '#573508';
      P.forEach(p => { cx.fillStyle = p.hay ? '#c4602e' : '#c4964c'; cx.fill(p.t); cx.stroke(p.t); });
      cx.setTransform(d, 0, 0, d, 0, 0); const [x, y] = pt(yo);
      if (+F.km) { const R = +F.km / 40075 * base() * t.k / Math.cos(yo.y * Math.PI / 180); cx.beginPath(); cx.arc(x, y, R, 0, 7); cx.fillStyle = '#fff3d626'; cx.fill(); cx.strokeStyle = '#fff3d6'; cx.lineWidth = 1.5; cx.stroke(); }
      cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.fillStyle = '#a32020'; cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.stroke();
      poner();
    }
    function poner() {
      const lejos = t.k < 3.2, J = {}, G = [];
      Object.values(cuantos).forEach(c => { const k = lejos ? c.p : c.n + c.p, g = J[k] = J[k] || { cs: [], t: 0, nm: [lejos ? pais(c.p) : ciudadIdi(c.n, c.p)] }; g.cs.push(c); g.t += c.t; });
      Object.values(J).forEach(g => {
        const ps = g.cs.map(pt); g.x = ps.reduce((a, p) => a + p[0], 0) / ps.length; g.y = ps.reduce((a, p) => a + p[1], 0) / ps.length;
        const o = G.find(h => Math.abs(h.x - g.x) < (h.nm.length > 1 ? 84 : 66) && Math.abs(h.y - g.y) < 44);
        if (o) { o.cs.push(...g.cs); o.t += g.t; o.nm.push(...g.nm); } else G.push(g);
      });
      const L = G.filter(g => g.x > 0 && g.x < W && g.y > 0 && g.y < H); poner.l = L;
      mk.innerHTML = L.map((g, i) => { const nm = g.nm.length > 2 ? g.nm.length + (lejos ? ' países' : ' ciudades') : g.nm.join(Y_TEXTO); return '<button class="mk" data-k="' + i + '" aria-label="' + esc(nm) + ': ' + g.t + '" style="transform:translate(' + g.x.toFixed(1) + 'px,' + g.y.toFixed(1) + 'px)"><b>' + g.t + '</b><span>' + esc(nm) + '</span></button>'; }).join('');
    }
    marcas = () => { if (!W) return; const D = datos.filter(x => (x.k === 'o') === deOrq()), k = modo + [...new Set(D.map(x => x.p))].sort().join(); if (k !== vivos) { vivos = k; const uno = {}; D.forEach(x => { (uno[x.p] = uno[x.p] || []).length < 6 && uno[x.p].push(x); }); P.forEach(p => { p.hay = Object.values(uno).some(l => l.some(c => en(p, c))); }); } pide(); };
    const caja = (cs, mx, justo) => { const xs = cs.map(c => X(c.x) * base()), ys = cs.map(c => Y(c.y) * base()), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), k = Math.max(1, Math.min(mx, justo || 1e9, .62 * W / (b - a + .01), .5 * H / (d - c + .01))); va(z.transform, d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-(a + b) / 2, -(c + d) / 2)); };
    const mundo = () => va(z.transform, d3.zoomIdentity.translate(0, H / 2 - base() * (W > 700 ? .47 : .44)));
    encuadre = () => { if (!W) return; if (F.km === 'mundo') return mundo(); if (F.km === 'pais') return caja([yo, ...datos.filter(x => x.p === yo.p && (x.k === 'o') === deOrq())], 14); caja([yo], 160, .36 * Math.min(W, H) * 40075 * Math.cos(yo.y * Math.PI / 180) / (+F.km * base())); };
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
  function vestir() {
    const o = deOrq(); raiz.classList.toggle('orq', o); raiz.setAttribute('aria-label', o ? 'Orquestas' : 'Guía milonguera');
    $('#gu-tit').textContent = o ? 'Orquestas' : 'Guía milonguera';
    $('#gu-sub').textContent = o ? 'Orquestas de tango para tu milonga o tu festival. Miralas, escuchalas y escribiles directo.' : 'Dónde bailar, aprender y vestirse de tango, cerca tuyo o donde viajes.';
    $('#gu-mas').textContent = o ? 'Sumar mi orquesta' : 'Publicar en la guía'; $('#gu-q').placeholder = o ? 'Nombre, ciudad o formación' : 'Milonga, salón, profe, barrio'; $('#gu-q').value = '';
    $('#gu-gr').hidden = o; F.grupo = o ? 'Orquestas' : 'Salir'; F.tipo = ''; F.dia = 0; sale = ''; F.km = o ? 'mundo' : 'pais'; $('#gu-km').value = F.km; $('#gu-aviso').textContent = '';
  }
  async function abrir(cerca, cual) {
    cual = cual || 'guia'; const nueva = !raiz, otra = nueva || cual !== modo; modo = cual; if (nueva) armar(); if (otra) { vestir(); if (!nueva) { pintar(); encuadre(); } }
    if (!dentro) { dentro = true; raiz.hidden = false; document.body.classList.add('tapado'); if (!(history.state && history.state.guia)) history.pushState({ guia: modo }, '', location.pathname + location.search + '#' + modo); raiz.scrollTop = 0; }
    if (nueva) { pintar(); $('#gu-n').textContent = 'Buscando…'; $('#gu-li').innerHTML = ''; calles().catch(mapa).catch(() => { $('#gu-me').textContent = 'No se pudo cargar el mapa. La lista de abajo anda igual.'; }); }
    if (document.body.dataset.seccion !== modo) Recorrido.ir(modo); // entró por un link: el cartel de arriba también cambia
    $('#gu-tit').focus({ preventScroll: true });
    if (cerca) ubicar();
    return traer();
  }
  function tapar() { if (!dentro) return; dentro = false; achicarMapa(); $$('dialog[open]').forEach(d => d.close()); raiz.hidden = true; document.body.classList.remove('tapado'); }
  function cerrar() { if (history.state && history.state.guia) history.back(); else tapar(); }
  addEventListener('popstate', () => { if (dentro && !(history.state && history.state.guia)) tapar(); else if (!dentro && history.state && history.state.guia) abrir(false, history.state.guia === 'orquestas' ? 'orquestas' : 'guia'); });
  // Los botones de arriba (Radio, Guía, Tango DJ) también la cierran
  document.querySelectorAll('.acceso').forEach(b => b.addEventListener('click', () => { if (dentro) { history.replaceState(null, '', location.pathname + location.search); tapar(); } }));

  (function empezar() {
    const h = location.hash, ed = /^#(?:editar|confirmar)=([\w-]{4,20})\.(\w{20,80})$/.exec(h), una = /^#(?:guia|orquesta)-([\w-]{4,20})$/.exec(h);
    if (ed) history.replaceState(null, '', location.pathname + location.search); // que la llave no quede en la barra
    if (!ABIERTA) return;
    const p = document.getElementById('guia-puerta');
    p.querySelector('.pronto').outerHTML = '<div class="puerta-bs"><button type="button">Abrir la guía</button><button type="button">Cerca mío</button></div>';
    const [a, c] = p.querySelectorAll('button'); a.addEventListener('click', () => abrir()); c.addEventListener('click', () => abrir(true));
    document.getElementById('orq-abrir').addEventListener('click', () => abrir(false, 'orquestas'));
    const cual = /^#orquesta/.test(h) ? 'orquestas' : 'guia';
    if (ed || una || h === '#guia' || h === '#orquestas') { if (history.state && history.state.guia) history.replaceState(null, ''); history.replaceState(null, '', location.pathname + location.search); addEventListener('DOMContentLoaded', () => abrir(false, cual).then(() => { if (ed) (h.startsWith('#confirmar') ? confirmarLlave : entrarConLlave)(ed[1], ed[2]); else if (una) { const x = datos.find(z => z.id === una[1]); if (x) abrirFicha(x.id, '', true); else mostrarToast('Esa publicación ya no está.'); } })); }
  })();
  return { abrir, cerrar, traer };
})();
