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
const CELU = [
  [0, [.10, -1.42, 1.50], [-.20, 1.62, 1.08], 62, [.02, -.155]],
  // de la radio, por arriba de la mesa, hacia la ventana del Obelisco, y de ahí a la pareja
  [1, [-1.22, .02, 1.44], [-.44, 1.78, 1.13], 52, [0, -.40]],
  [2, [.08, 1.15, 1.80], [-.95, 9.9, 2.25], 56, [0, -.26]],
  [3, [-.32, 3.45, 1.86], [-1.18, 9.9, 2.8], 50, [0, -.06]],
  [4, [.22, 3.0, 1.74], [-.35, 9.9, 2.1], 52, [0, -.14]],
  [5, [.70, 2.30, 1.56], [1.75, 5.9, 1.2], 52, [0, -.20]],
  [5.55, [.82, 2.02, 1.48], [2.05, 5.5, 1.04], 52, [0, -.22]]
];
function armar(L, celu) {
  const K = L.slice(), R = celu ? 3.5 : 3.0, cp = celu ? [0, -.22] : [.16, 0], f = celu ? 52 : 44;
  // Vuelta completa a la pareja, entre las paradas 6 y 8
  for (let i = 0; i <= 12; i++) K.push([6 + i / 6, orbita(A0 + i * 30, R - .25 * Math.sin(i / 12 * Math.PI), 1.42 + .22 * Math.sin(i / 12 * Math.PI * 2)), CEN, f, cp]);
  // De la pista al escenario: se gira hacia el fondo y se pasea frente a los instrumentos
  K.push([8.4, sal(3.3, -.9, 1.6), sal(6.4, -3.9, 1.2), f + 4, cp]);
  if (celu) K.push([9, sal(4.35, .1, 1.75), sal(4.3, -8, 1.12), 56, [0, -.24]], [9.5, sal(4.95, -3.7, 1.5), sal(4.78, -7.7, 1.08), 54, [0, -.24]]);
  else K.push([9, sal(4.3, -3.3, 1.6), sal(4.2, -8, 1.30), 46, [.26, .02]], [9.5, sal(5.35, -5.15, 1.45), sal(5.0, -7.7, 1.12), 44, [.26, .02]]);
  // Del escenario a la consola: se pasa por el costado y se gira para quedar del lado del DJ
  K.push([9.75, sal(7.0, -6.3, 1.72), sal(8.6, -4.9, 1.0), f + 6, cp]);
  if (celu) K.push([10, sal(9.45, -6.55, 1.92), sal(8.72, -3.95, .98), 62, [0, -.20]], [10.6, sal(9.02, -5.32, 1.62), sal(8.50, -4.60, 1.0), 54, [0, -.22]]);
  else K.push([10, sal(9.62, -6.15, 1.78), sal(8.62, -3.6, .98), 48, [.20, 0]], [10.6, sal(8.98, -5.26, 1.46), sal(8.50, -4.60, 1.0), 44, [.24, .02]]);
  return K;
}
const RUTA = { compu: armar(COMPU, false), celu: armar(CELU, true) };
function curva(a, b, c, d, ta, tb, tc, td, t) {
  // Curva suave que pasa por todas las paradas aunque no estén a la misma distancia
  const u = (t - tb) / (tc - tb), h = tc - tb, m1 = ((c - a) / (tc - ta)) * h, m2 = ((d - b) / (td - tb)) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c + (u3 - u2) * m2;
}
export function camino(t, aspecto) {
  const una = aspecto < .9 ? RUTA.celu : RUTA.compu; t = Math.max(0, Math.min(una[una.length - 1][0], t));
  let i = 0; while (i < una.length - 2 && t > una[i + 1][0]) i++;
  const b = una[i], c = una[i + 1], a = una[i - 1] || [b[0] - 1, b[1], b[2], b[3], b[4]], d = una[i + 2] || [c[0] + 1, c[1], c[2], c[3], c[4]];
  const q = (f) => curva(f(a), f(b), f(c), f(d), a[0], b[0], c[0], d[0], t);
  return { p: [0, 1, 2].map(k => q(x => x[1][k])), m: [0, 1, 2].map(k => q(x => x[2][k])), f: q(x => x[3]), c: [0, 1].map(k => q(x => x[4][k])) };
}
