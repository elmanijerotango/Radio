/* El recorrido de la cámara. Medidas en metros, como en Blender (x derecha, y al fondo, z arriba).
   t = número de parada (con decimales entre una y otra). Cada parada: p = dónde está la cámara, m = a dónde mira, f = apertura, c = corrimiento del encuadre */
const G = 33 * Math.PI / 180, sal = (x, y, z) => [x * Math.cos(G) - y * Math.sin(G) - 1.2, x * Math.sin(G) + y * Math.cos(G) + .3, z];
const PAREJA = sal(5.6, 2.4, 0);
const orbita = (g, radio, z) => { const a = g * Math.PI / 180; return [PAREJA[0] + radio * Math.cos(a), PAREJA[1] + radio * Math.sin(a), z]; };
const CEN = [PAREJA[0], PAREJA[1], .98], A0 = -112;   // A0: ángulo desde el que se llega a la pareja

// k: [parada, cámara, mira, apertura, corrimiento]
const COMPU = [
  [0, [.18, -.70, 1.62], [-.02, 1.75, 1.14], 47, [.12, .20]],
  [1, [-1.02, .42, 1.42], [-.42, 1.75, 1.10], 40, [.30, 0]],
  [2, [-.62, .50, 1.36], [-.42, 1.32, .93], 38, [.30, 0]],
  [3, [.24, .52, 1.26], [-.16, 1.22, .93], 38, [.30, 0]],
  [4, [.50, 1.02, 1.30], [-.26, 1.75, 1.10], 38, [.30, 0]],
  [5, [.92, .92, 1.62], [-.40, 2.05, 1.14], 46, [.30, 0]],
  [5.55, [1.50, 1.62, 1.72], [1.35, 5.2, 1.12], 52, [.14, 0]]
];
// Celular: un solo travelling. t = pantallas bajadas (0 a 8). Altura pareja, sin subir ni bajar, y la cabeza gira siempre para el mismo lado.
// Medidas en el piso del salón (x a lo largo, y hacia las ventanas); v = hacia dónde mira, en grados
const LARGO_CELU = 8, CX = 5.6, CY = 2.4;
const TRAVELLING = (function () {
  const K = [[0, .15, -2.15, 63], [.4, 1.62, -1.92, 69], [.8, 3.45, -1.58, 78]];
  const ronda = (t, a, r) => K.push([t, CX + r * Math.cos(a * Math.PI / 180), CY + r * Math.sin(a * Math.PI / 180), a + 180]);
  for (let k = 0; k <= 6; k++) ronda(1.2 + k * .2, -90 + k * 30, 3.6 - .5 * k / 6);          // media vuelta: el salón entero, con "Sonando ahora"
  for (let k = 1; k <= 12; k++) ronda(2.4 + k * .2, 90 + k * 30, 3.1);                       // la vuelta completa a la pareja, con la Guía
  K.push([5.1, 3.7, 4.2, 636], [5.4, 2.95, 1.7, 639], [5.65, 2.62, -.9, 640], [5.9, 2.7, -3.1, 640], [6.15, 3.55, -4.15, 641], [6.42, 4.9, -4.5, 645], [6.7, 6.25, -5.1, 661], // una pasada frente a los instrumentos
    [6.95, 7.3, -5.85, 692], [7.2, 8.2, -6.35, 730], [7.5, 9.0, -6.55, 772], [7.75, 9.35, -6.52, 803], [8, 9.45, -6.45, 826]);      // y se da vuelta hasta quedar en la consola
  const N = 800, cr = (f, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const b = K[i], c = K[i + 1], a = K[i - 1] || [2 * b[0] - c[0], ...[1, 2, 3].map(q => 2 * b[q] - c[q])], d = K[i + 2] || [2 * c[0] - b[0], ...[1, 2, 3].map(q => 2 * c[q] - b[q])]; return curva(a[f], b[f], c[f], d[f], a[0], b[0], c[0], d[0], t); };
  // se suaviza todo junto para que no se sienta ningún cambio de marcha
  const crudo = [1, 2, 3].map(f => Array.from({ length: N + 1 }, (_, i) => cr(f, i / N * LARGO_CELU))), S = 13;
  return crudo.map(L => L.map(function (_, i) { let s = 0, w = 0; const m = Math.min(3 * S, i, N - i); for (let k = -m; k <= m; k++) { const g = Math.exp(-k * k / (2 * S * S)); s += g * L[i + k]; w += g; } return s / w; }));
})();
function travelling(t) {
  const n = TRAVELLING[0].length - 1, q = Math.max(0, Math.min(1, t / LARGO_CELU)) * n, i = Math.min(n - 1, Math.floor(q)), u = q - i, [x, y, v] = TRAVELLING.map(L => L[i] + (L[i + 1] - L[i]) * u);
  const f = Math.max(0, Math.min(1, (t - 6) / 1.8)), e = f * f * (3 - 2 * f), z = 1.40 + .46 * e, baja = Math.tan((5.5 + 11 * e) * Math.PI / 180), a = v * Math.PI / 180;   // recién al final sube apenas, para ver los discos
  return { p: sal(x, y, z), m: sal(x + 3 * Math.cos(a), y + 3 * Math.sin(a), z - 3 * baja), f: 60, c: [0, -.20] };
}
function armar(L) {
  const K = L.slice(), R = 3.0, cp = [.16, 0], f = 44;
  // Vuelta completa a la pareja, entre las paradas 6 y 8
  for (let i = 0; i <= 12; i++) K.push([6 + i / 6, orbita(A0 + i * 30, R - .25 * Math.sin(i / 12 * Math.PI), 1.42 + .22 * Math.sin(i / 12 * Math.PI * 2)), CEN, f, cp]);
  // De la pista al escenario: se gira hacia el fondo y se pasea frente a los instrumentos
  K.push([8.4, sal(3.3, -.9, 1.6), sal(6.4, -3.9, 1.2), f + 4, cp], [9, sal(4.3, -3.3, 1.6), sal(4.2, -8, 1.30), 46, [.26, .02]], [9.5, sal(5.35, -5.15, 1.45), sal(5.0, -7.7, 1.12), 44, [.26, .02]]);
  // Del escenario a la consola: se pasa por el costado y se gira para quedar del lado del DJ
  K.push([9.75, sal(7.0, -6.3, 1.72), sal(8.6, -4.9, 1.0), f + 6, cp], [10, sal(9.62, -6.15, 1.78), sal(8.62, -3.6, .98), 48, [.20, 0]], [10.6, sal(8.98, -5.26, 1.46), sal(8.50, -4.60, 1.0), 44, [.24, .02]]);
  return K;
}
const RUTA = armar(COMPU);
function curva(a, b, c, d, ta, tb, tc, td, t) {
  // Curva suave que pasa por todas las paradas aunque no estén a la misma distancia
  const u = (t - tb) / (tc - tb), h = tc - tb, m1 = ((c - a) / (tc - ta)) * h, m2 = ((d - b) / (td - tb)) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c + (u3 - u2) * m2;
}
export function camino(t, aspecto, celu) {
  if (celu === undefined) celu = aspecto < .9;
  if (celu) return travelling(t);
  const una = RUTA; t = Math.max(0, Math.min(una[una.length - 1][0], t));
  let i = 0; while (i < una.length - 2 && t > una[i + 1][0]) i++;
  const b = una[i], c = una[i + 1], a = una[i - 1] || [b[0] - 1, b[1], b[2], b[3], b[4]], d = una[i + 2] || [c[0] + 1, c[1], c[2], c[3], c[4]];
  const q = (f) => curva(f(a), f(b), f(c), f(d), a[0], b[0], c[0], d[0], t);
  return { p: [0, 1, 2].map(k => q(x => x[1][k])), m: [0, 1, 2].map(k => q(x => x[2][k])), f: !celu && aspecto < 1.2 ? 2 * Math.atan(Math.tan(q(x => x[3]) * Math.PI / 360) * Math.min(1.5, 1.2 / aspecto)) * 180 / Math.PI : q(x => x[3]), c: [0, 1].map(k => q(x => x[4][k])) };
}
