/* El Manijero · el escenario 3D
   La escena sale de Blender en ocho capas, del fondo hacia adelante.
   Cada capa trae su profundidad, así que al bajar por la página la cámara avanza de verdad hacia el salón.
   Si el equipo no puede, queda la foto de fondo de siempre. */
(function () {
  const caja = document.querySelector('.bg-overlay'), estilo = caja.style;
  const CAPAS = ['sala', 'arana', 'telon', 'planta', 'alta', 'radio', 'baja', 'cosas'], V = '5', MARGEN = 1.24;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // hx, hy: apertura de la cámara de Blender. gw, gh: grilla de profundidad. fin: hasta dónde vuela (derecha, arriba, adelante, giro)
  const TOMAS = {
    celu: { hx: 0.523125, hy: 0.93, gw: 108, gh: 192, cy: -0.10, sesgo: -0.95, fin: [0.42, 0.09, 0.95, 0.10] },
    compu: { hx: 0.970435, hy: 0.545870, gw: 192, gh: 108, cy: -0.02, sesgo: -0.35, fin: [0.62, 0.14, 0.95, 0.10] }
  };
  let gl, prog3, u, toma, nombre, capas = null, turno = 0, p = 0, mx = 0, my = 0, sx = 0, sy = 0, antes = 0, visto = -1;

  const lienzo = document.createElement('canvas');
  lienzo.setAttribute('aria-hidden', 'true');
  gl = lienzo.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' });

  function sombra() {
    const s = (window.scrollY / window.innerHeight - 0.75) / 0.6;
    estilo.setProperty('--sombra', (Math.max(0, Math.min(1, s)) * 0.6).toFixed(3));
  }
  window.addEventListener('scroll', sombra, { passive: true });
  sombra();
  // Sin aceleración gráfica: las mismas capas, como un teatrito de papel. Cada una se mueve según su distancia
  function simple() {
    const LEJOS = { sala: 7.5, arana: 5.5, telon: 2.6, planta: 2.1, alta: 1.7, radio: 1.6, baja: 1.12, cosas: 1.18 };
    let fotos = [], cual = '', pedido = false;
    const pintar = function () {
      pedido = false;
      const w = caja.clientWidth, h = caja.clientHeight, n = w / h < 0.9 ? 'celu' : 'compu', T = TOMAS[n];
      if (n !== cual) {
        cual = n;
        fotos.forEach(f => f.remove());
        fotos = CAPAS.map(function (c) { const f = new Image(); f.alt = ''; f.className = 'capa'; f.src = 'img/' + n + '-' + c + '.webp?v=' + V; return f; });
        Promise.all(fotos.map(f => f.decode())).then(function () { if (cual === n) { caja.append.apply(caja, fotos); pintar(); } }).catch(function () {});
      }
      const X = T.hx / MARGEN, Y = T.hy / MARGEN, a = w / h, vx = Math.min(X, Y * a), px = w / 2 / vx;
      const s = Math.min(1, window.scrollY / (window.innerHeight * 1.15)) * (quieto ? 0.3 : 1), e = s * s * (3 - 2 * s), F = T.fin;
      const cx = (X - vx) * T.sesgo * (1 - e) + F[3] * e, cy = T.cy * (1 - e);
      fotos.forEach(function (f, i) {
        const d = LEJOS[CAPAS[i]], r = d - F[2] * e, k = d / r;
        f.style.width = 2 * T.hx * px + 'px'; f.style.height = 2 * T.hy * px + 'px';
        f.style.transform = 'translate(-50%,-50%) translate3d(' + (-(F[0] * e / r + cx) * px).toFixed(1) + 'px,' + ((F[1] * e / r + cy) * px).toFixed(1) + 'px,0) scale(' + k.toFixed(4) + ')';
      });
    };
    const pedir = function () { if (!pedido) { pedido = true; requestAnimationFrame(pintar); } };
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    pintar();
  }
  if (!gl) return simple();

  function armar() {
    const parte = function (t, s) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(prog3, x); };
    prog3 = gl.createProgram();
    parte(gl.VERTEX_SHADER, `#version 300 es
      layout(location=0) in float prof; layout(location=1) in vec2 uv; out vec2 t;
      uniform vec2 placa, vista, centro; uniform vec3 cam; uniform float giro;
      void main() {
        t = uv;
        float d = abs(prof);
        vec3 q = vec3((uv.x * 2. - 1.) * placa.x * d, (1. - uv.y * 2.) * placa.y * d, -d) - cam;
        float c = cos(giro), s = sin(giro);
        q = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z);
        gl_Position = vec4((q.x + centro.x * q.z) / vista.x, (q.y + centro.y * q.z) / vista.y, 0., -q.z);
      }`);
    parte(gl.FRAGMENT_SHADER, `#version 300 es
      precision mediump float; in vec2 t; out vec4 c; uniform sampler2D foto; void main() { c = texture(foto, t); }`);
    gl.linkProgram(prog3);
    if (!gl.getProgramParameter(prog3, gl.LINK_STATUS)) throw new Error('sombreador');
    u = {};
    ['placa', 'vista', 'centro', 'cam', 'giro'].forEach(n => { u[n] = gl.getUniformLocation(prog3, n); });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  async function traer(n) {
    const T = TOMAS[n], mio = ++turno;
    const partes = await Promise.all(CAPAS.map(async function (c) {
      const [f, b] = await Promise.all([
        fetch('img/' + n + '-' + c + '.webp?v=' + V).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) {
          return new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = URL.createObjectURL(b); });
        }),
        fetch('img/' + n + '-' + c + '.bin?v=' + V).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      ]);
      return { f, b };
    }));
    if (mio !== turno) return;
    if (capas) capas.forEach(c => { gl.deleteTexture(c.tex); gl.deleteVertexArray(c.vao); });
    const uv = new Float32Array((T.gw + 1) * (T.gh + 1) * 2), fila = T.gw + 1;
    let k = 0;
    for (let j = 0; j <= T.gh; j++) for (let i = 0; i <= T.gw; i++) { uv[k++] = i / T.gw; uv[k++] = j / T.gh; }
    const bUv = gl.createBuffer();
    capas = partes.map(function (x, q) {
      const vao = gl.createVertexArray(), bz = gl.createBuffer(), tex = gl.createTexture(), bInd = gl.createBuffer(), z = new Uint16Array(x.b), ind = new Uint16Array(T.gw * T.gh * 6);
      // Solo se arman los cuadritos donde hay algo (profundidad positiva)
      let m = 0;
      for (let j = 0; j < T.gh; j++) for (let i = 0; i < T.gw; i++) {
        const a = j * fila + i, b = a + fila;
        if (z[a] & z[a + 1] & z[b] & z[b + 1] & 0x8000) continue;
        ind[m++] = a; ind[m++] = b; ind[m++] = a + 1; ind[m++] = a + 1; ind[m++] = b; ind[m++] = b + 1;
      }
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, bz); gl.bufferData(gl.ARRAY_BUFFER, x.b, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 1, gl.HALF_FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bUv); if (!q) gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bInd); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ind.subarray(0, m), gl.STATIC_DRAW);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, x.f);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      URL.revokeObjectURL(x.f.src);
      return { vao, tex, n: m };
    });
    toma = T;
    visto = -1;
    dibujar(performance.now());
    lienzo.classList.add('listo');
  }

  function medir() {
    const w = lienzo.clientWidth || innerWidth, h = lienzo.clientHeight || innerHeight, d = Math.min(devicePixelRatio || 1, w > 1100 ? 1.25 : 2);
    if (lienzo.width !== Math.round(w * d) || lienzo.height !== Math.round(h * d)) { lienzo.width = Math.round(w * d); lienzo.height = Math.round(h * d); visto = -1; }
    const n = w / h < 0.9 ? 'celu' : 'compu';
    if (n !== nombre) { nombre = n; traer(n).catch(e => console.warn('Escenario:', e.message)); }
  }

  function dibujar(t) {
    if (!capas) return;
    const T = toma, a = lienzo.width / lienzo.height, X = T.hx / MARGEN, Y = T.hy / MARGEN;
    let vy = Y, vx = Y * a;
    if (vx > X) { vx = X; vy = X / a; }
    const e = p * p * (3 - 2 * p), F = T.fin, vaiven = quieto ? 0 : 1;
    const x = F[0] * e + sx * 0.11 + vaiven * 0.030 * Math.sin(t / 2900), y = F[1] * e - sy * 0.045 + vaiven * 0.010 * Math.sin(t / 2100);
    gl.viewport(0, 0, lienzo.width, lienzo.height);
    gl.clearColor(0.05, 0.02, 0.01, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog3);
    gl.uniform2f(u.placa, T.hx, T.hy); gl.uniform2f(u.vista, vx, vy);
    gl.uniform2f(u.centro, (X - vx) * T.sesgo * (1 - e), T.cy * (1 - e));
    gl.uniform3f(u.cam, x, y, -F[2] * e); gl.uniform1f(u.giro, F[3] * e - x * 0.05);
    capas.forEach(function (c) { gl.bindVertexArray(c.vao); gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.drawElements(gl.TRIANGLES, c.n, gl.UNSIGNED_SHORT, 0); });
  }

  function cuadro(t) {
    requestAnimationFrame(cuadro);
    const meta = (quieto ? 0.3 : 1) * Math.max(0, Math.min(1, window.scrollY / (window.innerHeight * 1.15))), dt = Math.min(0.1, (t - antes) / 1000);
    const mueve = Math.abs(meta - p) > 0.0005 || Math.abs(mx - sx) + Math.abs(my - sy) > 0.004;
    // En reposo alcanza con 30 cuadros por segundo; bien abajo de la página no hace falta dibujar
    if (!mueve && (quieto ? visto > 0 : t - antes < 31 || window.scrollY > window.innerHeight * 2)) return;
    antes = t;
    const k = 1 - Math.exp(-dt * 9);
    p += (meta - p) * k; sx += (mx - sx) * k * 0.5; sy += (my - sy) * k * 0.5;
    dibujar(t);
    visto = 1;
  }

  try { armar(); } catch (e) { return simple(); }
  lienzo.addEventListener('webglcontextlost', function () { lienzo.remove(); capas = null; simple(); });
  caja.appendChild(lienzo);
  window.addEventListener('resize', medir);
  medir();
  if (!quieto) {
    if (matchMedia('(hover: hover)').matches) window.addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    else window.addEventListener('deviceorientation', function (e) { if (e.gamma == null) return; mx = Math.max(-1, Math.min(1, e.gamma / 28)); my = Math.max(-1, Math.min(1, (e.beta - 45) / 35)); }, { passive: true });
  }
  requestAnimationFrame(cuadro);
})();
