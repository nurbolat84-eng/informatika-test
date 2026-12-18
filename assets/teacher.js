/* Мұғалім беті: тесттерді ашу/жабу, нәтижелер, талдау, рубрика (Excel). */
(() => {
'use strict';
const C = window.PT, H = window.PTH, { esc, fmt } = H;
const TP = 'pt-tpass', TSEL = 'pt-tsel';
const PEN = C.PEN;
const LVS = { kz: { k: 'Білу және түсіну', a: 'Қолдану', h: 'Жоғары деңгей дағдылары' }, ru: { k: 'Знание и понимание', a: 'Применение', h: 'Навыки высокого порядка' } };
const VT = { leave: 'Тест бетінен шығу (басқа вкладка, терезе немесе қосымша)', copy: 'Мәтінді көшіру, қию немесе қою әрекеті', keys: 'Тыйым салынған пернелер', print: 'Экран суретін түсіру әрекеті', reload: 'Бетті жаңарту немесе жабу' };
const WHY = { user: 'Оқушы өзі аяқтады', time: 'Уақыт бітті', viol: `Бұзушылық шегіне жетті (${C.MAXV})` };
const LANGN = { kz: 'қазақ тілі', ru: 'орыс тілі' };
const $ = id => document.getElementById(id);
const clsLabel = s => { const c = C.classes[s]; return c ? `${c.g} «${c.l}»` : s };
const testsOf = s => { const c = C.classes[s]; return c ? C.tests.filter(t => t.grade === c.g && t.lang === c.lang) : [] };
const classesOf = t => Object.keys(C.classes).filter(s => C.classes[s].g === t.grade && C.classes[s].lang === t.lang);
const tMeta = id => C.tests.find(t => t.id === id);
const tLabel = t => `${t.grade} сынып · ${t.title} · ${LANGN[t.lang]}`;
const grade = p => p >= 85 ? 5 : p >= 65 ? 4 : p >= 40 ? 3 : 2;
const dt = t => t ? new Date(t).toLocaleString('kk-KZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const hm = t => new Date(t).toLocaleTimeString('kk-KZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/* ===== тест анықтамалары ===== */
function loadDef(id) {
  if (C.defs[id]) return Promise.resolve(C.defs[id]);
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = `../tests/${id}.js?v=${C.ver}`; s.onload = () => C.defs[id] ? ok(C.defs[id]) : no(new Error('def')); s.onerror = () => { s.remove(); no(new Error('load')) }; document.head.appendChild(s) });
}
function prep(d) {
  if (d._P) return d;
  const LET = d.lang === 'kz' ? 'аәбвгд' : 'абвгде';
  d._P = d.T.flatMap((t, ti) => t.parts.map((p, pi) => Object.assign(p, { t: ti, l: LET[pi] })));
  d._TOTAL = d._P.reduce((s, p) => s + p.pts, 0);
  d._LV = LVS[d.lang];
  return d;
}
const DEF = () => C.defs[selTest] ? prep(C.defs[selTest]) : null;

/* ===== сервер ===== */
async function rpc(fn, body) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(`${C.SB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: C.SB_KEY, Authorization: 'Bearer ' + C.SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null } catch (e) { }
    if (!r.ok) { const e = new Error((j && j.message) || ('HTTP ' + r.status)); e.status = r.status; e.code = j && j.code; throw e }
    return j;
  } finally { clearTimeout(to) }
}
const tPass = () => { try { return sessionStorage.getItem(TP) || '' } catch (e) { return '' } };
const setPass = v => { try { v ? sessionStorage.setItem(TP, v) : sessionStorage.removeItem(TP) } catch (e) { } };
let meta = { open: [], counts: [] }, rows = [], tState = 'load', tPoll = 0, tBusy = false, tSort = 'name', tab = 'res', ready = false;
let selTest = (() => { try { return localStorage.getItem(TSEL) || '' } catch (e) { return '' } })();
if (selTest && !tMeta(selTest)) selTest = '';
const setSel = id => { selTest = id; try { localStorage.setItem(TSEL, id) } catch (e) { } };

function norm(d) {
  const def = DEF(); const P = def._P, TOTAL = def._TOTAL;
  d = d && typeof d === 'object' ? d : {}; const r = d.res && typeof d.res === 'object' ? d.res : {};
  const done = d.stage === 'done' && Array.isArray(r.per) && r.per.length === P.length;
  const per = done ? r.per.map((x, i) => Math.min(P[i].pts, Math.max(0, Number(x) || 0))) : P.map(() => 0);
  const viol = Array.isArray(d.viol) ? d.viol.filter(x => x && typeof x === 'object') : [];
  const raw = per.reduce((a, b) => a + b, 0), pen = Math.min(viol.length * PEN, TOTAL), fin = Math.max(0, raw - pen), t0 = Number(d.t0) || 0;
  const ans = d.ans && typeof d.ans === 'object' ? d.ans : {};
  const prog = def.T.filter((t, ti) => P.filter(p => p.t === ti).every(p => ans[p.id] != null)).length;
  const lost = !done && !!t0 && Date.now() > t0 + def.time * 60000 + 60000;
  return { id: String(d.id), name: String(d.name || '—'), cls: String(d.cls || ''), done, lost, t0, at: Number(r.at) || 0, why: String(r.why || ''), per, viol, raw, pen, fin, pct: Math.round(fin / TOTAL * 100), prog };
}
function pickDefault() {
  if (selTest && tMeta(selTest)) return;
  const last = [...meta.counts].sort((a, b) => (b.last || 0) - (a.last || 0))[0];
  const op = meta.open[0];
  setSel(last ? last.t : op ? op.t : C.tests[0].id);
}
let pend = false;
async function loadT() {
  const pw = tPass(); if (!pw || !ready) return;
  if (tBusy) { pend = true; return }
  tBusy = true;
  try {
    if (!selTest) { const j0 = await rpc('pt_t_list', { p_pass: pw, p_test: null }); meta = j0.meta || meta; pickDefault() }
    const asked = selTest;
    const j = await rpc('pt_t_list', { p_pass: pw, p_test: asked });
    meta = j.meta || meta;
    if (selTest === asked) rows = (Array.isArray(j.rows) ? j.rows : []).map(norm);
    tState = 'ok';
  } catch (e) {
    if (e.code === '28P01') { tBusy = false; setPass(''); stopT(); render(); toast('Құпиясөз өзгерген: қайта кіріңіз'); return }
    tState = rows.length ? 'stale' : 'err';
  } finally { tBusy = false }
  draw();
  if (pend) { pend = false; loadT() }
}
function startT() { stopT(); tPoll = setInterval(() => { if (!document.hidden) loadT() }, 15000) }
function stopT() { clearInterval(tPoll); tPoll = 0 }

/* ===== беттер ===== */
function hdr() { $('bar').innerHTML = `<span class="brand">Информатика · Мұғалім беті</span>${tPass() ? '<button class="hb" data-act="tout">Шығу</button>' : ''}<a class="hb" href="../" style="text-decoration:none;display:inline-flex;align-items:center">Басты бет</a>` }
function render() {
  hdr();
  if (!tPass()) {
    stopT();
    $('app').innerHTML = `<section class="hero band"><div class="in tin"><div><h1>Мұғалім беті</h1><p class="sub">Информатика · 5–11 сыныптар. Тесттерді ашу-жабу және оқушылардың нәтижелерін көру үшін мұғалімнің құпиясөзін енгізіңіз.</p></div>
    <form id="lf" class="impcard"><label for="tpw"><b>Құпиясөз</b></label><div class="pw"><input type="password" id="tpw" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" required><button type="button" class="btn white" data-act="showpw" aria-pressed="false">Көрсету</button></div><div class="err" id="le" role="alert"></div><div class="acts"><button class="btn white" type="submit">Кіру</button></div><p class="note">Құпиясөз тек осы браузер терезесі ашық тұрғанда есте сақталады.</p></form></div></section>`;
    setTimeout(() => $('tpw')?.focus(), 40); return;
  }
  $('app').innerHTML = `
  <section class="hero band"><div class="in"><div style="grid-column:1/-1">
    <h1>Мұғалім беті</h1><p class="sub" id="hsub">Информатика · 5–11 сыныптар · 3-тоқсаннан бастап</p>
    <div class="facts" id="tfig"></div>
    <div class="tabs" role="tablist"><button data-act="tab" data-v="res" aria-pressed="${tab === 'res'}">Нәтижелер</button><button data-act="tab" data-v="open" aria-pressed="${tab === 'open'}">Тесттерді ашу / жабу</button></div>
  </div></div></section>
  <section class="band" id="vres" ${tab === 'res' ? '' : 'hidden'}><div class="in">
    <div class="tctl">
      <label>Тест<select id="ttest"></select></label>
      <label>Сынып<select id="tcls"><option value="">Барлық сынып</option></select></label>
      <label>Іздеу<input type="text" id="tq" placeholder="Аты-жөні бойынша"></label>
      <label>Сұрыптау<select id="tsort"><option value="name">Аты-жөні бойынша</option><option value="score">Балл бойынша</option><option value="time">Соңғы тапсырғандар</option><option value="cls">Сынып бойынша</option></select></label>
    </div>
    <div class="tctl">
      <button class="btn" data-act="tcopy">Excel-ге көшіру</button><button class="btn" data-act="trub">Рубрика (Excel)</button><button class="btn ghost" data-act="trefresh">Жаңарту</button><button class="btn ghost" id="delvis" data-act="delvis">Көрсетілгендерді өшіру</button><button class="btn ghost" data-act="tpass">Құпиясөзді өзгерту</button>
    </div>
    <p class="note" id="tmsg"></p>
    <div class="emptyst" id="empty" hidden><h2>Бұл тест бойынша әзірге нәтиже жоқ</h2><p>Тестті «Тесттерді ашу / жабу» бөлімінде сыныпқа ашыңыз. Оқушылар тестті аяқтағанда нәтижелері осында өздігінен шығады.</p></div>
    <div class="scroll" id="tablewrap" hidden><table class="stack rt"><thead><tr><th>№</th><th>Аты-жөні</th><th>Сынып</th><th>Күйі</th><th>Балл</th><th>%</th><th>Баға</th><th>Бұзушылық</th><th>Уақыт</th><th></th></tr></thead><tbody id="tbody"></tbody></table></div>
  </div></section>
  <section class="band soft" id="stats" hidden></section>
  <section class="band" id="vopen" ${tab === 'open' ? '' : 'hidden'}><div class="in">
    <h2 class="h">Қай сыныпқа қай тест ашық</h2>
    <p class="note" style="margin-bottom:14px">Тест ашық болғанда оқушылар оны сынып бетінен бастай алады. Сабақ біткенде тестті жабыңыз: басталған жұмыстарды оқушылар аяқтай алады, жаңасын бастай алмайды.</p>
    <div class="scroll"><table class="otab stack"><thead><tr><th>Сынып</th><th>Тест</th><th>Күйі</th><th>Тапсырды</th><th>Жазып жатыр</th><th>Сынып беті</th><th></th></tr></thead><tbody id="obody"></tbody></table></div>
  </div></section>`;
  $('tsort').value = tSort;
  draw();
  if (!tPoll) { tState = rows.length ? 'ok' : 'load'; loadT(); startT() }
}
const keyOf = r => r.name.trim().toLowerCase() + '|' + r.cls;
function tList() {
  const c = $('tcls')?.value || '', q = ($('tq')?.value || '').trim().toLowerCase(), nm = (a, b) => a.name.localeCompare(b.name, 'kk');
  return rows.filter(x => (!c || x.cls === c) && (!q || x.name.toLowerCase().includes(q))).sort({ name: nm, score: (a, b) => (b.done - a.done) || (b.fin - a.fin) || nm(a, b), time: (a, b) => (b.at || b.t0) - (a.at || a.t0), cls: (a, b) => a.cls.localeCompare(b.cls, 'kk', { numeric: true }) || nm(a, b) }[tSort]);
}
const bar = (l, s, p, val, cls = '') => `<div class="cb ${cls}"><div>${l}${s ? `<small>${s}</small>` : ''}</div><i><b style="width:${Math.max(0, Math.min(100, p))}%"></b></i><em>${val}</em></div>`;
const isOpen = (c, t) => meta.open.some(o => o.c === c && o.t === t);
const cnt = (c, t) => meta.counts.find(o => o.c === c && o.t === t) || { done: 0, live: 0 };
function draw() {
  if (!$('tfig')) return;
  const opened = meta.open.length, done = meta.counts.reduce((s, x) => s + x.done, 0), live = meta.counts.reduce((s, x) => s + x.live, 0);
  if (tab === 'open') { $('tfig').innerHTML = `<div><b>${opened}</b><span>ашық тест (сынып бойынша)</span></div><div><b>${live}</b><span>қазір жазып жатыр</span></div><div><b>${done}</b><span>барлық тапсырған жұмыс</span></div>`; drawOpen(); return }
  drawRes();
}
function drawOpen() {
  const out = [];
  [...new Set(Object.values(C.classes).map(c => c.g))].sort((a, b) => a - b).forEach(g => {
    out.push(`<tr class="gsep"><td colspan="7">${g} сынып</td></tr>`);
    Object.keys(C.classes).filter(s => C.classes[s].g === g).forEach(s => {
      testsOf(s).forEach(t => {
        const on = isOpen(s, t.id), k = cnt(s, t.id), url = new URL(`../${s}/`, location.href).href;
        out.push(`<tr><td><b>${clsLabel(s)}</b><br><small class="mono">${LANGN[C.classes[s].lang]}</small></td><td><b>${esc(t.title)}</b><br><small>${esc(t.topic)}</small></td>
          <td><button class="tog ${on ? 'on' : ''}" data-act="tog" data-c="${s}" data-t="${esc(t.id)}" aria-pressed="${on}">${on ? 'Ашық' : 'Жабық'}</button></td>
          <td>${k.done}</td><td>${k.live}</td><td><button class="lnk" data-act="clink" data-u="${esc(url)}">Сілтемені көшіру</button><div class="mono">${esc(url)}</div></td>
          <td><button class="sbtn" data-act="seeres" data-c="${s}" data-t="${esc(t.id)}">Нәтижелер</button></td></tr>`);
      });
    });
  });
  $('obody').innerHTML = out.join('');
}
function fillSelects() {
  const ts = $('ttest'), cur = selTest;
  const opts = C.tests.map(t => { const n = meta.counts.filter(x => x.t === t.id).reduce((s, x) => s + x.done + x.live, 0), o = meta.open.filter(x => x.t === t.id).length; return `<option value="${esc(t.id)}">${esc(tLabel(t))}${n ? ` — ${n} жұмыс` : ''}${o ? ' · ашық' : ''}</option>` }).join('');
  if (ts.dataset.sig !== opts) { ts.innerHTML = opts; ts.dataset.sig = opts }
  ts.value = cur;
  const t = tMeta(selTest), sel = $('tcls'), cv = sel.value, cl = t ? classesOf(t) : [];
  const sig = cl.join(',');
  if (sel.dataset.sig !== sig) { sel.innerHTML = '<option value="">Барлық сынып</option>' + cl.map(s => `<option value="${s}">${clsLabel(s)}</option>`).join(''); sel.dataset.sig = sig; sel.value = cl.includes(cv) ? cv : '' }
}
function drawRes() {
  if (!$('tbody')) return;
  const def = DEF(); if (!def) { $('tmsg').textContent = 'Жүктелуде…'; return }
  fillSelects();
  const P = def._P, T = def.T, CR = def.CR, TOTAL = def._TOTAL, LV = def._LV;
  const L = tList(), Dn = L.filter(x => x.done), N = Dn.length, avg = N ? Dn.reduce((s, x) => s + x.fin, 0) / N : 0, live = L.filter(x => !x.done && !x.lost).length, vi = Dn.filter(x => x.viol.length).length;
  const counts = {}; rows.forEach(r => { const k = keyOf(r); counts[k] = (counts[k] || 0) + 1 });
  $('hsub').textContent = `${def.title} · ${def.topic} · ${T.length} тапсырма, ${fmt(TOTAL)} балл, ${def.time} минут`;
  $('tfig').innerHTML = `<div><b>${N}</b><span>тапсырды</span></div><div><b>${N ? fmt(Math.round(avg * 10) / 10) : '—'}</b><span>орташа балл / ${fmt(TOTAL)}</span></div><div><b>${N ? Math.round(avg / TOTAL * 100) + '%' : '—'}</b><span>орташа нәтиже</span></div><div><b>${live}</b><span>қазір жазып жатыр</span></div><div><b>${vi}</b><span>бұзушылығы бар</span></div>`;
  $('tmsg').textContent = tState === 'load' ? 'Жүктелуде…' : tState === 'err' ? 'Серверге қосылу мүмкін болмады. Интернетті тексеріп, «Жаңарту» батырмасын басыңыз.' : (tState === 'stale' ? 'Байланыс үзілді: соңғы жүктелген деректер көрсетілген. ' : '') + (rows.length ? `Көрсетілгені: ${L.length} / ${rows.length}. Кесте 15 секунд сайын жаңарады.` : '');
  $('empty').hidden = !(tState === 'ok' && !rows.length); $('tablewrap').hidden = !rows.length; $('stats').hidden = !N || tab !== 'res';
  $('delvis').textContent = `Көрсетілгендерді өшіру (${L.length})`; $('delvis').disabled = !L.length;
  $('tbody').innerHTML = L.map((x, i) => {
    const st = x.done ? '<span class="tag ok">Аяқтады</span>' : x.lost ? '<span class="tag no">Аяқталмаған</span>' : `<span class="tag live">Жазып жатыр · ${x.prog}/${T.length}</span>`;
    const tmv = x.done ? `${dt(x.at)} · ${Math.max(0, Math.round((x.at - x.t0) / 60000))} мин` : x.t0 ? `басталды ${dt(x.t0)}` : '';
    return `<tr><td>${i + 1}</td><td><button class="lnk" data-act="det" data-id="${esc(x.id)}">${esc(x.name)}</button>${counts[keyOf(x)] > 1 ? ' <span class="tag no">қайталанған</span>' : ''}</td><td>${esc(clsLabel(x.cls))}</td><td>${st}</td><td><b>${x.done ? fmt(x.fin) + ' / ' + fmt(TOTAL) : '—'}</b></td><td>${x.done ? x.pct + '%' : ''}</td><td>${x.done ? '«' + grade(x.pct) + '»' : ''}</td><td class="${x.viol.length ? 'vbad' : ''}">${x.viol.length}</td><td>${tmv}</td><td><button class="sbtn" data-act="del" data-id="${esc(x.id)}">Өшіру</button></td></tr>`;
  }).join('');
  if (!N) { $('stats').innerHTML = ''; return }
  const PTi = ti => P.map((p, i) => [p, i]).filter(([p]) => p.t === ti);
  const tq = T.map((t, ti) => {
    const ps = PTi(ti), mx = ps.reduce((s, [p]) => s + p.pts, 0), m = Dn.reduce((s, x) => s + ps.reduce((a, [, i]) => a + x.per[i], 0), 0) / N / mx * 100;
    return `<div class="tgrp">${bar(`<b>Тапсырма ${ti + 1}</b>`, esc(t.title), m, Math.round(m) + '%')}${ps.map(([p, i]) => { const pm = Dn.reduce((s, x) => s + x.per[i], 0) / N / p.pts * 100; return bar(`${p.l}) ${esc(p.d.replace(/\s*\(.*\)$/, ''))}`, `${CR.find(c => c.id === p.c).code} · ${LV[p.lv]} · ${fmt(p.pts)} б.`, pm, Math.round(pm) + '%', 'sub') }).join('')}</div>`;
  }).join('');
  const tc = CR.map(c => { const ix = P.map((p, i) => i).filter(i => P[i].c === c.id), mx = ix.reduce((s, i) => s + P[i].pts, 0), m = Dn.reduce((s, x) => s + ix.reduce((a, i) => a + x.per[i], 0), 0) / N / mx * 100; return bar(esc(c.name), c.code, m, Math.round(m) + '%') }).join('');
  const gd = [5, 4, 3, 2].map(gr => { const n = Dn.filter(x => grade(x.pct) === gr).length; return bar(`«${gr}»`, { 5: '85–100%', 4: '65–84%', 3: '40–64%', 2: '0–39%' }[gr], n / N * 100, String(n)) }).join('');
  $('stats').innerHTML = `<div class="in grid2"><div><h2 class="h">Тапсырмалар бойынша орташа нәтиже</h2>${tq}</div><div><h2 class="h">Оқу мақсаттары бойынша</h2>${tc}<h2 class="h" style="margin-top:28px">Бағдарлы бағалар</h2>${gd}<p class="note">Тапсырған ${N} оқушы бойынша: сынып таңдалса, сол сынып бойынша.</p></div></div>`;
}
function tDetail(id) {
  const x = rows.find(r => r.id === id), def = DEF(); if (!x || !def) return;
  const P = def._P, T = def.T, CR = def.CR, TOTAL = def._TOTAL;
  const PTi = ti => P.map((p, i) => [p, i]).filter(([p]) => p.t === ti);
  const tg = T.map((t, ti) => { const ps = PTi(ti), got = ps.reduce((s, [, i]) => s + x.per[i], 0), mx = ps.reduce((s, [p]) => s + p.pts, 0); return `<div class="${got >= mx ? 'y' : got > 0 ? 'h' : 'x'}"><b>${ti + 1}</b>${fmt(got)} / ${fmt(mx)}<small>${ps.map(([p, i]) => `${p.l}) ${fmt(x.per[i])}`).join(' · ')}</small></div>` }).join('');
  const cb = CR.map(c => { const ix = P.map((p, i) => i).filter(i => P[i].c === c.id), mx = ix.reduce((s, i) => s + P[i].pts, 0), got = ix.reduce((s, i) => s + x.per[i], 0); return bar(esc(c.name), c.code, got / mx * 100, `${fmt(got)} / ${fmt(mx)}`) }).join('');
  const lg = x.viol.length ? `<ul class="log">${x.viol.map(v => `<li><span>${hm(Number(v.t) || 0)}</span><span>${esc(VT[v.type] || 'Бұзушылық')}</span><em>−${PEN}</em></li>`).join('')}</ul>` : '<p>Бұзушылық тіркелген жоқ.</p>';
  ov(`<h3>${esc(x.name)}</h3><p>${esc(clsLabel(x.cls))} · ${esc(def.title)} · ${x.done ? `<b>${fmt(x.fin)} / ${fmt(TOTAL)}</b> (${x.pct}%, «${grade(x.pct)}») · жинаған ${fmt(x.raw)}, айып −${fmt(x.pen)}<br>${esc(WHY[x.why] || '')} · аяқталды ${dt(x.at)}` : `жазып жатыр: ${x.prog} / ${T.length} тапсырма · басталды ${dt(x.t0)}`}</p>
    ${x.done ? `<div class="qg tk">${tg}</div><div style="margin-top:14px">${cb}</div>` : ''}<h3 style="font-size:20px;margin-top:18px">Бұзушылықтар</h3>${lg}
    <div class="acts"><button class="btn" data-act="close">Жабу</button></div>`, 'wide');
}

/* ===== Рубрика (Excel) ===== */
const RL = {
 kz: { sum: 'Жиынтық', set: 'Баптау', sumT: 'Нәтижелер жиынтығы', note2: 'көк сандар — сервердегі нәтижелер; қалғаны формула', gTasks: 'Тапсырмалар бойынша балл', gCrit: 'Оқу мақсаттары бойынша балл', gRes: 'Қорытынды', critArrow: 'Оқу мақсаты →',
   cols: ['№', 'Аты-жөні', 'Сынып'], cols2: ['Бастапқы балл', 'Бұзушылық саны', 'Айып', 'Қорытынды балл', 'Пайыз', 'Бағдарлы баға', 'Басталды', 'Аяқталды', 'Уақыт, мин', 'Бұзушылықтар'],
   max: 'Ең жоғары балл', avg: 'Орташа балл', share: 'Орындау үлесі', all: 'барлығы', dist: 'Бағалар бөлінісі', stud: 'Оқушы', part: 'Үлесі', tot: 'Барлығы',
   note: 'Ескерту: аты-жөндердің бас әріптері түзетілді. Уақыт — осы компьютердің уақыты. Деңгей мен баға шектері, рубрика мәтіндері — «Баптау» парағында.',
   rub: 'ЖИЫНТЫҚ БАҒАЛАУ РУБРИКАСЫ', sec: 'Бөлім', student: 'Оқушы:', cls: 'Сынып:', date: 'Күні:', dur: 'Ұзақтығы:', min: 'мин', s1: '1. Тапсырмалар бойынша нәтиже',
   h1: [['A', '№'], ['B', 'Оқу мақсаты'], ['E', 'Ойлау деңгейі'], ['F', 'Макс. балл'], ['G', 'Алған балл']], desc: 'Дескриптор', total: 'Барлығы',
   s2: '2. Оқу мақсаттары бойынша рубрика (ата-анаға ақпарат)', goal: 'Оқу мақсаты', lo: 'Төмен', mid: 'Орта', hi: 'Жоғары', pts: 'Балл', lvl: 'Деңгейі', maxp: n => `(макс. ${n} балл)`, maxpF: '"(макс. "&X&" балл)"',
   s3: '3. Қорытынды', raw: 'Бастапқы балл', ofT: 'балл (X балдан)', nv: 'Бұзушылық саны', pen: 'Айып', perV: 'бір бұзушылыққа −X балл', fin: 'Қорытынды балл', pct: 'Пайыз', gr: 'Бағдарлы баға',
   good: 'Жақсы меңгерген оқу мақсаттары', weak: 'Жетілдіруді қажет ететін мақсаттар', fb: 'Мұғалімнің кері байланысы:', sigT: 'Мұғалім: ______________________', sigP: 'Ата-ана: ______________________', none: 'Жоқ',
   setT: 'Баптау, оқу мақсаттары және рубрика дескрипторлары', setN: 'Сары ұяшықтарды өзгертуге болады: барлық парақтағы деңгейлер мен бағалар қайта есептеледі.',
   lvT: 'Деңгей шектері (оқу мақсаты бойынша жинаған балдың үлесі)', lvNote: 'Мектептің өз шектері болса, осында өзгертіңіз.', hiD: 'үлесі осы шектен жоғары немесе тең болса', midD: '«Жоғары» шегінен төмен, бірақ осы шектен жоғары немесе тең', loD: '«Орта» шегінен төмен',
   grT: 'Бағдарлы баға шектері (қорытынды балдың пайызы)', grD: 'пайызы осы шектен жоғары немесе тең болса', gr2: '«3» шегінен төмен', penT: 'Айып', penOne: 'Бір бұзушылыққа', ball: 'балл', penRule: 'тест бетіндегі ереже', penMax: 'Ең көп айып', penMaxD: 'жалпы балдан аспайды',
   crT: 'Оқу мақсаттары және рубрика дескрипторлары', crH: ['Код', 'Атауы', 'Макс. балл', 'Оқу мақсаты (толық мәтін)', 'Төмен', 'Орта', 'Жоғары'], pT: 'Тапсырмалар мен дескрипторлар', pH: ['№', 'Тапсырма', 'Оқу мақсаты', 'Дескриптор', 'Ойлау деңгейі', 'Макс. балл'],
   VS: { leave: 'Тест бетінен шығу', copy: 'Көшіру/қою әрекеті', keys: 'Тыйым салынған пернелер', print: 'Экран суретін түсіру', reload: 'Бетті жаңарту' }, loc: 'kk-KZ', sheetDef: 'Оқушы', creator: 'Информатика · мұғалім беті' },
 ru: { sum: 'Сводка', set: 'Настройки', sumT: 'Сводка результатов', note2: 'синие числа — результаты с сервера; остальное — формулы', gTasks: 'Баллы по заданиям', gCrit: 'Баллы по целям обучения', gRes: 'Итог', critArrow: 'Цель обучения →',
   cols: ['№', 'Фамилия, имя', 'Класс'], cols2: ['Набранный балл', 'Нарушений', 'Штраф', 'Итоговый балл', 'Процент', 'Ориент. оценка', 'Начало', 'Конец', 'Время, мин', 'Нарушения'],
   max: 'Максимальный балл', avg: 'Средний балл', share: 'Доля выполнения', all: 'всего', dist: 'Распределение оценок', stud: 'Учеников', part: 'Доля', tot: 'Всего',
   note: 'Примечание: заглавные буквы в именах исправлены. Время — по часам этого компьютера. Пороги уровней и оценок, тексты рубрики — на листе «Настройки».',
   rub: 'РУБРИКА СУММАТИВНОГО ОЦЕНИВАНИЯ', sec: 'Раздел', student: 'Ученик:', cls: 'Класс:', date: 'Дата:', dur: 'Длительность:', min: 'мин', s1: '1. Результаты по заданиям',
   h1: [['A', '№'], ['B', 'Цель обучения'], ['E', 'Уровень мышления'], ['F', 'Макс. балл'], ['G', 'Получено']], desc: 'Дескриптор', total: 'Итого',
   s2: '2. Рубрика по целям обучения (информация для родителей)', goal: 'Цель обучения', lo: 'Низкий', mid: 'Средний', hi: 'Высокий', pts: 'Балл', lvl: 'Уровень', maxp: n => `(макс. ${n} балл.)`, maxpF: '"(макс. "&X&" балл.)"',
   s3: '3. Итог', raw: 'Набранный балл', ofT: 'балл (из X)', nv: 'Нарушений', pen: 'Штраф', perV: 'за одно нарушение −X балл', fin: 'Итоговый балл', pct: 'Процент', gr: 'Ориентировочная оценка',
   good: 'Хорошо освоенные цели', weak: 'Цели, требующие доработки', fb: 'Обратная связь учителя:', sigT: 'Учитель: ______________________', sigP: 'Родитель: ______________________', none: 'Нет',
   setT: 'Настройки, цели обучения и дескрипторы рубрики', setN: 'Жёлтые ячейки можно менять: уровни и оценки на всех листах пересчитаются.',
   lvT: 'Пороги уровней (доля баллов по цели обучения)', lvNote: 'Если в школе свои пороги, измените здесь.', hiD: 'если доля не ниже этого порога', midD: 'ниже порога «Высокий», но не ниже этого', loD: 'ниже порога «Средний»',
   grT: 'Пороги ориентировочной оценки (процент итогового балла)', grD: 'если процент не ниже этого порога', gr2: 'ниже порога «3»', penT: 'Штраф', penOne: 'За одно нарушение', ball: 'балл', penRule: 'правило теста', penMax: 'Максимальный штраф', penMaxD: 'не больше общего балла',
   crT: 'Цели обучения и дескрипторы рубрики', crH: ['Код', 'Название', 'Макс. балл', 'Цель обучения (полный текст)', 'Низкий', 'Средний', 'Высокий'], pT: 'Задания и дескрипторы', pH: ['№', 'Задание', 'Цель обучения', 'Дескриптор', 'Уровень мышления', 'Макс. балл'],
   VS: { leave: 'Выход со страницы теста', copy: 'Копирование/вставка', keys: 'Запрещённые клавиши', print: 'Снимок экрана', reload: 'Обновление страницы' }, loc: 'ru-RU', sheetDef: 'Ученик', creator: 'Информатика · страница учителя' }
};
const RUB_HI = 0.8, RUB_MID = 0.4;
let xjs = null;
const loadXJS = () => xjs || (xjs = new Promise((ok, no) => { if (window.ExcelJS) return ok(window.ExcelJS); const s = document.createElement('script'); s.src = '../vendor/exceljs.bare.min.js'; s.onload = () => window.ExcelJS ? ok(window.ExcelJS) : no(new Error('ExcelJS')); s.onerror = () => { xjs = null; s.remove(); no(new Error('load')) }; document.head.appendChild(s) }));
const XC = n => { let s = ''; n++; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26) } return s };
const niceName = n => String(n).trim().replace(/\s+/g, ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
async function buildRubric(def, list) {
  const R = RL[def.lang] || RL.kz, P = def._P, CR = def.CR, T = def.T, TOTAL = def._TOTAL, LV = def._LV, RUB = def.RUB || {};
  const SUM = R.sum, SET = R.set, TITLE = `${def.title} · ${def.lang === 'kz' ? 'Информатика және жасанды интеллект' : 'Информатика и искусственный интеллект'} · ${def.grade} ${def.lang === 'kz' ? 'сынып' : 'класс'}`;
  const EX = await loadXJS(), wb = new EX.Workbook(); wb.creator = R.creator; wb.created = new Date();
  wb.calcProperties = { fullCalcOnLoad: true };
  const A = 'Arial', argb = c => ({ argb: 'FF' + c }), side = { style: 'thin', color: argb('B8C0D9') }, BOX = { top: side, left: side, bottom: side, right: side };
  const font = (o = {}) => ({ name: A, size: o.size || 10, bold: !!o.b, color: argb(o.c || '000000') });
  const solid = c => ({ type: 'pattern', pattern: 'solid', fgColor: argb(c) });
  const AL = { c: { horizontal: 'center', vertical: 'middle', wrapText: true }, l: { horizontal: 'left', vertical: 'middle', wrapText: true }, t: { horizontal: 'left', vertical: 'top', wrapText: true }, r: { horizontal: 'right', vertical: 'middle', wrapText: true }, n: { horizontal: 'left', vertical: 'middle' } };
  const NUM = '0.0#;-0.0#;0', r2 = x => Math.round(x * 100) / 100;
  const ST = { norm: font(), bold: font({ b: 1 }), head: font({ b: 1, c: 'FFFFFF' }), title: font({ size: 15, b: 1, c: '14287A' }), sub: font({ c: '555F7A' }), small: font({ size: 8, c: '6B7390' }), input: font({ c: '0000FF' }), link: font({ c: '008000' }) };
  const F = { head: solid('1C42D6'), deep: solid('14287A'), soft: solid('EEF2FD'), max: solid('F4F5F9'), yel: solid('FFF7CC') };
  const put = (ws, ref, v, o = {}) => { const c = ws.getCell(ref); c.value = v; c.font = o.font || ST.norm; c.alignment = AL[o.al || 'l']; if (o.fill) c.fill = o.fill; if (o.border !== false) c.border = BOX; if (o.fmt) c.numFmt = o.fmt; return c };
  const fx = (f, result) => ({ formula: f, result });
  const box = (ws, rng, v, o = {}) => {
    const [a, b] = rng.split(':'); const m = /([A-Z]+)(\d+)/, pa = a.match(m), pb = b.match(m);
    for (let r = +pa[2]; r <= +pb[2]; r++) for (let c = ws.getColumn(pa[1]).number; c <= ws.getColumn(pb[1]).number; c++) { const x = ws.getCell(r, c); x.border = BOX; if (o.fill) x.fill = o.fill }
    ws.mergeCells(rng); return put(ws, a, v, o)
  };
  const cf = (ws, ref, formula, color, bold) => ws.addConditionalFormatting({ ref, rules: [{ type: 'expression', formulae: [formula], style: Object.assign({ fill: { type: 'pattern', pattern: 'solid', bgColor: argb(color) } }, bold ? { font: { bold: true } } : {}) }] });
  const GREEN = 'DDF3E4', AMBER = 'FFF1C9', RED = 'FDE2DC';
  const NP = P.length, NC = CR.length, lvOf = pct => pct >= RUB_HI ? R.hi : pct >= RUB_MID ? R.mid : R.lo;
  const crMax = CR.map(c => P.reduce((s, p) => s + (p.c === c.id ? p.pts : 0), 0));
  const codeOf = p => CR.find(c => c.id === p.c).code;
  const local = ms => { const d = new Date(ms); return new Date(ms - d.getTimezoneOffset() * 60000) };
  const L = list.map(x => {
    const cr = CR.map(c => r2(P.reduce((s, p, i) => s + (p.c === c.id ? x.per[i] : 0), 0))); const raw = r2(x.per.reduce((a, b) => a + b, 0)), nv = x.viol.length, pen = Math.min(nv * PEN, TOTAL), fin = Math.max(0, r2(raw - pen)), pct = fin / TOTAL;
    return { x, name: niceName(x.name), cls: clsLabel(x.cls), cr, raw, nv, pen, fin, pct, gr: pct >= .85 ? 5 : pct >= .65 ? 4 : pct >= .4 ? 3 : 2, lv: cr.map((v, i) => lvOf(crMax[i] ? v / crMax[i] : 0)),
      min: x.t0 && x.at ? Math.round((x.at - x.t0) / 60000) : null, vt: x.viol.map(v => { const d = new Date(Number(v.t) || 0); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} — ${R.VS[v.type] || v.type}` }).join('; ') || R.none };
  }).sort((a, b) => a.cls.localeCompare(b.cls, 'kk', { numeric: true }) || a.name.localeCompare(b.name, def.lang === 'kz' ? 'kk' : 'ru'));

  const CR0 = 20, P0 = CR0 + NC + 3, PT = P0 + NP + 1;
  const bP = (i, col) => `${SET}!$${col}$${P0 + 1 + i}`, bC = (i, col) => `${SET}!$${col}$${CR0 + 1 + i}`, TOT = `${SET}!$F$${PT}`;

  /* --- жиынтық --- */
  const J = wb.addWorksheet(SUM, { views: [{ state: 'frozen', xSplit: 3, ySplit: 6, showGridLines: false }] });
  const cP = P.map((p, i) => XC(3 + i)), cC = CR.map((c, i) => XC(3 + NP + i));
  const [cRaw, cV, cPen, cFin, cPct, cGr, cSt, cEn, cDur, cVt] = [...Array(10)].map((_, i) => XC(3 + NP + NC + i));
  const R0 = 7, R1 = R0 + L.length - 1, clsAll = [...new Set(L.map(s => s.cls))].join(', ');
  put(J, 'A1', `${TITLE} · ${R.sumT}`, { font: ST.title, border: false, al: 'n' });
  put(J, 'A2', `${clsAll} · ${new Date().toLocaleDateString(R.loc)} · ${R.note2}`, { font: ST.sub, border: false, al: 'n' });
  const grp = (a, b, t) => box(J, `${XC(a)}3:${XC(b)}3`, t, { font: ST.head, fill: F.deep, al: 'c' });
  grp(3, 2 + NP, R.gTasks); grp(3 + NP, 2 + NP + NC, R.gCrit); grp(3 + NP + NC, 3 + NP + NC + 9, R.gRes);
  put(J, 'C4', R.critArrow, { font: ST.small, al: 'r', border: false });
  P.forEach((p, i) => put(J, `${cP[i]}4`, fx(bP(i, 'C'), codeOf(p)), { font: ST.small, fill: F.soft, al: 'c' }));
  CR.forEach((c, i) => put(J, `${cC[i]}4`, fx(bC(i, 'B'), c.name), { font: ST.small, fill: F.soft, al: 'c' })); J.getRow(4).height = 34;
  [...R.cols, ...P.map(p => `${p.t + 1}${p.l})`), ...CR.map(c => c.code), ...R.cols2].forEach((h, j) => put(J, `${XC(j)}5`, h, { font: ST.head, fill: F.head, al: 'c' })); J.getRow(5).height = 32;
  put(J, 'A6', '', { fill: F.max }); put(J, 'B6', R.max, { font: ST.bold, fill: F.max }); put(J, 'C6', '', { fill: F.max });
  P.forEach((p, i) => put(J, `${cP[i]}6`, fx(bP(i, 'F'), p.pts), { font: ST.bold, fill: F.max, al: 'c', fmt: NUM }));
  CR.forEach((c, i) => put(J, `${cC[i]}6`, fx(bC(i, 'C'), crMax[i]), { font: ST.bold, fill: F.max, al: 'c', fmt: NUM }));
  put(J, `${cRaw}6`, fx(TOT, TOTAL), { font: ST.bold, fill: F.max, al: 'c', fmt: NUM }); put(J, `${cFin}6`, fx(TOT, TOTAL), { font: ST.bold, fill: F.max, al: 'c', fmt: NUM });
  [cV, cPen, cPct, cGr, cSt, cEn, cDur, cVt].forEach(c => put(J, `${c}6`, '', { fill: F.max }));
  L.forEach((s, k) => {
    const row = R0 + k; s.row = row;
    put(J, `A${row}`, k + 1, { al: 'c' }); put(J, `B${row}`, s.name, { font: ST.bold }); put(J, `C${row}`, s.cls, { al: 'c' });
    P.forEach((p, i) => put(J, `${cP[i]}${row}`, s.x.per[i], { font: ST.input, al: 'c', fmt: NUM }));
    CR.forEach((c, i) => put(J, `${cC[i]}${row}`, fx(`SUMIF($${cP[0]}$4:$${cP[NP - 1]}$4,${cC[i]}$5,$${cP[0]}${row}:$${cP[NP - 1]}${row})`, s.cr[i]), { al: 'c', fmt: NUM }));
    put(J, `${cRaw}${row}`, fx(`SUM(${cP[0]}${row}:${cP[NP - 1]}${row})`, s.raw), { font: ST.bold, al: 'c', fmt: NUM });
    put(J, `${cV}${row}`, s.nv, { font: ST.input, al: 'c' });
    put(J, `${cPen}${row}`, fx(`MIN(${cV}${row}*${SET}!$B$16,${SET}!$B$17)`, s.pen), { al: 'c', fmt: NUM });
    put(J, `${cFin}${row}`, fx(`MAX(0,${cRaw}${row}-${cPen}${row})`, s.fin), { font: ST.bold, al: 'c', fmt: NUM });
    put(J, `${cPct}${row}`, fx(`${cFin}${row}/${TOT}`, s.pct), { al: 'c', fmt: '0%' });
    put(J, `${cGr}${row}`, fx(`IF(${cPct}${row}>=${SET}!$B$10,5,IF(${cPct}${row}>=${SET}!$B$11,4,IF(${cPct}${row}>=${SET}!$B$12,3,2)))`, s.gr), { font: ST.bold, al: 'c', fmt: '"«"0"»"' });
    put(J, `${cSt}${row}`, s.x.t0 ? local(s.x.t0) : '', { font: ST.input, al: 'c', fmt: 'hh:mm' });
    put(J, `${cEn}${row}`, s.x.at ? local(s.x.at) : '', { font: ST.input, al: 'c', fmt: 'hh:mm' });
    put(J, `${cDur}${row}`, s.min == null ? '' : fx(`ROUND((${cEn}${row}-${cSt}${row})*1440,0)`, s.min), { al: 'c', fmt: '0' });
    put(J, `${cVt}${row}`, s.vt, { font: ST.input });
  });
  const RA = R1 + 1, RS = R1 + 2, avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  [[RA, R.avg], [RS, R.share]].forEach(([r, t]) => { put(J, `A${r}`, '', { fill: F.soft }); put(J, `B${r}`, t, { font: ST.bold, fill: F.soft }); put(J, `C${r}`, '', { fill: F.soft }) });
  const colVals = {}; P.forEach((p, i) => colVals[cP[i]] = [L.map(s => s.x.per[i]), p.pts]); CR.forEach((c, i) => colVals[cC[i]] = [L.map(s => s.cr[i]), crMax[i]]);
  colVals[cRaw] = [L.map(s => s.raw), TOTAL]; colVals[cFin] = [L.map(s => s.fin), TOTAL]; colVals[cPen] = [L.map(s => s.pen), 0];
  Object.entries(colVals).forEach(([col, [vals, mx]]) => {
    const a = avg(vals);
    put(J, `${col}${RA}`, fx(`AVERAGE(${col}${R0}:${col}${R1})`, a), { font: ST.bold, fill: F.soft, al: 'c', fmt: '0.0#' });
    put(J, `${col}${RS}`, col === cPen ? '' : fx(`IF(${col}$6=0,0,${col}${RA}/${col}$6)`, mx ? a / mx : 0), { font: ST.bold, fill: F.soft, al: 'c', fmt: '0%' })
  });
  put(J, `${cV}${RA}`, fx(`SUM(${cV}${R0}:${cV}${R1})`, L.reduce((s, x) => s + x.nv, 0)), { font: ST.bold, fill: F.soft, al: 'c' }); put(J, `${cV}${RS}`, R.all, { font: ST.small, fill: F.soft, al: 'c' });
  put(J, `${cPct}${RA}`, fx(`AVERAGE(${cPct}${R0}:${cPct}${R1})`, avg(L.map(s => s.pct))), { font: ST.bold, fill: F.soft, al: 'c', fmt: '0%' }); put(J, `${cPct}${RS}`, '', { fill: F.soft });
  put(J, `${cGr}${RA}`, fx(`AVERAGE(${cGr}${R0}:${cGr}${R1})`, avg(L.map(s => s.gr))), { font: ST.bold, fill: F.soft, al: 'c', fmt: '0.0' }); put(J, `${cGr}${RS}`, '', { fill: F.soft });
  const mins = L.filter(s => s.min != null).map(s => s.min);
  put(J, `${cDur}${RA}`, mins.length ? fx(`AVERAGE(${cDur}${R0}:${cDur}${R1})`, avg(mins)) : '', { font: ST.bold, fill: F.soft, al: 'c', fmt: '0' }); put(J, `${cDur}${RS}`, '', { fill: F.soft });
  [cSt, cEn, cVt].forEach(c => { put(J, `${c}${RA}`, '', { fill: F.soft }); put(J, `${c}${RS}`, '', { fill: F.soft }) });
  const G0 = RS + 2; put(J, `B${G0}`, R.dist, { font: ST.head, fill: F.head }); put(J, `C${G0}`, R.stud, { font: ST.head, fill: F.head, al: 'c' }); put(J, `D${G0}`, R.part, { font: ST.head, fill: F.head, al: 'c' });
  [5, 4, 3, 2].forEach((g, i) => {
    const n = L.filter(s => s.gr === g).length, r = G0 + 1 + i; put(J, `B${r}`, `«${g}»`, { font: ST.bold, al: 'c' });
    put(J, `C${r}`, fx(`COUNTIF($${cGr}$${R0}:$${cGr}$${R1},${g})`, n), { al: 'c' }); put(J, `D${r}`, fx(`C${r}/COUNT($${cGr}$${R0}:$${cGr}$${R1})`, n / L.length), { al: 'c', fmt: '0%' })
  });
  put(J, `B${G0 + 5}`, R.tot, { font: ST.bold, al: 'c' }); put(J, `C${G0 + 5}`, fx(`SUM(C${G0 + 1}:C${G0 + 4})`, L.length), { font: ST.bold, al: 'c' }); put(J, `D${G0 + 5}`, fx(`SUM(D${G0 + 1}:D${G0 + 4})`, 1), { font: ST.bold, al: 'c', fmt: '0%' });
  const NOTE = G0 + 7; J.mergeCells(`B${NOTE}:${cC[NC - 1]}${NOTE + 1}`);
  put(J, `B${NOTE}`, R.note, { font: ST.sub, al: 't', border: false });
  J.getColumn(1).width = 4; J.getColumn(2).width = 24; J.getColumn(3).width = 8; cP.forEach(c => J.getColumn(c).width = 6.2); cC.forEach(c => J.getColumn(c).width = 10.5);
  [[cRaw, 10], [cV, 10], [cPen, 7], [cFin, 10], [cPct, 8], [cGr, 9], [cSt, 9], [cEn, 9], [cDur, 8], [cVt, 34]].forEach(([c, w]) => J.getColumn(c).width = w);
  cP.forEach(col => { const ref = `${col}${R0}:${col}${R1}`; cf(J, ref, `${col}${R0}=${col}$6`, GREEN); cf(J, ref, `${col}${R0}=0`, RED); cf(J, ref, `AND(${col}${R0}>0,${col}${R0}<${col}$6)`, AMBER) });
  J.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '3:6' };

  /* --- әр оқушының рубрикасы --- */
  L.forEach((s, k) => {
    const row = s.row, nm = s.name.replace(/[\[\]:*?\/\\']/g, '').split(' ');
    const W = wb.addWorksheet(`${String(k + 1).padStart(2, '0')} ${nm[0] || R.sheetDef}${nm[1] ? ' ' + nm[1][0] + '.' : ''}`.slice(0, 31), { views: [{ showGridLines: false }] });
    [8, 12, 27, 27, 27, 9, 10].forEach((w, i) => W.getColumn(i + 1).width = w);
    const jr = c => `${SUM}!${c}${row}`;
    box(W, 'A1:G1', R.rub, { font: font({ size: 15, b: 1, c: 'FFFFFF' }), fill: F.deep, al: 'c' }); W.getRow(1).height = 28;
    W.mergeCells('A2:G2'); put(W, 'A2', TITLE, { font: font({ size: 11, b: 1, c: '14287A' }), al: 'c', border: false });
    W.mergeCells('A3:G3'); put(W, 'A3', `${R.sec}: ${def.topic}`, { font: ST.sub, al: 'c', border: false });
    put(W, 'A5', R.student, { font: ST.bold }); box(W, 'B5:D5', fx(jr('B'), s.name), { font: font({ size: 11, b: 1 }) });
    put(W, 'E5', R.cls, { font: ST.bold, al: 'r' }); box(W, 'F5:G5', fx(jr('C'), s.cls), { font: ST.bold, al: 'c' });
    put(W, 'A6', R.date, { font: ST.bold }); box(W, 'B6:D6', s.x.t0 ? fx(jr(cSt), local(s.x.t0)) : '', { fmt: 'dd.mm.yyyy' });
    put(W, 'E6', R.dur, { font: ST.bold, al: 'r' }); box(W, 'F6:G6', s.min == null ? '' : fx(`${jr(cDur)}&" ${R.min}"`, `${s.min} ${R.min}`), { al: 'c' });
    box(W, 'A8:G8', R.s1, { font: ST.head, fill: F.head });
    R.h1.forEach(([c, h]) => put(W, `${c}9`, h, { font: ST.bold, fill: F.soft, al: 'c' }));
    box(W, 'C9:D9', R.desc, { font: ST.bold, fill: F.soft, al: 'c' });
    const T0 = 10; P.forEach((p, i) => {
      const r = T0 + i;
      put(W, `A${r}`, fx(bP(i, 'A'), `${p.t + 1}${p.l})`), { font: ST.bold, al: 'c' }); put(W, `B${r}`, fx(bP(i, 'C'), codeOf(p)), { al: 'c' });
      box(W, `C${r}:D${r}`, fx(bP(i, 'D'), p.d), { font: font({ size: 9 }) }); put(W, `E${r}`, fx(bP(i, 'E'), LV[p.lv]), { font: font({ size: 9 }), al: 'c' });
      put(W, `F${r}`, fx(bP(i, 'F'), p.pts), { al: 'c', fmt: NUM }); put(W, `G${r}`, fx(jr(cP[i]), s.x.per[i]), { font: ST.link, al: 'c', fmt: NUM }); W.getRow(r).height = 27
    });
    const TE = T0 + NP - 1, TS = TE + 1, gref = `G${T0}:G${TE}`;
    cf(W, gref, `G${T0}=F${T0}`, GREEN); cf(W, gref, `G${T0}=0`, RED); cf(W, gref, `AND(G${T0}>0,G${T0}<F${T0})`, AMBER);
    box(W, `A${TS}:E${TS}`, R.total, { font: ST.bold, fill: F.soft, al: 'r' });
    put(W, `F${TS}`, fx(`SUM(F${T0}:F${TE})`, TOTAL), { font: ST.bold, fill: F.soft, al: 'c', fmt: NUM }); put(W, `G${TS}`, fx(`SUM(G${T0}:G${TE})`, s.raw), { font: ST.bold, fill: F.soft, al: 'c', fmt: NUM });
    const R2 = TS + 2; box(W, `A${R2}:G${R2}`, R.s2, { font: ST.head, fill: F.head });
    box(W, `A${R2 + 1}:B${R2 + 1}`, R.goal, { font: ST.bold, fill: F.soft, al: 'c' });
    [['C', R.lo], ['D', R.mid], ['E', R.hi], ['F', R.pts], ['G', R.lvl]].forEach(([c, h]) => put(W, `${c}${R2 + 1}`, h, { font: ST.bold, fill: F.soft, al: 'c' }));
    const C0 = R2 + 2; CR.forEach((c, i) => {
      const r = C0 + i, rb = RUB[c.id] || ['', '', ''];
      box(W, `A${r}:B${r}`, fx(`${bC(i, 'A')}&CHAR(10)&${bC(i, 'B')}&CHAR(10)&${R.maxpF.replace('X', bC(i, 'C'))}`, `${c.code}\n${c.name}\n${R.maxp(crMax[i])}`), { font: font({ size: 9, b: 1 }) });
      [['C', R.lo, 'E', 0], ['D', R.mid, 'F', 1], ['E', R.hi, 'G', 2]].forEach(([col, lvl, src, k2]) => put(W, `${col}${r}`, fx(`IF($G${r}="${lvl}","✔ ","")&${bC(i, src)}`, (s.lv[i] === lvl ? '✔ ' : '') + rb[k2]), { font: font({ size: 8.5 }), al: 't' }));
      put(W, `F${r}`, fx(jr(cC[i]), s.cr[i]), { font: ST.link, al: 'c', fmt: NUM });
      put(W, `G${r}`, fx(`IF(F${r}/${bC(i, 'C')}>=${SET}!$B$5,"${R.hi}",IF(F${r}/${bC(i, 'C')}>=${SET}!$B$6,"${R.mid}","${R.lo}"))`, s.lv[i]), { font: ST.bold, al: 'c' }); W.getRow(r).height = 66
    });
    const CE = C0 + NC - 1;
    [['C', R.lo, RED], ['D', R.mid, AMBER], ['E', R.hi, GREEN]].forEach(([col, lvl, colr]) => cf(W, `${col}${C0}:${col}${CE}`, `$G${C0}="${lvl}"`, colr, true));
    [[R.lo, RED], [R.mid, AMBER], [R.hi, GREEN]].forEach(([lvl, colr]) => cf(W, `G${C0}:G${CE}`, `$G${C0}="${lvl}"`, colr));
    const R3 = CE + 2; box(W, `A${R3}:G${R3}`, R.s3, { font: ST.head, fill: F.head });
    const big = font({ size: 11, b: 1, c: '14287A' });
    const ofT = R.ofT.split('X');
    [[R.raw, fx(jr(cRaw), s.raw), NUM, fx(`"${ofT[0]}"&${TOT}&"${ofT[1]}"`, R.ofT.replace('X', TOTAL)), ST.link],
     [R.nv, fx(jr(cV), s.nv), '0', fx(jr(cVt), s.vt), ST.link],
     [R.pen, fx(jr(cPen), s.pen), NUM, fx(`"${R.perV.split('X')[0]}"&${SET}!$B$16&"${R.perV.split('X')[1]}"`, R.perV.replace('X', PEN)), ST.link],
     [R.fin, fx(jr(cFin), s.fin), NUM, fx(`"${ofT[0]}"&${TOT}&"${ofT[1]}"`, R.ofT.replace('X', TOTAL)), big],
     [R.pct, fx(jr(cPct), s.pct), '0%', null, ST.link],
     [R.gr, fx(jr(cGr), s.gr), '"«"0"»"', null, big]].forEach(([lab, v, fm, note, fnt], i) => {
      const r = R3 + 1 + i;
      box(W, `A${r}:C${r}`, lab, { font: ST.bold }); put(W, `D${r}`, v, { font: fnt, al: 'c', fmt: fm }); box(W, `E${r}:G${r}`, note, { font: font({ size: 9 }) })
    });
    const RS3 = R3 + 7, good = CR.filter((c, i) => s.lv[i] === R.hi).map(c => c.code).join(', ') || '—',
      weak = CR.map((c, i) => s.lv[i] !== R.hi ? `${c.code} (${s.lv[i]})` : '').filter(Boolean).join(', ') || '—';
    const tj = (cond, txt) => { const it = CR.map((c, i) => `IF(G${C0 + i}${cond},${txt(i)},"")`).join(','); return `IF(_xlfn.TEXTJOIN(", ",TRUE,${it})="","—",_xlfn.TEXTJOIN(", ",TRUE,${it}))` };
    box(W, `A${RS3}:C${RS3}`, R.good, { font: ST.bold }); box(W, `D${RS3}:G${RS3}`, fx(tj(`="${R.hi}"`, i => bC(i, 'A')), good));
    box(W, `A${RS3 + 1}:C${RS3 + 1}`, R.weak, { font: ST.bold }); box(W, `D${RS3 + 1}:G${RS3 + 1}`, fx(tj(`<>"${R.hi}"`, i => `${bC(i, 'A')}&" ("&G${C0 + i}&")"`), weak));
    W.getRow(RS3).height = 20; W.getRow(RS3 + 1).height = 30;
    const RF = RS3 + 3; box(W, `A${RF}:G${RF}`, R.fb, { font: ST.bold, fill: F.soft }); box(W, `A${RF + 1}:G${RF + 3}`, '', { al: 't' });
    [1, 2, 3].forEach(d => W.getRow(RF + d).height = 20);
    const RG = RF + 5; W.mergeCells(`A${RG}:C${RG}`); W.mergeCells(`E${RG}:G${RG}`);
    put(W, `A${RG}`, R.sigT, { border: false }); put(W, `E${RG}`, R.sigP, { border: false });
    W.pageSetup = { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1, printArea: `A1:G${RG}`, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 } };
  });
  /* --- баптау --- */
  const S = wb.addWorksheet(SET, { views: [{ showGridLines: false }] });
  [12, 30, 16, 40, 34, 34, 34].forEach((w, i) => S.getColumn(i + 1).width = w);
  put(S, 'A1', R.setT, { font: ST.title, border: false, al: 'n' });
  put(S, 'A2', R.setN, { font: ST.sub, border: false, al: 'n' });
  const sec = (r, t) => box(S, `A${r}:D${r}`, t, { font: ST.head, fill: F.head });
  sec(4, R.lvT);
  put(S, 'A5', R.hi, { font: ST.bold }); put(S, 'B5', RUB_HI, { font: ST.input, fill: F.yel, al: 'c', fmt: '0%' }).note = R.lvNote; put(S, 'C5', ''); put(S, 'D5', R.hiD);
  put(S, 'A6', R.mid, { font: ST.bold }); put(S, 'B6', RUB_MID, { font: ST.input, fill: F.yel, al: 'c', fmt: '0%' }); put(S, 'C6', ''); put(S, 'D6', R.midD);
  put(S, 'A7', R.lo, { font: ST.bold }); put(S, 'B7', ''); put(S, 'C7', ''); put(S, 'D7', R.loD);
  sec(9, R.grT);
  [[5, .85], [4, .65], [3, .4]].forEach(([g, v], i) => { put(S, `A${10 + i}`, `«${g}»`, { font: ST.bold, al: 'c' }); put(S, `B${10 + i}`, v, { font: ST.input, fill: F.yel, al: 'c', fmt: '0%' }); put(S, `C${10 + i}`, ''); put(S, `D${10 + i}`, R.grD) });
  put(S, 'A13', '«2»', { font: ST.bold, al: 'c' }); put(S, 'B13', ''); put(S, 'C13', ''); put(S, 'D13', R.gr2);
  sec(15, R.penT);
  put(S, 'A16', R.penOne, { font: ST.bold }); put(S, 'B16', PEN, { font: ST.input, fill: F.yel, al: 'c' }); put(S, 'C16', R.ball); put(S, 'D16', R.penRule);
  put(S, 'A17', R.penMax, { font: ST.bold }); put(S, 'B17', TOTAL, { font: ST.input, fill: F.yel, al: 'c' }); put(S, 'C17', R.ball); put(S, 'D17', R.penMaxD);
  put(S, `A${CR0 - 1}`, R.crT, { font: ST.bold, border: false, al: 'n' });
  R.crH.forEach((h, j) => put(S, `${XC(j)}${CR0}`, h, { font: ST.head, fill: F.head, al: 'c' }));
  CR.forEach((c, i) => {
    const r = CR0 + 1 + i, rb = RUB[c.id] || ['', '', ''];
    put(S, `A${r}`, c.code, { font: ST.bold, al: 'c' }); put(S, `B${r}`, c.name);
    put(S, `C${r}`, fx(`SUMIF($C$${P0 + 1}:$C$${P0 + NP},A${r},$F$${P0 + 1}:$F$${P0 + NP})`, crMax[i]), { al: 'c', fmt: NUM });
    put(S, `D${r}`, c.full, { al: 't' }); ['E', 'F', 'G'].forEach((col, k) => put(S, `${col}${r}`, rb[k], { fill: F.yel, al: 't' })); S.getRow(r).height = 64
  });
  put(S, `A${P0 - 1}`, R.pT, { font: ST.bold, border: false, al: 'n' });
  R.pH.forEach((h, j) => put(S, `${XC(j)}${P0}`, h, { font: ST.head, fill: F.head, al: 'c' }));
  P.forEach((p, i) => {
    const r = P0 + 1 + i; put(S, `A${r}`, `${p.t + 1}${p.l})`, { font: ST.bold, al: 'c' }); put(S, `B${r}`, `${p.t + 1}. ${T[p.t].title}`);
    put(S, `C${r}`, codeOf(p), { al: 'c' }); put(S, `D${r}`, p.d, { al: 't' }); put(S, `E${r}`, LV[p.lv], { al: 'c' }); put(S, `F${r}`, p.pts, { font: ST.input, al: 'c', fmt: NUM }); S.getRow(r).height = 30
  });
  put(S, `E${PT}`, R.total, { font: ST.bold, al: 'c' }); put(S, `F${PT}`, fx(`SUM(F${P0 + 1}:F${P0 + NP})`, TOTAL), { font: ST.bold, al: 'c', fmt: NUM });
  S.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  wb.views = [{ activeTab: 0 }];
  return { wb, n: L.length };
}
async function tRub(btn) {
  const def = DEF(), list = tList().filter(x => x.done);
  if (!def || !list.length) { toast('Кестеде аяқталған нәтиже жоқ'); return }
  const old = btn.textContent; btn.disabled = true; btn.textContent = 'Дайындалуда…';
  try {
    const { wb, n } = await buildRubric(def, list);
    const buf = await wb.xlsx.writeBuffer();
    const c = $('tcls').value, d = new Date(), ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const fname = `${def.id}_${c || 'barlyq'}_rubrika_${ymd}.xlsx`; // ASCII: кейбір браузерлер кирилл атауын «download» деп өзгертеді
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = fname;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 5000);
    toast(`Рубрика жүктелді: ${n} оқушы`);
  } catch (e) { console.error(e); toast('Рубрика жасалмады: интернетті тексеріп, қайта басыңыз') }
  finally { btn.disabled = false; btn.textContent = old }
}
function tsv() {
  const def = DEF(); const P = def._P, T = def.T, CR = def.CR;
  const PTi = ti => P.map((p, i) => [p, i]).filter(([p]) => p.t === ti);
  const h = ['Аты-жөні', 'Сынып', 'Күйі', 'Қорытынды балл', 'Жинаған балл', 'Айып', '%', 'Бағдарлы баға', 'Бұзушылық саны', ...CR.map(c => c.code), ...T.map((t, ti) => 'Т' + (ti + 1)), ...P.map(p => `${p.t + 1}${p.l}`), 'Басталды', 'Аяқталды'];
  const cl = s => String(s).replace(/[\t\n\r]+/g, ' ');
  return [h.join('\t'), ...tList().map(x => [x.name, clsLabel(x.cls), x.done ? 'Аяқтады' : x.lost ? 'Аяқталмаған' : 'Жазып жатыр', ...(x.done ? [fmt(x.fin), fmt(x.raw), fmt(x.pen), x.pct, grade(x.pct)] : ['', '', '', '', '']), x.viol.length,
    ...CR.map(c => x.done ? fmt(P.reduce((s, p, i) => s + (p.c === c.id ? x.per[i] : 0), 0)) : ''), ...T.map((t, ti) => x.done ? fmt(PTi(ti).reduce((s, [, i]) => s + x.per[i], 0)) : ''), ...x.per.map(v => x.done ? fmt(v) : ''),
    x.t0 ? new Date(x.t0).toLocaleString('kk-KZ') : '', x.at ? new Date(x.at).toLocaleString('kk-KZ') : ''].map(cl).join('\t'))].join('\n');
}
async function tDel(ids) {
  try { const n = await rpc('pt_t_delete', { p_pass: tPass(), p_ids: ids.map(Number) }); toast(ids.length > 1 ? `Өшірілді: ${n}` : 'Нәтиже өшірілді'); loadT() }
  catch (e) { toast('Өшіру мүмкін болмады') }
}
async function toggle(c, t, btn) {
  const on = !isOpen(c, t); btn.disabled = true;
  try { meta = await rpc('pt_t_setopen', { p_pass: tPass(), p_class: c, p_test: t, p_open: on }); toast(`${clsLabel(c)}: ${tMeta(t).title} ${on ? 'ашылды' : 'жабылды'}`) }
  catch (e) { toast(e.code === '28P01' ? 'Құпиясөз қате: қайта кіріңіз' : 'Өзгерту мүмкін болмады') }
  finally { draw() }
}

/* ===== терезелер ===== */
function ov(html, cls = '') { $('ov').innerHTML = `<div class="ov"><div class="dlg ${cls}" role="dialog" aria-modal="true">${html}</div></div>`; setTimeout(() => $('ov').querySelector('.btn')?.focus(), 30) }
function closeOv() { $('ov').innerHTML = '' }
let tt = 0; function toast(m) { clearTimeout(tt); let e = document.querySelector('.toast'); if (!e) { e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); document.body.appendChild(e) } e.textContent = m; tt = setTimeout(() => e.remove(), 2800) }
const copyText = (t, okMsg) => (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => toast(okMsg)).catch(() => { ov(`<h3>Көшіру</h3><p>Мәтінді белгілеп, көшіріңіз.</p><textarea id="rt" class="imp" readonly>${esc(t)}</textarea><div class="acts"><button class="btn" data-act="close">Жабу</button></div>`); setTimeout(() => $('rt')?.select(), 50) });

/* ===== оқиғалар ===== */
document.addEventListener('submit', e => {
  if (e.target.id === 'lf') {
    e.preventDefault();
    const pw = $('tpw').value.trim(), btn = e.target.querySelector('button[type=submit]'); if (!pw) return; btn.disabled = true; $('le').textContent = 'Тексерілуде…';
    rpc('pt_t_list', { p_pass: pw, p_test: null }).then(j => { setPass(pw); meta = j.meta || meta; rows = []; tState = 'load'; render() })
      .catch(err => { btn.disabled = false; $('le').textContent = err.code === '28P01' ? 'Құпиясөз қате.' : 'Серверге қосылу мүмкін болмады. Интернетті тексеріңіз.' });
  } else if (e.target.id === 'cpf') {
    e.preventDefault();
    const a = $('np1').value.trim(), b2 = $('np2').value.trim();
    if (a.length < 8) { $('cpe').textContent = 'Кемінде 8 таңба болсын.'; return }
    if (a !== b2) { $('cpe').textContent = 'Екі өріс сәйкес емес.'; return }
    rpc('pt_t_passwd', { p_pass: tPass(), p_new: a }).then(() => { setPass(a); closeOv(); toast('Құпиясөз өзгертілді') }).catch(() => { $('cpe').textContent = 'Өзгерту мүмкін болмады.' });
  }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act;
  if (act === 'close') closeOv();
  else if (act === 'showpw') { const i = $('tpw'); if (!i) return; const on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Жасыру' : 'Көрсету'; b.setAttribute('aria-pressed', String(on)); i.focus() }
  else if (act === 'tab') { tab = b.dataset.v; document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); $('vres').hidden = tab !== 'res'; $('vopen').hidden = tab !== 'open'; $('stats').hidden = true; draw() }
  else if (act === 'tog') toggle(b.dataset.c, b.dataset.t, b);
  else if (act === 'clink') copyText(b.dataset.u, 'Сілтеме көшірілді: оны оқушыларға жіберіңіз');
  else if (act === 'seeres') { setSel(b.dataset.t); rows = []; tState = 'load'; tab = 'res'; render(); setTimeout(() => { fillSelects(); $('tcls').value = b.dataset.c; draw() }, 0); loadT() }
  else if (act === 'trefresh') { loadT(); toast('Жаңартылуда…') }
  else if (act === 'tout') { setPass(''); stopT(); rows = []; render() }
  else if (act === 'tpass') { ov(`<h3>Құпиясөзді өзгерту</h3><form id="cpf"><label class="f" for="np1">Жаңа құпиясөз</label><input type="password" id="np1" autocomplete="new-password"><label class="f" for="np2">Қайта жазыңыз</label><input type="password" id="np2" autocomplete="new-password"><div class="err" id="cpe" role="alert"></div><div class="acts"><button class="btn" type="submit">Сақтау</button><button class="btn ghost" type="button" data-act="close">Болдырмау</button></div></form>`); setTimeout(() => $('np1')?.focus(), 40) }
  else if (act === 'tcopy') { if (!DEF()) return; copyText(tsv(), 'Кесте көшірілді: Excel немесе Google Sheets-ке қойыңыз') }
  else if (act === 'trub') tRub(b);
  else if (act === 'det') tDetail(b.dataset.id);
  else if (act === 'del') { const x = rows.find(r => r.id === b.dataset.id); if (!x) return; ov(`<h3>Нәтижені өшіру керек пе?</h3><p><b>${esc(x.name)}</b>, ${esc(clsLabel(x.cls))}: кестеден жойылады. Оқушы бетін қайта ашқанда тестті қайта тапсыра алады.</p><div class="acts"><button class="btn acc" data-act="dodel" data-id="${esc(x.id)}">Иә, өшіру</button><button class="btn ghost" data-act="close">Болдырмау</button></div>`) }
  else if (act === 'dodel') { const id = b.dataset.id; closeOv(); tDel([id]) }
  else if (act === 'delvis') { const L = tList(); if (!L.length) return; ov(`<h3>${L.length} нәтижені өшіру керек пе?</h3><p>Кестеде қазір көрсетілген барлық жол жойылады${$('tcls').value ? ` (${esc(clsLabel($('tcls').value))} сыныбы)` : ''}. Бұл әрекетті қайтару мүмкін емес.</p><div class="acts"><button class="btn acc" data-act="dodelvis">Иә, бәрін өшіру</button><button class="btn ghost" data-act="close">Болдырмау</button></div>`) }
  else if (act === 'dodelvis') { const ids = tList().map(x => x.id); closeOv(); tDel(ids) }
});
document.addEventListener('input', e => { if (e.target.id === 'tq') draw() });
document.addEventListener('change', e => {
  if (e.target.id === 'tcls') { draw(); return }
  if (e.target.id === 'tsort') { tSort = e.target.value; draw(); return }
  if (e.target.id === 'ttest') { setSel(e.target.value); rows = []; tState = 'load'; $('tcls').value = ''; draw(); loadT() }
});

render();
Promise.all(C.tests.map(t => loadDef(t.id).catch(() => null))).then(() => { ready = true; if (tPass()) loadT() });
})();
