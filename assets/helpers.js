/* Ортақ көмекшілер: браузерде window.PTH, Node-та module.exports (тест файлдарын жинау үшін). */
(function (root) {
  'use strict';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ex = x => `<span class="ex">${x}</span>`;
  const fmt = n => String(Math.round(n * 100) / 100).replace('.', ',');

  /* Python кодын түстеу: кілт сөздер, жолдар, сандар, түсініктемелер */
  const KW = new Set(['def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'and', 'or', 'not', 'import', 'from', 'as', 'break', 'continue', 'pass', 'True', 'False', 'None', 'with', 'is', 'lambda', 'try', 'except']);
  const BI = new Set(['print', 'input', 'int', 'float', 'str', 'bool', 'len', 'range', 'round', 'max', 'min', 'sum', 'list', 'tuple', 'sorted', 'map', 'open', 'chr', 'ord', 'pow', 'abs', 'type']);
  function hlPy(src) {
    let out = '', i = 0;
    const re = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)/g;
    let m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(i, m.index));
      if (m[1]) out += `<i class="cm">${esc(m[1])}</i>`;
      else if (m[2]) out += `<i class="st">${esc(m[2])}</i>`;
      else if (m[3]) out += `<i class="nu">${m[3]}</i>`;
      else if (m[4]) out += KW.has(m[4]) ? `<b class="kw">${m[4]}</b>` : BI.has(m[4]) ? `<i class="bi">${m[4]}</i>` : m[4];
      i = re.lastIndex;
    }
    return out + esc(src.slice(i));
  }
  function hlWeb(src) {
    // HTML тегтері мен CSS қасиеттерін аздап түстеу
    return esc(src)
      .replace(/(&lt;\/?)([a-z0-9]+)/gi, '$1<b class="kw">$2</b>')
      .replace(/([a-z-]+)(=)(&quot;[^&]*?&quot;)/gi, '<i class="bi">$1</i>$2<i class="st">$3</i>')
      .replace(/^(\s*)([a-z-]+)(\s*:)/gim, '$1<i class="bi">$2</i>$3');
  }
  const code = (src, lang) => {
    src = String(src).replace(/^\n+|\s+$/g, '');
    const body = lang === 'web' ? hlWeb(src) : lang === 'txt' ? esc(src) : hlPy(src);
    return `<pre class="code"><code>${body}</code></pre>`;
  };
  const icode = s => `<code class="ic">${esc(s)}</code>`;

  /* Логикалық сызба */
  const v = x => ({ v: x }), g = (op, ...k) => ({ op, k });
  const SYM = { and: '&', or: '1', xor: '=1', not: '1', nand: '&', nor: '1' };
  const NEG = { not: 1, nand: 1, nor: 1 };
  const ev = (n, s) => {
    if (n.v != null) return s[n.v];
    const a = n.k.map(c => ev(c, s));
    switch (n.op) {
      case 'not': return 1 - a[0];
      case 'and': return a[0] & a[1];
      case 'or': return a[0] | a[1];
      case 'xor': return a[0] ^ a[1];
      case 'nand': return 1 - (a[0] & a[1]);
      case 'nor': return 1 - (a[0] | a[1]);
    }
  };
  const circ = (t, o = {}) => {
    const W = 80, R = 46, GW = 40, vals = o.vals, bare = o.bare, L = bare ? 6 : (vals ? 50 : 26);
    let li = 0; const out = [];
    const h = n => n.v != null ? 0 : 1 + Math.max(...n.k.map(h));
    const lay = n => { if (n.v != null) { n.y = 24 + li++ * R; n.ox = L; return } n.k.forEach(lay); n.y = n.k.reduce((s, c) => s + c.y, 0) / n.k.length; n.x = L + (h(n) - 1) * W + 26; n.ox = n.x + GW + (NEG[n.op] ? 8 : 0) };
    lay(t);
    const col = x => vals ? (x ? 'var(--hot)' : 'var(--cold)') : 'currentColor';
    const draw = n => {
      if (n.v != null) { if (!bare) out.push(`<text x="4" y="${n.y + 6}" class="lb">${n.v}${vals ? ' = ' + vals[n.v] : ''}</text>`); return }
      n.k.forEach(draw);
      const ports = n.k.length === 1 ? [n.y] : [n.y - 12, n.y + 12], mx = n.x - 13;
      n.k.forEach((c, i) => out.push(`<path d="M${c.ox} ${c.y}H${mx}V${ports[i]}H${n.x}" stroke="${col(vals ? ev(c, vals) : 0)}" class="w"/>`));
      const hh = n.op === 'not' ? 18 : 25;
      out.push(`<rect x="${n.x}" y="${n.y - hh}" width="${GW}" height="${hh * 2}" rx="3" class="gt"/><text x="${n.x + GW / 2}" y="${n.y + 5}" class="gs">${SYM[n.op]}</text>`);
      if (NEG[n.op]) out.push(`<circle cx="${n.x + GW + 4}" cy="${n.y}" r="4" class="gt"/>`);
    };
    draw(t);
    const e = t.ox + (bare ? 26 : 30), f = vals ? ev(t, vals) : 0;
    out.push(`<path d="M${t.ox} ${t.y}H${e}" stroke="${col(f)}" class="w"/>`);
    if (!bare) out.push(`<text x="${e + 5}" y="${t.y + 6}" class="lb">F${vals ? ' = ' + f : ''}</text>`);
    const w = e + (bare ? 6 : (vals ? 52 : 22)), H = li * R + 2, s = o.s || 1.4;
    return `<svg class="circ" viewBox="0 0 ${w} ${H}" width="${Math.round(w * s)}" role="img" aria-label="${esc(o.label || 'Logic circuit')}">${out.join('')}</svg>`;
  };
  const gate = (op, label) => circ(op === 'not' ? g(op, v('')) : g(op, v(''), v('')), { bare: 1, s: 1.5, label });
  const bars = (rows, cap) => `<figure class="bars"><figcaption>${cap}</figcaption>${rows.map(([l, p]) => `<div class="br"><span>${l}</span><i><b style="width:${p * 100}%"></b></i><em>${fmt(p)}</em></div>`).join('')}</figure>`;

  const H = { esc, ex, fmt, code, icode, hlPy, v, g, ev, circ, gate, bars };
  if (typeof module !== 'undefined' && module.exports) module.exports = H; else root.PTH = H;
})(typeof window !== 'undefined' ? window : globalThis);
