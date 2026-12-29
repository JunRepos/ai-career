/* project.html — 인공지능 프로젝트 사이트 (2026-12-23)
   · 글은 js/project-data.js (verify/project_text.py 에서 뽑음) — 종이 계획서 · 보고서 양식과 같은 말
   · 저장 자리  aiactivity/submissions/{반}/project/{학번}   (규칙을 바꾸지 않아도 되는 자리)
   · 파이썬은 수업앱 노트북과 같은 엔진(js/notebook-worker.js)을 그대로 씀. 화면만 따로.
   · 수업앱의 sessionStorage 'session' 은 읽기만 함 (덮어쓰면 그 탭의 수업앱 로그인이 풀림). */
(function(){
'use strict';
const P = window.PROJ;
const AI_CLASSES = CLASSES.filter(c => c.type === 'ai');
const KIND_NAMES = P.KINDS.map(k => k[0]);
const PLAN_FIELDS = [
  ['topic', P.SHEET_BOXES[0]], ['motive', P.SHEET_BOXES[1]], ['goal', P.SHEET_BOXES[2]], ['refs', P.SHEET_BOXES[3]],
  ['method', P.SHEET_METHOD], ['result', P.SHEET_RESULT], ['extra', P.SHEET_EXTRA],
];
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

firebase.initializeApp(FIREBASE_CONFIG);
const db = firebase.database();
const storage = firebase.storage();
/* 막힌 망에서는 Firebase 가 끝없이 기다립니다 — 시간 제한을 둡니다 (HANDOFF 주의 1) */
function withTimeout(p, ms, label){
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error((label || '요청') + ' 시간이 초과되었습니다')), ms))]);
}
function toast(msg){
  const d = document.createElement('div'); d.textContent = msg; $('#pj-toast').appendChild(d);
  setTimeout(() => d.remove(), 2600);
}

let USER = null, TEACHER = false, DOC = null, TAB = 'home', LOGIN_CLS = AI_CLASSES[0].id, LOGIN_TC = false, TC_CLS = AI_CLASSES[0].id;
let saveTimer = null, saveState = 'ok', OPEN_GUIDES = {};

/* ═══ 로그인 ═══ */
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
      <div><div class="k">인공지능 기초 · Ⅳ. 인공지능 프로젝트</div><h1>인공지능<br>프로젝트</h1></div>
      <ol>${P.TODO.map((t, i) => `<li><span>${i + 1}</span>${esc(t[0].replace(/^\S+\s/, ''))}</li>`).join('')}</ol>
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
    TEACHER = true; TAB = 'gallery'; render();
  } catch(e){ err.textContent = e.message || '로그인하지 못했습니다'; }
}
async function doLogin(){
  const num = $('#pj-num').value.trim(), pw = $('#pj-pw').value, err = $('#pj-lerr');
  if(!num || !pw){ err.textContent = '학번과 비밀번호를 입력하세요'; return; }
  err.textContent = '확인하는 중…';
  try {
    const snap = await withTimeout(db.ref(`students/${LOGIN_CLS}/${num}`).get(), 12000, '로그인');
    const st = snap.val();
    if(!st){ err.textContent = '이 반에 없는 학번입니다'; return; }
    const hash = st.salt ? await sha256(st.salt + pw) : await sha256(pw);
    if(hash !== st.passwordHash){ err.textContent = '비밀번호가 다릅니다'; return; }
    if(st.isFirstLogin){ err.textContent = '수업앱에서 비밀번호를 먼저 바꾼 뒤 들어오세요'; return; }
    USER = {number: num, name: st.name || '', classId: LOGIN_CLS};
    sessionStorage.setItem('projUser', JSON.stringify(USER));
    await start();
  } catch(e){ err.textContent = e.message || '로그인하지 못했습니다'; }
}

/* ═══ 저장 ═══ */
const docPath = () => `aiactivity/submissions/${USER.classId}/project/${USER.number}`;
function blankDoc(){ return {name: USER.name, field: '', team: '', kind: 0, plan: {}, report: {}, figs: {}, slides: null, useCode: false, cells: [], updatedAt: 0, publishedAt: 0}; }
function normDoc(d){
  const b = blankDoc(); d = d || {};
  const figs = {}; Object.keys(d.figs || {}).forEach(k => { figs[k] = Object.values(d.figs[k] || {}).filter(f => f && f.url); });
  return {...b, ...d, plan: d.plan || {}, report: d.report || {}, figs, slides: d.slides && d.slides.url ? d.slides : null,
          cells: (d.cells || []).filter(Boolean).map(c => ({id: c.id || uid(), type: c.type === 'text' ? 'text' : 'code', source: c.source || '', out: c.out || []}))};
}
/* 출력은 제출한 글에서 보이도록 같이 저장하되, 크기를 줄입니다 */
function trimOut(items){
  let img = 0; const r = [];
  for(const it of items || []){
    if(it.kind === 'image'){ if(img < 3 && (it.a || '').length < 500000){ img++; r.push({kind: 'image', a: it.a, b: it.b || 'image/png'}); } }
    else if(it.kind === 'html' || it.kind === 'uhtml') r.push({kind: 'html', a: String(it.a || '').slice(0, 20000)});
    else if(it.kind === 'stream') r.push({kind: 'stream', a: it.a, b: String(it.b || '').slice(0, 4000)});
    else if(it.kind === 'text' || it.kind === 'md') r.push({kind: 'text', a: String(it.a || '').slice(0, 4000)});
    else if(it.kind === 'error') r.push({kind: 'error', a: String(it.a || '').slice(0, 6000)});
    if(r.length >= 30) break;
  }
  return r;
}
function docForSave(){
  return {name: USER.name, field: DOC.field || '', team: DOC.team || '', kind: DOC.kind || 0, plan: DOC.plan, report: DOC.report, figs: DOC.figs || {}, slides: DOC.slides || null, useCode: !!DOC.useCode,
          cells: DOC.cells.map(c => ({id: c.id, type: c.type, source: c.source, out: trimOut(c.out)})),
          updatedAt: Date.now(), publishedAt: DOC.publishedAt || 0};
}
function setSave(s){
  saveState = s; const el = $('#pj-save'); if(!el) return;
  el.className = 'pj-chip ' + (s === 'ok' ? 'ok' : s === 'bad' ? 'bad' : '');
  el.textContent = s === 'ok' ? '저장됨' : s === 'bad' ? '저장 실패 · 다시 시도' : '저장 중…';
}
function scheduleSave(){ if(!USER) return; setSave('busy'); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 1200); }
async function saveNow(){
  if(!USER || !DOC) return;
  clearTimeout(saveTimer);
  try { await withTimeout(db.ref(docPath()).set(docForSave()), 15000, '저장'); setSave('ok'); }
  catch(e){ setSave('bad'); }
}
window.addEventListener('beforeunload', e => { if(saveState !== 'ok'){ e.preventDefault(); e.returnValue = ''; } });

/* ═══ 그림 · 발표자료 (2026-12-28 선생님 「탐구 보고서에 그림도 넣을 수 있게 … 필수는 아냐」 「발표자료 제출 칸 … 파일로 받을 수 있도록」)
   파일은 Storage  submissions/{반}/project/{학번}/…  (규칙을 바꾸지 않아도 되는 자리), 글에는 주소만 저장합니다. ═══ */
const FIG_KEYS = ['motive', 'goal', 'method', 'result'], FIG_MAX = 4, SLIDES_MAX = 30 * 1024 * 1024;
function figNos(d){ const m = {}; let n = 0; PLAN_FIELDS.forEach(([k]) => ((d.figs || {})[k] || []).forEach(f => { m[f.id] = ++n; })); return m; }
const fileSize = b => b >= 1048576 ? (b / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(b / 1024)) + 'KB';
function putFile(blob, name, type, onProg){
  const path = `submissions/${USER.classId}/project/${USER.number}/${Date.now()}_${name}`, ref = storage.ref(path);
  return new Promise((ok, no) => {
    let last = Date.now(); const task = ref.put(blob, {contentType: type || 'application/octet-stream'});
    const dog = setInterval(() => { if(Date.now() - last > 30000){ clearInterval(dog); task.cancel(); no(new Error('올리다가 멈춤 · 인터넷 연결 확인')); } }, 3000);
    task.on('state_changed', sn => { last = Date.now(); if(onProg) onProg(sn.totalBytes ? Math.round(sn.bytesTransferred / sn.totalBytes * 100) : 0); },
      e => { clearInterval(dog); no(e); }, async () => { clearInterval(dog); try { ok({url: await ref.getDownloadURL(), path}); } catch(e){ no(e); } });
  });
}
function dropFile(path){ if(path) storage.ref(path).delete().catch(() => {}); }
/* 큰 사진은 긴 쪽 1500px 로 줄여 올립니다 (작은 그래프는 그대로) */
async function shrink(file){
  const bmp = await createImageBitmap(file).catch(() => null);
  if(!bmp) throw new Error('열 수 없는 그림 · JPG 나 PNG 로 저장해 다시 넣기');
  const sc = Math.min(1, 1500 / Math.max(bmp.width, bmp.height));
  if(sc === 1 && file.size < 400000 && /^image\/(png|jpeg|webp|gif)$/.test(file.type)) return {blob: file, ext: file.type.split('/')[1].replace('jpeg', 'jpg'), type: file.type};
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * sc); cv.height = Math.round(bmp.height * sc);
  const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(bmp, 0, 0, cv.width, cv.height);
  return {blob: await new Promise(r => cv.toBlob(r, 'image/jpeg', .86)), ext: 'jpg', type: 'image/jpeg'};
}
async function addFigs(key, files){
  if(!FIG_KEYS.includes(key)) return;
  DOC.figs[key] = DOC.figs[key] || [];
  for(const f of files){
    if(DOC.figs[key].length >= FIG_MAX){ toast('한 칸에 그림은 ' + FIG_MAX + '개까지'); break; }
    try { toast('그림 올리는 중…'); const s = await shrink(f), id = uid(), r = await putFile(s.blob, id + '.' + s.ext, s.type);
      DOC.figs[key].push({id, url: r.url, path: r.path, cap: ''}); }
    catch(e){ toast(e.message || '그림을 올리지 못함'); }
  }
  scheduleSave(); if(TAB === 'plan'){ const y = window.scrollY; render(); window.scrollTo(0, y); } else toast('탐구 보고서에 그림을 넣음');
}
function vFigEdit(key){
  if(!FIG_KEYS.includes(key)) return '';
  const figs = DOC.figs[key] || [], no = figNos(DOC);
  return `<div class="pj-figs">${figs.map(f => `<figure class="pj-fig"><img src="${esc(f.url)}" alt="그림 ${no[f.id]}"><button class="del" data-figdel="${f.id}" title="그림 지우기">✕</button>
      <figcaption><b>[그림 ${no[f.id]}]</b><input class="pj-cap" data-cap="${f.id}" value="${esc(f.cap || '')}" placeholder="그림 제목 (예: 기온과 대여량의 산점도)"></figcaption></figure>`).join('')}
    ${figs.length < FIG_MAX ? `<label class="pj-figadd"><b>＋ 그림 넣기</b><span>선택 · 그래프나 사진 · 붙여넣기(Ctrl+V)도 됨</span><input type="file" accept="image/*" multiple hidden data-figin="${key}"></label>` : ''}</div>`;
}
function vFigShow(d, key){
  const figs = (d.figs || {})[key] || []; if(!figs.length) return '';
  const no = figNos(d);
  return `<div class="pj-dfigs ${figs.length === 1 ? 'one' : ''}">${figs.map(f => `<figure><img src="${esc(f.url)}" alt="그림 ${no[f.id]}"><figcaption><b>[그림 ${no[f.id]}]</b> ${esc(f.cap || '')}</figcaption></figure>`).join('')}</div>`;
}
function vSlidesEdit(){
  const sl = DOC.slides;
  return `<div class="pj-card"><div class="pj-f-head"><span class="n">발표</span><h3>발표자료</h3></div>
    <div class="pj-hint">발표에 쓸 자료 파일 하나 (PPT, PDF, 한글 등 · 30MB까지) · 다시 올리면 새 파일로 바뀜</div>
    ${sl ? `<div class="pj-file"><a href="${esc(sl.url)}" target="_blank" rel="noopener">${esc(sl.name)}</a><span>${fileSize(sl.size || 0)} · ${when(sl.at)} 올림</span><button class="pj-btn ghost sm" data-act="slides-del">지우기</button></div>` : ''}
    <label class="pj-btn ghost" style="cursor:pointer">${sl ? '다른 파일로 바꾸기' : '파일 고르기'}<input type="file" id="pj-slides" hidden></label><span class="pj-prog" id="pj-slides-prog"></span></div>`;
}
async function setSlides(file){
  const prog = $('#pj-slides-prog');
  if(file.size > SLIDES_MAX){ toast('30MB까지 올릴 수 있음 (지금 ' + fileSize(file.size) + ')'); return; }
  try {
    const safe = file.name.replace(/[\\/#?%\[\]*]/g, '_').slice(-80);
    const r = await putFile(file, safe, file.type, p => { if(prog) prog.textContent = '올리는 중 ' + p + '%'; });
    const old = DOC.slides; DOC.slides = {name: file.name, url: r.url, path: r.path, size: file.size, at: Date.now()};
    await saveNow(); if(old) dropFile(old.path); toast('발표자료를 올림');
  } catch(e){ toast(e.message || '올리지 못함'); }
  if(TAB === 'plan'){ const y = window.scrollY; render(); window.scrollTo(0, y); }
}
const when = t => { if(!t) return ''; const d = new Date(t), z = n => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}`; };
async function printDoc(html){
  const box = $('#pj-print'); box.innerHTML = html;
  await Promise.all($$('img', box).map(i => i.decode ? i.decode().catch(() => {}) : 0));
  window.print();
}

/* ═══ 틀 ═══ */
/* 2026-12-23 「계획서와 보고서 둘 다 쓸 시간 안돼」 → 탐구 보고서 한 장으로 (따로 쓰던 보고서 탭을 없앰. DOC.report 는 더 쓰지 않음) */
/* 2026-12-28 선생님 「친구들 탐구 X」 → 학생은 다른 학생 글을 보지 못함. 둘러보기 탭은 선생님에게만(「제출 현황」), 게시 → 제출 */
const TABS = [['home', '안내'], ['plan', '탐구 보고서'], ['code', '코딩', '선택'], ['gallery', '제출 현황']];
function vShell(inner){
  const tabs = TABS.filter(t => USER ? t[0] !== 'gallery' : (t[0] === 'home' || t[0] === 'gallery'));
  return `<div class="pj-top"><div class="pj-top-in">
      <div class="pj-logo"><i>AI</i><span>인공지능 프로젝트</span></div>
      <nav class="pj-tabs">${tabs.map(t => `<button data-tab="${t[0]}" class="${TAB === t[0] ? 'on' : ''}">${t[1]}${t[2] ? `<small>${t[2]}</small>` : ''}</button>`).join('')}</nav>
      ${USER ? `<span class="pj-chip ok" id="pj-save">저장됨</span><span class="pj-chip">${esc(USER.number)} ${esc(USER.name)}</span>` : '<span class="pj-chip">선생님</span>'}
      <a class="pj-btn ghost sm" href="canvas.html" target="_blank" rel="opener">오렌지</a><button class="pj-btn ghost sm" data-act="hub">처음 화면</button><button class="pj-btn ghost sm" data-act="logout">나가기</button>
    </div></div><main class="pj-main">${inner}</main>`;
}
function render(){
  destroyCMs();
  if(!USER && !TEACHER){ $('#pj-root').innerHTML = vLogin(); return; }
  if(TAB === 'gallery' && !TEACHER) TAB = 'home';
  const v = {home: vHome, plan: vPlan, code: vCode, gallery: vGallery}[TAB] || vHome;
  $('#pj-root').innerHTML = vShell(v());
  setSave(saveState);
  $$('.pj-ta, .pj-textcell').forEach(grow);
  if(TAB === 'code') mountCMs();
  if(TAB === 'gallery') loadGallery();
  window.scrollTo(0, 0);
}
function grow(t){ t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }

/* ═══ 안내 ═══ */
function vKinds(pick){
  return `<div class="pj-kinds">${P.KINDS.map((k, i) => `<button class="pj-kind ${DOC && DOC.kind === i + 1 ? 'on' : ''}" ${pick ? `data-kind="${i + 1}"` : ''}>
      <span class="n">방법 ${i + 1}</span><b>${esc(k[0])}</b><p>${esc(k[1])}</p>
      <span class="tag ${/^필요/.test(k[2]) ? 'c' : ''}">코드 ${esc(k[2])}</span>
      <span class="ord">${esc(P.KIND_ORDER[i][1])}</span></button>`).join('')}</div>`;
}
function vHome(){
  return `<section class="pj-hero"><div class="k">인공지능 기초 · Ⅳ. 인공지능 프로젝트</div>
      <h1>배운 것으로<br>내 문제 하나 탐구하기</h1><p>${esc(P.TODO_LEAD)}</p>
      ${USER ? `<div class="row"><button class="pj-btn" data-tab="plan">탐구 보고서 쓰기</button></div>` : ''}</section>
    <section class="pj-sec"><h2>프로젝트 진행 순서</h2><div class="sub">수업 시간 외에도 진행 가능</div>
      <div class="pj-steps">${P.TODO.map((t, i) => `<div class="pj-step"><div class="n">${i + 1}</div><b>${esc(t[0].replace(/^\S+\s/, ''))}</b><span>${esc(t[1])}</span></div>`).join('')}</div></section>
    <section class="pj-sec"><h2>탐구 방법</h2><div class="sub">네 가지 중 선택, 수업에서 배운 개념을 1개 이상 활용${USER ? ' (누르면 내 방법으로 정해짐)' : ''}</div>${vKinds(!!USER)}</section>
    <section class="pj-sec"><h2>주제 예시</h2><div class="sub">진로, 실생활, 지속가능발전목표 중 하나와 관련된 문제</div>
      <div class="pj-cols">${P.TOPICS.map(t => `<div class="pj-col"><h3>${esc(t[0])}</h3><ul>${t[1].map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div></section>
    <section class="pj-sec"><h2>탐구 잘하는 법</h2><div class="sub">서울대 신입생들이 말하는 고등학교 탐구</div>
      <div class="pj-tips">${P.TIPS.map((t, i) => `<div class="pj-tip"><div class="n">${String(i + 1).padStart(2, '0')}</div><b>${esc(t[0])}</b><p>${esc(t[1])}</p><div class="ex">${esc(t[2])}</div></div>`).join('')}</div>
      <div class="pj-src">${esc(P.TIPS_SRC)}</div></section>
    <section class="pj-sec"><h2>일정</h2><div class="sub">수업 시간 외에도 진행 가능</div>
      <table class="pj-table"><thead><tr><th></th><th>ai-2D</th><th>ai-2B</th></tr></thead>${P.SCHEDULE.map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</table></section>
    <section class="pj-sec"><h2>공개 데이터 사이트</h2><div class="sub">데이터가 필요한 방법(1, 2)을 골랐다면</div>
      <table class="pj-table">${P.DATA_SITES.map(r => `<tr><th>${esc(r[0])}</th><td><a href="https://${esc(r[1])}" target="_blank" rel="noopener">${esc(r[1])}</a></td><td>${esc(r[2])}</td></tr>`).join('')}</table></section>`;
}

/* ═══ 칸 하나 ═══ */
function vField(scope, key, title, hint, opts){
  opts = opts || {};
  const m = /^(\S+)\s(.+)$/.exec(title) || [0, '', title];
  const val = (DOC[scope] || {})[key] || '';
  const gid = scope + '.' + key, g = opts.guide;
  const gHtml = g && OPEN_GUIDES[gid] ? `<div class="pj-guide"><div><div class="lab">쓸 것</div><ul>${g[0].map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      ${g[1] && g[1].length ? `<div class="ex"><div class="lab">예시${opts.exNote ? ' · ' + esc(opts.exNote) : ''}</div>${g[1].map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}</div>` : '';
  return `<div class="pj-card"><div class="pj-f-head"><span class="n">${esc(m[1].replace(/\.$/, ''))}</span><h3>${esc(m[2])}</h3>
      <span class="cnt" data-cnt="${gid}">${val.length ? val.length + '자' : ''}</span>
      ${g ? `<button class="pj-guide-btn" data-guide="${gid}">${OPEN_GUIDES[gid] ? '안내 접기' : '쓸 것과 예시'}</button>` : ''}</div>
    ${hint ? `<div class="pj-hint">${esc(hint)}</div>` : ''}${opts.before || ''}
    <textarea class="pj-ta ${opts.tall ? 'tall' : ''}" data-scope="${scope}" data-key="${key}" placeholder="${esc(opts.ph || '')}">${esc(val)}</textarea>${scope === 'plan' ? vFigEdit(key) : ''}${gHtml}</div>`;
}

/* ═══ 탐구 계획서 ═══ */
function vPlan(){
  const meta = `<div class="pj-card"><div class="pj-meta">
      <div><label>주제 분야</label><div class="pj-chips">${P.TOPICS.map(t => `<button data-field="${esc(t[0])}" class="${DOC.field === t[0] ? 'on' : ''}">${esc(t[0])}</button>`).join('')}</div></div>
      <div><label>팀원 (팀이면 학번과 이름)</label><input class="pj-in" data-top="team" value="${esc(DOC.team)}" placeholder="개인이면 비워 둠"></div></div></div>`;
  const methodPick = `<div class="pj-chips" style="margin-bottom:10px">${KIND_NAMES.map((k, i) => `<button data-kind="${i + 1}" class="${DOC.kind === i + 1 ? 'on' : ''}">${i + 1} ${esc(k)}</button>`).join('')}</div>`;
  const cards = PLAN_FIELDS.map(([key, box]) => vField('plan', key, box[0], box[1], {
    guide: P.GUIDE[box[0]], tall: key === 'method', before: key === 'method' ? methodPick : '', exNote: P.GUIDE_EX_TOPIC})).join('');
  return `<div class="pj-head"><div><h1>탐구 보고서</h1><p>${esc(P.SHEET_WHEN)}</p></div>
      <div class="acts"><button class="pj-btn ghost" data-act="preview">미리 보기</button><button class="pj-btn ghost" data-act="print">인쇄 · PDF 저장</button>
      <button class="pj-btn" data-act="publish">${DOC.publishedAt ? '제출 취소' : '제출하기'}</button></div></div>
    ${DOC.publishedAt ? '<div class="pj-note">제출함 · 선생님이 볼 수 있음. 고치면 제출한 글도 같이 바뀜</div>' : ''}${meta}${cards}${vSlidesEdit()}`;
}

/* ═══ 읽기 전용 글 (미리 보기 · 제출 현황 · 인쇄) ═══ */
function vOutItems(items, cellId){
  return (items || []).map((it, ix) => {
    if(it.kind === 'stream') return `<pre${it.a === 'stderr' ? ' class="err"' : ''}>${esc(it.b)}</pre>`;
    if(it.kind === 'image') return `<img src="data:${esc(it.b || 'image/png')};base64,${esc(it.a)}" alt="실행 결과 그림">` + (cellId ? `<div class="pj-tofig">이 그림을 탐구 보고서에 넣기
      <button data-tofig="${cellId}:${ix}:method">5 탐구 방법</button><button data-tofig="${cellId}:${ix}:result">6 결과 및 내 생각 정리</button></div>` : '');
    if(it.kind === 'html' || it.kind === 'uhtml') return `<div>${sanitize(it.a)}</div>`;
    if(it.kind === 'text' || it.kind === 'md') return `<pre>${esc(it.a)}</pre>`;
    if(it.kind === 'error'){ let j = {}; try { j = JSON.parse(it.a); } catch(e){ j = {tb: it.a}; }
      return `<pre class="err">${esc(String(j.tb || j.evalue || '').split('\n').slice(-6).join('\n'))}</pre>${j.hint ? `<pre class="hint">${esc(j.hint)}</pre>` : ''}`; }
    return '';
  }).join('');
}
function sanitize(html){
  const doc = new DOMParser().parseFromString('<div>' + String(html || '') + '</div>', 'text/html');
  doc.querySelectorAll('script,iframe,object,embed,link,meta,style,form,input,button,textarea,select').forEach(n => n.remove());
  doc.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => {
    if(/^on/i.test(a.name) || /^\s*(javascript|data):/i.test(a.value) || a.name === 'style') n.removeAttribute(a.name); }));
  return doc.body.firstChild ? doc.body.firstChild.innerHTML : '';
}
function vDoc(d, who){
  const tx = (s, k) => (s || '').trim() ? `<div class="tx">${esc(s)}</div>` : ((d.figs || {})[k] || []).length ? '' : '<div class="none">아직 쓰지 않음</div>';
  const kind = d.kind ? KIND_NAMES[d.kind - 1] : '';
  const plan = d.plan || {};
  const cells = (d.cells || []).filter(c => (c.source || '').trim());
  return `<div class="pj-doc"><h1>${esc(plan.topic || '제목 없음')}</h1>
    <div class="by">${esc(who)}${d.team ? ' · 팀원 ' + esc(d.team) : ''}${kind ? ' · 방법 ' + d.kind + ' ' + esc(kind) : ''}${d.field ? ' · ' + esc(d.field) : ''}</div>
    ${PLAN_FIELDS.filter(([k]) => k !== 'topic' && (k !== 'extra' || (plan.extra || '').trim())).map(([k, b]) => `<h2>${esc(b[0])}</h2>${tx(plan[k], k)}${vFigShow(d, k)}`).join('')}
    ${d.slides && d.slides.url ? `<h2 class="part">발표자료</h2><div class="pj-file"><a href="${esc(d.slides.url)}" target="_blank" rel="noopener">${esc(d.slides.name)}</a><span>${fileSize(d.slides.size || 0)} · ${when(d.slides.at)} 올림</span></div>` : ''}
    ${d.useCode && cells.length ? `<h2 class="part">코드</h2>${cells.map(c => c.type === 'text' ? `<div class="tx" style="margin-top:12px">${esc(c.source)}</div>`
      : `<div class="code">${esc(c.source)}</div><div class="pj-out">${vOutItems(c.out)}</div>`).join('')}` : ''}</div>`;
}
function openSheet(html){
  $('#pj-modal').innerHTML = `<div class="pj-ov" data-act="close-ov"><div class="pj-sheet"><button class="x" data-act="close-ov">✕</button>${html}</div></div>`;
}

/* ═══ 제출 현황 (선생님만) — 반 명단(students/{반})에 학생 글을 붙여 누가 냈는지 한 표로 ═══ */
let GAL = null, ROSTER = null;
function vGallery(){
  return `<div class="pj-head"><div><h1>제출 현황</h1><p>이름을 누르면 그 학생의 탐구 보고서가 열림</p></div>
      <div class="acts"><button class="pj-btn ghost" data-act="tc-reload">새로 고침</button></div></div>
    <div class="pj-chips" style="margin-bottom:14px">${AI_CLASSES.map(c => `<button data-tccls="${c.id}" class="${c.id === TC_CLS ? 'on' : ''}">${esc(c.label)}</button>`).join('')}</div>
    <div id="pj-gal"><div class="pj-empty">불러오는 중…</div></div>`;
}
function drawGallery(){
  const box = $('#pj-gal'); if(!box || !GAL) return;
  const docs = GAL[TC_CLS] || {}, names = ROSTER[TC_CLS] || {};
  const nums = [...new Set([...Object.keys(names), ...Object.keys(docs)])].filter(n => n !== 'test').sort((a, b) => a.localeCompare(b, 'ko', {numeric: true}));
  const st = n => !docs[n] ? 0 : docs[n].publishedAt ? 2 : 1;
  const cnt = [0, 1, 2].map(k => nums.filter(n => st(n) === k).length);
  const LAB = ['안 씀', '쓰는 중', '제출함'];
  box.innerHTML = `<div class="pj-stat"><div><b>${cnt[2]}</b>제출함</div><div><b>${cnt[1]}</b>쓰는 중</div><div><b>${cnt[0]}</b>안 씀</div><div><b>${nums.length}</b>전체</div></div>
    ${nums.length ? `<table class="pj-table pj-sub"><thead><tr><th>학번</th><th>이름</th><th>상태</th><th>탐구 주제</th><th>탐구 방법</th><th>주제 분야</th><th>발표자료</th><th>제출 시각</th><th>마지막 저장</th></tr></thead>
    ${nums.map(n => { const d = docs[n], p = d ? (d.plan || {}) : {}, k = st(n), nm = names[n] || (d && d.name) || '';
      return `<tr class="s${k}" ${d ? `data-open="${esc(n)}"` : ''}><td>${esc(n)}</td><td>${d ? `<button class="pj-name" data-open="${esc(n)}">${esc(nm)}</button>` : esc(nm)}</td>
        <td><span class="pj-st s${k}">${LAB[k]}</span></td><td>${esc(p.topic || '')}</td><td>${d && d.kind ? d.kind + ' ' + esc(KIND_NAMES[d.kind - 1]) : ''}</td><td>${esc(d ? d.field || '' : '')}</td>
        <td>${d && d.slides && d.slides.url ? `<a class="pj-dl" href="${esc(d.slides.url)}" target="_blank" rel="noopener" title="${esc(d.slides.name)}">파일 받기</a>` : ''}</td>
        <td>${d ? when(d.publishedAt) : ''}</td><td>${d ? when(d.updatedAt) : ''}</td></tr>`; }).join('')}</table>`
    : '<div class="pj-empty"><b>명단을 찾지 못함</b></div>'}`;
}
async function loadGallery(){
  const box = $('#pj-gal'); if(!box || !TEACHER) return;
  try {
    const cids = AI_CLASSES.map(c => c.id);
    const [subs, sts] = await withTimeout(Promise.all([
      Promise.all(cids.map(c => db.ref(`aiactivity/submissions/${c}/project`).get())),
      Promise.all(cids.map(c => db.ref(`students/${c}`).get()))]), 15000, '불러오기');
    GAL = {}; ROSTER = {};
    cids.forEach((c, i) => { GAL[c] = subs[i].val() || {}; const v = sts[i].val() || {}; ROSTER[c] = {}; Object.keys(v).forEach(n => { ROSTER[c][n] = (v[n] && v[n].name) || ''; }); });
    drawGallery();
  } catch(e){ box.innerHTML = `<div class="pj-empty"><b>불러오지 못함</b>${esc(e.message)}</div>`; }
}

/* ═══ 코딩 (선택) — 수업앱 노트북과 같은 파이썬 엔진 ═══ */
let W = null, seq = 0, cbs = {}, runOuts = {}, pyState = 'off', pyMsg = '', chain = Promise.resolve(), execN = 0, CMS = {}, FILES = [];
function worker(){
  if(W) return W;
  W = new Worker('js/notebook-worker.js?v=proj-20261223');
  W.onmessage = e => { const m = e.data || {};
    if(m.type === 'status'){ pyMsg = m.text || ''; drawPy(); return; }
    if(m.type === 'out'){ const c = runOuts[m.id]; if(c){ if(m.kind === 'clear') c.out = []; else c.out.push({kind: m.kind, a: m.a, b: m.b}); drawOut(c); } return; }
    if(m.type === 'request-input'){ W.postMessage({type: 'input-reply', value: window.prompt(m.prompt || '입력') }); return; }
    if(m.type === 'download'){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([m.bytes])); a.download = m.name || 'file'; a.click(); return; }
    if(m.id && cbs[m.id]){ const f = cbs[m.id]; delete cbs[m.id]; f(m); } };
  W.onerror = () => { pyState = 'off'; pyMsg = '파이썬을 불러오지 못함 · 인터넷 연결 확인'; drawPy(); };
  return W;
}
function call(msg, transfer){ return new Promise(r => { const i = ++seq; cbs[i] = r; const {_cell, ...rest} = msg; if(_cell) runOuts[i] = _cell; worker().postMessage({...rest, id: i}, transfer || []); }); }
function drawPy(){
  const el = $('#pj-py'); if(!el) return;
  el.className = 'st ' + (pyState === 'ready' ? 'ready' : pyState === 'busy' ? 'busy' : '');
  el.innerHTML = `<i></i>${esc(pyMsg || (pyState === 'ready' ? '파이썬 준비됨' : pyState === 'busy' ? '실행 중…' : '파이썬 꺼져 있음 · ▶ 를 누르면 켜짐 (처음 약 20초)'))}`;
}
async function ensurePy(){
  if(pyState === 'ready' || pyState === 'busy') return;
  pyState = 'busy'; pyMsg = '파이썬 불러오는 중… (처음 약 20초)'; drawPy();
  const r = await call({action: 'preload'});
  pyState = r.ok ? 'ready' : 'off'; pyMsg = r.ok ? '' : '파이썬을 불러오지 못함'; drawPy();
}
function drawOut(c){ const el = $(`.pj-cell[data-id="${c.id}"] .pj-out`); if(el) el.innerHTML = vOutItems(c.out, c.id); }
function runCell(id){
  const c = DOC.cells.find(x => x.id === id); if(!c || c.type !== 'code') return chain;
  chain = chain.then(async () => {
    await ensurePy(); if(pyState === 'off') return;
    const btn = $(`.pj-cell[data-id="${id}"] .pj-run`), cnt = $(`.pj-cell[data-id="${id}"] .cnt`);
    c.out = []; drawOut(c); if(btn) btn.classList.add('busy'); pyState = 'busy'; drawPy();
    await call({action: 'run', code: c.source, cellId: id, _cell: c}); pyState = 'ready'; pyMsg = ''; drawPy();
    if(btn) btn.classList.remove('busy'); if(cnt) cnt.textContent = '[' + (++execN) + ']';
    scheduleSave();
  });
  return chain;
}
function stopPy(){ if(W){ W.terminate(); W = null; } cbs = {}; runOuts = {}; chain = Promise.resolve(); pyState = 'off'; pyMsg = ''; FILES = []; $$('.pj-run.busy').forEach(b => b.classList.remove('busy')); drawPy(); drawFiles(); }
async function uploadFiles(list){
  await ensurePy(); if(pyState === 'off') return;
  for(const f of list){ const buf = await f.arrayBuffer(); const r = await call({action: 'fs-write', path: '/content/' + f.name, bytes: buf}, [buf]);
    if(r.ok){ if(!FILES.includes(f.name)) FILES.push(f.name); } else toast(f.name + ' 올리지 못함'); }
  drawFiles(); toast('파일을 올림 · 코드에서 파일 이름으로 읽기');
}
function drawFiles(){ const el = $('#pj-files'); if(el) el.innerHTML = FILES.length ? '올린 파일 ' + FILES.map(f => `<code>${esc(f)}</code>`).join('') + ' · 새로 고치면 다시 올려야 함' : ''; }
const STARTER = [
  ['text', '코드로 할 일을 한 줄로 적기 (예: 데이터를 불러와 상관계수를 구한다)'],
  ['code', "# 필요한 도구 불러오기\nimport pandas as pd\nimport matplotlib.pyplot as plt"],
  ['code', "# [파일 올리기]로 CSV 를 올린 뒤, 파일 이름을 바꿔 실행\ndf = pd.read_csv('내파일.csv')\ndf.head()"],
];
function vCell(c){
  return `<div class="pj-cell" data-id="${c.id}">
    <div class="gut">${c.type === 'code' ? `<button class="pj-run" data-run="${c.id}" title="실행 (Shift+Enter)">▶</button><span class="cnt"></span>` : ''}</div>
    <div class="box">${c.type === 'code' ? `<textarea class="pj-cm" data-cm="${c.id}">${esc(c.source)}</textarea><div class="pj-out">${vOutItems(c.out, c.id)}</div>`
      : `<textarea class="pj-textcell" data-cell="${c.id}" placeholder="글 (설명, 해석, 메모)">${esc(c.source)}</textarea>`}</div>
    <div class="tools"><button data-mv="${c.id}" data-d="-1" title="위로">↑</button><button data-mv="${c.id}" data-d="1" title="아래로">↓</button><button data-del="${c.id}" title="지우기">✕</button></div></div>`;
}
function vCode(){
  const needs = DOC.kind === 1 || DOC.kind === 2;
  const head = `<div class="pj-head"><div><h1>코딩 <span style="font-size:16px;color:var(--ink3);font-weight:600">선택</span></h1>
      <p>${needs ? '방법 ' + DOC.kind + ' 은 코드가 필요함' : '방법 3, 4 는 코드 없이도 됨'} · 수업앱 노트북과 같은 방식</p></div></div>
    <div class="pj-card"><div class="pj-switch"><button class="tg ${DOC.useCode ? 'on' : ''}" data-act="toggle-code" aria-label="코딩 사용"></button>
      <div><b>이 프로젝트에서 코드 사용</b><div class="pj-hint" style="margin:0">끄면 제출한 글에 코드가 보이지 않음 (쓴 코드는 지워지지 않음)</div></div></div></div>`;
  if(!DOC.useCode) return head;
  return `${head}<div class="pj-nb-bar"><button class="pj-btn sm" data-act="run-all">▶ 모두 실행</button><button class="pj-btn ghost sm" data-act="stop">■ 멈추고 다시 시작</button>
      <label class="pj-btn ghost sm" style="cursor:pointer">파일 올리기<input type="file" id="pj-file" multiple hidden></label>
      <span class="st" id="pj-py"></span><div class="pj-files" id="pj-files"></div></div>
    <div class="pj-note">${esc(P.AI_LEAD)} · 생성형 인공지능으로 만든 코드도 발표 때 무슨 역할인지 설명할 수 있어야 함</div>
    <div id="pj-cells">${DOC.cells.map(vCell).join('')}</div>
    <div class="pj-add"><button data-add="code">+ 코드</button><button data-add="text">+ 글</button>${DOC.cells.length ? '' : '<button data-act="starter">예시 셀 넣기</button>'}</div>`;
}
function mountCMs(){
  $$('textarea.pj-cm').forEach(ta => {
    const id = ta.dataset.cm, c = DOC.cells.find(x => x.id === id); if(!c) return;
    const cm = CodeMirror.fromTextArea(ta, {mode: 'python', lineNumbers: true, indentUnit: 4, tabSize: 4, matchBrackets: true, autoCloseBrackets: true, viewportMargin: Infinity,
      extraKeys: {'Shift-Enter': () => runCell(id), 'Ctrl-Enter': () => runCell(id), Tab: m => m.somethingSelected() ? m.indentSelection('add') : m.replaceSelection('    ', 'end')}});
    cm.on('change', () => { c.source = cm.getValue(); scheduleSave(); });
    CMS[id] = cm;
  });
  drawPy(); drawFiles();
}
function destroyCMs(){ Object.values(CMS).forEach(cm => { try { cm.toTextArea(); } catch(e){} }); CMS = {}; }

/* ═══ 시작 · 이벤트 ═══ */
async function start(){
  $('#pj-root').innerHTML = vShell('<div class="pj-empty">불러오는 중…</div>');
  try { const s = await withTimeout(db.ref(docPath()).get(), 15000, '불러오기'); DOC = normDoc(s.val()); }
  catch(e){ $('#pj-root').innerHTML = vShell(`<div class="pj-empty"><b>불러오지 못함</b>${esc(e.message)} · 새로 고침</div>`); return; }
  render();
}
function publish(){
  if(DOC.publishedAt){ if(!confirm('제출을 취소할까요?')) return; DOC.publishedAt = 0; }
  else {
    if(!((DOC.plan.topic || '').trim())){ toast('탐구 주제를 먼저 쓰기'); return; }
    if(!confirm('선생님께 제출할까요? 제출한 뒤에도 고칠 수 있습니다.')) return; DOC.publishedAt = Date.now();
  }
  saveNow().then(() => { toast(DOC.publishedAt ? '제출함' : '제출을 취소함'); render(); });
}
document.addEventListener('click', e => {
  if(e.target.closest('a')) return;                       // 파일 받기 같은 링크는 그대로 열림
  const t = e.target.closest('button, [data-act], [data-open]'); if(!t) return;
  const d = t.dataset;
  if(d.cls){ LOGIN_CLS = d.cls; $$('.pj-seg button').forEach(b => b.classList.toggle('on', b.dataset.cls === LOGIN_CLS)); return; }
  if(d.tab){ TAB = d.tab; render(); return; }
  if(d.kind && DOC){ DOC.kind = +d.kind; if((DOC.kind === 1 || DOC.kind === 2) && !DOC.cells.length) DOC.useCode = true; scheduleSave(); render(); toast('방법 ' + d.kind + ' ' + KIND_NAMES[d.kind - 1]); return; }
  if(d.field){ DOC.field = DOC.field === d.field ? '' : d.field; scheduleSave(); $$('[data-field]').forEach(b => b.classList.toggle('on', b.dataset.field === DOC.field)); return; }
  if(d.guide){ OPEN_GUIDES[d.guide] = !OPEN_GUIDES[d.guide]; const y = window.scrollY; render(); window.scrollTo(0, y); return; }
  if(d.figdel && DOC){ if(!confirm('이 그림을 지울까요?')) return; Object.keys(DOC.figs).forEach(k => { const f = DOC.figs[k].find(x => x.id === d.figdel); if(f){ dropFile(f.path); DOC.figs[k] = DOC.figs[k].filter(x => x !== f); } });
    scheduleSave(); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
  if(d.tofig && DOC){ const [cid, ix, key] = d.tofig.split(':'), c = DOC.cells.find(x => x.id === cid), it = c && c.out[+ix]; if(!it || it.kind !== 'image') return;
    fetch(`data:${it.b || 'image/png'};base64,${it.a}`).then(r => r.blob()).then(b => addFigs(key, [b])); return; }
  if(d.run){ runCell(d.run); return; }
  if(d.add){ DOC.cells.push({id: uid(), type: d.add, source: '', out: []}); scheduleSave(); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
  if(d.del){ if(!confirm('이 셀을 지울까요?')) return; DOC.cells = DOC.cells.filter(c => c.id !== d.del); scheduleSave(); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
  if(d.mv){ const i = DOC.cells.findIndex(c => c.id === d.mv), j = i + (+d.d); if(j < 0 || j >= DOC.cells.length) return;
    [DOC.cells[i], DOC.cells[j]] = [DOC.cells[j], DOC.cells[i]]; scheduleSave(); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
  if(d.tccls){ TC_CLS = d.tccls; $$('[data-tccls]').forEach(b => b.classList.toggle('on', b.dataset.tccls === TC_CLS)); drawGallery(); return; }
  if(d.open != null && GAL){ const g = (GAL[TC_CLS] || {})[d.open]; if(g) openSheet(vDoc(g, `${TC_CLS} · ${d.open} ${(ROSTER[TC_CLS] || {})[d.open] || g.name || ''}`)
      + '<div style="margin-top:18px"><button class="pj-btn ghost" data-act="print-open">인쇄 · PDF 저장</button></div>'); return; }
  switch(d.act){
    case 'hub': (async () => { if(USER && saveState !== 'ok') await saveNow(); location.href = 'inquiry.html'; })(); break;     // 저장을 끝낸 뒤 「인공지능 기초 탐구」 처음 화면으로
    case 'logout': if(USER && saveState !== 'ok') saveNow(); sessionStorage.removeItem('projUser'); sessionStorage.removeItem('projTeacher'); USER = null; TEACHER = false; DOC = null; GAL = null; stopPy(); TAB = 'home';
      if(sessionStorage.getItem('session')){ location.href = 'index.html'; break; }     // 수업앱에서 넘어왔으면 수업앱으로 돌아감
      render(); break;
    case 'tc-mode': LOGIN_TC = !LOGIN_TC; render(); break;
    case 'tc-reload': $('#pj-gal').innerHTML = '<div class="pj-empty">불러오는 중…</div>'; loadGallery(); break;
    case 'print-open': printDoc($('.pj-sheet .pj-doc').outerHTML); break;
    case 'preview': openSheet(vDoc(DOC, `${USER.classId} · ${USER.number} ${USER.name}`)); break;
    case 'print': printDoc(vDoc(DOC, `${USER.classId} · ${USER.number} ${USER.name}`)); break;
    case 'slides-del': if(DOC.slides && confirm('발표자료를 지울까요?')){ dropFile(DOC.slides.path); DOC.slides = null; scheduleSave(); const y = window.scrollY; render(); window.scrollTo(0, y); } break;
    case 'publish': publish(); break;
    case 'close-ov': if(e.target === t) $('#pj-modal').innerHTML = ''; break;
    case 'toggle-code': DOC.useCode = !DOC.useCode; scheduleSave(); render(); break;
    case 'run-all': DOC.cells.filter(c => c.type === 'code').forEach(c => runCell(c.id)); break;
    case 'stop': stopPy(); toast('파이썬을 멈춤 · 변수와 올린 파일이 지워짐'); break;
    case 'starter': DOC.cells = STARTER.map(s => ({id: uid(), type: s[0], source: s[1], out: []})); scheduleSave(); render(); break;
  }
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset || {};
  if(d.scope && DOC){ DOC[d.scope][d.key] = t.value; grow(t); scheduleSave();
    const c = $(`[data-cnt="${d.scope}.${d.key}"]`); if(c) c.textContent = t.value.length ? t.value.length + '자' : ''; }
  else if(d.top && DOC){ DOC[d.top] = t.value; scheduleSave(); }
  else if(d.cap && DOC){ Object.values(DOC.figs).forEach(a => a.forEach(f => { if(f.id === d.cap) f.cap = t.value; })); scheduleSave(); }
  else if(d.cell && DOC){ const c = DOC.cells.find(x => x.id === d.cell); if(c){ c.source = t.value; grow(t); scheduleSave(); } }
});
document.addEventListener('change', e => { const t = e.target; if(!t.files || !t.files.length) return;
  if(t.id === 'pj-file') uploadFiles([...t.files]);
  else if(t.dataset.figin && DOC) addFigs(t.dataset.figin, [...t.files]);
  else if(t.id === 'pj-slides' && DOC) setSlides(t.files[0]);
  t.value = ''; });
document.addEventListener('paste', e => { const t = e.target, d = t.dataset || {};
  if(!DOC || d.scope !== 'plan' || !FIG_KEYS.includes(d.key)) return;
  const imgs = [...(e.clipboardData ? e.clipboardData.files : [])].filter(f => /^image\//.test(f.type));
  if(imgs.length){ e.preventDefault(); addFigs(d.key, imgs); } });
document.addEventListener('submit', e => { if(e.target.id === 'pj-login'){ e.preventDefault(); LOGIN_TC ? doTeacherLogin() : doLogin(); } });
document.addEventListener('keydown', e => { if(e.key === 'Escape') $('#pj-modal').innerHTML = ''; });

(function init(){
  const r = restoreUser();
  if(r.user){ USER = {number: String(r.user.number), name: r.user.name || '', classId: r.user.classId}; start(); }
  else if(r.teacher){ TEACHER = true; TAB = 'gallery'; render(); }
  else render();
})();
})();
