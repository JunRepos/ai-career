/* deep.html — 인공지능 설계 심화 탐구 (2026-12-29)
   선생님 「1차부터 … 한 2차시 정도로 끝내야돼 하루에 한차시 씩, 진행도가 빠른 애들은 2차시도 진행할 수 있게」
   · 1차 수행평가(인공지능의 특성을 활용하여 문제 해결 방안 설계하기)에서 학생마다 설계한 인공지능을
     1차시: 내 설계 다시 읽기 → 인공지능의 특성으로 설계 구체화하기 → 기계학습으로 만드는 방법 설계하기(글) / 2차시: 오렌지(canvas.html)로 직접 만들어 보기 → 진로 / 선택: 구체화한 설계 다시 쓰기, 스스로 세운 질문
     (2026-12-29 밤 선생님 「설계를 구체화 하는거지 오류를 바로 잡아서 설계를 고치라는 것은 말이 좀 안 맞는 거 같아」「인공지능의 특성을 이용해서 좀 더 구체화」「너무 많은 걸 요구」
      → 3단계를 고친 곳·고치기 전·고친 뒤·고친 이유에서, 특성을 고르고 특성마다 한 칸 쓰는 것으로 바꿈. 화면에서 「고치기」라는 말을 뺌)
   · 단계는 처음부터 모두 열려 있습니다. 빨리 끝낸 학생은 2차시 분량으로 이어서 갑니다.
   · 저장 자리 (규칙을 바꾸지 않아도 되는 자리 · project.js 와 같은 방식)
       aiactivity/submissions/{반}/deep1/{학번}      학생이 쓴 글
       aiactivity/submissions/{반}/deep1q/{학번}     학생별 질문 {q, find, focus} — 선생님 화면에서 고침. 레포에는 두지 않습니다(학번이 들어 있음)
       aiactivity/submissions/{반}/deep1open         true 면 학생에게 열림
     1차 수행평가 답안(aiactivity/submissions/{반}/assess1/{학번})은 읽기만 합니다.
   · 1차 답안의 칸 이름과 「고친 곳」 이름은 js/assess1-data.js(A1.items)에서 그대로 가져옵니다. 평가요소 이름은 평가계획서 글자 그대로입니다.
   · 로그인은 프로젝트 사이트와 같은 sessionStorage 열쇠(projUser, projTeacher)를 써서 서로 이어집니다. 수업앱의 'session' 은 읽기만 합니다. */
(function(){
'use strict';
const AI_CLASSES = CLASSES.filter(c => c.type === 'ai');
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const has = s => !!String(s == null ? '' : s).trim();

firebase.initializeApp(FIREBASE_CONFIG);
const db = firebase.database();
/* 막힌 망에서는 Firebase 가 끝없이 기다립니다 — 시간 제한을 둡니다 (HANDOFF 주의 1) */
function withTimeout(p, ms, label){
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error((label || '요청') + ' 시간이 초과되었습니다')), ms))]);
}
function toast(msg){
  const d = document.createElement('div'); d.textContent = msg; $('#pj-toast').appendChild(d);
  setTimeout(() => d.remove(), 2600);
}

/* ═══ 글 ═══ */
const TITLE = '인공지능 설계 심화 탐구';
const LEAD = '1차 수행평가에서 설계한 인공지능을 인공지능의 특성으로 구체화하고, 기계학습으로 만드는 방법을 글로 설계한 뒤 오렌지로 직접 만들어 본다. 수행평가 점수 없음, 학교생활기록부 세부능력 및 특기사항에 기록';
/* 2026-12-29 저녁 선생님 「[12인기02-01]~[02-04] 를 연계시키는 것이 핵심 … 피할 수 없을 거 같아」「오렌지 형태로 우리가 직접 설계」
   → 2차시는 기계학습으로 만들어 보기(필수)와 진로. 고친 설계 다시 쓰기와 스스로 세운 질문은 선택. (낮에는 기계학습을 선택 단계로 내렸다가 되돌림) */
/* 2026-12-29 밤 선생님 「설계만 좀 더 구체화 해서 어떤 데이터로 기계학습을 써서 만들 수 있을까 한번 글로 설계해보라 그러고 저 캔버스(명칭 바꿔 오렌지로)로 설계 직접 할 수 있도록 유도해줘」
   → 1차시 = 다시 읽기, 특성으로 구체화, 기계학습으로 만드는 방법을 글로 설계 / 2차시 = 오렌지로 직접, 진로.
     「질문에 답하기」(조사한 내용, 출처, 답) 단계는 없앴습니다. 선생님이 학생별 질문을 적어 둔 학생에게만 2단계에 「생각해 볼 질문」으로 보입니다 (답 칸 없음). */
const STEPS = [
  {id: 'read',   title: '내 설계 다시 읽기',       min: 5},
  {id: 'fix',    title: '인공지능의 특성으로 설계 구체화하기', min: 20},
  {id: 'plan',   title: '기계학습으로 만드는 방법 설계하기', min: 25},
  {id: 'apply',  title: '오렌지로 직접 만들어 보기', min: 40},
  {id: 'career', title: '진로와 연결하기',         min: 10},
  {id: 'final',  title: '구체화한 설계 다시 쓰기',  opt: true},
  {id: 'own',    title: '스스로 세운 질문',         opt: true},
];
const NO = id => STEPS.findIndex(s => s.id === id) + 1;
/* 평가요소 — 평가계획서 글자 그대로 */
const FOCUS = ['문제 상황을 탐색하고 필요한 인공지능 구상하기', '인공지능의 특성을 적용하여 설명하기', '인공지능 도입 전후를 비교·분석하기', '인공지능 시스템의 구조로 표현하기'];
/* 인공지능의 특성 — 이름은 1차 수행평가 3번 문항의 제시어 그대로(A1), 뜻은 교과서 16쪽 [그림 Ⅰ-3] 글자 그대로 */
const TRAITS = (A1.items.find(it => it.no === '3') || {}).kw || ['인식', '추론', '학습', '생성', '문제 해결'];
const TRAIT_DEF = {'인식': '이미지, 소리, 언어 등을 인식하고 이해하는 것', '추론': '주어진 사실로부터 새로운 사실과 지식을 이끌어 내는 것', '학습': '경험이 반영된 예시 데이터로부터 일반화된 모델을 만들어 내는 것',
  '생성': '주어진 상황이나 조건에 따른 이미지, 언어, 소리 등을 생성해 내는 것', '문제 해결': '문제의 다양한 상황을 모두 미리 고려하여 가장 좋은 선택을 하는 것'};
const tKey = p => 'k' + TRAITS.indexOf(p);       // 저장하는 칸 이름 (fix.t.k0 … k4)
const myTraits = d => TRAITS.filter(p => (d.fix.traits || []).includes(p));
/* ④ 는 기계학습 한 가지만 — 2026-12-29 선생님 「탐색으로 풀기랑 규칙으로 추론하기를 애들이 할 수 있을까?」 → 두 갈래를 뺌. 다시 넣지 않습니다.
   칸은 성취기준 [12인기02-01]~[02-04] 의 순서(문제 정의와 데이터 수집 → 데이터 가공과 핵심 속성 → 알고리즘 선정 → 학습과 성능 평가)입니다.
   선생님 「무슨 데이터가 필요할 꺼 같고 어떠한 방식으로 설계해야 할 거 같고, 무슨 지표가 더 나을 거 같은지는 애들이 생각해서 작성할 수 있잖아」
   직접 해 보는 것은 오렌지(canvas.html, 직접 만든 한글판)에서 주제와 가까운 연습용 데이터로 합니다. 오렌지의 실행 기록 요약을 apply.runs 에, 고른 데이터를 apply.data 에 남깁니다. */
/* 3단계에서 글로 쓰는 칸(선생님 말 그대로 데이터, 설계 방식, 지표)과 4단계에서 오렌지로 해 본 뒤 쓰는 칸. 모두 apply.f 에 저장 */
const PLAN_F = [
  ['m_data', '필요한 데이터', '무엇을 분류하거나 예측하는지(타깃), 타깃을 예측하려고 사용할 속성(특징), 데이터 한 행이 무엇이고 어디에서 어떻게 모을지'],
  ['m_model', '만드는 방법', '분류인지 회귀인지, 결측치와 이상치를 어떻게 처리할지, 사용할 알고리즘과 고른 이유'],
  ['m_eval', '성능 지표', '잘못 예측하는 두 가지 경우와 그때 생기는 피해, 그래서 어떤 지표로 성능을 볼지']];
const RESULT_F = ['m_result', '오렌지로 해 본 결과', '고른 데이터, 사용한 특징과 알고리즘, 나온 성능, 글로 설계한 것과 달라진 점'];
/* 오렌지에서 하는 순서 — 위젯 이름은 js/canvas-widgets.js 와 같게 */
const GUIDE = ['「데이터 불러오기」에서 연습용 데이터의 속성을 보고, 예측하려는 속성의 역할을 「타깃」으로 정하기',
  '「결측치 처리」로 결측치를 처리하고, 「상자그림」에서 이상치를 찾아 「행 고르기」로 삭제하기',
  '「산점도」와 「상관계수」를 보고 「특징과 타깃 정하기」에서 특징으로 쓸 속성만 남기기',
  '「훈련·테스트 나누기」 뒤에 「결정트리」나 「k-최근접 이웃」을 연결하기 (타깃이 수치형이면 「선형 회귀」)',
  '「성능 평가」와 「혼동 행렬」에서 글로 정한 성능 지표를 확인하고, 특징이나 설정을 바꿔 다시 비교하기'];
const DATA_LIST = typeof CANVAS_TOPIC_DATA !== 'undefined' ? CANVAS_TOPIC_DATA : [];
const METHOD = {cv: 'k-폴드 교차 검증', random: 'k-폴드 교차 검증', train: '훈련 데이터로 평가', test: '테스트 데이터로 평가'};
const SCORE = {ca: '정확도', precision: '정밀도', recall: '재현율', mse: 'MSE', rmse: 'RMSE', mae: 'MAE', r2: '결정계수'};   // 오렌지 화면과 같은 낱말 (교과서 용어)

let USER = null, TEACHER = false, DOC = null, A1ANS = {}, MYQ = null, OPEN = false, LOGIN_CLS = AI_CLASSES[0].id, LOGIN_TC = false;
let TAB = 'status', TC_CLS = AI_CLASSES[0].id, TD = null, A1_SHOWN = true;
let saveTimer = null, saveState = 'ok';

/* ═══ 로그인 (project.js 와 같은 방식) ═══ */
async function sha256(s){
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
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
function vLogin(){
  return `<div class="pj-login">
    <div class="pj-login-art">
      <div><div class="k">인공지능 기초</div><h1>인공지능 설계<br>심화 탐구</h1></div>
      <ol>${STEPS.map((s, i) => `<li><span>${i + 1}</span>${esc(s.title)}</li>`).join('')}</ol>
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
    TEACHER = true; render(); loadTeacher();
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
    await start();
  } catch(e){ err.textContent = e.message || '로그인하지 못했습니다'; }
}

/* ═══ 학생 글 — 불러오기와 저장 ═══ */
const root = c => `aiactivity/submissions/${c}`;
const docPath = () => `${root(USER.classId)}/deep1/${USER.number}`;
const a1Of = v => (v && ((v.submitted && v.submitted.answers) || v.answers)) || {};
const hasA1 = a => ['q2', 'q2why', 'q3', 'q4'].some(k => has(a[k]));
function normDoc(d, name){
  d = d || {};
  const o = k => Object.assign({}, d[k] || {});
  const fix = o('fix'); fix.traits = Object.values(fix.traits || {}).filter(x => TRAITS.includes(x)); fix.t = Object.assign({}, fix.t || {});
  const apply = o('apply'); apply.kind = 1; apply.f = Object.assign({}, apply.f || {}); apply.runs = Object.values(apply.runs || {}).filter(x => typeof x === 'string');
  return {name: d.name || name || '', base: o('base'), ask: o('ask'), fix, final: o('final'), apply, career: o('career'), own: o('own'), q: d.q || null,
          updatedAt: d.updatedAt || 0, submittedAt: d.submittedAt || 0};
}
function docForSave(){
  const q = MYQ;
  return {name: USER.name, base: DOC.base, ask: DOC.ask, fix: DOC.fix, final: DOC.final, apply: DOC.apply, career: DOC.career, own: DOC.own,
          q: q ? {q: q.q, find: q.find || '', focus: q.focus || ''} : null,          // 답할 때 받은 질문을 같이 남깁니다 (선생님이 뒤에 질문을 고쳐도 무엇에 답했는지 남음)
          updatedAt: Date.now(), submittedAt: DOC.submittedAt || 0};
}
function setSave(s){
  saveState = s; const el = $('#pj-save'); if(!el) return;
  el.className = 'pj-chip ' + (s === 'ok' ? 'ok' : s === 'bad' ? 'bad' : '');
  el.textContent = s === 'ok' ? '저장됨' : s === 'bad' ? '저장 실패, 다시 시도' : '저장 중…';
}
function scheduleSave(){ if(!USER) return; setSave('busy'); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 1200); }
async function saveNow(){
  if(!USER || !DOC) return;
  clearTimeout(saveTimer);
  try { await withTimeout(db.ref(docPath()).set(docForSave()), 15000, '저장'); setSave('ok'); }
  catch(e){ setSave('bad'); }
}
window.addEventListener('beforeunload', e => { if(saveState !== 'ok'){ e.preventDefault(); e.returnValue = ''; } });

/* 단계를 채웠는지 */
function stepDone(d, id, a1){
  const f = d.apply.f || {};
  switch(id){
    case 'read':   return hasA1(a1 || {}) || (has(d.base.topic) && has(d.base.ai));
    case 'plan':   return PLAN_F.every(x => has(f[x[0]]));
    case 'fix':    return myTraits(d).some(p => has(d.fix.t[tKey(p)]));
    case 'final':  return has(d.final.text);
    case 'apply':  return has(f[RESULT_F[0]]);
    case 'career': return has(d.career.link);
    case 'own':    return has(d.own.q) && has(d.own.a);
  }
  return false;
}
const started = d => ['fix', 'final', 'apply', 'career', 'own'].some(id => Object.values(id === 'apply' ? (d.apply.f || {}) : id === 'fix' ? (d.fix.t || {}) : d[id]).some(v => typeof v === 'string' && has(v)));

/* ═══ 틀 ═══ */
const when = t => { if(!t) return ''; const d = new Date(t), z = n => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}`; };
function vShell(inner, wide){
  const tabs = TEACHER ? [['status', '제출 현황'], ['questions', '학생별 질문']] : [];
  return `<div class="pj-top"><div class="pj-top-in">
      <div class="pj-logo"><i>AI</i><span>${esc(TITLE)}</span></div>
      <nav class="pj-tabs">${tabs.map(t => `<button data-tab="${t[0]}" class="${TAB === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</nav>
      ${USER ? `<span class="pj-chip ok" id="pj-save">저장됨</span><span class="pj-chip">${esc(USER.number)} ${esc(USER.name)}</span>` : '<span class="pj-chip">선생님</span>'}
      <a class="pj-btn ghost sm" href="canvas.html" target="_blank" rel="opener">오렌지</a><button class="pj-btn ghost sm" data-act="hub">처음 화면</button><button class="pj-btn ghost sm" data-act="logout">나가기</button>
    </div></div><main class="pj-main ${wide ? 'wide' : ''}">${inner}</main>`;
}
function render(keepScroll){
  const y = window.scrollY;
  if(!USER && !TEACHER){ $('#pj-root').innerHTML = vLogin(); return; }
  if(TEACHER) $('#pj-root').innerHTML = vShell(TAB === 'questions' ? vQuestions() : vStatus(), true);
  else { $('#pj-root').innerHTML = vShell(OPEN ? vStudent() : vClosed()); setSave(saveState); $$('.pj-ta').forEach(grow); }
  window.scrollTo(0, keepScroll ? y : 0);
}
function grow(t){ t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }

/* ═══ 학생 화면 ═══ */
function vClosed(){
  return `<div class="pj-empty"><b>아직 열리지 않음</b>선생님이 열면 시작할 수 있음<div style="margin-top:16px"><button class="pj-btn ghost" data-act="reload">새로 고침</button></div></div>`;
}
const get = path => path.split('.').reduce((o, k) => (o == null ? o : o[k]), DOC);
function setPath(path, v){ const ks = path.split('.'), last = ks.pop(); const o = ks.reduce((x, k) => (x[k] = x[k] || {}), DOC); o[last] = v; }
function fld(path, label, hint, rows){
  return `<label class="dp-lab">${esc(label)}${hint ? `<small>${esc(hint)}</small>` : ''}</label>
    <textarea class="pj-ta" data-path="${path}" style="min-height:${rows || 78}px">${esc(get(path) || '')}</textarea>`;
}
function card(i, body){
  const s = STEPS[i];
  return `<section class="pj-card dp-step" id="st-${s.id}"><div class="pj-f-head"><span class="n">${i + 1}</span><h3>${esc(s.title)}</h3>
      <span class="dp-min ${s.opt ? 'opt' : ''}">${s.opt ? '선택' : s.min + '분'}</span></div>${body}</section>`;
}
/* 1차 수행평가 답안 — 문항과 칸 이름은 A1.items 그대로 */
function vA1(a){
  return `<div class="dp-a1">${A1.items.map(it => {
    const rows = it.fields.filter(f => f.id !== 'q1link' && has(a[f.id]));
    return `<div class="it"><h4>${esc(it.no)}. ${esc(it.title)}</h4>${rows.length ? rows.map(f => `${f.label && it.fields.length > 1 ? `<h5>${esc(f.label.replace(/\s*\(.*$/, ''))}</h5>` : ''}<p>${esc(a[f.id])}</p>`).join('') : '<p class="none">쓰지 않음</p>'}</div>`;
  }).join('')}</div>`;
}
function vSteps(){
  return `<div class="dp-steps">${STEPS.map((s, i) => `${i === 3 || i === 5 ? '<div class="gap"></div>' : ''}<button data-go="${s.id}" class="${stepDone(DOC, s.id, A1ANS) ? 'done' : ''}"><i>${i + 1}</i><span>${esc(s.title)}</span></button>`).join('')}</div>`;
}
function drawSteps(){ STEPS.forEach(s => { const b = $(`.dp-steps [data-go="${s.id}"]`); if(b) b.classList.toggle('done', stepDone(DOC, s.id, A1ANS)); }); }
function vStudent(){
  const q = MYQ, mine = hasA1(A1ANS);
  const read = mine
    ? `<div class="pj-hint">1차 수행평가 「${esc(A1.title)}」에 낸 답안</div>
       <button class="pj-btn ghost sm" data-act="a1-toggle">${A1_SHOWN ? '답안 접기' : '답안 펴기'}</button>${A1_SHOWN ? vA1(A1ANS) : ''}`
    : `<div class="pj-hint">1차 수행평가 답안이 없음. 자신의 진로 또는 관심 분야에서 인공지능으로 해결할 수 있는 문제 상황을 하나 정해 아래 두 칸을 먼저 쓰기</div>
       ${fld('base.topic', '선정한 문제 상황', '누가 어떤 어려움을 겪는지')}${fld('base.ai', '인공지능의 명칭과 하는 일', '무엇을 입력받아 무엇을 해 주는지')}`;
  const a3 = mine ? [A1ANS.q3name, A1ANS.q3].filter(has).join('\n') : (DOC.base.ai || ''), mt = myTraits(DOC);
  const fix = `<div class="pj-hint">내 인공지능이 하는 일을 인공지능의 특성과 연결해 ${mine ? '1차 수행평가 답안보다 ' : ''}구체적으로 쓰기. 특성을 모두 고를 필요는 없음</div>
    ${has(a3) ? `<div class="dp-ref"><b>${mine ? '1차 수행평가 「인공지능 구상」에 쓴 답' : '위에 쓴 인공지능의 명칭과 하는 일'}</b>${esc(a3)}</div>` : ''}
    ${q && has(q.q) ? `<div class="dp-q"><div class="k">구체화할 때 생각해 볼 질문</div><div class="q">${esc(q.q)}</div>${has(q.find) ? `<div class="f"><b>구체적으로 쓸 것</b>${esc(q.find)}</div>` : ''}</div>` : ''}
    <label class="dp-lab">내 인공지능에 적용한 특성<small>고른 특성마다 내 인공지능의 어떤 동작에 해당하는지, 무엇을 입력받아 무엇을 해 주는지 쓰기</small></label>
    <div class="pj-chips">${TRAITS.map(p => `<button data-trait="${esc(p)}" class="${mt.includes(p) ? 'on' : ''}">${esc(p)}</button>`).join('')}</div>
    ${mt.map(p => fld('fix.t.' + tKey(p), p, TRAIT_DEF[p], 100)).join('') || '<div class="pj-note">특성을 고르면 쓰는 칸이 나옴</div>'}`;
  const final = fld('final.text', '다시 쓴 설계', '문제 상황, 인공지능이 필요한 까닭, 인공지능이 하는 일, 새로 생길 수 있는 문제를 구체화한 내용까지 넣어 한 편의 글로', 300);
  const ff = x => fld('apply.f.' + x[0], x[1], x[2], 100), runs = DOC.apply.runs || [], picked = DOC.apply.data || '';
  const plan = `<div class="pj-hint">내 인공지능을 기계학습으로 만든다면 어떤 데이터로 어떻게 만들 수 있을지 글로 설계하기. 2차 수행평가에서 한 순서(문제 정의, 데이터 수집과 전처리, 핵심 속성 추출, 알고리즘 선정, 성능 평가)를 내 인공지능에 적용</div>
    ${PLAN_F.map(ff).join('')}`;
  const dsBtn = d => `<a class="dp-ds ${picked === d.id ? 'on' : ''}" href="canvas.html?data=${encodeURIComponent(d.id)}" target="_blank" rel="opener" data-ds="${esc(d.id)}">${esc(d.name)}<small>${esc(d.target)}</small></a>`;
  const apply = `<div class="pj-hint">글로 설계한 것을 오렌지에서 직접 해 보기. 내 인공지능에 필요한 데이터를 실제로 모을 수는 없으므로, 내 주제와 가까운 연습용 데이터로 진행</div>
    <label class="dp-lab">연습용 데이터 고르기<small>누르면 그 데이터가 놓인 오렌지가 새 창으로 열림. 값은 연습하려고 만든 것이고 실제 측정값이 아님</small></label>
    ${['분류', '회귀'].map(kd => `<div class="dp-dsgrp"><b>${kd}</b><div class="dp-dslist">${DATA_LIST.filter(d => d.kind === kd).map(dsBtn).join('')}</div></div>`).join('')}
    <div class="dp-canvas"><div><b>오렌지</b><span>전에 만들던 흐름을 이어서 하거나, 직접 모은 데이터 파일을 올릴 때</span></div>
      <a class="pj-btn" href="canvas.html" target="_blank" rel="opener">오렌지 열기</a></div>
    <label class="dp-lab">오렌지에서 하는 순서</label>
    <ol class="dp-guide">${GUIDE.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    <label class="dp-lab">오렌지 실행 기록<small>「성능 평가」의 결과가 바뀔 때마다 남음, 최근 5개</small></label>
    <div class="dp-runs">${runs.length ? runs.map(x => `<p>${esc(x)}</p>`).join('') : '<p class="none">아직 실행하지 않음</p>'}<button class="pj-btn ghost sm" data-act="runs">기록 불러오기</button></div>
    ${ff(RESULT_F)}`;
  const career = `${fld('career.field', '희망 진로나 관심 분야', '', 50)}
    ${fld('career.link', '이 탐구와 이어지는 점', '이 탐구에서 다룬 문제나 기술이 그 분야에서 어떻게 쓰이는지', 100)}
    ${fld('career.more', '더 알아보고 싶은 것', '')}`;
  const own = `    ${fld('own.q', '내가 세운 질문', '내 설계에서 아직 확인하지 못한 것을 질문으로')}
    ${fld('own.a', '질문에 대한 답', '조사하거나 따져 본 내용과 그 근거', 130)}`;
  return `<section class="pj-hero"><div class="k">인공지능 기초</div><h1>${esc(TITLE)}</h1><p>${esc(LEAD)}</p></section>
    ${vSteps()}
    ${DOC.submittedAt ? `<div class="pj-note">${when(DOC.submittedAt)} 제출함. 고치면 제출한 글도 같이 바뀜</div>` : ''}
    <div class="dp-day"><h2>1차시</h2><span>50분</span></div>
    ${card(0, read)}${card(1, fix)}${card(2, plan)}
    <div class="dp-day"><h2>2차시</h2><span>50분, 1차시를 끝냈으면 이어서 진행</span></div>
    ${card(3, apply)}${card(4, career)}
    <div class="dp-day"><h2>선택</h2><span>2차시까지 모두 끝낸 뒤 진행</span></div>
    ${card(5, final)}${card(6, own)}
    <div class="dp-end"><button class="pj-btn" data-act="submit">${DOC.submittedAt ? '제출 취소' : '제출하기'}</button>
      <button class="pj-btn ghost" data-act="preview">미리 보기</button><button class="pj-btn ghost" data-act="print">인쇄, PDF 저장</button></div>`;
}

/* ═══ 읽기 전용 글 (미리 보기, 선생님 화면, 인쇄, 복사) ═══ */
function docRows(d, a1){
  const q = d.q, f = d.apply.f || {}, r = [], ds = DATA_LIST.find(x => x.id === d.apply.data);
  if(!hasA1(a1 || {})){ r.push(['h', '1. ' + STEPS[0].title], ['선정한 문제 상황', d.base.topic], ['인공지능의 명칭과 하는 일', d.base.ai]); }
  r.push(['h', NO('fix') + '. ' + STEPS[NO('fix') - 1].title]); if(q && has(q.q)) r.push(['생각해 볼 질문', q.q]);
  r.push(['적용한 특성', myTraits(d).join(', ')], ...myTraits(d).map(p => [p, d.fix.t[tKey(p)]]));
  r.push(['h', NO('plan') + '. ' + STEPS[NO('plan') - 1].title]); PLAN_F.forEach(x => r.push([x[1], f[x[0]]]));
  r.push(['h', NO('apply') + '. ' + STEPS[NO('apply') - 1].title], ['고른 연습용 데이터', ds ? ds.name : ''], ['오렌지 실행 기록', (d.apply.runs || []).join('\n') || '실행하지 않음'], [RESULT_F[1], f[RESULT_F[0]]]);
  r.push(['h', NO('career') + '. ' + STEPS[NO('career') - 1].title], ['희망 진로나 관심 분야', d.career.field], ['이 탐구와 이어지는 점', d.career.link], ['더 알아보고 싶은 것', d.career.more]);
  if(has(d.final.text)) r.push(['h', NO('final') + '. ' + STEPS[NO('final') - 1].title], ['다시 쓴 설계', d.final.text]);
  if(has(d.own.q) || has(d.own.a)) r.push(['h', NO('own') + '. ' + STEPS[NO('own') - 1].title], ['내가 세운 질문', d.own.q], ['질문에 대한 답', d.own.a]);
  return r;
}
function vDoc(d, who, a1){
  const title = hasA1(a1 || {}) ? (a1.q3name || a1.q1title || '') : (d.base.topic || '');
  return `<div class="pj-doc"><h1>${esc(title || TITLE)}</h1><div class="by">${esc(TITLE)}, ${esc(who)}${d.submittedAt ? ', ' + when(d.submittedAt) + ' 제출' : ''}</div>
    ${hasA1(a1 || {}) ? `<details><summary>1차 수행평가 답안</summary>${vA1(a1)}</details>` : ''}
    ${docRows(d, a1).map(x => x[0] === 'h' ? `<h2>${esc(x[1])}</h2>` : `<h3>${esc(x[0])}</h3>${has(x[1]) ? `<div class="tx">${esc(x[1])}</div>` : '<div class="none">쓰지 않음</div>'}`).join('')}</div>`;
}
function docText(d, who, a1){
  const a = a1 || {}, head = [TITLE, who];
  if(hasA1(a)) head.push('1차 수행평가 문제 상황: ' + (a.q1title || ''), '인공지능의 명칭: ' + (a.q3name || ''));
  return head.join('\n') + '\n\n' + docRows(d, a1).map(x => x[0] === 'h' ? '\n[' + x[1] + ']' : x[0] + ': ' + (has(x[1]) ? String(x[1]).trim() : '쓰지 않음')).join('\n').trim() + '\n';
}
async function copyText(t){
  try { await navigator.clipboard.writeText(t); }
  catch(e){ const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  toast('복사함');
}
function openSheet(html){ $('#pj-modal').innerHTML = `<div class="pj-ov" data-act="close-ov"><div class="pj-sheet"><button class="x" data-act="close-ov">✕</button>${html}</div></div>`; }
async function printDoc(html){ $('#pj-print').innerHTML = html; $$('#pj-print details').forEach(x => { x.open = true; }); window.print(); }

/* ═══ 선생님 화면 ═══ */
async function loadTeacher(){
  try {
    const cids = AI_CLASSES.map(c => c.id);
    const get = (c, p) => db.ref(p ? `${root(c)}/${p}` : `students/${c}`).get();
    const all = await withTimeout(Promise.all(cids.map(c => Promise.all([get(c), get(c, 'deep1'), get(c, 'deep1q'), get(c, 'deep1open'), get(c, 'assess1')]))), 20000, '불러오기');
    TD = {};
    cids.forEach((c, i) => {
      const [st, docs, qs, op, a1] = all[i].map(s => s.val()), names = {}, ans = {};
      Object.keys(st || {}).forEach(n => { names[n] = (st[n] && st[n].name) || ''; });
      Object.keys(a1 || {}).forEach(n => { ans[n] = a1Of(a1[n]); });
      TD[c] = {names, docs: docs || {}, qs: qs || {}, open: op === true, a1: ans};
    });
    render(true);
  } catch(e){ const b = $('#dp-body'); if(b) b.innerHTML = `<div class="pj-empty"><b>불러오지 못함</b>${esc(e.message)}</div>`; }
}
const numsOf = t => [...new Set([...Object.keys(t.names), ...Object.keys(t.docs)])].filter(n => n !== 'test').sort((a, b) => a.localeCompare(b, 'ko', {numeric: true}));
const clsChips = () => `<div class="pj-chips" style="margin-bottom:14px">${AI_CLASSES.map(c => `<button data-tccls="${c.id}" class="${c.id === TC_CLS ? 'on' : ''}">${esc(c.label)}</button>`).join('')}</div>`;
function vStatus(){
  const head = `<div class="pj-head"><div><h1>제출 현황</h1><p>이름을 누르면 그 학생이 쓴 글이 열림</p></div>
      <div class="acts"><button class="pj-btn ghost" data-act="tc-reload">새로 고침</button></div></div>${clsChips()}`;
  if(!TD) return head + '<div id="dp-body"><div class="pj-empty">불러오는 중…</div></div>';
  const t = TD[TC_CLS], nums = numsOf(t);
  const st = n => { const d = t.docs[n]; if(!d) return 0; const x = normDoc(d); return x.submittedAt ? 2 : started(x) ? 1 : 0; };
  const cnt = [0, 1, 2].map(k => nums.filter(n => st(n) === k).length), LAB = ['시작하지 않음', '쓰는 중', '제출함'];
  return `${head}<div id="dp-body">
    <div class="pj-card dp-gate pj-switch"><button class="tg ${t.open ? 'on' : ''}" data-act="gate" aria-label="학생에게 열기"></button>
      <div><b>${esc(TC_CLS)} 학생에게 열기</b><div class="pj-hint" style="margin:0">${t.open ? '열림. 학생이 들어와 쓸 수 있음' : '닫힘. 학생 화면에는 「아직 열리지 않음」으로 보임'}</div></div></div>
    <div class="pj-stat"><div><b>${cnt[2]}</b>제출함</div><div><b>${cnt[1]}</b>쓰는 중</div><div><b>${cnt[0]}</b>시작하지 않음</div><div><b>${nums.length}</b>전체</div></div>
    <table class="pj-table pj-sub"><thead><tr><th>학번</th><th>이름</th><th>상태</th><th>채운 단계</th><th>적용한 특성</th><th>제출 시각</th><th>마지막 저장</th></tr></thead>
    ${nums.map(n => { const raw = t.docs[n], d = raw ? normDoc(raw) : null, k = st(n);
      return `<tr class="s${k}" ${d ? `data-open="${esc(n)}"` : ''}><td>${esc(n)}</td><td>${d ? `<button class="pj-name" data-open="${esc(n)}">${esc(t.names[n] || d.name)}</button>` : esc(t.names[n] || '')}</td>
        <td><span class="pj-st s${k}">${LAB[k]}</span></td>
        <td>${d ? `<div class="dp-dots">${STEPS.map((s, i) => `<i class="${stepDone(d, s.id, t.a1[n]) ? 'on' : ''}" title="${esc(s.title)}">${i + 1}</i>`).join('')}</div>` : ''}</td>
        <td>${d ? esc(myTraits(d).join(', ')) : ''}</td><td>${d ? when(d.submittedAt) : ''}</td><td>${d ? when(d.updatedAt) : ''}</td></tr>`; }).join('')}</table></div>`;
}
function vQuestions(){
  const head = `<div class="pj-head"><div><h1>학생별 질문</h1><p>칸을 고치면 바로 저장됨. 질문을 적은 학생에게만 2단계에 「구체화할 때 생각해 볼 질문」으로 보임. 답을 쓰는 칸은 없음</p></div>
      <div class="acts"><button class="pj-btn ghost" data-act="tc-reload">새로 고침</button></div></div>${clsChips()}`;
  if(!TD) return head + '<div id="dp-body"><div class="pj-empty">불러오는 중…</div></div>';
  const t = TD[TC_CLS], nums = numsOf(t);
  return `${head}<div id="dp-body">
    <table class="pj-table dp-qt"><thead><tr><th>학번</th><th>이름</th><th>1차 수행평가</th><th>평가요소</th><th style="width:27%">질문</th><th style="width:34%">구체적으로 쓸 것</th></tr></thead>
    ${nums.map(n => { const q = t.qs[n] || {}, a = t.a1[n] || {}, mine = hasA1(a);
      return `<tr data-qrow="${esc(n)}"><td>${esc(n)}</td><td>${mine ? `<button class="pj-name" data-a1open="${esc(n)}">${esc(t.names[n] || '')}</button>` : esc(t.names[n] || '')}<div class="dp-saved"></div></td>
        <td class="tp">${mine ? `<b>${esc(a.q3name || '')}</b>${esc(a.q1title || '')}` : '답안을 내지 않음'}</td>
        <td><select data-qf="focus"><option value=""></option>${FOCUS.map(f => `<option ${q.focus === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select></td>
        <td><textarea data-qf="q">${esc(q.q || '')}</textarea></td>
        <td><textarea data-qf="find">${esc(q.find || '')}</textarea></td></tr>`; }).join('')}</table></div>`;
}
async function saveQ(row){
  const n = row.dataset.qrow, v = {}; $$('[data-qf]', row).forEach(el => { v[el.dataset.qf] = el.value.trim(); });
  const mark = $('.dp-saved', row), empty = !v.q && !v.find;
  try {
    const ref = db.ref(`${root(TC_CLS)}/deep1q/${n}`);
    await withTimeout(empty ? ref.remove() : ref.set(v), 12000, '저장');
    if(empty) delete TD[TC_CLS].qs[n]; else TD[TC_CLS].qs[n] = v;
    if(mark){ mark.textContent = '저장됨'; setTimeout(() => { mark.textContent = ''; }, 1800); }
  } catch(e){ if(mark) mark.textContent = '저장 실패'; toast(e.message || '저장하지 못함'); }
}

/* ═══ 시작, 이벤트 ═══ */
async function start(){
  $('#pj-root').innerHTML = vShell('<div class="pj-empty">불러오는 중…</div>');
  try {
    const r = `${root(USER.classId)}`, n = USER.number;
    const [op, d, q, a] = (await withTimeout(Promise.all([db.ref(`${r}/deep1open`).get(), db.ref(`${r}/deep1/${n}`).get(), db.ref(`${r}/deep1q/${n}`).get(), db.ref(`${r}/assess1/${n}`).get()]), 15000, '불러오기')).map(s => s.val());
    OPEN = op === true; DOC = normDoc(d, USER.name); MYQ = q && has(q.q) ? {q: q.q, find: q.find || '', focus: q.focus || ''} : null; A1ANS = a1Of(a);
  } catch(e){ $('#pj-root').innerHTML = vShell(`<div class="pj-empty"><b>불러오지 못함</b>${esc(e.message)}<div style="margin-top:16px"><button class="pj-btn ghost" data-act="reload">새로 고침</button></div></div>`); return; }
  render();
}
/* 오렌지(canvas.html)의 실행 기록(canvas/{학번}.log)을 읽어 최근 5개를 한 줄씩으로 줄여 apply.runs 에 둡니다 */
function runLine(e){
  const t = e.at ? when(e.at) + ' | ' : '', fs = e.feats || [];
  const ms = (e.models || []).map(m => { const st = m.set || {}, sc = m.score;
    const set = /최근접/.test(m.name) && st.k ? `(k=${st.k})` : /트리/.test(m.name) && st.limitDepth && st.maxDepth < 100 ? `(최대 깊이 ${st.maxDepth})` : '';
    return `${m.name}${set} ` + (sc ? Object.keys(sc).filter(x => SCORE[x]).map(x => `${SCORE[x]} ${sc[x]}`).join(', ') : '계산하지 못함'); });
  return `${t}${e.data || '올린 파일'} ${e.rows}행 | 타깃 ${e.target} | 특징 ${fs.length}개(${fs.join(', ')}) | ${METHOD[e.method] || e.method}${e.basis ? ', 정밀도와 재현율은 ' + e.basis + ' 클래스 기준' : ''} | ${ms.join(' / ')}`;
}
async function loadRuns(quiet){
  if(!USER || !DOC || !OPEN) return;
  try {
    const v = (await withTimeout(db.ref(`${root(USER.classId)}/canvas/${USER.number}/log`).get(), 12000, '불러오기')).val();
    const runs = (v ? JSON.parse(v) : []).slice(-5).map(runLine);
    if(JSON.stringify(runs) === JSON.stringify(DOC.apply.runs || [])){ if(!quiet) toast(runs.length ? '새 기록 없음' : '오렌지에서 「성능 평가」까지 이으면 기록이 남음'); return; }
    DOC.apply.runs = runs; scheduleSave(); render(true);
  } catch(e){ if(!quiet) toast('기록을 불러오지 못함'); }
}
window.addEventListener('focus', () => { if(!/TEXTAREA|INPUT/.test((document.activeElement || {}).tagName || '')) loadRuns(true); });
function submit(){
  if(DOC.submittedAt){ if(!confirm('제출을 취소할까요?')) return; DOC.submittedAt = 0; }
  else {
    if(!stepDone(DOC, 'fix', A1ANS)){ toast(NO('fix') + '. ' + STEPS[NO('fix') - 1].title + '를 먼저 쓰기'); return; }
    if(!confirm('선생님께 제출할까요? 제출한 뒤에도 고칠 수 있습니다.')) return; DOC.submittedAt = Date.now();
  }
  saveNow().then(() => { toast(DOC.submittedAt ? '제출함' : '제출을 취소함'); render(true); });
}
const whoMe = () => `${USER.classId} ${USER.number} ${USER.name}`;
const meDoc = () => Object.assign({}, DOC, {q: MYQ});     // 저장 전에도 지금 받은 질문이 보이게
let SHEET = null;       // 선생님이 연 학생 글 {text, html}
document.addEventListener('click', e => {
  const t = e.target.closest('button, [data-act], [data-open], [data-ds]'); if(!t) return;
  const d = t.dataset;
  if(d.cls){ LOGIN_CLS = d.cls; $$('.pj-seg button').forEach(b => b.classList.toggle('on', b.dataset.cls === LOGIN_CLS)); return; }
  if(d.tab){ TAB = d.tab; render(); return; }
  if(d.go){ const el = $('#st-' + d.go); if(el) window.scrollTo({top: el.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth'}); return; }
  if(d.ds && DOC){ DOC.apply.data = d.ds; $$('.dp-ds').forEach(x => x.classList.toggle('on', x.dataset.ds === d.ds)); scheduleSave(); return; }   // 고른 데이터를 남기고, 링크는 그대로 새 창으로 열림
  if(d.trait && DOC){ const p = DOC.fix.traits, i = p.indexOf(d.trait); if(i < 0) p.push(d.trait); else p.splice(i, 1); scheduleSave(); render(true); return; }   // 고르면 그 특성의 칸이 나옴 (쓴 글은 DOC 에 남아 있어 다시 고르면 돌아옴)
  if(d.tccls){ TC_CLS = d.tccls; render(); return; }
  if(d.open != null && TD){ const tt = TD[TC_CLS], raw = tt.docs[d.open]; if(!raw) return;
    const doc = normDoc(raw), who = `${TC_CLS} ${d.open} ${tt.names[d.open] || doc.name}`, a1 = tt.a1[d.open];
    SHEET = {text: docText(doc, who, a1), html: vDoc(doc, who, a1)};
    openSheet(SHEET.html + '<div class="dp-sheet-acts"><button class="pj-btn" data-act="copy-open">복사하기</button><button class="pj-btn ghost" data-act="print-open">인쇄, PDF 저장</button></div>'); return; }
  if(d.a1open != null && TD){ const tt = TD[TC_CLS], a = tt.a1[d.a1open] || {};
    openSheet(`<div class="pj-doc"><h1>${esc(a.q3name || a.q1title || '')}</h1><div class="by">1차 수행평가 답안, ${esc(TC_CLS)} ${esc(d.a1open)} ${esc(tt.names[d.a1open] || '')}</div>${vA1(a)}</div>`); return; }
  switch(d.act){
    case 'hub': (async () => { if(USER && saveState !== 'ok') await saveNow(); location.href = 'inquiry.html'; })(); break;     // 저장을 끝낸 뒤 「인공지능 기초 탐구」 처음 화면으로
    case 'logout': if(USER && saveState !== 'ok') saveNow(); sessionStorage.removeItem('projUser'); sessionStorage.removeItem('projTeacher'); USER = null; TEACHER = false; DOC = null; TD = null;
      if(sessionStorage.getItem('session')){ location.href = 'index.html'; break; }     // 수업앱에서 넘어왔으면 수업앱으로 돌아감
      render(); break;
    case 'tc-mode': LOGIN_TC = !LOGIN_TC; render(); break;
    case 'reload': start(); break;
    case 'tc-reload': TD = null; render(true); loadTeacher(); break;
    case 'gate': { const tt = TD[TC_CLS], next = !tt.open;
      if(!confirm(next ? `${TC_CLS} 학생에게 열까요?` : `${TC_CLS} 학생 화면을 닫을까요? 학생이 쓴 글은 지워지지 않습니다.`)) break;
      withTimeout(db.ref(`${root(TC_CLS)}/deep1open`).set(next), 12000, '저장').then(() => { tt.open = next; render(true); toast(next ? '학생에게 열림' : '닫힘'); }).catch(er => toast(er.message || '바꾸지 못함')); break; }
    case 'a1-toggle': A1_SHOWN = !A1_SHOWN; render(true); break;
    case 'runs': loadRuns(); break;
    case 'submit': submit(); break;
    case 'preview': openSheet(vDoc(meDoc(), whoMe(), A1ANS)); break;
    case 'print': printDoc(vDoc(meDoc(), whoMe(), A1ANS)); break;
    case 'copy-open': if(SHEET) copyText(SHEET.text); break;
    case 'print-open': if(SHEET) printDoc(SHEET.html); break;
    case 'close-ov': if(e.target === t) $('#pj-modal').innerHTML = ''; break;
  }
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset || {};
  if(d.path && DOC){ setPath(d.path, t.value); grow(t); scheduleSave(); drawSteps(); }
});
document.addEventListener('change', e => { const row = e.target.closest('[data-qrow]'); if(row && TEACHER) saveQ(row); });
document.addEventListener('submit', e => { if(e.target.id === 'pj-login'){ e.preventDefault(); LOGIN_TC ? doTeacherLogin() : doLogin(); } });
document.addEventListener('keydown', e => { if(e.key === 'Escape') $('#pj-modal').innerHTML = ''; });

(function init(){
  const r = restoreUser();
  if(r.user){ USER = {number: String(r.user.number), name: r.user.name || '', classId: r.user.classId}; start(); }
  else if(r.teacher){ TEACHER = true; render(); loadTeacher(); }
  else render();
})();
})();
