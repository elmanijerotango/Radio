/* El Manijero · el locutor
   Entre tanda y tanda, la cortina sale con la voz ya mezclada (la música baja mientras habla). Como es un solo audio,
   anda igual con el teléfono bloqueado. Todo sale del reloj: todos escuchan lo mismo al mismo tiempo.
   Para sumar uno: subir el mp3 a voz/ (75 segundos, con su música) y agregarlo acá con el segundo en que termina de hablar. */
// Los de siempre: van intercalados con los de la semana
const LOCUTOR = [['id1', 14.5], ['quien1', 11.9], ['id2', 12.0], ['id3', 13.4], ['quien2', 10.1], ['id4', 11.6], ['id5', 9.8]];
// Poemas del rinconcito, picardías (pic) y "¿Sabías que...?" (sab): van los 28, uno atrás del otro, y recién ahí se vuelve a empezar
const LOCUTOR_RINCON = [
  [['byron', 37.1], ['pic1', 25.5], ['sab1', 19.3], ['organillo', 33.3], ['pic2', 20.8], ['sab3', 21.5], ['verlaine', 33.9]],
  [['musset', 30.1], ['pic3', 26.0], ['sab4', 21.6], ['agustini', 31.1], ['pic4', 22.3], ['sab5', 21.0], ['dowson', 36.0]],
  [['rossetti', 33.9], ['pic5', 19.8], ['sab7', 17.1], ['silva', 30.2], ['pic6', 24.7], ['sab8', 19.7], ['heine', 32.0]],
  [['carriego', 31.4], ['pic7', 24.6], ['sab6', 21.6], ['moore', 30.8], ['pic8', 21.2], ['sab2', 19.3], ['valmore', 34.4]]
].flat();
// Turnos del rinconcito, de cada 24 (los que quedan libres de destacados y de cortinas solas)
const LOCUTOR_TURNOS = [3, 6, 7, 15, 19, 22];
// Avisos con fecha: desde y hasta cuándo se pasan (hora de Buenos Aires). Van cada tanto, nunca dos veces seguidas
const LOCUTOR_FECHA = [
  { v: ['inaugura', 19.9], de: 0, a: Date.parse('2027-01-01T00:00:00-03:00') },
  { v: ['enero1', 41.2], de: Date.parse('2027-01-01T08:00:00-03:00'), a: Date.parse('2027-01-01T21:30:00-03:00') }
];
// El 31 a la noche, con D'Arienzo de fondo: va seguido hasta las 12 y ahí se corta solo
const LOCUTOR_31 = { v: ['justo31', 45.9], a: Date.parse('2027-01-01T00:00:00-03:00') };
// Mes de inauguración: contarle a la gente todo lo que hay. Rotan solos durante enero de 2027
const LOCUTOR_MES = { de: Date.parse('2027-01-01T00:00:00-03:00'), a: Date.parse('2027-02-01T00:00:00-03:00'), v: [['mes', 30.8], ['en-hoy', 29.1], ['en-pedir', 30.6], ['en-milongas', 34.5], ['en-mundo', 41.3], ['en-app', 31.6], ['en-musicos', 33.1], ['en-oficios', 29.9]] };
// Los destacados de la guía: uno cada 44 minutos, rotando. El tercer dato, si está, es desde cuándo se pasa. Si alguno deja de ser destacado, sacarlo de acá
const LOCUTOR_DESTACADOS = [['av-viruta', 32.5, Date.parse('2027-01-01T00:00:00-03:00')], ['av-fuego', 38.8], ['av-moncheri', 39.4], ['av-hipolito', 41.1]];

// Devuelve la cortina con locución, o la misma si no corresponde. "dura": cuántos segundos va a sonar
function conLocutor(x, dura) {
  if (!esCortina(x)) return x;
  // Turnos de 11 minutos (lo que dura una tanda): los avisos, los de siempre y el rinconcito. La mitad del turno evita que se repita en tandas cortas
  const n = Math.floor(x.ini / 660000), mitad = x.ini % 660000 < 330000 ? 0 : 1, m = (n >> 1) * 2 + mitad, hoy = LOCUTOR_FECHA.find(a => x.ini >= a.de && x.ini < a.a);
  const tur = LOCUTOR_TURNOS.indexOf(n % 24), sem = LOCUTOR_RINCON[(Math.floor(n / 24) * LOCUTOR_TURNOS.length + Math.max(0, tur) + mitad * 14) % LOCUTOR_RINCON.length];
  const ld = LOCUTOR_DESTACADOS.filter(d => !d[2] || x.ini >= d[2]), des = n % 4 === 1 && ld.length ? ld[((n >> 2) + mitad) % ld.length] : null;
  const es31 = n % 2 === 0 && x.ini < LOCUTOR_31.a; // una cortina sí y una no
  if (!des && !es31 && n % 3 === 2) return x; // una de cada tres cortinas va sola, con su música
  const enero = x.ini >= LOCUTOR_MES.de && x.ini < LOCUTOR_MES.a;
  const v = des || (es31 ? LOCUTOR_31.v : hoy && n % 4 === mitad * 2 && !(enero && (n >> 2) % 2) ? hoy.v : enero && n % 4 === mitad * 2 ? LOCUTOR_MES.v[((n >> 2) + mitad * 3) % LOCUTOR_MES.v.length] : tur >= 0 ? sem : LOCUTOR[m % LOCUTOR.length]), id = 'voz-' + v[0];
  if (v[1] + 1.5 > dura || txMalos[id]) return x; // no entra entero: la cortina sola
  return Object.assign({}, x, { ID: id, T: 'El Manijero', O: 'Estudio Tango', A: 'voz/' + v[0] + '.mp3?v=3' });
}
// Cómo se muestra una cortina: con su nombre si va sola, o como Cortina si habla el locutor
function nombreCortina(x) { return conLocutor(x, 60) === x ? x.T : 'Cortina'; }
