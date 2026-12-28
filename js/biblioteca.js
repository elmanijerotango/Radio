/* El Manijero · Mi biblioteca: lee la carpeta de música de la persona y averigua título, orquesta y ritmo de cada tema.
   Nada se sube: los archivos se leen y suenan en este mismo aparato. */
const Biblioteca = (function () {
  // Orquestas conocidas y su clima: m movida, t tranquila, v media, p dramática
  const ORQ = [["D'Arienzo", 'm', /d.?arienzo/], ['Carlos Di Sarli', 't', /di ?sarli/], ['Aníbal Troilo', 'v', /troilo|pichuco/], ['Rodolfo Biagi', 'm', /biagi/], ["D'Agostino - Vargas", 't', /d.?agostino|angel vargas/], ['Ricardo Tanturi', 'm', /tanturi/], ['Alfredo de Angelis', 't', /de ?angelis/], ['Francisco Canaro', 't', /canaro|quinteto pirincho/], ['Osvaldo Fresedo', 't', /fresedo/], ['Pedro Laurenz', 'v', /laurenz/], ['Osvaldo Pugliese', 'p', /pugliese/], ['Miguel Caló', 't', /\bcalo\b/], ['Lucio Demare', 't', /demare/], ['Enrique Rodríguez', 'm', /enrique rodriguez/], ['Francisco Lomuto', 'm', /lomuto/], ['Edgardo Donato', 'm', /\bdonato\b(?! racc)/], ['Donato Racciatti', 'v', /racciatti/], ['Ricardo Malerba', 'v', /malerba/], ['Típica Victor', 't', /tipica victor|\botv\b/], ['Roberto Firpo', 'm', /firpo/], ['Fulvio Salamanca', 'v', /salamanca/], ['Héctor Varela', 'v', /varela/], ['Osmar Maderna', 't', /maderna/], ['Alfredo Gobbi', 'v', /gobbi/], ['Florindo Sassone', 'v', /sassone/], ['Francini - Pontier', 'v', /francini|pontier/], ['Juan Carlos Cobián', 't', /cobian/], ['Color Tango', 'p', /color tango/]];
  const SUENAN = /\.(mp3|m4a|aac|ogg|opus|flac|wav)$/i, llano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let temas = [], archivos = {};

  // ── Etiquetas del mp3 (ID3): se lee solo el comienzo, y se saltea la tapa ──
  function texto(b) {
    const c = b[0], r = b.subarray(1); let s;
    if (c === 1 || c === 2) s = new TextDecoder(c === 2 || (r[0] === 254 && r[1] === 255) ? 'utf-16be' : 'utf-16le').decode(r); else s = new TextDecoder(c === 3 ? 'utf-8' : 'windows-1252').decode(r);
    return s.replace(/\ufeff/g, '').split('\0').filter(Boolean)[0] || '';
  }
  async function etiquetas(f) {
    const o = {}; let base = 0, b = new Uint8Array(await f.slice(0, 65536).arrayBuffer()), ini = 0;
    if (b[0] === 73 && b[1] === 68 && b[2] === 51) {
      const v = b[3], sinc = p => (b[p] & 127) << 21 | (b[p + 1] & 127) << 14 | (b[p + 2] & 127) << 7 | (b[p + 3] & 127), fin = 10 + sinc(6), cab = v === 2 ? 6 : 10; ini = fin; let p = 10;
      for (let n = 0; n < 80 && p + cab < fin; n++) {
        if (p - base + cab > b.length) { base = p; b = new Uint8Array(await f.slice(base, base + 65536).arrayBuffer()); if (b.length < cab) break; }
        const q = p - base, id = String.fromCharCode(...b.subarray(q, q + (v === 2 ? 3 : 4))); if (!/^[A-Z0-9]{3,4}$/.test(id)) break;
        const t = v === 2 ? b[q + 3] << 16 | b[q + 4] << 8 | b[q + 5] : v === 4 ? sinc(q + 4) : (b[q + 4] << 24 | b[q + 5] << 16 | b[q + 6] << 8 | b[q + 7]) >>> 0;
        const k = { TIT2: 't', TT2: 't', TPE1: 'a', TP1: 'a', TPE2: 'a2', TP2: 'a2', TCON: 'g', TCO: 'g' }[id];
        if (k && t > 1 && t < 4000) { if (q + cab + t > b.length) { base = p; b = new Uint8Array(await f.slice(base, base + 65536).arrayBuffer()); n--; continue; } o[k] = texto(b.subarray(q + cab, q + cab + t)).trim(); }
        p += cab + t; if (o.t && o.a && o.g && o.a2) break;
      }
    }
    if (/\.mp3$/i.test(f.name)) { // duración aproximada, por el peso
      const h = new Uint8Array(await f.slice(ini, ini + 4096).arrayBuffer());
      for (let i = 0; i < h.length - 4; i++) if (h[i] === 255 && (h[i + 1] & 0xE6) === 0xE2) { const m1 = (h[i + 1] & 8) > 0, r = (m1 ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[h[i + 2] >> 4]; if (r) { o.d = (f.size - ini) * 8 / (r * 1000); break; } }
    }
    return o;
  }
  function entender(f, ruta, e) {
    const partes = ruta.split('/'), nom = partes.pop().replace(/\.\w+$/, '').replace(/_/g, ' ').replace(/^\s*\d{1,3}\s*[-.)]*\s+/, ''), trozos = nom.split(/\s+-\s+/), carp = partes.slice(1).concat(partes.length > 1 ? [] : partes);
    const t = e.t || trozos[trozos.length - 1] || nom, quien = [e.a, e.a2, trozos.length > 1 ? trozos[0] : '', carp.slice().reverse().join(' ')], donde = llano([e.g, carp.join(' '), nom].join(' '));
    let hit; for (const q of quien) { const z = llano(q); hit = z && ORQ.find(o => o[2].test(z)); if (hit) break; }
    const o = hit ? hit[0] : (e.a || e.a2 || (trozos.length > 1 ? trozos[0] : carp[carp.length - 1]) || 'Sin orquesta').slice(0, 60);
    const g = /cortina/.test(donde) ? 'c' : /\b(vals|valses|waltz|valzer|valsecito)\b/.test(donde) ? 'w' : /\bmilongas?\b/.test(llano(e.g)) || /\bmilongas?\b/.test(llano(carp[carp.length - 1])) || /\(milonga\)|- milonga\b/.test(llano(nom)) ? 'x' : hit ? hit[1] : 'v';
    return { id: 'mia:' + ruta, u: 'mia:' + ruta, t: t.slice(0, 90), o, e: g, d: e.d > 40 && e.d < 1200 ? Math.round(e.d) : 170, v: .8, mia: 1 };
  }

  async function leer(lista, avance) { // lista: [archivo, ruta]
    const L = lista.filter(x => SUENAN.test(x[1]) && !/(^|\/)\._/.test(x[1])), sal = [], arch = {}; let i = 0, h = 0;
    const obrero = async () => { while (i < L.length) { const [f, r] = L[i++]; try { sal.push(entender(f, r, await etiquetas(f))); arch['mia:' + r] = f; } catch (e) {} if (++h % 25 === 0) avance(h, L.length); } };
    await Promise.all(Array.from({ length: 6 }, obrero));
    temas = sal.sort((a, b) => a.u < b.u ? -1 : 1); archivos = arch;
    return { n: temas.length, wma: lista.filter(x => /\.wma$/i.test(x[1])).length };
  }

  // ── La carpeta. Chrome y Edge en la compu se la acuerdan: la próxima vez es un solo toque ──
  const caja = (modo, f) => new Promise((si, no) => { const a = indexedDB.open('manijero', 1); a.onupgradeneeded = () => a.result.createObjectStore('b'); a.onerror = no; a.onsuccess = () => { const r = f(a.result.transaction('b', modo).objectStore('b')); r.onsuccess = () => si(r.result); r.onerror = no; }; });
  const guardada = () => window.showDirectoryPicker ? caja('readonly', s => s.get('carpeta')).catch(() => null) : Promise.resolve(null);
  async function andar(dir, ruta, sal) { for await (const e of dir.values()) { if (sal.length > 20000) return; if (e.kind === 'directory') await andar(e, ruta + e.name + '/', sal); else if (SUENAN.test(e.name) || /\.wma$/i.test(e.name)) sal.push([await e.getFile(), ruta + e.name]); } }
  async function abrirCarpeta(vieja, avance) {
    let d = vieja && await guardada();
    if (d) { if (await d.queryPermission({ mode: 'read' }) !== 'granted' && await d.requestPermission({ mode: 'read' }) !== 'granted') return null; }
    else { d = await window.showDirectoryPicker({ id: 'tangos', mode: 'read', startIn: 'music' }); caja('readwrite', s => s.put(d, 'carpeta')).catch(() => {}); }
    const sal = []; avance(0, 0); await andar(d, d.name + '/', sal); return leer(sal, avance);
  }

  // ── Volumen parejo: se mide cada tema un rato antes de que suene ──
  async function volumen(f) {
    const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, a = await new C(1, 1, 8000).decodeAudioData(await f.arrayBuffer()), x = a.getChannelData(0), n = 3200, b = [];
    for (let i = 0; i + n <= x.length; i += n) { let s = 0; for (let k = 0; k < n; k++) s += x[i + k] * x[i + k]; if (s / n > 1e-7) b.push(s / n); }
    if (!b.length) return { v: .8, d: a.duration };
    const med = l => l.reduce((p, q) => p + q, 0) / l.length, m = med(b), z = med(b.filter(q => q > m * .1)), db = 10 * Math.log10(z) + 3.5; // + 3.5: suenan los dos parlantes
    return { v: Math.max(.3, Math.min(1, Math.pow(10, (-21 - db) / 20))), d: a.duration };
  }
  return { leer, abrirCarpeta, guardada, volumen, temas: () => temas, archivo: u => archivos[u] };
})();
