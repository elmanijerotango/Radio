/* El Manijero · el locutor
   Entre tanda y tanda, la cortina sale con la voz ya mezclada (la música baja mientras habla). Como es un solo audio,
   anda igual con el teléfono bloqueado. Todo sale del reloj: todos escuchan lo mismo al mismo tiempo.
   Para sumar uno: subir el mp3 a voz/ (75 segundos, con su música) y agregarlo acá con el segundo en que termina de hablar. */
// Los de siempre: van intercalados con los de la semana
const LOCUTOR = [['id1', 14.5], ['quien1', 11.9], ['id2', 12.0], ['id3', 13.4], ['quien2', 10.1], ['id4', 11.6], ['id5', 9.8]];
// El repertorio cambia solo cada lunes a las 0 (hora de Buenos Aires): poemas del rinconcito, picardías (pic) y "¿Sabías que...?" (sab).
// Al terminar la última semana vuelve a la primera; para sumar otra, agregar un renglón
const LOCUTOR_SEMANAS = [
  [['byron', 37.1], ['pic1', 22.8], ['sab1', 20.6], ['organillo', 33.3], ['pic2', 18.7], ['sab3', 22.2], ['verlaine', 33.9]],
  [['musset', 30.1], ['pic3', 23.5], ['sab4', 23.0], ['agustini', 31.1], ['pic4', 19.6], ['sab5', 22.0], ['dowson', 36.0]],
  [['rossetti', 33.9], ['pic5', 17.7], ['sab7', 18.4], ['silva', 30.2], ['pic6', 22.3], ['sab8', 20.7], ['heine', 32.0]],
  [['carriego', 31.4], ['pic7', 21.9], ['sab6', 22.3], ['moore', 30.8], ['pic8', 19.1], ['sab2', 20.3], ['valmore', 34.4]]
];
const LOCUTOR_LUNES = Date.parse('2026-12-28T00:00:00-03:00');
// Avisos con fecha: desde y hasta cuándo se pasan (hora de Buenos Aires). Van cada tanto, nunca dos veces seguidas
const LOCUTOR_FECHA = [
  { v: ['inaugura', 15.8], de: 0, a: Date.parse('2027-01-01T00:00:00-03:00') },
  { v: ['enero1', 38.8], de: Date.parse('2027-01-01T08:00:00-03:00'), a: Date.parse('2027-01-01T21:30:00-03:00') }
];

// Devuelve la cortina con locución, o la misma si no corresponde. "dura": cuántos segundos va a sonar
function conLocutor(x, dura) {
  if (!esCortina(x)) return x;
  // Turnos de 11 minutos (lo que dura una tanda): uno de siempre, uno de la semana. La mitad del turno evita que se repita en tandas cortas
  const n = Math.floor(x.ini / 660000), mitad = x.ini % 660000 < 330000 ? 0 : 1, m = (n >> 1) * 2 + mitad, hoy = LOCUTOR_FECHA.find(a => x.ini >= a.de && x.ini < a.a);
  const sem = LOCUTOR_SEMANAS[Math.max(0, Math.floor((x.ini - LOCUTOR_LUNES) / 604800000)) % LOCUTOR_SEMANAS.length];
  const v = hoy && n % 4 === mitad * 2 ? hoy.v : n % 2 ? sem[m % sem.length] : LOCUTOR[m % LOCUTOR.length], id = 'voz-' + v[0];
  if (v[1] + 1.5 > dura || txMalos[id]) return x; // no entra entero: la cortina sola
  return Object.assign({}, x, { ID: id, A: 'voz/' + v[0] + '.mp3?v=2' });
}
