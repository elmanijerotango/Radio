// En el servidor este archivo va pegado al final de RadioClock.gs
/* ═══ El Manijero · Tandas.gs · cómo se arma una tanda ═══
   Que sean de la misma orquesta no alcanza. Cada tema tiene una ficha: [cantado, cantante, año, disco, pulso, rítmico o melódico, fuerza, clima, huella].
   Una tanda sale de un tema y de los que más se le parecen: todos cantados o todos instrumentales, sin cambiar de cantante
   ni de época, con pulso casi igual y el mismo clima. Abre uno fuerte y conocido, el tercero es el más tranquilo y cierra el de más energía. */
const TD_PULSO = 7; // cuánto puede variar el pulso dentro de una tanda

// mezcla: tanda de varias orquestas (pocos valses o milongas): ahí no cuentan el cantante ni la época
function tdLejos(a, b, mezcla) { // 0 = iguales; null = no van juntos
  if (a[0] !== b[0]) return null;
  if (!mezcla && a[1] && b[1] && a[1] !== b[1]) return null;
  if (!mezcla && a[2] && b[2] && Math.abs(a[2] - b[2]) > 6) return null;
  const p = Math.abs(a[4] - b[4]); if (p > (mezcla ? 10 : TD_PULSO)) return null;
  let s = 0; for (let i = 0; i < a[8].length; i++) { const d = (a[8][i] - b[8][i]) / 16; s += d * d; }
  let r = Math.sqrt(s) + p * 0.22;
  if (a[3] && a[3] === b[3]) r -= 0.4;
  if (!a[1] !== !b[1]) r += 0.5; // de uno se sabe el cantante y del otro no
  return r;
}
// La mejor tanda que sale de ese tema: {l: temas en orden, d: qué tan despareja es}. lista: temas de la misma orquesta
function tdDesde(x, lista, F, cant, mezcla) {
  const l = [x], tit = {}; let peor = 0; tit[tdTit(x.T)] = 1;
  while (l.length < cant) {
    let m = null, md = 1e9;
    lista.forEach(y => {
      if (tit[tdTit(y.T)]) return; let s = 0, mx = 0;
      for (const z of l) { const d = tdLejos(F[z.ID], F[y.ID], mezcla); if (d === null) return; s += d; if (d > mx) mx = d; }
      s = s / l.length + mx * 0.5; if (s < md) { md = s; m = y; }
    });
    if (!m) return null;
    l.push(m); tit[tdTit(m.T)] = 1; if (md > peor) peor = md;
  }
  return { l: tdOrden(l, F), d: peor };
}
function tdTit(t) { return String(t).toLowerCase().replace(/\(.*?\)/g, '').trim(); }
function tdOrden(l, F) {
  l = l.slice(); const en = x => F[x.ID][5] + F[x.ID][6] + F[x.ID][4] * 0.05;
  const fin = l.slice().sort((a, b) => en(b) - en(a))[0]; l.splice(l.indexOf(fin), 1);
  const abre = l.slice().sort((a, b) => F[b.ID][6] - F[a.ID][6])[0]; l.splice(l.indexOf(abre), 1);
  l.sort((a, b) => F[b.ID][6] - F[a.ID][6]);
  return [abre].concat(l, [fin]);
}

// De una lista de temas, una de las tandas más parejas que se pueden armar (con algo de azar, para que no salgan siempre las mismas)
function tdElegir(lista, F, cant, tope, mezcla) {
  lista = lista.filter(x => F[x.ID]); if (lista.length < cant) return null;
  const desde = lista.slice().sort(() => Math.random() - 0.5).slice(0, 30), r = [];
  desde.forEach(x => { const t = tdDesde(x, lista, F, cant, mezcla); if (t && t.d <= tope) r.push(t); });
  if (!r.length) return null;
  r.sort((a, b) => a.d - b.d);
  const e = r[Math.floor(Math.random() * Math.ceil(r.length * 0.6))];
  e.rit = e.l.reduce((s, x) => s + F[x.ID][5], 0) / e.l.length; // más de 0: rítmica; menos: melódica
  return e;
}
