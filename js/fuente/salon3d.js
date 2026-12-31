/* El Manijero · el salón en 3D
   El salón se modela en Blender. La luz viene horneada (en los vértices y en dos mapas), así el celular solo tiene que mostrarla.
   Los reflejos del piso, los metales, los discos que giran y la cámara se calculan acá, en vivo. */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { camino } from './camino.js';

const B = '3d/', V = '?v=' + (window.VERSION_3D || 1);
// color, metal, aspereza, brillo de laca, luz propia. dos: colores de la veta. felpa: borde aterciopelado
const MAT = {
  'Madera radio': { dos: [[.075, .016, .006], [.255, .064, .019]], r: .22, laca: .8 }, 'Madera mesa': { dos: [[.095, .021, .007], [.265, .071, .022]], r: .25, laca: .5 },
  'Barniz': { dos: [[.085, .014, .003], [.25, .055, .010]], r: .22, laca: .8 }, 'Barniz claro': { c: [.45, .22, .08], r: .35 }, 'Fuelle': { c: [.10, .008, .01], r: .6 },
  'Boiserie': { dos: [[.080, .021, .009], [.215, .062, .024]], r: .38 }, 'Crema': { c: [.66, .50, .35], r: .6 }, 'Crema techo': { c: [.60, .46, .33], r: .7 }, 'Yeso': { c: [.78, .63, .47], r: .5 }, 'Madera silla': { c: [.17, .055, .020], r: .35 }, 'Maceta': { c: [.035, .033, .036], r: .35 }, 'Afiche': { afiche: 1, c: [1, 1, 1], r: .45 }, 'Madera oscura': { c: [.022, .008, .005], r: .4 },
  'Oro': { c: [.95, .56, .2], m: 1, r: .2 }, 'Laton viejo': { c: [.55, .29, .1], m: 1, r: .33 }, 'Cromo calido': { c: [.86, .68, .48], m: 1, r: .17 }, 'Hierro': { c: [.12, .06, .03], m: .8, r: .4 },
  'Espejo': { c: [.30, .23, .17], m: 1, r: .06 }, 'Oro logo': { c: [1, .58, .2], m: .6, r: .42, e: [.55, .275, .077] },
  'Negro': { c: [.006, .005, .005], r: .45 }, 'Ranura': { c: [.002, .002, .002], r: .6 }, 'Laca': { c: [.006, .005, .005], r: .12, laca: 1 }, 'Cuero': { c: [.011, .009, .008], r: .42 }, 'Goma': { c: [.02, .018, .016], r: .8 },
  'Terciopelo': { c: [.27, .005, .01], r: .75, felpa: .9 }, 'Mantel': { c: [.30, .005, .01], r: .7, felpa: .4 }, 'Cinta': { c: [.42, .006, .02], r: .45, felpa: .3 }, 'Fieltro': { c: [.045, .036, .033], r: .95, felpa: .6 },
  'Opalina': { c: [.42, .32, .18], r: .3, e: [1.25, .78, .33] }, 'Bombita': { c: [1, .8, .5], r: .5, e: [9, 5.4, 2.2] }, 'Pantallita': { c: [1, .7, .4], r: .5, e: [4.5, 2.4, .9] }, 'Cristal arana': { c: [1, .8, .5], r: .2, e: [1.4, .7, .24] },
  'Hoja': { hoja: 1, c: [.075, .21, .03], r: .4 }, 'Hoja clara': { hoja: 1, c: [.10, .27, .038], r: .38 }, 'Tela parlante': { c: [.05, .022, .01], r: .9 }, 'Dial': { c: [.9, .4, .1], r: .5, e: [1.1, .3, .033] },
  'Lente': { c: [1, .8, .5], r: .5, e: [18, 10, 5] }, 'Vumetro': { vu: 1, c: [1, .8, .5], r: .5, e: [1.35, .85, .36] }, 'Revista': { c: [.3, .14, .06], r: .35, laca: .3 }, 'Papel': { c: [.7, .5, .32], r: .8 }, 'Marfil': { c: [.75, .66, .5], r: .35 },
  'Vinilo': { vinilo: 1, c: [.008, .008, .009], r: .2, laca: .4 }, 'Etiqueta': { etiqueta: 1, c: [1, 1, 1], r: .5 },
  'Whisky': { liquido: 1, c: [1, .36, .05], r: 0 }, 'Vidrio': { vidrio: 1, c: [1, 1, 1], r: 0 }, 'Hielo': { vidrio: 2, c: [1, .95, .9], r: .1 },
  'Tapa0': { c: [.35, .03, .03], r: .45 }, 'Tapa1': { c: [.45, .25, .08], r: .45 }, 'Tapa2': { c: [.04, .07, .1], r: .45 }, 'Tapa3': { c: [.5, .4, .26], r: .45 }, 'Tapa4': { c: [.09, .03, .05], r: .45 }, 'Tapa5': { c: [.05, .1, .06], r: .45 },
  'Parquet': { piso: 1, r: .2, laca: .35 }, 'Pareja': { pareja: 1, r: .5 }
};

const VERT = `
attribute vec4 color; attribute vec2 uv1;
varying vec3 vP, vN, vL; varying vec2 vU, vW; varying vec4 vR; uniform mat4 espejo;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = mat3(modelMatrix) * normal; vL = color.rgb; vU = uv; vW = uv1; vR = espejo * p;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;
const FRAG = `
precision highp float;
varying vec3 vP, vN, vL; varying vec2 vU, vW; varying vec4 vR;
uniform vec3 col, col2, emi; uniform float metal, rug, laca, felpa, vida, alto; uniform sampler2D env, luz, tex, texN, texR, reflejo;
#ifdef NOCHE
uniform float prende;
// Las luces se prenden en ola, desde la puerta hacia el fondo
float ola(vec3 p) { float x = (p.x + 1.2) * .8387 + (-p.z - .3) * .5446; return smoothstep(0., 1., (prende * 19. - x - 3.) / 3.5); }
#endif
#define PI 3.14159265
vec3 deco(vec3 c, float r) { return pow(c, vec3(2.4)) * r; }
vec3 entorno(vec3 d, float r) {
  vec2 u = vec2(atan(d.x, -d.z) / (2. * PI) + .5, acos(clamp(d.y, -1., 1.)) / PI);
  float n = r < .28 ? (r - .06) / .22 : r < .5 ? 1. + (r - .28) / .22 : 2. + (r - .5) / .35; n = clamp(n, 0., 3.);
  float a = floor(min(n, 2.)), f = n - a; float y = clamp(u.y, .004, .996);
  return mix(deco(texture2D(env, vec2(u.x, 1. - (y + a) / 4.), -8.).rgb, 20.), deco(texture2D(env, vec2(u.x, 1. - (y + a + 1.) / 4.), -8.).rgb, 20.), f);
}
// El mismo contraste que usa Blender en las imágenes finales
vec3 contraste(vec3 c) { c = pow(max(c, 0.), vec3(1.62)) * 1.34; return clamp(mix(vec3(dot(c, vec3(.21, .72, .07))), c, 1.0), 0., 1.) * vec3(1., .99, .90); }
float fres(float f0, float c, float r) { return f0 + (max(1. - r, f0) - f0) * pow(1. - c, 5.); }
void main() {
  vec3 N = normalize(vN), Vv = normalize(cameraPosition - vP); if (dot(N, Vv) < 0.) N = -N;
  float ru = rug;
  #ifdef MAPA_LUZ
    vec3 E = deco(texture2D(luz, vW).rgb, 8.);
  #else
    vec3 E = deco(vL, 8.);
  #endif
  float en = 1.;
  #ifdef NOCHE
    en = .045 + .955 * ola(vP);
    #ifdef PISO
      E *= 1.18 * en;
    #else
      float le = dot(E, vec3(.3, .55, .15)); le = le / (1. + le * .62); E = le * vec3(1.42, .86, .46) * en;
    #endif
  #endif
  vec3 al = col;
  #ifdef VETA
    float q = texture2D(tex, vU).r; al = mix(col, col2, .5 + (q - .5) * .62);
  #endif
  #ifdef PISO
    al = pow(texture2D(tex, vU).rgb, vec3(2.2)) * .5;
  #endif
  #ifdef PAREJA
    al = pow(texture2D(tex, vU).rgb, vec3(2.2)); ru = clamp(texture2D(texR, vU).g, .2, 1.);
    vec3 dx = dFdx(vP), dy = dFdy(vP); vec2 ux = dFdx(vU), uy = dFdy(vU); vec3 cx = cross(dy, N), cy = cross(N, dx);
    vec3 t = cx * ux.x + cy * uy.x, b = cx * ux.y + cy * uy.y; float im = 1. / sqrt(max(max(dot(t, t), dot(b, b)), 1e-20));
    vec3 n = texture2D(texN, vU).xyz * 2. - 1., q = t * im * n.x + b * im * n.y + N * n.z; if (dot(q, q) > .01 && dot(q, q) < 100.) N = normalize(q);
  #endif
  #if defined(ETIQUETA) || defined(AFICHE)
    al = pow(texture2D(tex, vU).rgb, vec3(2.2));
  #endif
  float c = clamp(dot(N, Vv), 0., 1.); vec3 Rr = reflect(-Vv, N);
  float lum = dot(E, vec3(.3, .55, .15)), oc = clamp(.16 + lum * 1.5 + metal * .25, 0., 1.);
  vec3 F0 = mix(vec3(.04), al, metal);
  vec3 o = al * (1. - metal) * E;
  #ifdef PISO
    // Reflejo real del salón, estirado como en una madera encerada
    vec2 s = vR.xy / vR.w; float d = length(cameraPosition - vP); vec3 a = vec3(0.); float k = 0.;
    for (int i = -PASOS; i <= PASOS; i++) { float f = float(i) * 6. / float(PASOS), g = exp(-f * f * .055); vec3 z = textureLod(reflejo, s + vec2(sin(f * 2.4) * .0025, f * .0095), alto).rgb; z *= min(1., 3.2 / max(z.r, .001)); a += z * vec3(1., .86, .72) * g; k += g; }
    float pulido = .82 + .36 * texture2D(tex, vU * .37).r;
    o += a / k * fres(.055, c, .15) * 1.25 * pulido;
  #else
    #ifdef VINILO
      // Los surcos abren el reflejo en abanico; queda quieto mientras el disco gira
      vec3 ra = normalize(vec3(vU.x - .5, 0., .5 - vU.y)); vec3 rw = normalize((modelo3 * ra)); vec3 a = vec3(0.);
      for (int i = -4; i <= 4; i++) { a += entorno(reflect(-Vv, normalize(N + rw * float(i) * .11)), .2); }
      float rr = length(vU - .5) * 2., gw = fwidth(rr * 420.), su = .72 + .28 * sin(rr * 420.) * clamp(1.3 - gw * .55, 0., 1.); su *= smoothstep(.0, .012, abs(rr - .62)) * smoothstep(.0, .010, abs(rr - .80)) * .6 + .4;
      o += a / 9. * fres(.10, c, .1) * su * oc * 2.2;
    #else
      vec3 sp = entorno(Rr, ru < .1 ? ru : max(ru, .2)) * (1. + metal * 1.1) + metal * E * .10; o += sp * (F0 + (max(vec3(1. - ru), F0) - F0) * pow(1. - c, 5.)) * oc;
      if (laca > 0.) o += entorno(Rr, metal < .5 && ru > .19 ? .34 : .1) * fres(.04, c, .2) * laca * oc;
    #endif
  #endif
  #if defined(NOCHE) && !defined(PISO)
    o *= .35 + .65 * en;
  #endif
  if (felpa > 0.) o += (al * 1.6 + .02) * E * pow(1. - c, 2.6) * felpa;
  #ifdef NOCHE
    o += emi * smoothstep(.05, 1., en);
  #else
    o += emi;
  #endif
  #ifdef VU
    o = mix(o, o * vec3(.55, .35, .25), smoothstep(.62, .5, length((vU - vec2(.5, .1)) * vec2(2.3, 1.))) * 0.);
  #endif
  float A = 1.;
  #ifdef LIQUIDO
    vec3 ref = min(entorno(refract(-Vv, N, .75), .12), 3.); float h = clamp((vP.y - .872) / .045, 0., 1.);
    o = mix(vec3(.05, .007, .0003), vec3(.30, .062, .001), pow(c, .8) * .55 + h * .45) * (.75 + min(lum, 1.) * .5) + ref * vec3(.30, .06, .002) + entorno(Rr, .06) * fres(.04, c, 0.);
  #endif
  #ifdef VIDRIO
    float f = fres(.05, c, 0.); o = entorno(Rr, .06) * (f + .03) * 1.6 + (VIDRIO > 1.5 ? vec3(.34, .12, .02) * (.15 + .6 * pow(1. - c, 1.5)) : vec3(.05, .035, .02) * pow(1. - c, 2.)); A = VIDRIO > 1.5 ? .35 : clamp(f * .8, 0., .8);
  #endif
  if (!(dot(o, vec3(1.)) >= 0.)) o = vec3(0.);   // por si alguna cuenta da un valor imposible
  gl_FragColor = vec4(min(o, 60.) * vida, A);
  #include <tonemapping_fragment>
  #ifdef TONE_MAPPING
    gl_FragColor.rgb = contraste(gl_FragColor.rgb);
  #endif
  #include <colorspace_fragment>
}`;

// Cada tira: de dónde a dónde va (metros del salón: x a lo largo, y hacia los ventanales, z alto) y cuánto cuelga
const GUIRNALDAS = [[-.5, -6.2, 4.1, 3.5, 7.6, 4.1, .55], [3.5, 7.6, 4.1, 6.4, -6.2, 4.1, .6], [6.4, -6.2, 4.1, 10.2, 7.6, 4.1, .55], [-.5, 3.2, 4.1, 11, 3.2, 4.1, .6], [-.5, -1.6, 4.1, 11, -1.6, 4.1, .6]];
const suave = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

export async function crear(caja, avance, noche) {
  const lienzo = document.createElement('canvas');
  lienzo.setAttribute('aria-hidden', 'true');
  const enCelu = () => window.Recorrido ? Recorrido.movil.matches : innerWidth / innerHeight < 0.9, celu = enCelu();
  const r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = 1.5;
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .03, 90), cam2 = new T.PerspectiveCamera();
  esc.background = new T.Color(.012, .005, .003);
  const espejo = new T.Matrix4(), blanco = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blanco.needsUpdate = true;
  const rt = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  const aniso = Math.min(8, r.capabilities.getMaxAnisotropy());

  let listos = 0, total = 19; const DE_NOCHE = ['ciudad', 'luz-piso', 'reflejo-mesa', 'reflejo-pista', 'reflejo-dj'];
  const paso = x => { listos++; avance && avance(Math.min(1, listos / total)); return x; };
  const tl = new T.TextureLoader(), gl_ = new GLTFLoader(); gl_.setMeshoptDecoder(MeshoptDecoder);
  const tx = (n, o = {}) => tl.loadAsync(B + (noche && DE_NOCHE.includes(n) ? 'estreno/' : '') + n + '.webp' + V).then(function (t) {
    t.wrapS = o.rep ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.wrapT = o.rep ? T.RepeatWrapping : T.ClampToEdgeWrapping;
    if (o.rep) t.anisotropy = aniso;
    if (o.sin) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; }
    if (o.noflip) t.flipY = false;
    return paso(t);
  });
  const datos = await fetch(B + 'datos.json' + V).then(x => x.json()); paso();
  const u = {}, texturas = Promise.all([
    tx('reflejo-mesa', { sin: 1 }), tx('reflejo-pista', { sin: 1 }), tx('reflejo-dj', { sin: 1 }), tx('luz-piso', { noflip: 1 }), tx('luz-arq', { noflip: 1 }), tx('veta', { rep: 1, noflip: 1 }), tx('parquet', { rep: 1, noflip: 1 }), tx('ciudad'), tx('afiches', { noflip: 1 }),
    tx('pareja-color', { noflip: 1 }), tx('pareja-normal', { noflip: 1 }), tx('pareja-brillo', { noflip: 1 })
  ]).then(function (t) { ['mesa', 'pista', 'dj', 'lpiso', 'larq', 'veta', 'parquet', 'ciudad', 'afiches', 'pc', 'pn', 'pr'].forEach((k, i) => { u[k] = t[i]; }); u.ciudad.wrapS = u.mesa.wrapS = u.pista.wrapS = u.dj.wrapS = T.RepeatWrapping; });
  u.etiqueta = etiqueta();
  const comun = { espejo: { value: espejo }, reflejo: { value: rt.texture }, vida: { value: 1 }, alto: { value: 2 }, prende: { value: 1 } }, hechos = {}, giran = [], agujas = [];

  function material(nombre, zona, giratorio) {
    const lm = nombre.startsWith('LM '), n = lm ? nombre.slice(3) : nombre, m = MAT[n] || { c: [.1, .05, .03], r: .5 }, k = nombre + zona + (giratorio || '');
    if (hechos[k]) return hechos[k];
    const d = {}, U = { col: { value: new T.Vector3(...(m.dos ? m.dos[0] : m.c || [1, 1, 1])) }, col2: { value: new T.Vector3(...(m.dos ? m.dos[1] : [0, 0, 0])) }, emi: { value: new T.Vector3(...(m.e || [0, 0, 0])) }, metal: { value: m.m || 0 }, rug: { value: m.r }, laca: { value: m.laca || 0 }, felpa: { value: m.felpa || 0 }, env: { value: u[zona] }, luz: { value: null }, tex: { value: null }, texN: { value: null }, texR: { value: null } };
    Object.assign(U, comun);
    if (noche) d.NOCHE = 1;
    if (lm) { d.MAPA_LUZ = 1; U.luz.value = u.larq; }
    if (m.dos) { d.VETA = 1; U.tex.value = u.veta; }
    if (m.piso) { d.PISO = 1; d.PASOS = celu ? 3 : 6; d.MAPA_LUZ = 1; U.luz.value = u.lpiso; U.tex.value = u.parquet; }
    if (m.pareja) { d.PAREJA = 1; U.tex.value = u.pc; U.texN.value = u.pn; U.texR.value = u.pr; }
    if (m.afiche) { d.AFICHE = 1; U.tex.value = u.afiches; }
    if (m.etiqueta) { d.ETIQUETA = 1; U.tex.value = u.etiqueta; }
    let frag = FRAG;
    if (m.vinilo) { d.VINILO = 1; frag = frag.replace('varying vec4 vR;', 'varying vec4 vR; uniform mat3 modelo3;'); U.modelo3 = { value: new T.Matrix3() }; }
    if (m.liquido) d.LIQUIDO = 1;
    if (m.vidrio) d.VIDRIO = m.vidrio.toFixed(1);
    const s = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: U, defines: d, side: T.DoubleSide, transparent: !!m.vidrio, depthWrite: !m.vidrio });
    return hechos[k] = s;
  }
  // Nombre del tema y sello del disco
  function etiqueta() {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
    g.fillStyle = '#7d1414'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512);
    const R = 512 * .052 / .15 ; // radio de la etiqueta dentro de la textura
    g.strokeStyle = '#e8b870'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R * .93, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, R * .2, 0, 7); g.stroke();
    g.fillStyle = '#f0cf90'; g.textAlign = 'center'; g.font = '700 30px "Playfair Display", Georgia, serif'; g.fillText('Estudio Tango', 0, -R * .42);
    g.font = '500 19px Oswald, sans-serif'; g.fillText('T A N G O   D J', 0, R * .50); g.font = '400 13px Oswald, sans-serif'; g.fillText('33 ⅓ RPM', 0, R * .72); g.fillText('LADO A', -R * .55, 5); g.fillText('ESTÉREO', R * .56, 5);
    const t = new T.CanvasTexture(c); t.anisotropy = aniso; return t;
  }
  function sumar(gltf, zona) {
    const g = new T.Group(); gltf.scene.updateMatrixWorld(true); const L = [];
    gltf.scene.traverse(o => { if (o.isMesh) L.push(o); });
    L.forEach(function (o) {
      const n = o.material.name, padre = (o.name + '|' + (o.parent && o.parent.name)).match(/(GIRA|AGUJA)([12])/), e = new T.Mesh(o.geometry, material(n, zona, padre && padre[0]));
      if (!o.geometry.attributes.uv) o.geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(o.geometry.attributes.position.count * 2), 2));
      if (!o.geometry.attributes.uv1) o.geometry.setAttribute('uv1', o.geometry.attributes.uv);
      if (!o.geometry.attributes.color) o.geometry.setAttribute('color', new T.BufferAttribute(new Uint8Array(o.geometry.attributes.position.count * 4), 4, true));
      e.matrixAutoUpdate = false; e.matrix.copy(o.matrixWorld);
      if (n === 'Parquet') { e.renderOrder = 1; esc.userData.piso = e; }
      if (n === 'Whisky') e.renderOrder = 2; if (n === 'Hielo') e.renderOrder = 3; if (n === 'Vidrio') e.renderOrder = 4;
      // Lo que no hace falta ver reflejado en el piso (dibuja la mitad)
      if (zona !== 'pista' && !/Oro$|Madera|Opalina|Terciopelo/.test(n)) e.layers.set(1);
      if (/^LM Madera oscura|Hierro|Hoja/.test(n)) e.layers.set(1);
      if (padre) {
        const p = new T.Group(), base = new T.Matrix4().fromArray(datos.giros[padre[0]]);
        p.matrixAutoUpdate = false; p.userData = { base, eje: padre[1] === 'GIRA' ? 'y' : 'z', k: +padre[2] }; p.add(e); g.add(p); (padre[1] === 'GIRA' ? giran : agujas).push(p); if (e.material.uniforms.modelo3) p.userData.vin = e.material;
      } else g.add(e);
    });
    esc.add(g); return g;
  }
  const mallas = ['salon', 'mesa', 'pareja', 'dj'].map(n => gl_.loadAsync(B + (celu ? 'celu/' : '') + n + '.glb' + V).then(paso));
  await texturas; if (document.fonts) await document.fonts.ready.catch(() => {});
  u.etiqueta = etiqueta();
  const gMesa = sumar(await mallas[1], 'mesa'); sumar(await mallas[0], 'pista'); sumar(await mallas[2], 'pista'); const gDj = sumar(await mallas[3], 'dj');

  const giro = 33 * Math.PI / 180, sal = (x, y, z) => new T.Vector3(x * Math.cos(giro) - y * Math.sin(giro) - 1.2, z, -(x * Math.sin(giro) + y * Math.cos(giro) + .3));
  // Sombra suave en la tarima, debajo de los instrumentos
  [[5.95, -7.72, .42, .34], [4.35, -7.68, .36, .34], [5.12, -7.44, .36, .34]].forEach(function (q) {
    const m = new T.Mesh(new T.PlaneGeometry(2 * q[2], 2 * q[3]), new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; void main() { float r = length(v); gl_FragColor = vec4(0., 0., 0., .62 * pow(max(0., 1. - r), 1.3)); }' }));
    m.rotation.set(-Math.PI / 2, 0, giro); m.position.copy(sal(q[0], q[1], .386)); m.renderOrder = 1; esc.add(m);
  });
  // La ciudad, detrás de las ventanas
  const ciu = new T.Mesh(new T.PlaneGeometry(120, 24), new T.ShaderMaterial({ uniforms: { t: { value: u.ciudad } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; void main() { vec3 c = pow(texture2D(t, vec2(v.x * 1.25, v.y)).rgb, vec3(2.2)); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' }));
  ciu.position.copy(sal(celu ? .8 : 4, 8.2 + 24, 8.4)); ciu.rotation.y = giro; esc.add(ciu);

  // Halos de las lámparas y haces de los reflectores
  const P = [], C = [], K = [];
  const HALO = { 'Bombita': [1.1, .10], 'Pantallita': [.5, .12], 'Opalina': [.8, .12], 'Cristal arana': [3.2, .10], 'Lente': [1.1, .42] };
  datos.luces.forEach(function (l) { const h = HALO[l[0]]; if (!h) return; P.push(l[1], l[3], -l[2]); const s = l[0] === 'Bombita' && l[4] > .16 ? 1.5 : 1; C.push(l[5] * h[1], l[6] * h[1], l[7] * h[1]); K.push(h[0] * s, l[4]); });
  if (noche) guirnaldas(P, C, K);
  const gh = new T.BufferGeometry(); gh.setAttribute('position', new T.Float32BufferAttribute(P, 3)); gh.setAttribute('c', new T.Float32BufferAttribute(C, 3)); gh.setAttribute('k', new T.Float32BufferAttribute(K, 2));
  const halo = new T.Points(gh, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { h: { value: 1 }, vida: comun.vida, prende: comun.prende },
    vertexShader: 'attribute vec3 c; attribute vec2 k; uniform float h, prende; varying vec3 v; void main() { float x = (position.x + 1.2) * .8387 + (-position.z - .3) * .5446, on = smoothstep(0., 1., (prende * 19. - x - 3.) / 3.5); vec4 q = modelViewMatrix * vec4(position, 1.); float d = -q.z; q.xyz *= max(.1, 1. - k.y * 1.15 / d); gl_Position = projectionMatrix * q; gl_PointSize = min(900., k.x * h * projectionMatrix[1][1] / d); v = c * smoothstep(.2, 1.2, d) * on; }',
    fragmentShader: 'varying vec3 v; uniform float vida; void main() { float r = length(gl_PointCoord - .5) * 2., a = pow(max(0., 1. - r), 2.6); gl_FragColor = vec4(v * a * vida, 1.); }' }));
  halo.renderOrder = 9; halo.frustumCulled = false; esc.add(halo);
  datos.haz.forEach(function (q) {
    const la = 5.2, g = new T.CylinderGeometry(.12, .12 + la * .30, la, 40, 1, true), m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Vector3(q[6], q[7], q[8]) } },
      vertexShader: 'varying float a, f; void main() { a = uv.y; vec4 q = modelViewMatrix * vec4(position, 1.); f = abs(dot(normalize(normalMatrix * normal), normalize(-q.xyz))); gl_Position = projectionMatrix * q; }',
      fragmentShader: 'varying float a, f; uniform vec3 c; void main() { gl_FragColor = vec4(c * .16 * pow(a, 1.8) * pow(f, 2.2), 1.); }' }));
    const d = new T.Vector3(q[3], q[5], -q[4]); m.position.set(q[0], q[2], -q[1]).addScaledVector(d, la / 2); m.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d); m.renderOrder = 8; m.layers.set(1); esc.add(m);
  });
  cam.layers.enable(1); cam2.layers.set(0);

  // ── Inauguración: guirnaldas de lamparitas y fuegos artificiales detrás de los ventanales ──
  function guirnaldas(P, C, K) {
    const hilo = [], bola = [], cols = [[1, .62, .26], [1, .70, .36], [1, .55, .20]];
    GUIRNALDAS.forEach(function (g, j) {
      const n = Math.round(Math.hypot(g[3] - g[0], g[4] - g[1]) / .42); let antes = null;
      for (let i = 0; i <= n * 2; i++) {
        const u = i / n / 2, p = sal(g[0] + (g[3] - g[0]) * u, g[1] + (g[4] - g[1]) * u, g[2] + (g[5] - g[2]) * u - g[6] * 4 * u * (1 - u));
        if (antes) hilo.push(...antes.toArray(), ...p.toArray()); antes = p;
        if (i % 2) { p.y -= .06; bola.push(p); const c = cols[(i + j) % 3]; P.push(p.x, p.y, p.z); C.push(c[0] * .44, c[1] * .44, c[2] * .44); K.push(.36, .05); }
      }
    });
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(hilo, 3)); esc.add(new T.LineSegments(gg, new T.LineBasicMaterial({ color: 0x120a06 })));
    const e = new T.InstancedMesh(new T.SphereGeometry(.028, 10, 8), new T.ShaderMaterial({ uniforms: { prende: comun.prende }, vertexShader: 'uniform float prende; varying float on; void main() { vec4 p = instanceMatrix * vec4(position, 1.); float x = (p.x + 1.2) * .8387 + (-p.z - .3) * .5446; on = smoothstep(0., 1., (prende * 19. - x - 3.) / 3.5); gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying float on; void main() { gl_FragColor = vec4(mix(vec3(.05, .03, .02), vec3(1., .86, .58), on), 1.); }' }), bola.length);
    const M = new T.Matrix4(); bola.forEach((p, i) => e.setMatrixAt(i, M.makeTranslation(p.x, p.y, p.z))); e.frustumCulled = false; esc.add(e);
  }
  let fuegos = null;
  if (noche) {
    const B_ = 7, N = celu ? 110 : 170, dir = [], sem = []; let q = 7; const az = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let b = 0; b < B_; b++) for (let i = 0; i < N; i++) { const a = az() * 6.2832, z = az() * 2 - 1, w = Math.sqrt(1 - z * z), k = .78 + .22 * az(); dir.push(w * Math.cos(a) * k, z * k, w * Math.sin(a) * k); sem.push(b, az()); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(dir, 3)); g.setAttribute('s', new T.Float32BufferAttribute(sem, 2));
    const o = sal(4, 8.2 + 21, 0), der = sal(5, 8.2 + 21, 0).sub(o);
    fuegos = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { fuerza: { value: 0 }, h: halo.material.uniforms.h, o: { value: o }, der: { value: der } },
      vertexShader: `attribute vec2 s; uniform float fuerza, h; uniform vec3 o, der; varying vec3 v; uniform float seg;
        float az(float n) { return fract(sin(n * 91.345) * 47453.5453); }
        void main() {
          float per = 5.6 + s.x * .37, T = seg / per + s.x / 7. + .13 * s.x, n = floor(T), e = fract(T) * per, id = n * 7.31 + s.x * 3.17;
          vec3 c = o + der * (az(id) * 24. - 11.) + vec3(0., 5.9 + 3.6 * az(id + 1.7), 0.);
          float tam = 2.1 + 2.0 * az(id + 4.1), sube = .85, u = e - sube; vec3 p; float b;
          if (u < 0.) { float k = e / sube; p = c - vec3(0., (1. - k) * (1. - k) * 9., 0.) - vec3(0., s.y * .5 * (1. - k), 0.); b = .20 * (1. - s.y) * k; }
          else { float r = 1. - exp(-u * 2.7); p = c + position * tam * r - vec3(0., .42 * u * u, 0.); b = pow(max(0., 1. - u / (2.1 + s.y * .9)), 1.6) * (u > 1.1 ? .55 + .45 * sin(u * 34. + s.y * 60.) : 1.); }
          float t = az(id + 9.3); vec3 co = t < .38 ? vec3(1., .46, .08) : t < .60 ? vec3(1., .09, .05) : t < .74 ? vec3(1., .74, .42) : t < .88 ? vec3(.14, .36, 1.) : vec3(.12, .85, .25);
          v = mix(co, vec3(1., .95, .85), exp(-max(u, 0.) * 9.)) * b * smoothstep(-.1, .22, abs(u) + step(u, 0.)) * fuerza;
          vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp(.15 * h * projectionMatrix[1][1] / -q.z, 1.8, 16.);
        }`,
      fragmentShader: 'varying vec3 v; void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(v * (pow(max(0., 1. - r), 2.2) * .9 + 1.3 * smoothstep(.5, .0, r)), 1.);\n#include <colorspace_fragment>\n}' }));
    fuegos.material.uniforms.seg = { value: 0 }; fuegos.frustumCulled = false; fuegos.renderOrder = 1; esc.add(fuegos);
  }

  let ancho = 0, altoPx = 0, calidad = 1;
  function medir() {
    const w = caja.clientWidth, h = caja.clientHeight, dp = devicePixelRatio || 1, d = Math.min(dp, celu ? 2 : 1.5) * calidad;
    r.setPixelRatio(d); r.setSize(w, h, false); ancho = w; altoPx = h * d;
    const k = Math.min(1, (celu ? 520 : 640) / Math.max(w * d, h * d) * 1.2); rt.setSize(Math.round(w * d * k), Math.round(h * d * k));
    comun.alto.value = 2.8; halo.material.uniforms.h.value = altoPx;
    cam.aspect = w / h;
  }
  const v = new T.Vector3(), mira = new T.Vector3(), sx = { x: 0, y: 0 };
  // libre: una cámara suelta (la entrada de la inauguración), en vez del punto t del recorrido
  function pose(t, vaiven, mx, my, libre) {
    const q = libre || camino(t, cam.aspect, enCelu());
    if (libre) gDj.visible = gMesa.visible = true; else if (celu && enCelu()) { gDj.visible = t < 5 && t > 1.8 || t > 6.3; gMesa.visible = t < 5.2 || t > 7.3; }   // lo que queda atrás no se dibuja
    cam.position.set(q.p[0], q.p[2], -q.p[1]); mira.set(q.m[0], q.m[2], -q.m[1]);
    const dist = cam.position.distanceTo(mira);
    v.subVectors(mira, cam.position).cross(cam.up).normalize();
    cam.position.addScaledVector(v, (mx * .05 + vaiven * .012 * Math.sin(performance.now() / 2900)) * dist); cam.position.y += (-my * .025 + vaiven * .005 * Math.sin(performance.now() / 2100)) * dist;
    cam.lookAt(mira); cam.fov = q.f; cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = q.c[0]; cam.projectionMatrix.elements[9] = q.c[1]; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
  }
  const S = new T.Matrix4().makeScale(1, -1, 1), sesgo = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), flip = new T.Matrix4().makeScale(1, -1, 1);

  function dibujar(ms) {
    const s = ms / 1000;
    giran.forEach(function (p) { p.matrix.copy(p.userData.base).multiply(new T.Matrix4().makeRotationY(-s * (p.userData.k === 1 ? 3.49 : 3.49))); p.updateMatrixWorld(true); if (p.userData.vin) p.userData.vin.uniforms.modelo3.value.setFromMatrix4(p.matrix); });
    agujas.forEach(function (p) { const k = p.userData.k; p.matrix.copy(p.userData.base).multiply(new T.Matrix4().makeRotationZ(.25 + .32 * Math.sin(s * 5.1 + k) * Math.sin(s * 2.3 + k * 2) - .25 * Math.abs(Math.sin(s * 3.7)))); p.updateMatrixWorld(true); });
    if (fuegos) { fuegos.material.uniforms.seg.value = s % 3600; fuegos.visible = fuegos.material.uniforms.fuerza.value > .01; }
    const piso = esc.userData.piso;
    // Cámara espejada bajo el piso
    cam2.matrixAutoUpdate = false; cam2.matrixWorld.copy(S).multiply(cam.matrixWorld).multiply(flip); cam2.matrixWorldInverse.copy(cam2.matrixWorld).invert(); cam2.matrixWorldAutoUpdate = false;
    cam2.projectionMatrix.copy(cam.projectionMatrix); cam2.projectionMatrix.elements[9] *= -1; cam2.projectionMatrixInverse.copy(cam2.projectionMatrix).invert();
    espejo.copy(sesgo).multiply(cam2.projectionMatrix).multiply(cam2.matrixWorldInverse);
    if (cam.position.y > .05) { piso.visible = false; const h0 = halo.material.uniforms.h.value; halo.material.uniforms.h.value = rt.height; r.setRenderTarget(rt); r.clear(); r.render(esc, cam2); r.setRenderTarget(null); halo.material.uniforms.h.value = h0; piso.visible = true; }
    r.render(esc, cam);
  }
  medir();
  // La entrada: de la puerta, por el medio del salón, hasta quedar frente a la radio (donde empieza el recorrido). k de 0 a 1
  function entrada(k) {
    const L = (x, y, z) => { const p = sal(x, y, z); return [p.x, -p.z, p.y]; }, ce = enCelu(), F = camino(0, cam.aspect, ce), nor = (p, m) => { const d = p.map((_, i) => m[i] - p[i]), l = Math.hypot(...d); return d.map(x => x / l); };
    const A = [L(2.5, -6.2, 1.72), L(5.7, 4.2, 2.35)], B = [L(3.35, -3.1, 1.60), L(5.5, 3.4, 1.72)], P = [A[0], B[0], F.p], D = [nor(...A), nor(...B), nor(F.p, F.m)];
    const u = k * k * (3 - 2 * k) * .55 + (1 - Math.pow(1 - k, 2)) * .45, q = (a, b, c) => { const w = 2 * b - (a + c) / 2; return (1 - u) * (1 - u) * a + 2 * u * (1 - u) * w + u * u * c; }, p = [0, 1, 2].map(i => q(P[0][i], P[1][i], P[2][i])), d = [0, 1, 2].map(i => q(D[0][i], D[1][i], D[2][i])), e = suave((k - .35) / .65);
    return { p, m: p.map((x, i) => x + d[i] * 3), f: (ce ? 62 : 60) * (1 - e) + F.f * e, c: [F.c[0] * e, F.c[1] * e] };
  }
  return { entrada, sal: (x, y, z) => { const p = sal(x, y, z); return [p.x, -p.z, p.y]; }, prender(x, f) { comun.prende.value = x; if (fuegos) fuegos.material.uniforms.fuerza.value = f; }, camino: t => camino(t, cam.aspect, enCelu()), lienzo, medir, pose, dibujar, r, esc, cam, bajarCalidad() { if (calidad > (celu ? .9 : .5)) { calidad *= .8; medir(); return true; } return false; } };
}
