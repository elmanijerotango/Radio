/* Pasa un tema a mp3 en la compu de quien lo sube, aparte de la página para que no se trabe. Mono: 192 kbps, estéreo: 320 */
importScripts('mp3.js');
onmessage = e => {
  const { l, r } = e.data, n = l.length; let mono = !r;
  if (r) { let d = 0, s = 1e-9; for (let i = 0; i < n; i += 7) { d += (l[i] - r[i]) ** 2; s += l[i] ** 2 + r[i] ** 2; } mono = d / s < 1e-4; }
  const ent = f => { const o = new Int16Array(n); for (let i = 0; i < n; i++) { const v = f[i] < -1 ? -1 : f[i] > 1 ? 1 : f[i]; o[i] = Math.round(v * 32767); } return o; };
  const a = ent(l), b = mono ? null : ent(r), enc = new lamejs.Mp3Encoder(mono ? 1 : 2, 44100, mono ? 192 : 320), T = 1152, p = [];
  for (let i = 0, k = 0; i < n; i += T, k++) {
    const x = a.subarray(i, i + T), c = mono ? enc.encodeBuffer(x) : enc.encodeBuffer(x, b.subarray(i, i + T)); if (c.length) p.push(new Uint8Array(c));
    if (k % 400 === 0) postMessage({ va: i / n });
  }
  const f = enc.flush(); if (f.length) p.push(new Uint8Array(f));
  postMessage({ mp3: new Blob(p, { type: 'audio/mpeg' }) });
};
