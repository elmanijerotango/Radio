/* El Manijero · limpieza de grabaciones viejas (corre aparte, en el hilo del sonido)
   1. Púa: detecta los chasquidos y rellena ese instante con lo que hay alrededor.
   2. Soplido: baja los agudos solo cuando ahí hay ruido de fondo y no música. */

const DEMORA = 64, LARGO = 256, MASCARA = 255;

class Limpieza extends AudioWorkletProcessor {
  constructor() {
    super();
    this.c = [0, 1].map(() => ({
      buf: new Float32Array(LARGO), mal: new Uint8Array(LARGO), x1: 0, x2: 0, dif: 0.01, pico: 0, espera: 0, sale: 0,
      b1: 0, b2: 0, e1: 0, e2: 0,
    }));
    this.n = 0;
    this.env = 0; this.piso = 0.01; this.g = 1;
    const w = Math.tan(Math.PI * 4200 / sampleRate), k = 1 / (1 + Math.SQRT2 * w + w * w);
    this.a0 = w * w * k; this.a1 = 2 * (w * w - 1) * k; this.a2 = (1 - Math.SQRT2 * w + w * w) * k;
    const s = seg => 1 - Math.exp(-1 / (seg * sampleRate));
    this.kDif = s(0.012); this.kSube = s(0.002); this.kBaja = s(0.07); this.kG = s(0.008);
    this.pPico = Math.exp(-1 / (0.03 * sampleRate));
    this.pisoSube = Math.pow(10, 1.2 / 20 / sampleRate); // 1,2 dB por segundo
  }

  process(entradas, salidas) {
    const ent = entradas[0], sal = salidas[0];
    if (!ent.length) return true;
    const canales = Math.min(2, sal.length), N = sal[0].length;
    for (let i = 0; i < N; i++) {
      let agudo = 0;
      const n = this.n;
      for (let q = 0; q < canales; q++) {
        const c = this.c[q], x = (ent[q] || ent[0])[i];
        const d = Math.abs(x - 2 * c.x1 + c.x2);
        c.x2 = c.x1; c.x1 = x;
        c.buf[n & MASCARA] = x;
        c.mal[n & MASCARA] = 0;
        // Un golpe de púa es suelto; el arco y el bandoneón repiten su pulso: esos no se tocan
        if (c.espera > 0) { c.mal[n & MASCARA] = 1; c.espera--; }
        else if (d > 9 * c.dif + 0.012 && d > 3 * c.pico) {
          for (let j = 0; j < 6; j++) c.mal[(n - j) & MASCARA] = 1;
          c.espera = 10;
          c.pico = d * 0.35;
        } else {
          c.dif += (d - c.dif) * this.kDif;
          c.pico = Math.max(d, c.pico * this.pPico);
        }
        // Salida demorada, con los chasquidos rellenados
        const m = n - DEMORA;
        let y = c.buf[m & MASCARA];
        if (c.mal[m & MASCARA]) {
          let f = 1;
          while (f < DEMORA && c.mal[(m + f) & MASCARA]) f++;
          y = c.sale + (c.buf[(m + f) & MASCARA] - c.sale) / (f + 1);
        }
        c.sale = y;
        // Separa graves y agudos: juntos dan exactamente el original
        const g = this.a0 * (y + 2 * c.b1 + c.b2) - this.a1 * c.e1 - this.a2 * c.e2;
        c.b2 = c.b1; c.b1 = y; c.e2 = c.e1; c.e1 = g;
        c.lo = g; c.hi = y - g;
        const a = Math.abs(c.hi);
        if (a > agudo) agudo = a;
      }
      this.env += (agudo - this.env) * (agudo > this.env ? this.kSube : this.kBaja);
      // El piso baja enseguida y sube despacio: así aprende el soplido de cada disco
      this.piso = Math.min(0.03, Math.max(1e-5, this.env < this.piso ? this.piso + (this.env - this.piso) * 0.0005 : this.piso * this.pisoSube));
      const r = this.env / (this.piso * 2.4);
      const meta = r >= 1 ? 1 : Math.max(0.22, r * r);
      this.g += (meta - this.g) * this.kG;
      for (let q = 0; q < canales; q++) sal[q][i] = this.c[q].lo + this.c[q].hi * this.g;
      this.n++;
    }
    return true;
  }
}
registerProcessor('limpieza', Limpieza);
