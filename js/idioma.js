/* Estudio Tango · los idiomas. La web está escrita en castellano; si el aparato habla otro idioma, cada texto se cambia
   al momento de aparecer con js/idiomas/XX.js (salen de js/fuente/idiomas/tabla.txt con armar.py).
   No se tocan los nombres de temas, orquestas y milongas, ni lo que escribe la gente.
   Un link con ?idioma=en, fr, pt, it o es abre directo en ese idioma. */
const IDIOMAS = { es: 'Español', en: 'English', fr: 'Français', pt: 'Português', it: 'Italiano' };
const IDI = (function () {
  const pedido = (/[?&]idioma=(es|en|fr|pt|it)\b/.exec(location.search) || [])[1];
  if (pedido) { try { localStorage.setItem('idioma', pedido); } catch (e) {} return pedido; }
  if (/bot|crawl|spider|slurp|facebookexternalhit|lighthouse/i.test(navigator.userAgent)) return 'es'; // los buscadores leen la página en castellano
  try { const g = localStorage.getItem('idioma'); if (IDIOMAS[g]) return g; } catch (e) {}
  for (const l of navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'es']) {
    const c = l.slice(0, 2).toLowerCase(); if (IDIOMAS[c]) return c; if (/^(ca|gl|eu|gn|qu)$/.test(c)) return 'es';
  }
  return 'en';
})();
const LOC = { es: 'es', en: 'en-GB', fr: 'fr-FR', pt: 'pt-BR', it: 'it-IT' }[IDI];
document.documentElement.lang = IDI === 'pt' ? 'pt-BR' : IDI;
if (IDI !== 'es') document.write('<script src="js/idiomas/' + IDI + '.js?v=13"><\/script>');

// Para armar frases desde el código: tr('y {n} fechas más', 3)
function tr(t) { let i = 1; const a = arguments; return ((IDI !== 'es' && window.DIC && DIC[t]) || t).replace(/\{.\}/g, () => a[i++]); }
function ciudadIdi(n, p) { return IDI !== 'es' && window.CIU && CIU[n + '|' + p] || n; }
function cambiarIdioma(i) {
  try { localStorage.setItem('idioma', i); } catch (e) {}
  const u = new URL(location.href); u.searchParams.delete('idioma'); history.replaceState(null, '', u); location.reload();
}

(function () {
  if (IDI === 'es') return;
  // Acá adentro hay nombres propios o lo que escribe la gente
  const NUNCA = '#now-name,#ahora-corto,.chat-msg,.chat-user,#pedido-elegido,.gu .f h3,#gu-fc h2,.gu .mio h3,.gu .texto,.gu .mk span,.pra-ya h3,.pra-l p,.pedido-tema span,[data-no]';
  const PROPIO = '.gu .tm p,.gu .pra-h p';              // el nombre va suelto; lo que cuelga al lado sí se traduce
  const TEMAS = '.q-track,.historial-titulo';           // temas de la radio, salvo los avisos
  const AVISOS = /…$|^Recién arrancamos$/;
  const nada = /^[\s\d.,:·—–\-+%/()$]*$/;
  let moldes = null;
  function preparar() {
    const esc = s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
    moldes = Object.keys(DIC).filter(k => /\{.\}/.test(k)).sort((a, b) => b.replace(/\{.\}/g, '').length - a.replace(/\{.\}/g, '').length)
      .map(k => [new RegExp('^' + esc(k).replace(/\{n\}/g, '([\\d., ]+)').replace(/\{x\}/g, '([\\s\\S]+?)') + '$'), k]);
  }
  function uno(s) {
    if (Object.prototype.hasOwnProperty.call(DIC, s)) return DIC[s];
    for (const m of moldes) { const r = m[0].exec(s); if (r) { let i = 1; return DIC[m[1]].replace(/\{.\}/g, () => r[i++]); } }
    return null;
  }
  function traducir(s) {
    if (!window.DIC || nada.test(s)) return null;
    if (!moldes) preparar();
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), t = m[2].replace(/\s+/g, ' ');
    let r = uno(t);
    if (r == null) { // varias frases seguidas: solo si se conocen todas
      const p = t.split(/(?<=[.!?…])\s+/); if (p.length > 1) { const q = p.map(uno); if (q.every(z => z != null)) r = q.join(' '); }
    }
    return r == null ? null : m[1] + r + m[3];
  }
  const puesto = new WeakMap();
  function texto(n) {
    const p = n.parentElement; if (!p || puesto.get(n) === n.nodeValue || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)) return;
    if (p.closest(NUNCA) || p.matches(PROPIO)) return;
    if (p.closest(TEMAS) && !AVISOS.test(n.nodeValue.trim())) return;
    const r = traducir(n.nodeValue); if (r != null) { puesto.set(n, r); n.nodeValue = r; }
  }
  const ATR = ['placeholder', 'aria-label', 'title', 'alt'], hechos = new WeakMap();
  function atributos(e) {
    for (const a of ATR) {
      const v = e.getAttribute(a); if (!v) continue; const h = hechos.get(e) || {}; if (h[a] === v) continue;
      const r = traducir(v); if (r != null) { h[a] = r; hechos.set(e, h); e.setAttribute(a, r); }
    }
    if (e.tagName === 'META' && e.name === 'description') { const r = traducir(e.content); if (r) e.content = r; }
  }
  function todo(n) {
    if (n.nodeType === 3) return texto(n); if (n.nodeType !== 1) return;
    atributos(n); const w = document.createTreeWalker(n, 5); let c; while ((c = w.nextNode())) c.nodeType === 3 ? texto(c) : atributos(c);
  }
  new MutationObserver(l => l.forEach(m => m.type === 'childList' ? m.addedNodes.forEach(todo) : m.type === 'characterData' ? texto(m.target) : atributos(m.target)))
    .observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR });
  addEventListener('DOMContentLoaded', () => todo(document.documentElement));
})();

// El selector, en la primera pantalla
addEventListener('DOMContentLoaded', () => {
  const s = document.getElementById('idioma'); if (!s) return;
  s.innerHTML = Object.keys(IDIOMAS).map(i => '<option value="' + i + '"' + (i === IDI ? ' selected' : '') + '>' + IDIOMAS[i] + '</option>').join('');
  s.addEventListener('change', () => cambiarIdioma(s.value));
});
