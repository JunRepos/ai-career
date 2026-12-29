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
/* st = 학생에게 보이는 설명, tc = 선생님에게 보이는 설명, node = 저장 자리(aiactivity/submissions/{반}/{node}/{학번}), sub = 제출한 시각이 든 칸 */
const ITEMS = [
  {id: 'project', href: 'project.html', ic: '보', c: '#C4501B', cd: '#9A3B10', k: 'Ⅳ. 인공지능 프로젝트', title: '탐구 보고서',
   st: '탐구 보고서 작성과 제출, 그림 넣기, 발표자료 제출', tc: '학생별 탐구 보고서와 발표자료 확인', node: 'project', sub: 'publishedAt'},
  {id: 'deep', href: 'deep.html', ic: '심', c: '#2456A6', cd: '#183E7A', k: '1차 수행평가에서 이어지는 탐구', title: '인공지능 설계 심화 탐구',
   st: '1차 수행평가에서 설계한 인공지능을 구체화하고 오렌지로 직접 만들어 보기', tc: '학생별 질문 고치기, 학생에게 열기, 학생이 쓴 글 확인', node: 'deep1', sub: 'submittedAt'},
  {id: 'canvas', href: 'canvas.html', ic: '오', c: '#1F8A83', cd: '#14635E', k: 'Ⅱ. 인공지능과 학습', title: '오렌지', blank: true,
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
  return `<div class="pj-login">
    <div class="pj-login-art">
      <div><div class="k">인공지능 기초</div><h1>인공지능 기초<br>탐구</h1></div>
      <ol>${ITEMS.map((it, i) => `<li><span>${i + 1}</span>${esc(it.title)}</li>`).join('')}</ol>
    </div>
    <div class="pj-login-form"><form class="pj-login-box" id="pj-login">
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
  if(s === undefined) return '불러오는 중…';
  if(s === null) return '저장한 시각을 불러오지 못함';
  if(!s.up) return it.id === 'canvas' ? '아직 만들지 않음' : '아직 쓰지 않음';
  return `마지막 저장 <b>${when(s.up)}</b>${s.sub ? `, <b>제출함</b>` : ''}`;
}
function vHome(){
  return `<div class="pj-top"><div class="pj-top-in">
      <div class="pj-logo"><i>AI</i><span>${esc(TITLE)}</span></div><span style="flex:1"></span>
      ${USER ? `<span class="pj-chip">${esc(USER.number)} ${esc(USER.name)}</span>` : '<span class="pj-chip">선생님</span>'}
      <button class="pj-btn ghost sm" data-act="logout">나가기</button>
    </div></div><main class="pj-main">
    <section class="pj-hero"><div class="k">인공지능 기초</div><h1>${esc(TITLE)}</h1></section>
    <div class="iq-list">${ITEMS.map(it => `<a class="iq-card" href="${it.href}" ${it.blank ? 'target="_blank" rel="opener"' : ''} style="--c:${it.c};--cd:${it.cd}">
      <div class="ic">${esc(it.ic)}</div><div class="k">${esc(it.k)}</div><h2>${esc(it.title)}</h2><p>${esc(USER ? it.st : it.tc)}</p>
      ${USER ? `<div class="st" id="iq-st-${it.id}">${vStat(it)}</div>` : ''}
      <span class="go">${it.blank ? '새 창으로 열기' : '열기'}</span></a>`).join('')}</div></main>`;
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
