/* inquiry.html — 인공지능 기초 탐구 (2026-12-29 밤)
   선생님 「인공지능 기초 탐구로 사이트에 만들어줘고 그 사이트에서 저 3개를 열 수 있도록」
   탐구 보고서(project.html), 인공지능 설계 심화 탐구(deep.html), 오렌지(canvas.html) 세 화면으로 가는 처음 화면입니다.
   · 로그인은 세 화면과 같은 sessionStorage 열쇠(projUser, projTeacher)를 씁니다. 여기서 한 번 들어오면 세 화면에서 다시 묻지 않습니다.
     수업앱에서 넘어왔으면 수업앱의 'session' 을 읽어 그대로 들어옵니다 (읽기만 함).
   · 이 화면은 DB 에 아무것도 쓰지 않습니다. 학생에게는 세 화면에 마지막으로 저장한 시각만 읽어 보여 줍니다. */
'use strict';
const AI_CLASSES = CLASSES.filter(c => c.type === 'ai');
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
firebase.initializeApp(FIREBASE_CONFIG);
const db = firebase.database();
function withTimeout(p, ms, label){
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error((label || '요청') + ' 시간이 초과되었습니다')), ms))]);
}
async function sha256(s){
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

const TITLE = '인공지능 기초 탐구';
/* 카드 위의 그림 — 직접 그린 것이고 다른 곳의 그림을 쓰지 않았습니다. 그림 크기는 320×172.
   report = 겹친 보고서 두 장과 막대그래프, deep = 가운데의 인공지능과 다섯 특성, canvas = 오렌지 화면처럼 선으로 이은 위젯 (색은 js/canvas.js 의 COLOR) */
const DOTS = (id, c) => `<defs><pattern id="${id}" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="${c}"/></pattern></defs><rect width="320" height="172" fill="url(#${id})"/>`;
const ART = {
  report: `<svg viewBox="0 0 320 172" aria-hidden="true">
    <g transform="rotate(7 196 96)"><rect x="140" y="30" width="118" height="156" rx="11" fill="#fff" stroke="#EAD3C5" stroke-width="1.5"/>
      <rect x="156" y="50" width="48" height="6" rx="3" fill="#EFDDD2"/><rect x="156" y="66" width="84" height="5" rx="2.5" fill="#F3E7DF"/><rect x="156" y="78" width="70" height="5" rx="2.5" fill="#F3E7DF"/></g>
    <g transform="rotate(-5 142 96)"><rect x="76" y="26" width="128" height="164" rx="12" fill="#fff" stroke="#E4C6B4" stroke-width="1.5"/>
      <rect x="94" y="46" width="62" height="10" rx="5" fill="#C4501B"/>
      <rect x="94" y="68" width="92" height="5" rx="2.5" fill="#EBDDD3"/><rect x="94" y="80" width="80" height="5" rx="2.5" fill="#EBDDD3"/><rect x="94" y="92" width="88" height="5" rx="2.5" fill="#EBDDD3"/>
      <rect x="94" y="140" width="14" height="22" rx="3.5" fill="#F3C1A6"/><rect x="114" y="126" width="14" height="36" rx="3.5" fill="#E58E62"/><rect x="134" y="112" width="14" height="50" rx="3.5" fill="#C4501B"/>
      <rect x="158" y="118" width="28" height="5" rx="2.5" fill="#EBDDD3"/><rect x="158" y="130" width="22" height="5" rx="2.5" fill="#EBDDD3"/></g></svg>`,
  deep: `<svg viewBox="0 0 320 172" aria-hidden="true">${DOTS('iq-d1', '#D3DEF3')}
    <g fill="none" stroke="#9CB5E4" stroke-width="1.6" stroke-linecap="round"><path d="M160 86 L160 30"/><path d="M160 86 L70 48"/><path d="M160 86 L250 48"/><path d="M160 86 L82 132"/><path d="M160 86 L238 132"/></g>
    <g fill="#fff" stroke="#2456A6" stroke-width="2.4"><circle cx="160" cy="28" r="11"/><circle cx="68" cy="47" r="11"/><circle cx="252" cy="47" r="11"/><circle cx="80" cy="133" r="11"/><circle cx="240" cy="133" r="11"/></g>
    <g fill="#2456A6"><circle cx="160" cy="28" r="4"/><circle cx="252" cy="47" r="4"/><circle cx="80" cy="133" r="4"/></g>
    <rect x="130" y="56" width="60" height="60" rx="16" fill="#2456A6"/><rect x="146" y="72" width="28" height="28" rx="7" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="160" cy="86" r="4.2" fill="#fff"/></svg>`,
  canvas: `<svg viewBox="0 0 320 172" aria-hidden="true">${DOTS('iq-d2', '#DEDDD6')}
    <g fill="none" stroke="#A9ADB8" stroke-width="2" stroke-linecap="round"><path d="M63 86 H93"/><path d="M127 86 H157"/><path d="M191 86 C208 86 204 46 221 46"/><path d="M191 86 C208 86 204 126 221 126"/><path d="M255 46 C270 46 264 86 279 86"/><path d="M255 126 C270 126 264 86 279 86"/></g>
    <g fill="#fff" stroke-width="3"><circle cx="46" cy="86" r="17" stroke="#F2A33A"/><circle cx="110" cy="86" r="17" stroke="#EE8A5B"/><circle cx="174" cy="86" r="17" stroke="#A96BE0"/><circle cx="238" cy="46" r="17" stroke="#A96BE0"/><circle cx="238" cy="126" r="17" stroke="#A96BE0"/><circle cx="296" cy="86" r="17" stroke="#2AA39C"/></g>
    <g fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M40 80 H52 M40 86 H52 M40 92 H48" stroke="#F2A33A"/><path d="M104 81 L116 81 L112 87 V93 L108 91 V87 Z" stroke="#EE8A5B"/>
      <path d="M174 78 V86 H182 M174 86 L168.5 91.5" stroke="#A96BE0"/><circle cx="174" cy="86" r="8" stroke="#A96BE0"/>
      <path d="M238 41 V46 M238 46 L232 52 M238 46 L244 52" stroke="#A96BE0"/><path d="M290 86 L294.5 91 L303 81" stroke="#2AA39C"/></g>
    <g fill="#A96BE0"><circle cx="238" cy="40" r="2.6"/><circle cx="232" cy="53" r="2.6"/><circle cx="244" cy="53" r="2.6"/><circle cx="238" cy="126" r="2.8"/><circle cx="231" cy="121" r="2"/><circle cx="245" cy="122" r="2"/><circle cx="233" cy="132" r="2"/><circle cx="244" cy="131" r="2"/></g></svg>`,
};
const ARROW = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7h9M7.5 3l4 4-4 4"/></svg>';
/* st = 학생에게 보이는 설명, tc = 선생님에게 보이는 설명, node = 저장 자리(aiactivity/submissions/{반}/{node}/{학번}), sub = 제출한 시각이 든 칸, tint = 그림 바탕색 */
const ITEMS = [
  {id: 'project', href: 'project.html', art: 'report', tint: '#FAEFE7', k: 'Ⅳ. 인공지능 프로젝트', title: '탐구 보고서',
   st: '탐구 보고서 작성과 제출, 그림 넣기, 발표자료 제출', tc: '학생별 탐구 보고서와 발표자료 확인', node: 'project', sub: 'publishedAt'},
  {id: 'deep', href: 'deep.html', art: 'deep', tint: '#EAF0FA', k: '1차 수행평가에서 이어지는 탐구', title: '인공지능 설계 심화 탐구',
   st: '1차 수행평가에서 설계한 인공지능을 구체화하고 오렌지로 직접 만들어 보기', tc: '학생별 질문 고치기, 학생에게 열기, 학생이 쓴 글 확인', node: 'deep1', sub: 'submittedAt'},
  {id: 'canvas', href: 'canvas.html', art: 'canvas', tint: '#F1F0EB', k: 'Ⅱ. 인공지능과 학습', title: '오렌지', blank: true,
   st: '위젯을 이어 데이터 전처리, 모델 학습, 성능 평가를 직접 해 보기', tc: '위젯을 이어 데이터 전처리, 모델 학습, 성능 평가를 직접 해 보기', node: 'canvas'},
];
let USER = null, TEACHER = false, LOGIN_CLS = AI_CLASSES[0].id, LOGIN_TC = false, STAT = {};

function restoreUser(){
  try {
    const own = JSON.parse(sessionStorage.getItem('projUser') || 'null');
    if(own && own.number && own.classId) return {user: own};
    if(sessionStorage.getItem('projTeacher') === '1') return {teacher: true};
    const s = JSON.parse(sessionStorage.getItem('session') || 'null');       // 수업앱에서 넘어온 탭
    if(s && s.IS_TC) return {teacher: true};
    if(s && s.ST_USER && /^ai-/.test(s.ST_USER.classId || '')) return {user: s.ST_USER};
  } catch(e){}
  return {};
}
const when = t => { if(!t) return ''; const d = new Date(t), z = n => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}`; };

function vLogin(){
  return `<div class="iq-login">
    <div class="side"><div class="brand"><i></i>신동고 인공지능 기초</div>
      <h1>인공지능 기초<br>탐구</h1>
      <div class="mini">${ITEMS.map(it => `<div><div class="art" style="--tint:${it.tint}">${ART[it.art]}</div><b>${esc(it.title)}</b></div>`).join('')}</div>
    </div>
    <div class="form"><form class="pj-login-box" id="pj-login">
      ${LOGIN_TC ? `<h2>선생님 들어가기</h2><p>수업앱 선생님 비밀번호</p>
      <input class="pj-in" id="pj-pw" type="password" placeholder="비밀번호" autocomplete="current-password">`
      : `<h2>들어가기</h2><p>수업앱에서 쓰는 학번과 비밀번호 그대로</p>
      <div class="pj-seg">${AI_CLASSES.map(c => `<button type="button" data-cls="${c.id}" class="${c.id === LOGIN_CLS ? 'on' : ''}">${esc(c.label)}</button>`).join('')}</div>
      <input class="pj-in" id="pj-num" placeholder="학번" autocomplete="username" inputmode="numeric">
      <input class="pj-in" id="pj-pw" type="password" placeholder="비밀번호" autocomplete="current-password">`}
      <div class="pj-err" id="pj-lerr"></div>
      <button class="pj-btn big">들어가기</button>
      <button type="button" class="pj-link" data-act="tc-mode">${LOGIN_TC ? '학생으로 들어가기' : '선생님으로 들어가기'}</button>
    </form></div></div>`;
}
/* 선생님 — 수업앱과 같은 자리(auth/teacher)의 해시와 견줍니다. 비밀번호는 어디에도 저장하지 않습니다 */
async function doTeacherLogin(){
  const pw = $('#pj-pw').value, err = $('#pj-lerr');
  if(!pw){ err.textContent = '비밀번호를 입력하세요'; return; }
  err.textContent = '확인하는 중…';
  try {
    const a = (await withTimeout(db.ref('auth/teacher').get(), 12000, '로그인')).val();
    const hash = a && (a.salt ? await sha256(a.salt + pw) : await sha256(pw));
    if(!a || hash !== a.h){ err.textContent = '비밀번호가 다릅니다'; return; }
    sessionStorage.setItem('projTeacher', '1');
    TEACHER = true; render();
  } catch(e){ err.textContent = e.message || '로그인하지 못했습니다'; }
}
async function doLogin(){
  const num = $('#pj-num').value.trim(), pw = $('#pj-pw').value, err = $('#pj-lerr');
  if(!num || !pw){ err.textContent = '학번과 비밀번호를 입력하세요'; return; }
  err.textContent = '확인하는 중…';
  try {
    const st = (await withTimeout(db.ref(`students/${LOGIN_CLS}/${num}`).get(), 12000, '로그인')).val();
    if(!st){ err.textContent = '이 반에 없는 학번입니다'; return; }
    const hash = st.salt ? await sha256(st.salt + pw) : await sha256(pw);
    if(hash !== st.passwordHash){ err.textContent = '비밀번호가 다릅니다'; return; }
    if(st.isFirstLogin){ err.textContent = '수업앱에서 비밀번호를 먼저 바꾼 뒤 들어오세요'; return; }
    USER = {number: num, name: st.name || '', classId: LOGIN_CLS};
    sessionStorage.setItem('projUser', JSON.stringify(USER));
    render(); loadStat();
  } catch(e){ err.textContent = e.message || '로그인하지 못했습니다'; }
}

/* 학생 — 세 화면에 마지막으로 저장한 시각 (칸 하나씩만 읽습니다) */
async function loadStat(){
  if(!USER) return;
  const base = `aiactivity/submissions/${USER.classId}`, get = async p => { try { return (await withTimeout(db.ref(p).get(), 12000, '불러오기')).val(); } catch(e){ return undefined; } };
  await Promise.all(ITEMS.map(async it => {
    const [up, sub] = await Promise.all([get(`${base}/${it.node}/${USER.number}/updatedAt`), it.sub ? get(`${base}/${it.node}/${USER.number}/${it.sub}`) : null]);
    STAT[it.id] = up === undefined ? null : {up: up || 0, sub: sub || 0};
  }));
  ITEMS.forEach(it => { const el = $(`#iq-st-${it.id}`); if(el) el.innerHTML = vStat(it); });
}
function vStat(it){
  const s = STAT[it.id];
  if(s === undefined) return '';
  if(s === null) return '저장한 시각을 불러오지 못함';
  if(!s.up) return `<span class="new">${it.id === 'canvas' ? '아직 만들지 않음' : '아직 쓰지 않음'}</span>`;
  return `마지막 저장 <b>${when(s.up)}</b>${s.sub ? `<br><b>제출함</b>` : ''}`;
}
function vHome(){
  return `<div class="iq-wrap">
    <div class="iq-bar"><div class="brand"><i></i>신동고 인공지능 기초</div>
      <span class="who">${USER ? esc(USER.number) + ' ' + esc(USER.name) : '선생님'}</span><button data-act="logout">나가기</button></div>
    <div class="iq-head"><h1>${esc(TITLE)}</h1></div>
    <div class="iq-list">${ITEMS.map(it => `<a class="iq-card" href="${it.href}" ${it.blank ? 'target="_blank" rel="opener"' : ''}>
      <div class="art" style="--tint:${it.tint}">${ART[it.art]}</div>
      <div class="body"><div class="k">${esc(it.k)}</div><h2>${esc(it.title)}</h2><p>${esc(USER ? it.st : it.tc)}</p>
        <div class="foot"><div class="st" ${USER ? `id="iq-st-${it.id}"` : ''}>${USER ? vStat(it) : ''}</div><span class="go">${it.blank ? '새 창으로 열기' : '열기'}${ARROW}</span></div></div></a>`).join('')}</div></div>`;
}
function render(){ $('#pj-root').innerHTML = (USER || TEACHER) ? vHome() : vLogin(); }

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if(!t) return;
  const d = t.dataset;
  if(d.cls){ LOGIN_CLS = d.cls; $$('.pj-seg button').forEach(b => b.classList.toggle('on', b.dataset.cls === LOGIN_CLS)); return; }
  if(d.act === 'tc-mode'){ LOGIN_TC = !LOGIN_TC; render(); }
  else if(d.act === 'logout'){ sessionStorage.removeItem('projUser'); sessionStorage.removeItem('projTeacher'); USER = null; TEACHER = false; STAT = {}; LOGIN_TC = false;
    const r = restoreUser();                    // 수업앱에서 넘어온 탭이면 수업앱 로그인이 남아 있습니다
    if(r.user || r.teacher) location.href = 'index.html'; else render(); }
});
document.addEventListener('submit', e => { if(e.target.id !== 'pj-login') return; e.preventDefault(); LOGIN_TC ? doTeacherLogin() : doLogin(); });
/* 오렌지 창에서 돌아오거나 뒤로 가기로 돌아오면 저장한 시각을 다시 읽습니다 */
window.addEventListener('focus', loadStat);
window.addEventListener('pageshow', e => { if(e.persisted) loadStat(); });

(function init(){
  const r = restoreUser();
  if(r.user) USER = {number: String(r.user.number), name: r.user.name || '', classId: r.user.classId}; else if(r.teacher) TEACHER = true;
  render(); loadStat();
})();
