/* El Manijero · el locutor
   Entre tanda y tanda, la cortina sale con la voz ya mezclada (la música baja mientras habla). Como es un solo audio,
   anda igual con el teléfono bloqueado. Todo sale del reloj: todos escuchan lo mismo al mismo tiempo.
   Para sumar uno: subir el mp3 a voz/ (75 segundos, con su música) y agregarlo acá con el segundo en que termina de hablar. */
const LOCUTOR = [['id1', 14.5], ['byron', 37.6], ['quien1', 11.9], ['id2', 12.0], ['musset', 30.6], ['id3', 13.4], ['rossetti', 34.4], ['quien2', 10.1], ['dowson', 36.4], ['id4', 11.6], ['heine', 32.5], ['id5', 9.8], ['carriego', 31.9]];
// Avisos con fecha: desde y hasta cuándo se pasan (hora de Buenos Aires). Van cada tanto, nunca dos veces seguidas
const LOCUTOR_FECHA = [
  { v: ['inaugura', 15.8], de: 0, a: Date.parse('2027-01-01T00:00:00-03:00') },
  { v: ['enero1', 38.8], de: Date.parse('2027-01-01T08:00:00-03:00'), a: Date.parse('2027-01-01T21:30:00-03:00') }
];

// Devuelve la cortina con locución, o la misma si no corresponde. "dura": cuántos segundos va a sonar
function conLocutor(x, dura) {
  if (!esCortina(x)) return x;
  const n = Math.floor(x.ini / 480000), hoy = LOCUTOR_FECHA.find(a => x.ini >= a.de && x.ini < a.a);
  const v = hoy && n % 3 === 0 ? hoy.v : LOCUTOR[n % LOCUTOR.length], id = 'voz-' + v[0];
  if (v[1] + 1.5 > dura || txMalos[id]) return x; // no entra entero: la cortina sola
  return Object.assign({}, x, { ID: id, A: 'voz/' + v[0] + '.mp3?v=1' });
}
