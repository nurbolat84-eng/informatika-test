/* Оқушы беті: сынып бетіне арналған тест қозғалтқышы (қазақша / орысша). */
(() => {
'use strict';
const C = window.PT, H = window.PTH, { esc, fmt } = H;
const SLUG = String(window.PT_CLASS || ''), CL = C.classes[SLUG];
const LANG = CL ? CL.lang : 'kz';
const MAXV = C.MAXV, PEN = C.PEN, PIN = C.PIN;

const ruN = (n, a, b, c) => { if (n % 1) return b; const m = n % 100, d = n % 10; return m > 10 && m < 15 ? c : d === 1 ? a : d > 1 && d < 5 ? b : c };
const I18N = {
 kz: {
  subj: 'Информатика', cls: 'сынып', listT: 'Тесттер', listSub: 'Информатика және жасанды интеллект',
  none: 'Қазір ашық тест жоқ', noneP: 'Мұғалім тестті ашқанда, ол осы бетте шығады. Бетті кейінірек жаңартыңыз.',
  refresh: 'Жаңарту', start: 'Бастау', cont: 'Жалғастыру', seeRes: 'Нәтижені көру', doneTag: 'Тапсырылды', liveTag: 'Басталған', openTag: 'Ашық',
  loadErr: 'Серверге қосылу мүмкін болмады. Интернетті тексеріп, «Жаңарту» батырмасын басыңыз.', loading: 'Жүктелуде…',
  tasks: 'тапсырма', pts: 'балл', nPts: n => 'балл', nTasks: n => 'тапсырма', minutes: 'минут', vlim: 'бұзушылық шегі', minShort: 'мин',
  enter: 'Тестке кіру', name: 'Аты-жөні', namePh: 'Мысалы: Әлиев Нұрлан', agree: 'Ережелермен таныстым. Тест барысында басқа бетке өтпеймін және көшірмеймін.',
  go: 'Тестті бастау', checking: 'Тест ашылуда…', errName: 'Аты-жөніңізді толық жазыңыз.', errAgree: 'Ережелермен танысқаныңызды белгілеңіз.',
  closed: 'Бұл тест қазір жабық. Мұғаліміңізге хабарласыңыз.', badSrv: 'Сервер тестті ашпады. Мұғаліміңізге хабарласыңыз.',
  sn: 'Тест біткенде жауаптарыңыз серверде тексеріліп, нәтиже мұғалімге автоматты түрде жіберіледі.',
  rulesH: 'Тест ережесі',
  rules: (n, tot, tm) => [`${n} тапсырма, барлығы ${tot} балл. Уақыт ${tm} минут, біткенде жауаптар өздігінен жіберіледі.`,
    `Басқа вкладкаға, терезеге немесе қосымшаға өтсеңіз — <b>−${PEN} балл</b>.`,
    `Мәтінді көшіру, қою, экран суретін түсіру, DevTools ашу бұғатталған; әр әрекет — <b>−${PEN} балл</b>.`,
    `Бетті жаңарту немесе жабу да бұзушылық болып есептеледі — <b>−${PEN} балл</b>, ал уақыт тоқтамайды.`,
    `${MAXV} бұзушылық жиналса, тест автоматты түрде аяқталады.`,
    'Аты-жөніңіз, жауаптарыңыз бен бұзушылықтар журналы мұғалімнің нәтижелер кестесіне түседі.'],
  critH: 'Бағалау критерийлері', descH: 'Тапсырмалар бойынша дескрипторлар', th: ['№', 'Мақсат', 'Дескриптор', 'Ойлау деңгейі', 'Балл'], total: 'Барлығы',
  LV: { k: 'Білу және түсіну', a: 'Қолдану', h: 'Жоғары деңгей дағдылары' },
  VT: { leave: 'Тест бетінен шығу (басқа вкладка, терезе немесе қосымша)', copy: 'Мәтінді көшіру, қию немесе қою әрекеті', keys: 'Тыйым салынған пернелер (DevTools, сақтау, басып шығару, бастапқы код)', print: 'Экран суретін түсіру әрекеті', reload: 'Бетті жаңарту немесе жабу' },
  WHY: { user: 'Оқушы өзі аяқтады', time: 'Уақыт бітті', viol: `Бұзушылық шегіне жетті (${MAXV})` },
  task: 'Тапсырма', fin: 'Аяқтау', prev: '← Алдыңғы', next: 'Келесі →', finT: 'Тестті аяқтау', vio: 'Бұзушылық', pick: 'Таңдаңыз…', ansPh: 'жауабы',
  tf: ['Қате', 'Дұрыс'], tfBin: ['жалған', 'ақиқат'], tasksNav: 'Тапсырмалар', match: 'Сәйкестік', row: 'жол',
  finQ: 'Тестті аяқтау керек пе?', finLeft: l => `Толық жауап берілмеген бөлімдер: <b>${l}</b>.`, finAll: 'Барлық тапсырмаға жауап берілді.',
  finNote: 'Аяқтағаннан кейін жауапты өзгертуге болмайды.', finYes: 'Иә, аяқтау', finNo: 'Жалғастыру',
  warnH: 'Ескерту!', warnReg: 'тіркелді.', warnPen: 'Айып', warnAll: 'Барлық бұзушылық', warnAuto: n => `${n}-ке жеткенде тест автоматты түрде аяқталады.`,
  warnOk: 'Түсіндім, жалғастыру', fsBack: 'Толық экранға оралу',
  endH: 'Тест аяқталды', calc: 'Балл есептелуде', calcP: 'жауаптарыңыз серверде тексеріледі. Бетті жаппаңыз.', resend: 'Қайта жіберу',
  sendOk: 'Нәтиже мұғалімге жіберілді.', sendBad: 'Сервер нәтижені қабылдамады. Мұғаліміңізге хабарлаңыз.',
  sendErr: 'Серверге қосылу мүмкін болмады. Интернет оралғанда нәтиже өзі жіберіледі.', sending: 'Нәтиже серверге жіберілуде…',
  finalH: 'Қорытынды балл', grade: 'бағдарлы баға', got: 'жинаған балл', forV: n => `${n} бұзушылық үшін`, final: 'қорытынды',
  byTask: 'Тапсырмалар бойынша', log: 'Бұзушылықтар журналы', noV: 'Бұзушылық тіркелген жоқ.', byCrit: 'Критерийлер бойынша',
  hidden: 'Дұрыс жауаптар басқа оқушылар үшін жасырын.', newSt: 'Мұғалім: жаңа оқушы', toList: '← Тесттер тізімі',
  pinH: 'Мұғалім коды', pinP: 'Осы құрылғыда тестті келесі оқушыға қайта ашу үшін мұғалім кодын енгізіңіз. Осы құрылғыдағы нәтиже өшіріледі.',
  pinL: 'Код', pinGo: 'Қайта ашу', cancel: 'Болдырмау', pinBad: 'Код қате.', pinOk: 'Тест жаңа оқушыға дайын',
  deleted: 'Мұғалім нәтижеңізді өшірді: тестті қайта тапсыра аласыз', rclick: 'Тінтуірдің оң жақ батырмасы тест кезінде өшірулі',
  fsLeft: 'Толық экран режимінен шықтыңыз. Тестті жалғастыра беріңіз.', close: 'Жабу',
  noClass: 'Сынып табылмады', noClassP: 'Басты бетке оралып, сыныбыңызды таңдаңыз.', home: 'Басты бет', gradeWord: 'баға'
 },
 ru: {
  subj: 'Информатика', cls: 'класс', listT: 'Тесты', listSub: 'Информатика и искусственный интеллект',
  none: 'Сейчас нет открытых тестов', noneP: 'Когда учитель откроет тест, он появится на этой странице. Обновите страницу позже.',
  refresh: 'Обновить', start: 'Начать', cont: 'Продолжить', seeRes: 'Посмотреть результат', doneTag: 'Сдан', liveTag: 'Начат', openTag: 'Открыт',
  loadErr: 'Не удалось подключиться к серверу. Проверьте интернет и нажмите «Обновить».', loading: 'Загрузка…',
  tasks: 'заданий', pts: 'баллов', nPts: n => ruN(n, 'балл', 'балла', 'баллов'), nTasks: n => ruN(n, 'задание', 'задания', 'заданий'), minutes: 'минут', vlim: 'лимит нарушений', minShort: 'мин',
  enter: 'Вход в тест', name: 'Фамилия и имя', namePh: 'Например: Иванов Арман', agree: 'Я ознакомился с правилами. Во время теста не буду переходить на другие страницы и копировать.',
  go: 'Начать тест', checking: 'Тест открывается…', errName: 'Напишите фамилию и имя полностью.', errAgree: 'Отметьте, что вы ознакомились с правилами.',
  closed: 'Этот тест сейчас закрыт. Обратитесь к учителю.', badSrv: 'Сервер не открыл тест. Обратитесь к учителю.',
  sn: 'После завершения теста ответы проверяются на сервере, а результат автоматически отправляется учителю.',
  rulesH: 'Правила теста',
  rules: (n, tot, tm) => [`${n} заданий, всего ${tot} баллов. Время ${tm} минут; когда оно закончится, ответы отправятся автоматически.`,
    `Переход на другую вкладку, окно или приложение — <b>−${PEN} балл</b>.`,
    `Копирование, вставка, снимок экрана и DevTools заблокированы; каждая попытка — <b>−${PEN} балл</b>.`,
    `Обновление или закрытие страницы тоже считается нарушением — <b>−${PEN} балл</b>, а время не останавливается.`,
    `При ${MAXV} нарушениях тест завершается автоматически.`,
    'Ваши фамилия и имя, ответы и журнал нарушений попадают в таблицу результатов учителя.'],
  critH: 'Критерии оценивания', descH: 'Дескрипторы по заданиям', th: ['№', 'Цель', 'Дескриптор', 'Уровень мышления', 'Балл'], total: 'Итого',
  LV: { k: 'Знание и понимание', a: 'Применение', h: 'Навыки высокого порядка' },
  VT: { leave: 'Выход со страницы теста (другая вкладка, окно или приложение)', copy: 'Копирование, вырезание или вставка текста', keys: 'Запрещённые клавиши (DevTools, сохранение, печать, исходный код)', print: 'Попытка сделать снимок экрана', reload: 'Обновление или закрытие страницы' },
  WHY: { user: 'Ученик завершил сам', time: 'Время вышло', viol: `Достигнут лимит нарушений (${MAXV})` },
  task: 'Задание', fin: 'Завершить', prev: '← Назад', next: 'Далее →', finT: 'Завершить тест', vio: 'Нарушения', pick: 'Выберите…', ansPh: 'ответ',
  tf: ['Неверно', 'Верно'], tfBin: ['ложь', 'истина'], tasksNav: 'Задания', match: 'Соответствие', row: 'строка',
  finQ: 'Завершить тест?', finLeft: l => `Не полностью отвечены части: <b>${l}</b>.`, finAll: 'Ответы даны на все задания.',
  finNote: 'После завершения изменить ответы нельзя.', finYes: 'Да, завершить', finNo: 'Продолжить',
  warnH: 'Внимание!', warnReg: 'зафиксировано.', warnPen: 'Штраф', warnAll: 'Всего нарушений', warnAuto: n => `При ${n} нарушениях тест завершится автоматически.`,
  warnOk: 'Понятно, продолжить', fsBack: 'Вернуться в полноэкранный режим',
  endH: 'Тест завершён', calc: 'Балл подсчитывается', calcP: 'ответы проверяются на сервере. Не закрывайте страницу.', resend: 'Отправить снова',
  sendOk: 'Результат отправлен учителю.', sendBad: 'Сервер не принял результат. Сообщите учителю.',
  sendErr: 'Не удалось подключиться к серверу. Результат отправится сам, когда появится интернет.', sending: 'Результат отправляется на сервер…',
  finalH: 'Итоговый балл', grade: 'ориентировочная оценка', got: 'набрано', forV: n => `за нарушения (${n})`, final: 'итог',
  byTask: 'По заданиям', log: 'Журнал нарушений', noV: 'Нарушений не зафиксировано.', byCrit: 'По критериям',
  hidden: 'Правильные ответы скрыты от других учеников.', newSt: 'Учитель: новый ученик', toList: '← Список тестов',
  pinH: 'Код учителя', pinP: 'Чтобы открыть тест на этом устройстве для следующего ученика, введите код учителя. Результат на этом устройстве будет удалён.',
  pinL: 'Код', pinGo: 'Открыть заново', cancel: 'Отмена', pinBad: 'Неверный код.', pinOk: 'Тест готов для нового ученика',
  deleted: 'Учитель удалил ваш результат: тест можно пройти заново', rclick: 'Правая кнопка мыши отключена во время теста',
  fsLeft: 'Вы вышли из полноэкранного режима. Можно продолжать тест.', close: 'Закрыть',
  noClass: 'Класс не найден', noClassP: 'Вернитесь на главную страницу и выберите свой класс.', home: 'Главная', gradeWord: 'оценка'
 }
};
const X = I18N[LANG];
const CLABEL = CL ? `${CL.g} «${CL.l}»` : '';
const LET = LANG === 'kz' ? 'аәбвгд' : 'абвгде';

/* ===== күй ===== */
const $ = id => document.getElementById(id);
const LSK = id => `pt:${SLUG}:${id}`, LSA = `pt:${SLUG}:active`;
const readS = id => { try { const s = JSON.parse(localStorage.getItem(LSK(id)) || 'null'); return s && typeof s === 'object' ? s : null } catch (e) { return null } };
let D = null, T = [], P = [], CR = [], TOTAL = 0, TIME_MIN = 30;
const S0 = () => ({ stage: 'start', name: '', t0: 0, ans: {}, viol: [], cur: 0, perm: {}, res: null, aid: '', tok: '', why: '', at: 0, synced: false, sent: false, bad: false });
let S = S0(), tm = 0, awayAt = 0, wasHidden = false, lastV = {}, fsWanted = false, autoOpened = false;
function save() {
  if (!D) return;
  try {
    localStorage.setItem(LSK(D.id), JSON.stringify(S));
    if (S.stage === 'test') localStorage.setItem(LSA, D.id);
    else if (localStorage.getItem(LSA) === D.id) localStorage.removeItem(LSA);
  } catch (e) { }
}
function useTest(def) {
  D = def; T = def.T; CR = def.CR; TIME_MIN = def.time;
  P = T.flatMap((t, ti) => t.parts.map((p, pi) => Object.assign(p, { t: ti, l: LET[pi] })));
  TOTAL = P.reduce((s, p) => s + p.pts, 0);
  S = Object.assign(S0(), readS(def.id) || {});
  if (S.cur >= T.length) S.cur = 0;
  if (S.stage !== 'start' && !S.aid) S.aid = rid();
  if (S.stage !== 'start' && !S.tok) S.tok = rtok();
}
function loadDef(id) {
  if (C.defs[id]) return Promise.resolve(C.defs[id]);
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = `../tests/${id}.js?v=${C.ver}`;
    s.onload = () => C.defs[id] ? ok(C.defs[id]) : no(new Error('def'));
    s.onerror = () => { s.remove(); no(new Error('load')) };
    document.head.appendChild(s);
  });
}
const PT_ = ti => P.filter(p => p.t === ti);
const tPts = ti => PT_(ti).reduce((s, p) => s + p.pts, 0);
const crOf = p => CR.find(c => c.id === p.c);
const tCodes = ti => [...new Set(PT_(ti).map(p => crOf(p).code))].join(', ');
const shuf = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
const rowsOf = p => (p.cols.find(c => c.g) || { g: [] }).g.length;
function ansDone(p, ans = S.ans) {
  const a = ans && ans[p.id]; if (a == null) return 0; if (p.type === 'mcq') return 2;
  let n = 0, need = 0;
  if (p.type === 'table') { need = p.fill.length * rowsOf(p); n = p.fill.flatMap(c => a[c] || []).filter(x => x != null).length }
  else if (p.type === 'fill') { need = p.items.length; n = (Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && x.trim()).length }
  else { need = p.items.length; n = (Array.isArray(a) ? a : []).filter(x => x != null).length }
  return n === 0 ? 0 : n >= need ? 2 : 1;
}
const tDone = ti => { const s = PT_(ti).map(p => ansDone(p)); return s.every(x => x === 2) ? 2 : s.some(x => x > 0) ? 1 : 0 };
const grade = p => p >= 85 ? 5 : p >= 65 ? 4 : p >= 40 ? 3 : 2;
const hm = t => new Date(t).toLocaleTimeString(LANG === 'kz' ? 'kk-KZ' : 'ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/* ===== сервер ===== */
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const rtok = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return [...a].map(x => x.toString(16).padStart(2, '0')).join('') };
async function rpc(fn, body) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(`${C.SB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: C.SB_KEY, Authorization: 'Bearer ' + C.SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null } catch (e) { }
    if (!r.ok) { const e = new Error((j && j.message) || ('HTTP ' + r.status)); e.status = r.status; e.code = j && j.code; throw e }
    return j;
  } finally { clearTimeout(to) }
}
let writing = false, again = false, sendErr = false, tries = 0, soon = 0, retryT = 0;
const fits = r => r && Array.isArray(r.per) && r.per.length === P.length;
const normRes = r => { const per = r.per.map((x, i) => Math.min(P[i].pts, Math.max(0, Number(x) || 0))); return { per, raw: Number(r.raw) || 0, pen: Number(r.pen) || 0, fin: Number(r.fin) || 0, why: String(r.why || S.why || 'user'), at: Number(r.at) || S.at || Date.now() } };
const body0 = () => ({ p_test: D.id, p_class: SLUG, p_aid: S.aid, p_tok: S.tok, p_name: S.name, p_t0: Math.round(S.t0), p_viol: S.viol, p_ans: S.ans, p_perm: S.perm });
function adopt(j) {
  if (!(j && j.stage === 'done' && fits(j.res))) return false;
  const had = !!S.res; S.res = normRes(j.res); S.sent = true;
  if (S.stage !== 'done') { S.stage = 'done'; clearInterval(tm); clearTimeout(soon); closeOv() }
  save(); if (!had) render(); return true;
}
function push() {
  if (!D || S.stage === 'start' || !S.aid || !S.tok || S.sent || S.bad) return;
  if (writing) { again = true; return }
  writing = true; clearTimeout(retryT);
  const fin = S.stage === 'done', id = D.id;
  (fin ? rpc('pt_finish', { ...body0(), p_why: S.why || 'user' }) : rpc('pt_save', { ...body0(), p_cur: S.cur }))
    .then(j => { if (!D || D.id !== id) return; S.synced = true; tries = 0; sendErr = false; if (!adopt(j)) save(); refreshSend() })
    .catch(e => {
      if (!D || D.id !== id) return; sendErr = true;
      if (['42501', 'P0001', '23514', 'TCLSD'].includes(e.code)) { S.bad = true; save() }
      else { tries++; retryT = setTimeout(push, Math.min(30000, 1500 * 2 ** Math.min(tries, 5))) }
      refreshSend()
    })
    .finally(() => { writing = false; if (again) { again = false; push() } });
}
const pushSoon = () => { clearTimeout(soon); soon = setTimeout(push, 2500) };
async function checkState() {
  if (!D || S.stage === 'start' || !S.aid || !S.tok) return;
  const id = D.id;
  try {
    const j = await rpc('pt_state', { p_aid: S.aid, p_tok: S.tok });
    if (!D || D.id !== id) return;
    if (j && j.stage === 'missing') {
      if (S.synced) { S = S0(); save(); closeOv(); render(); toast(X.deleted); return }
      push(); return;
    }
    if (adopt(j)) { refreshSend(); return }
    if (S.stage === 'done') push();
  } catch (e) { if (S.stage === 'done' && !S.sent) push() }
}
addEventListener('online', () => { if (D && S.stage !== 'start' && !S.sent) { tries = 0; push() } });
function refreshSend() {
  const e = $('snd'); if (!e) return;
  e.textContent = S.sent ? X.sendOk : S.bad ? X.sendBad : sendErr ? X.sendErr : X.sending;
  const rb = $('resend'); if (rb) rb.hidden = !(sendErr && !S.sent && !S.bad);
}

/* ===== беттер ===== */
function hdr() {
  if (D && S.stage === 'test') return;
  $('bar').innerHTML = D && S.stage === 'done' ? `<span class="who">${esc(S.name)} · ${CLABEL}</span>` : `<span class="brand">${X.subj} · ${CLABEL}${D ? ' · ' + esc(D.title) : ''}</span>`;
}
function rNoClass() {
  $('bar').innerHTML = `<span class="brand">${X.subj}</span>`;
  $('app').innerHTML = `<section class="hero band"><div class="in"><div><h1>${X.noClass}</h1><p class="sub">${X.noClassP}</p><a class="btn white" href="../">${X.home}</a></div></div></section>`;
}
async function rList() {
  document.body.classList.remove('lock'); hdr();
  const mine = C.tests.filter(t => t.grade === CL.g && t.lang === CL.lang);
  const head = `<section class="hero band"><div class="in"><div style="grid-column:1/-1"><a class="back" href="../">← ${X.home}</a><h1>${CLABEL} ${X.cls}</h1><p class="sub">${X.listSub}</p></div></div></section>`;
  $('app').innerHTML = head + `<section class="band"><div class="in" id="tl"><p class="note">${X.loading}</p></div></section>`;
  let open = null, err = false;
  try { open = await rpc('pt_open_list', { p_class: SLUG }) } catch (e) { err = true }
  if (D || !$('tl')) return;
  const cards = mine.map(t => {
    const st = readS(t.id), isOpen = Array.isArray(open) && open.includes(t.id);
    if (st && st.stage === 'done') return { t, k: 'done' };
    if (st && st.stage === 'test') return { t, k: 'live' };
    if (isOpen) return { t, k: 'open' };
    return null;
  }).filter(Boolean);
  if (!err && !autoOpened && cards.length === 1 && cards[0].k === 'open') { autoOpened = true; openTest(cards[0].t.id); return }
  autoOpened = true;
  const card = ({ t, k }) => `<div class="tcard"><div><span class="tag ${k === 'done' ? 'ok' : 'live'}">${k === 'done' ? X.doneTag : k === 'live' ? X.liveTag : X.openTag}</span></div>
    <h3>${esc(t.title)}</h3><p>${esc(t.topic)}</p><p>${t.tasks} ${X.nTasks(t.tasks)} · ${t.total} ${X.nPts(t.total)} · ${t.time} ${X.minShort}</p>
    <div class="acts"><button class="btn" data-act="open" data-id="${esc(t.id)}">${k === 'done' ? X.seeRes : k === 'live' ? X.cont : X.start}</button></div></div>`;
  $('tl').innerHTML = (err ? `<p class="err">${X.loadErr}</p>` : '') +
    (cards.length ? `<h2 class="h">${X.listT}</h2><div class="tests">${cards.map(card).join('')}</div>` : (err ? '' : `<div class="emptyst"><h2>${X.none}</h2><p>${X.noneP}</p></div>`)) +
    `<div class="acts"><button class="btn ghost" data-act="refresh">${X.refresh}</button></div>`;
}
function openTest(id) {
  loadDef(id).then(def => { useTest(def); render(); scrollTo(0, 0); if (S.stage !== 'start') checkState() })
    .catch(() => toast(X.loadErr));
}
function backToList() { if (S.stage === 'test') return; D = null; closeOv(); render(); scrollTo(0, 0) }
function rStart() {
  document.body.classList.remove('lock'); hdr();
  const crit = CR.map(c => { const p = P.filter(x => x.c === c.id).reduce((s, x) => s + x.pts, 0); return `<div class="cr"><code>${c.code}</code><div>${esc(c.name)}<small>${esc(c.full)}</small></div><b>${fmt(p)}</b></div>` }).join('');
  const desc = P.map(p => `<tr><td class="c">${p.t + 1}${p.l})</td><td>${crOf(p).code}</td><td>${esc(p.d)}</td><td>${X.LV[p.lv]}</td><td class="c">${fmt(p.pts)}</td></tr>`).join('');
  $('app').innerHTML = `
  <section class="hero band"><div class="in">
    <div ${D.art ? '' : 'style="grid-column:1/-1"'}><button class="back" data-act="list">${X.toList}</button><p class="sub" style="margin:0 0 8px">${esc(D.title)} · ${X.subj} · ${CLABEL} ${X.cls}</p><h1>${esc(D.topic)}</h1>
      <p class="sub">${esc(D.sub || '')}</p>
      <div class="facts"><div><b>${T.length}</b><span>${X.nTasks(T.length)}</span></div><div><b>${fmt(TOTAL)}</b><span>${X.nPts(TOTAL)}</span></div><div><b>${TIME_MIN}</b><span>${X.minutes}</span></div><div><b>${MAXV}</b><span>${X.vlim}</span></div></div></div>
    ${D.art ? `<div class="art">${D.art}</div>` : ''}
  </div></section>
  <section class="band"><div class="in">
    <div class="grid2">
      <form class="card" id="sf" autocomplete="off">
        <h2>${X.enter}</h2>
        <label class="f" for="nm">${X.name}</label><input type="text" id="nm" maxlength="60" placeholder="${X.namePh}" value="${esc(S.name)}">
        <label class="chk"><input type="checkbox" id="agree"><span>${X.agree}</span></label>
        <button class="btn" type="submit" id="go">${X.go}</button>
        <div class="err" id="er" role="alert"></div>
        <p class="note">${X.sn}</p>
      </form>
      <div><h2 class="h">${X.rulesH}</h2><ul class="rules">${X.rules(T.length, fmt(TOTAL), TIME_MIN).map((r, i) => `<li class="${i === 0 || i === 5 ? 'n' : ''}">${r}</li>`).join('')}</ul></div>
    </div>
    <div class="crit"><h2>${X.critH}</h2>${crit}
      <details><summary>${X.descH}</summary><div class="scroll"><table><thead><tr>${X.th.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${desc}<tr><td></td><td></td><td><b>${X.total}</b></td><td></td><td class="c"><b>${fmt(TOTAL)}</b></td></tr></tbody></table></div></details>
    </div>
  </div></section>`;
}

/* ===== тест ===== */
const wmark = () => { const t = esc(`${S.name} · ${CLABEL}`); const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="190"><text x="20" y="120" transform="rotate(-22 170 95)" font-family="Inter,sans-serif" font-size="17" fill="#7f86a8" fill-opacity=".16">${t}</text></svg>`; return `url("data:image/svg+xml,${encodeURIComponent(svg)}")` };
function rTest() {
  document.body.classList.add('lock');
  $('bar').innerHTML = `<span class="who">${esc(S.name)} · ${CLABEL}</span><span class="timer" id="tm" aria-live="off">--:--</span><span class="vio" id="vc"><i></i><span></span></span>`;
  updV(); tick();
  $('app').innerHTML = `<div class="wm" style="background-image:${wmark()}"></div><section class="zone" id="zone"></section>`;
  rT();
}
function updV() { const e = $('vc'); if (!e) return; const n = S.viol.length; e.classList.toggle('on', n > 0); e.lastElementChild.textContent = `${X.vio}: ${n} / ${MAXV}` }
function body(p) {
  const a = S.ans[p.id];
  if (p.type === 'mcq') {
    const ord = S.perm[p.id] || p.opts.map((_, i) => i);
    return `<div class="opts ${p.cg ? 'cg' : ''}" role="group">${ord.map((oi, j) => `<button class="opt" data-act="opt" data-p="${p.id}" data-o="${oi}" aria-pressed="${a === oi}"><span class="k">${'ABCDEF'[j]}</span><span>${p.opts[oi]}</span></button>`).join('')}</div>`;
  }
  if (p.type === 'match') {
    const ord = S.perm[p.id] || p.ch.map((_, i) => i), sel = j => `<select data-p="${p.id}" data-i="${j}" id="${p.id}-s${j}" class="${a && a[j] != null ? 'ok' : ''}" aria-label="${X.match} ${j + 1}"><option value="">${X.pick}</option>${ord.map(ci => `<option value="${ci}" ${a && a[j] === ci ? 'selected' : ''}>${p.ch[ci]}</option>`).join('')}</select>`;
    return p.grid ? `<div class="mgrid">${p.items.map((it, j) => `<div class="mcell">${it}${sel(j)}</div>`).join('')}</div>` : p.items.map((it, j) => `<div class="mrow"><div>${it}</div>${sel(j)}</div>`).join('');
  }
  if (p.type === 'tf') {
    const bin = !!p.bin, lab = p.lab || (bin ? X.tfBin : X.tf);
    return p.items.map((it, j) => `<div class="tfr ${bin ? '' : 'lab'}"><div>${it}</div><div class="seg ${bin ? '' : 'lab'}">${[1, 0].map(x => `<button data-act="tf" data-p="${p.id}" data-i="${j}" data-v="${x}" aria-pressed="${!!a && a[j] === x}">${bin ? `${x}<small>${lab[x]}</small>` : lab[x]}</button>`).join('')}</div></div>`).join('');
  }
  if (p.type === 'fill')
    return `<div class="fills">${p.items.map((it, j) => { const v = Array.isArray(a) && typeof a[j] === 'string' ? a[j] : ''; return `<label class="fillr"><span>${it}</span><input type="text" class="${v.trim() ? 'ok' : ''}" data-fill="${p.id}" data-i="${j}" value="${esc(v)}" maxlength="80" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${X.ansPh}"></label>` }).join('')}</div>`;
  if (p.type === 'table') {
    const n = rowsOf(p);
    return `<div class="scroll"><table class="tt"><thead><tr>${p.cols.map(c => `<th class="${c.k ? 'fill' : ''}"><span class="ex">${c.h}</span></th>`).join('')}</tr></thead><tbody>${[...Array(n).keys()].map(r => `<tr>${p.cols.map(c => { if (c.g) return `<td>${c.g[r]}</td>`; const x = a && a[c.k] ? a[c.k][r] : null; return `<td><button class="cell ${x != null ? 'v' : ''}" data-act="cell" data-p="${p.id}" data-c="${c.k}" data-r="${r}" aria-label="${c.h}, ${r + 1} ${X.row}">${x == null ? '?' : x}</button></td>` }).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  return '';
}
function rT() {
  const i = S.cur, t = T[i];
  const pal = T.map((x, j) => { const st = tDone(j); return `<button data-act="goto" data-i="${j}" class="${j === i ? 'cur' : ''} ${st === 2 ? 'd' : st === 1 ? 'p' : ''}" aria-label="${X.task} ${j + 1}">${j + 1}</button>` }).join('');
  const last = i === T.length - 1;
  $('zone').innerHTML = `<nav class="pal" aria-label="${X.tasksNav}">${pal}<span class="sp"></span><button class="btn acc" data-act="fin">${X.fin}</button></nav>
  <article>
    <div class="sec">${tCodes(i)}</div>
    <div class="qh"><h2>${X.task} ${i + 1}. ${esc(t.title)}</h2><span class="chip pt">${fmt(tPts(i))} ${X.nPts(tPts(i))}</span></div>
    ${t.intro ? `<div class="qt">${t.intro}</div>` : ''}
    ${t.fig ? `<div class="fig">${t.fig}</div>` : ''}
    ${t.parts.map(p => `<section class="part" id="part-${p.id}"><div class="ph"><b>${p.l})</b><span class="chip pt">${fmt(p.pts)} ${X.nPts(p.pts)}</span><span class="chip">${X.LV[p.lv]}</span></div><div class="qt">${p.text}</div>${p.fig ? `<div class="fig">${p.fig}</div>` : ''}${body(p)}</section>`).join('')}
  </article>
  <div class="nav"><button class="btn ghost" data-act="prev" ${i === 0 ? 'disabled' : ''}>${X.prev}</button><span>${i + 1} / ${T.length}</span>${last ? `<button class="btn acc" data-act="fin">${X.finT}</button>` : `<button class="btn" data-act="next">${X.next}</button>`}</div>`;
}
const pById = id => P.find(p => p.id === id);
function setAns(id, fn) { const p = pById(id); if (!p || S.stage !== 'test') return; S.ans[id] = fn(p, S.ans[id]); save(); pushSoon() }
function updPal() { const pb = document.querySelector(`.pal [data-i="${S.cur}"]`), st = tDone(S.cur); if (pb) { pb.classList.toggle('d', st === 2); pb.classList.toggle('p', st === 1) } }
function tick() {
  const e = $('tm'); if (!e || S.stage !== 'test') return;
  const left = Math.max(0, S.t0 + TIME_MIN * 60000 - Date.now()), m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60;
  e.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  e.classList.toggle('low', left < 5 * 60000);
  if (left <= 0) finish('time');
}

/* ===== аяқтау және нәтиже ===== */
function finish(why) {
  if (S.stage !== 'test') return;
  Object.assign(S, { stage: 'done', why, at: Date.now(), res: null }); save(); clearInterval(tm); clearTimeout(soon); closeOv();
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => { });
  render(); push();
}
const logHtml = () => S.viol.length ? `<ul class="log">${S.viol.map(x => `<li><span>${hm(x.t)}</span><span>${X.VT[x.type] || x.type}</span><em>−${PEN}</em></li>`).join('')}</ul>` : `<p>${X.noV}</p>`;
function rPending() {
  $('app').innerHTML = `
  <section class="hero res band"><div class="in">
    <div style="grid-column:1/-1"><p class="sub" style="margin:0 0 6px">${X.endH}</p><div class="big" style="font-size:clamp(34px,6vw,52px)">${X.calc}</div>
      <p class="sub">${esc(X.WHY[S.why] || '')} · ${X.calcP}</p>
      <p class="sub" id="snd" role="status"></p>
      <div class="acts"><button class="btn white" id="resend" data-act="resend" hidden>${X.resend}</button></div></div>
  </div></section>
  <section class="band"><div class="in"><h2 class="h">${X.log}</h2>${logHtml()}</div></section>`;
  refreshSend();
}
function rDone() {
  document.body.classList.remove('lock'); hdr();
  if (!S.res) { rPending(); return }
  const r = S.res, pct = Math.round(r.fin / TOTAL * 100), dur = Math.max(0, Math.round((r.at - S.t0) / 60000));
  const cb = CR.map(c => { const ix = P.map((p, i) => i).filter(i => P[i].c === c.id), mx = ix.reduce((s, i) => s + P[i].pts, 0), got = ix.reduce((s, i) => s + r.per[i], 0); return `<div class="cb"><div>${esc(c.name)}<small>${c.code}</small></div><i><b style="width:${mx ? got / mx * 100 : 0}%"></b></i><em>${fmt(got)} / ${fmt(mx)}</em></div>` }).join('');
  const tg = T.map((t, ti) => { const ps = PT_(ti), got = ps.reduce((s, p) => s + r.per[P.indexOf(p)], 0), mx = tPts(ti), cl = got >= mx ? 'y' : got > 0 ? 'h' : 'x'; return `<div class="${cl}"><b>${ti + 1}</b>${fmt(got)} / ${fmt(mx)}<small>${ps.map(p => `${p.l}) ${fmt(r.per[P.indexOf(p)])}`).join(' · ')}</small></div>` }).join('');
  $('app').innerHTML = `
  <section class="hero res band"><div class="in">
    <div><button class="back" data-act="list">${X.toList}</button><p class="sub" style="margin:0 0 6px">${esc(D.title)} · ${X.finalH}</p><div class="big">${fmt(r.fin)}<small> / ${fmt(TOTAL)}</small></div>
      <p class="sub">${pct}% · ${X.grade} «${grade(pct)}» · ${X.WHY[r.why] || ''} · ${dur} ${X.minShort}</p>${S.sent ? `<p class="sub" style="margin-top:6px">${X.sendOk}</p>` : ''}</div>
    <div class="calc"><div><b>${fmt(r.raw)}</b><span>${X.got}</span></div><div class="neg"><b>−${fmt(r.pen)}</b><span>${X.forV(S.viol.length)}</span></div><div><b>${fmt(r.fin)}</b><span>${X.final}</span></div></div>
  </div></section>
  <section class="band"><div class="in grid2">
    <div><h2 class="h">${X.byTask}</h2><div class="qg tk">${tg}</div>
      <h2 class="h" style="margin-top:28px">${X.log}</h2>${logHtml()}</div>
    <div><h2 class="h">${X.byCrit}</h2>${cb}
      <p class="note">${X.hidden}</p>
      <div class="acts"><button class="btn ghost" data-act="teacher">${X.newSt}</button></div></div>
  </div></section>`;
}

/* ===== терезелер ===== */
function ov(html, cls = '') { $('ov').innerHTML = `<div class="ov"><div class="dlg ${cls}" role="dialog" aria-modal="true">${html}</div></div>`; setTimeout(() => $('ov').querySelector('.btn')?.focus(), 30) }
function closeOv() { $('ov').innerHTML = '' }
let tt = 0; function toast(m) { clearTimeout(tt); let e = document.querySelector('.toast'); if (!e) { e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); document.body.appendChild(e) } e.textContent = m; tt = setTimeout(() => e.remove(), 2800) }
function warn(type) {
  const n = S.viol.length;
  ov(`<h3>${X.warnH}</h3><p><b>${X.VT[type]}</b> ${X.warnReg}</p><p>${X.warnPen}: <b>−${PEN} ${X.nPts(PEN)}</b>. ${X.warnAll}: <b>${n} / ${MAXV}</b>. ${X.warnAuto(MAXV)}</p><div class="acts"><button class="btn" data-act="close">${X.warnOk}</button>${fsWanted && !document.fullscreenElement && document.fullscreenEnabled ? `<button class="btn ghost" data-act="fs">${X.fsBack}</button>` : ''}</div>`, 'warn');
}
function viol(type) {
  if (!D || S.stage !== 'test') return;
  const now = Date.now(); if (now - (lastV[type] || 0) < 1500) return; lastV[type] = now;
  S.viol.push({ t: now, type }); save(); updV();
  if (S.viol.length >= MAXV) { finish('viol'); return }
  warn(type); push();
}

/* ===== оқиғалар ===== */
document.addEventListener('submit', async e => {
  if (e.target.id === 'sf') {
    e.preventDefault();
    const nm = $('nm').value.trim().replace(/\s+/g, ' '), go = $('go');
    if (nm.length < 3) { $('er').textContent = X.errName; $('nm').focus(); return }
    if (!$('agree').checked) { $('er').textContent = X.errAgree; return }
    const perm = {}; P.forEach(p => { if (p.type === 'mcq') perm[p.id] = shuf(p.opts.length); if (p.type === 'match') perm[p.id] = shuf(p.ch.length) });
    fsWanted = true; try { document.documentElement.requestFullscreen?.().catch(() => { }) } catch (err) { }
    go.disabled = true; $('er').textContent = X.checking;
    const cand = Object.assign(S0(), { stage: 'test', name: nm, t0: Date.now(), perm, aid: rid(), tok: rtok() });
    const prev = S; S = cand;
    try { await rpc('pt_save', { ...body0(), p_cur: 0 }); S.synced = true }
    catch (err) {
      if (['TCLSD', '42501', 'P0001', '23514'].includes(err.code)) {
        S = prev; go.disabled = false; $('er').textContent = err.code === 'TCLSD' ? X.closed : X.badSrv;
        fsWanted = false; if (document.fullscreenElement) document.exitFullscreen?.().catch(() => { });
        return;
      }
      /* интернет жоқ: тест жалғасады, жауаптар кейін жіберіледі */
    }
    save(); render();
  } else if (e.target.id === 'pf') {
    e.preventDefault();
    if ($('pin').value.trim() === PIN) { S = S0(); save(); closeOv(); render(); toast(X.pinOk) }
    else $('pe').textContent = X.pinBad;
  }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, pid = b.dataset.p;
  if (act === 'opt') { setAns(pid, () => +b.dataset.o); b.parentElement.querySelectorAll('.opt').forEach(o => o.setAttribute('aria-pressed', o === b)); updPal() }
  else if (act === 'tf') { setAns(pid, (p, a) => { a = Array.isArray(a) ? a : p.items.map(() => null); a[+b.dataset.i] = +b.dataset.v; return a }); b.parentElement.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b)); updPal() }
  else if (act === 'cell') { setAns(pid, (p, a) => { a = a && typeof a === 'object' ? a : {}; const c = b.dataset.c, r = +b.dataset.r; a[c] = a[c] || Array(rowsOf(p)).fill(null); a[c][r] = a[c][r] === 0 ? 1 : 0; b.textContent = a[c][r]; return a }); b.classList.add('v'); updPal() }
  else if (act === 'goto') { S.cur = +b.dataset.i; save(); rT(); scrollTo(0, 0) }
  else if (act === 'prev' && S.cur > 0) { S.cur--; save(); rT(); scrollTo(0, 0) }
  else if (act === 'next' && S.cur < T.length - 1) { S.cur++; save(); rT(); scrollTo(0, 0) }
  else if (act === 'fin') { const left = P.filter(p => ansDone(p) < 2).map(p => `${p.t + 1}${p.l})`); ov(`<h3>${X.finQ}</h3><p>${left.length ? X.finLeft(left.join(', ')) : X.finAll} ${X.finNote}</p><div class="acts"><button class="btn acc" data-act="dofin">${X.finYes}</button><button class="btn ghost" data-act="close">${X.finNo}</button></div>`) }
  else if (act === 'dofin') finish('user');
  else if (act === 'close') closeOv();
  else if (act === 'fs') { document.documentElement.requestFullscreen?.().catch(() => { }); closeOv() }
  else if (act === 'resend') { tries = 0; sendErr = false; refreshSend(); push() }
  else if (act === 'list') backToList();
  else if (act === 'open') openTest(b.dataset.id);
  else if (act === 'refresh') { D = null; render() }
  else if (act === 'teacher') { ov(`<h3>${X.pinH}</h3><p>${X.pinP}</p><form id="pf"><label class="f" for="pin">${X.pinL}</label><input type="password" id="pin" inputmode="numeric" autocomplete="off"><div class="err" id="pe" role="alert"></div><div class="acts"><button class="btn" type="submit">${X.pinGo}</button><button class="btn ghost" type="button" data-act="close">${X.cancel}</button></div></form>`); setTimeout(() => $('pin')?.focus(), 40) }
});
document.addEventListener('input', e => {
  const f = e.target.closest('input[data-fill]'); if (!f) return;
  setAns(f.dataset.fill, (p, a) => { a = Array.isArray(a) ? a : p.items.map(() => ''); a[+f.dataset.i] = f.value.slice(0, 80); return a });
  f.classList.toggle('ok', !!f.value.trim()); updPal();
});
document.addEventListener('change', e => {
  const s = e.target.closest('select[data-p]'); if (!s || !D || S.stage !== 'test') return;
  setAns(s.dataset.p, (p, a) => { a = Array.isArray(a) ? a : p.items.map(() => null); a[+s.dataset.i] = s.value === '' ? null : +s.value; return a });
  s.classList.toggle('ok', s.value !== ''); updPal();
});

/* көшіруден қорғау */
const inTest = () => !!D && S.stage === 'test';
const goAway = () => { if (!inTest()) return; if (document.hidden) wasHidden = true; if (!awayAt) awayAt = Date.now() };
const comeBack = () => { if (!awayAt || document.hidden) return; const d = Date.now() - awayAt, h = wasHidden; awayAt = 0; wasHidden = false; if (inTest() && (h || d > 1000)) viol('leave') };
document.addEventListener('visibilitychange', () => document.hidden ? goAway() : comeBack());
addEventListener('blur', goAway); addEventListener('focus', comeBack); addEventListener('pageshow', comeBack);
['copy', 'cut', 'paste'].forEach(t => document.addEventListener(t, e => { if (!inTest()) return; e.preventDefault(); viol('copy') }));
document.addEventListener('contextmenu', e => { if (!inTest()) return; e.preventDefault(); toast(X.rclick) });
['selectstart', 'dragstart'].forEach(t => document.addEventListener(t, e => { if (inTest() && !(t === 'selectstart' && e.target.closest && e.target.closest('input'))) e.preventDefault() }));
document.addEventListener('keydown', e => {
  if (!inTest()) return;
  const k = (e.key || '').toLowerCase(), m = e.ctrlKey || e.metaKey;
  if (k === 'f12' || (m && e.shiftKey && ['i', 'j', 'c', 'k'].includes(k)) || (e.metaKey && e.altKey && ['i', 'j', 'c'].includes(k))) { e.preventDefault(); viol('keys'); return }
  if (m && ['c', 'x', 'v', 'insert'].includes(k)) { e.preventDefault(); viol('copy'); return }
  if (e.shiftKey && (k === 'insert' || k === 'delete') && !e.target.closest('input')) { e.preventDefault(); viol('copy'); return }
  if (m && ['s', 'p', 'u'].includes(k)) { e.preventDefault(); viol('keys'); return }
  if (m && k === 'a') { e.preventDefault(); return }
  if (k === 'printscreen') { e.preventDefault(); viol('print'); return }
  if (!$('ov').firstChild && !e.target.closest('select,input')) {
    if (k === 'arrowright' && S.cur < T.length - 1) { S.cur++; save(); rT() }
    else if (k === 'arrowleft' && S.cur > 0) { S.cur--; save(); rT() }
  }
});
document.addEventListener('keyup', e => { if (inTest() && (e.key || '').toLowerCase() === 'printscreen') { viol('print'); try { navigator.clipboard?.writeText(' ').catch(() => { }) } catch (err) { } } });
addEventListener('beforeunload', e => { if (inTest()) { e.preventDefault(); e.returnValue = '' } });
document.addEventListener('fullscreenchange', () => { if (inTest() && fsWanted && !document.fullscreenElement && !$('ov').firstChild && document.fullscreenEnabled) toast(X.fsLeft) });

function render() {
  clearInterval(tm);
  if (!CL) { rNoClass(); return }
  if (!D) { rList(); return }
  if (S.stage === 'test') { rTest(); tm = setInterval(tick, 1000) }
  else if (S.stage === 'done') rDone();
  else rStart();
}
async function start() {
  document.documentElement.lang = LANG === 'kz' ? 'kk' : 'ru';
  if (CL) document.title = `${X.subj} · ${CLABEL}`;
  let act = null; try { act = localStorage.getItem(LSA) } catch (e) { }
  if (CL && act && C.tests.some(t => t.id === act)) {
    const st = readS(act);
    if (st && st.stage === 'test') {
      try {
        useTest(await loadDef(act)); autoOpened = true;
        render();
        if (Date.now() >= S.t0 + TIME_MIN * 60000) finish('time');
        else { S.viol.push({ t: Date.now(), type: 'reload' }); save(); updV(); if (S.viol.length >= MAXV) finish('viol'); else warn('reload') }
        checkState(); if (S.stage === 'test') push();
        return;
      } catch (e) { D = null }
    }
  }
  render();
}
start();
})();
