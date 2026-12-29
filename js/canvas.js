/* canvas.html — 오렌지 (2026-12-29. 처음 이름은 「기계학습 캔버스」였고 그날 밤 선생님이 「명칭 바꿔 오렌지로」. 실제 Orange3 가 아니라 직접 만든 한글판입니다)
   선생님 「오렌지3를 다시 보고 제대로 분석해서 … 한글 버젼으로. 우리가 필요한 기능만 선정해서」
   Orange3 처럼 위젯을 캔버스에 놓고 선으로 이어 데이터 → 전처리 → 모델 → 평가 흐름을 만듭니다. 코드는 쓰지 않습니다.
   · 위젯: js/canvas-widgets.js · 계산: js/canvas-ml.js (scikit-learn 과 견준 검산 verify/canvas-ml-check.py)
   · 저장: 이 컴퓨터(localStorage)와, 로그인했으면 aiactivity/submissions/{반}/canvas/{학번} = {flow, log, updatedAt} (글자로 저장)
     log 는 「성능 평가」 결과가 바뀔 때마다 남는 기록입니다 (어떤 데이터, 속성, 모델, 설정으로 어떤 점수가 나왔는지 — 세특 근거)
   · 로그인 화면은 없습니다. 수업앱이나 심화 탐구 화면에서 넘어오면 그 로그인을 이어 씁니다 (sessionStorage 를 읽기만 함). */
(function(){
'use strict';
const {W, CATS, esc} = CW;
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const NW = 116, CX = 58, CY = 36, PR = 40, PGAP = 20;       // 위젯 상자 너비, 동그라미 중심, 연결점까지 거리, 연결점 간격
const COLOR = {data: '#F2A33A', prep: '#EE8A5B', feat: '#DE5C7C', model: '#A96BE0', eval: '#2AA39C'};

let USER = null, FLOW = {nodes: [], links: [], seq: 1}, LOG = [], RES = {}, INP = {}, SEL = null, OPEN = null, saveTimer = null, saveState = 'ok', UNDO = [], noClick = false;
const TABLES = {}, LOADING = {};
let db = null;
try { firebase.initializeApp(FIREBASE_CONFIG); db = firebase.database(); } catch(e){}
function withTimeout(p, ms, label){ return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error((label || '요청') + ' 시간이 초과되었습니다')), ms))]); }
function toast(msg, undoable){ const d = document.createElement('div'); d.textContent = msg;
  if(undoable){ const b = document.createElement('button'); b.textContent = '되돌리기'; b.dataset.act = 'undo'; d.appendChild(b); }
  $('#cv-toast').appendChild(d); setTimeout(() => d.remove(), undoable ? 7000 : 2600); }

/* ═══ 계산: 선을 따라 앞에서 뒤로 ═══ */
const node = id => FLOW.nodes.find(n => n.id === id);
const ctx = {
  getTable(id){ if(TABLES[id]) return TABLES[id]; const d = CW.DATASETS.find(x => x.id === id); if(!d || LOADING[id]) return null; LOADING[id] = true;
    fetch(d.file).then(r => { if(!r.ok) throw new Error(r.status); return r.text(); }).then(t => { TABLES[id] = CML.tableFromCSV(t, d.name); compute(); })
      .catch(() => { toast(d.name + ' 데이터를 불러오지 못함'); }).finally(() => { LOADING[id] = false; }); return null; },
  curOut: (n, port) => ((RES[n.id] || {}).out || {})[port], curIn: (n, port) => (INP[n.id] || {})[port],
};
function order(){
  const deg = {}, out = []; FLOW.nodes.forEach(n => { deg[n.id] = 0; }); FLOW.links.forEach(l => { deg[l.b[0]]++; });
  const q = FLOW.nodes.filter(n => !deg[n.id]).map(n => n.id);
  while(q.length){ const id = q.shift(); out.push(id); FLOW.links.filter(l => l.a[0] === id).forEach(l => { if(--deg[l.b[0]] === 0) q.push(l.b[0]); }); }
  return out;
}
function compute(){
  RES = {}; INP = {};
  order().forEach(id => { const n = node(id), d = W[n.type], inp = {};
    d.ins.forEach(p => { const vs = FLOW.links.filter(l => l.b[0] === id && l.b[1] === p.id).map(l => ((RES[l.a[0]] || {}).out || {})[l.a[1]]).filter(v => v != null); inp[p.id] = p.multi ? vs : (vs[0] == null ? null : vs[0]); });
    INP[id] = inp;
    try { RES[id] = d.run(inp, n.s, ctx) || {out: {}}; RES[id].out = RES[id].out || {}; } catch(e){ RES[id] = {out: {}, warn: e.message}; } });
  drawInfo(); if(OPEN) drawWin(true); scheduleSave();
}

/* ═══ 캔버스 그리기 ═══ */
const portXY = (n, side, i, cnt) => [n.x + CX + (side === 'in' ? -PR : PR), n.y + CY + (i - (cnt - 1) / 2) * PGAP];
function linkPath(a, b){ const dx = Math.max(40, Math.abs(b[0] - a[0]) / 2); return `M${a[0]},${a[1]} C${a[0] + dx},${a[1]} ${b[0] - dx},${b[1]} ${b[0]},${b[1]}`; }
function linkEnds(l){ const A = node(l.a[0]), B = node(l.b[0]), da = W[A.type], dbb = W[B.type];
  return [portXY(A, 'out', da.outs.findIndex(p => p.id === l.a[1]), da.outs.length), portXY(B, 'in', dbb.ins.findIndex(p => p.id === l.b[1]), dbb.ins.length)]; }
function drawLinks(){
  $('#cv-links').innerHTML = FLOW.links.map(l => { const [a, b] = linkEnds(l), d = linkPath(a, b), da = W[node(l.a[0]).type], db2 = W[node(l.b[0]).type], A = da.outs.find(p => p.id === l.a[1]), B = db2.ins.find(p => p.id === l.b[1]);
    const lab = [da.outs.filter(p => p.kind === A.kind).length > 1 ? A.name : '', db2.ins.filter(p => p.kind === B.kind).length > 1 ? B.name : ''].filter(Boolean).join(' → ');   // 어느 연결점인지 헷갈릴 때만 이름표
    const on = SEL === l.id, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    return `<g class="cv-link ${on ? 'on' : ''}" data-link="${l.id}"><path class="hit" d="${d}"/><path class="ln" d="${d}"/><text x="${mx}" y="${my - (on ? 20 : 7)}" text-anchor="middle">${esc(lab)}</text>
      ${on ? `<g class="cv-linkx" data-act="del-sel" transform="translate(${mx},${my})"><title>이 선 지우기</title><circle r="12"/><path d="M-4.5,-4.5 L4.5,4.5 M4.5,-4.5 L-4.5,4.5"/></g>` : ''}</g>`; }).join('') + '<path id="cv-temp" class="ln temp" d=""/>';
}
function drawNodes(){
  $('#cv-nodes').innerHTML = FLOW.nodes.map(n => { const d = W[n.type];
    return `<div class="cv-node ${SEL === n.id ? 'on' : ''}" data-node="${n.id}" style="left:${n.x}px;top:${n.y}px">
      <div class="circ" style="--c:${COLOR[d.cat]}"><span>${d.icon}</span></div><button class="cv-x" data-act="del-node" data-id="${n.id}" title="이 위젯 지우기">✕</button>
      ${d.ins.map((p, i) => `<i class="cv-port in k-${p.kind}" data-port="${p.id}" data-kind="${p.kind}" style="top:${CY + (i - (d.ins.length - 1) / 2) * PGAP}px"><b>${esc(p.name)}</b></i>`).join('')}
      ${d.outs.map((p, i) => `<i class="cv-port out k-${p.kind}" data-port="${p.id}" data-kind="${p.kind}" style="top:${CY + (i - (d.outs.length - 1) / 2) * PGAP}px"><b>${esc(p.name)}</b></i>`).join('')}
      <div class="nm">${esc(n.s.name || d.name)}</div><div class="inf"></div></div>`; }).join('');
  drawInfo();
  $('#cv-empty').hidden = FLOW.nodes.length > 0;
}
function drawInfo(){ FLOW.nodes.forEach(n => { const el = $(`.cv-node[data-node="${n.id}"]`); if(!el) return; const r = RES[n.id] || {};
  $('.inf', el).textContent = r.warn || r.info || ''; $('.inf', el).classList.toggle('warn', !!r.warn); $('.nm', el).textContent = n.s.name || W[n.type].name; }); syncSel(); }
/* 고른 것에 맞춰 위젯 테두리, 위 줄의 단추, 아래 안내 줄을 바꿉니다 */
function syncSel(){
  $$('.cv-node').forEach(x => x.classList.toggle('on', x.dataset.node === SEL));
  const n = SEL && node(SEL), l = SEL && FLOW.links.find(x => x.id === SEL), nm = id => { const m = node(id); return esc(m.s.name || W[m.type].name); };
  const b = $('#cv-delsel'), u = $('#cv-undo'), h = $('#cv-hint'); if(b) b.classList.toggle('off', !n && !l); if(u) u.classList.toggle('off', !UNDO.length); if(!h) return;
  h.classList.toggle('sel', !!(n || l));
  h.innerHTML = n ? `<b class="what">「${nm(n.id)}」 위젯을 고름</b><button class="cv-btn sm" data-act="open-sel">창 열기</button><button class="cv-btn sm danger" data-act="del-sel">이 위젯 지우기</button><span class="dim">위젯 위의 ✕ 나 Delete 키로도 지워짐</span>`
    : l ? `<b class="what">선을 고름: 「${nm(l.a[0])}」 → 「${nm(l.b[0])}」</b><button class="cv-btn sm danger" data-act="del-sel">이 선 지우기</button><span class="dim">선 위의 ✕ 나 Delete 키로도 지워짐</span>`
    : `<span><b>놓기</b>왼쪽 위젯을 끌어다 놓거나 누르기</span><span><b>잇기</b>위젯 오른쪽 점에서 끌어 다른 위젯에 놓기</span><span><b>열기</b>위젯을 두 번 누르기</span><span><b>지우기</b>위젯이나 선을 누른 뒤 ✕</span>`;
}
function drawAll(){ drawNodes(); drawLinks(); }

/* ═══ 위젯 창 ═══ */
function drawWin(keep){
  const box = $('#cv-win'), n = OPEN && node(OPEN); if(!n){ box.hidden = true; OPEN = null; return; }
  const d = W[n.type], r = RES[n.id] || {out: {}}, body = $('.bd', box), y = keep && body ? body.scrollTop : 0;
  box.hidden = false;
  box.innerHTML = `<div class="hd" style="--c:${COLOR[d.cat]}"><span class="ic">${d.icon}</span><b>${esc(n.s.name || d.name)}${d.en ? `<small>${d.en}</small>` : ''}</b><button class="del" data-act="win-del">위젯 지우기</button><button data-act="win-close" title="닫기">✕</button></div>
    <div class="bd">${d.view(n, INP[n.id] || {}, r, ctx)}${r.warn && n.type !== 'linreg' ? `<div class="cw-warn">${esc(r.warn)}</div>` : ''}</div>`;
  $('.bd', box).scrollTop = y;
}
function act(name, v){ const n = node(OPEN); if(!n || !W[n.type].act) return; W[n.type].act(n, name, v, ctx); compute(); drawWin(true); }

/* ═══ 흐름 바꾸기 ═══ */
function addNode(type, at){   // at 이 있으면 끌어다 놓은 자리(동그라미 가운데), 없으면 고른 위젯 오른쪽의 빈자리
  const d = W[type], s = node(SEL); let x = s ? s.x + 170 : 70, y = s ? s.y : 60;
  const taken = (px, py) => FLOW.nodes.some(n => Math.abs(n.x - px) < 120 && Math.abs(n.y - py) < 100);
  if(at){ x = Math.max(0, Math.min(2600 - NW, Math.round(at[0] - CX))); y = Math.max(0, Math.min(1500 - 110, Math.round(at[1] - CY))); }
  else while(taken(x, y)){ y += 120; if(y > 900){ y = 60; x += 170; } }
  const n = {id: 'n' + (FLOW.seq++), type, x, y, s: JSON.parse(JSON.stringify(d.init))}; FLOW.nodes.push(n); SEL = n.id; compute(); drawAll();
  const st = $('#cv-stagewrap'); if(!at && (x + NW > st.scrollLeft + st.clientWidth || y + 110 > st.scrollTop + st.clientHeight)) st.scrollTo({left: Math.max(0, x - 200), top: Math.max(0, y - 200), behavior: 'smooth'});
}
function reaches(from, to){ const seen = new Set(), q = [from]; while(q.length){ const id = q.shift(); if(id === to) return true; if(seen.has(id)) continue; seen.add(id); FLOW.links.filter(l => l.a[0] === id).forEach(l => q.push(l.b[0])); } return false; }
function connect(a, bNode, bPort){
  const A = node(a[0]), B = node(bNode); if(!A || !B || A === B) return;
  const kind = W[A.type].outs.find(p => p.id === a[1]).kind, ins = W[B.type].ins.filter(p => p.kind === kind);
  const used = p => FLOW.links.some(l => l.b[0] === B.id && l.b[1] === p.id);
  const p = bPort ? ins.find(x => x.id === bPort) : (ins.find(x => x.multi || !used(x)) || ins[0]);
  if(!p){ toast(`${W[B.type].name}에는 「${W[A.type].outs.find(x => x.id === a[1]).name}」을 받는 연결점이 없음`); return; }
  if(reaches(B.id, A.id)){ toast('흐름이 돌아오게 이을 수 없음'); return; }
  if(FLOW.links.some(l => l.a[0] === A.id && l.a[1] === a[1] && l.b[0] === B.id && l.b[1] === p.id)) return;
  if(!p.multi) FLOW.links = FLOW.links.filter(l => !(l.b[0] === B.id && l.b[1] === p.id));
  FLOW.links.push({id: 'l' + (FLOW.seq++), a: [A.id, a[1]], b: [B.id, p.id]}); compute(); drawLinks();
}
const snap = () => { UNDO.push(flowText()); if(UNDO.length > 20) UNDO.shift(); };   // 지우기 전 모습을 남겨 두었다가 되돌릴 때 씀
function removeItem(id){   // 위젯 하나(이어진 선도 함께) 또는 선 하나를 지움. id 가 없으면 고른 것
  id = id || SEL; const l = id && FLOW.links.find(x => x.id === id), n = id && node(id); if(!l && !n) return;
  snap(); let msg = '선을 지움';
  if(l) FLOW.links = FLOW.links.filter(x => x.id !== id);
  else { const cnt = FLOW.links.filter(x => x.a[0] === id || x.b[0] === id).length; msg = `「${n.s.name || W[n.type].name}」 위젯을 지움` + (cnt ? ` (이어진 선 ${cnt}개도 함께)` : '');
    FLOW.nodes = FLOW.nodes.filter(x => x.id !== id); FLOW.links = FLOW.links.filter(x => x.a[0] !== id && x.b[0] !== id); if(OPEN === id){ OPEN = null; drawWin(); } }
  if(SEL === id) SEL = null; compute(); drawAll(); toast(msg, true);
}
function undo(){
  const t = UNDO.pop(); if(!t){ toast('되돌릴 것이 없음'); return; }
  FLOW = cleanFlow(JSON.parse(t)); SEL = null; if(OPEN && !node(OPEN)) OPEN = null; compute(); drawAll(); drawWin(true);
  $$('#cv-toast div').forEach(x => { if($('[data-act="undo"]', x)) x.remove(); }); toast('되돌림');
}
const EXAMPLE = () => ({seq: 20, nodes: [
    {id: 'n1', type: 'file', x: 60, y: 200, s: {src: 'firewatch', csv: '', fname: '', over: {'관측 상태': {role: 'target'}, '관측소 ID': {role: 'skip'}}}},
    {id: 'n2', type: 'table', x: 230, y: 60, s: {}}, {id: 'n3', type: 'impute', x: 230, y: 200, s: {method: 'drop'}},
    {id: 'n4', type: 'sampler', x: 400, y: 200, s: {pct: 70, stratify: true, seed: 42}},
    {id: 'n5', type: 'tree', x: 570, y: 60, s: {name: '', maxDepth: 3}},
    {id: 'n6', type: 'knn', x: 570, y: 340, s: {name: '', k: 5, metric: 'euclid'}},
    {id: 'n7', type: 'test', x: 760, y: 200, s: {method: 'test', folds: 5, stratified: true, repeats: 10, trainPct: 66, target: '화재', seed: 1}},
    {id: 'n8', type: 'cm', x: 930, y: 200, s: {k: 0, show: 'n'}}, {id: 'n9', type: 'treeview', x: 760, y: 40, s: {}}],
  links: [['n1', 'data', 'n2', 'data'], ['n1', 'data', 'n3', 'data'], ['n3', 'data', 'n4', 'data'], ['n4', 'sample', 'n5', 'data'], ['n4', 'sample', 'n7', 'data'], ['n4', 'rest', 'n7', 'test'],
          ['n5', 'learner', 'n7', 'learner'], ['n6', 'learner', 'n7', 'learner'], ['n7', 'eval', 'n8', 'eval'], ['n5', 'model', 'n9', 'model']].map((l, i) => ({id: 'l' + (10 + i), a: [l[0], l[1]], b: [l[2], l[3]]}))});

/* ═══ 저장 ═══ */
const lsKey = () => 'cv-flow-' + (USER ? USER.classId + '-' + USER.number : 'guest');
const flowText = () => JSON.stringify({seq: FLOW.seq, links: FLOW.links, nodes: FLOW.nodes.map(n => ({id: n.id, type: n.type, x: n.x, y: n.y, s: n.s}))});
function cleanFlow(f){ f = f || {}; const nodes = (f.nodes || []).filter(n => n && W[n.type]).map(n => ({id: n.id, type: n.type, x: +n.x || 0, y: +n.y || 0, s: Object.assign(JSON.parse(JSON.stringify(W[n.type].init)), n.s || {})}));
  const ids = new Set(nodes.map(n => n.id)), links = (f.links || []).filter(l => l && ids.has(l.a[0]) && ids.has(l.b[0]));
  return {nodes, links, seq: Math.max(+f.seq || 1, nodes.length + links.length + 1)}; }
/* 성능 평가 결과가 달라졌으면 기록에 남깁니다 */
function logRuns(){
  FLOW.nodes.filter(n => n.type === 'test').forEach(n => { const ev = ((RES[n.id] || {}).out || {}).eval, t = (INP[n.id] || {}).data; if(!ev || !t) return;
    const e = {data: t.name || '', rows: t.rows.length, target: ev.target, feats: CML.feats(t).map(j => t.cols[j].name), method: ev.method, basis: ev.target0 || '',
      models: ev.names.map((nm, k) => ({name: nm, set: ((INP[n.id].learner || [])[k] || {}).settings || {}, score: ev.scores[k] ? Object.fromEntries(Object.entries(ev.scores[k]).map(([a, b]) => [a, +(+b).toFixed(4)])) : null}))};
    const sig = JSON.stringify(e), last = LOG.filter(x => x.node === n.id).pop();
    if(!last || last.sig !== sig){ LOG.push({at: Date.now(), node: n.id, sig, ...e}); if(LOG.length > 80) LOG = LOG.slice(-80); } });
}
function setSave(s){ saveState = s; const el = $('#cv-save'); if(el){ el.className = 'cv-chip ' + (s === 'bad' ? 'bad' : s === 'ok' ? 'ok' : ''); el.textContent = s === 'ok' ? (USER ? '저장됨' : '이 컴퓨터에 저장됨') : s === 'bad' ? '저장 실패' : '저장 중…'; } }
function scheduleSave(){ setSave('busy'); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 1500); }
async function saveNow(){
  clearTimeout(saveTimer); logRuns();
  const flow = flowText(); if(flow.length > 400000){ setSave('bad'); toast('올린 파일이 너무 커서 저장하지 못함'); return; }
  try { localStorage.setItem(lsKey(), flow); } catch(e){}
  if(!USER || !db){ setSave('ok'); return; }
  try { await withTimeout(db.ref(`aiactivity/submissions/${USER.classId}/canvas/${USER.number}`).set({name: USER.name, flow, log: JSON.stringify(LOG.map(({sig, ...x}) => x)), updatedAt: Date.now()}), 15000, '저장'); setSave('ok'); }
  catch(e){ setSave('bad'); }
}
window.addEventListener('beforeunload', () => { if(saveState !== 'ok'){ try { localStorage.setItem(lsKey(), flowText()); } catch(e){} } });

/* ═══ 화면 틀 ═══ */
function shell(){
  $('#cv-root').innerHTML = `<header class="cv-top"><div class="logo"><i>ML</i>오렌지</div>
      <button class="cv-btn" data-act="example">예시 흐름 불러오기</button><button class="cv-btn off" id="cv-delsel" data-act="del-sel">고른 것 지우기</button><button class="cv-btn" data-act="clear">모두 지우기</button><button class="cv-btn off" id="cv-undo" data-act="undo">지운 것 되돌리기</button><span class="sp"></span>
      <span class="cv-chip ok" id="cv-save">저장됨</span>${USER ? `<span class="cv-chip">${esc(USER.number + ' ' + USER.name)}</span>` : '<button class="cv-btn login" data-act="login">로그인</button>'}</header>
    <div class="cv-body"><aside class="cv-tools"><p class="tip">끌어다 놓거나 눌러서 놓기</p>${CATS.map(([c, name, list]) => `<div class="grp"><h4 style="--c:${COLOR[c]}">${name}</h4>${list.map(t => W[t]).map(d => `<button data-add="${d.type}"><i style="--c:${COLOR[c]}">${d.icon}</i>${esc(d.name)}</button>`).join('')}</div>`).join('')}</aside>
      <div class="cv-stagewrap" id="cv-stagewrap"><div class="cv-stage" id="cv-stage"><svg id="cv-links"></svg><div id="cv-nodes"></div>
        <div class="cv-emptymsg" id="cv-empty"><b>왼쪽에서 위젯을 끌어다 놓기</b>「데이터 불러오기」부터 시작. 눌러도 놓임</div></div>
        <div class="cv-hint" id="cv-hint"></div></div>
      <section class="cv-win" id="cv-win" hidden></section></div>`;
}
const stagePt = e => { const r = $('#cv-stage').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
let drag = null;
const endDrag = d => { if(d.ghost) d.ghost.remove(); document.body.classList.remove('cv-dragging'); $('#cv-stagewrap').classList.remove('dropping'); $('#cv-stage').classList.remove('linking'); $('#cv-temp').setAttribute('d', ''); };
document.addEventListener('pointerdown', e => {
  if(e.target.closest('.cv-x, .cv-linkx')) return;                                   // 지우기 단추는 click 에서 처리
  const tool = e.target.closest('.cv-tools [data-add]'); if(tool){ if(e.button === 0) drag = {mode: 'new', type: tool.dataset.add, sx: e.clientX, sy: e.clientY, moved: false}; return; }
  const port = e.target.closest('.cv-port.out'), nd = e.target.closest('.cv-node'), lk = e.target.closest('.cv-link');
  if(port){ const n = node(nd.dataset.node), d = W[n.type], i = d.outs.findIndex(p => p.id === port.dataset.port);
    drag = {mode: 'link', a: [n.id, port.dataset.port], from: portXY(n, 'out', i, d.outs.length), kind: port.dataset.kind}; $('#cv-stage').classList.add('linking'); $('#cv-stage').dataset.kind = drag.kind; e.preventDefault(); return; }
  if(nd){ const n = node(nd.dataset.node), p = stagePt(e); if(SEL !== n.id){ SEL = n.id; drawLinks(); syncSel(); }
    drag = {mode: 'move', n, dx: p[0] - n.x, dy: p[1] - n.y, moved: false, el: nd}; return; }
  if(lk){ if(SEL !== lk.dataset.link){ SEL = lk.dataset.link; drawLinks(); syncSel(); } return; }
  if(e.target.closest('#cv-stage') && SEL){ SEL = null; drawLinks(); syncSel(); }
});
document.addEventListener('pointermove', e => {
  if(!drag) return;
  if(drag.mode === 'new'){   // 왼쪽 도구 상자에서 끌어오는 중
    if(!drag.moved){ if(Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) < 6) return; drag.moved = true; const d = W[drag.type], g = document.createElement('div');
      g.className = 'cv-ghost'; g.innerHTML = `<div class="circ" style="--c:${COLOR[d.cat]}"><span>${d.icon}</span></div><div class="nm">${esc(d.name)}</div>`; document.body.appendChild(g); drag.ghost = g; document.body.classList.add('cv-dragging'); }
    drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
    const over = document.elementFromPoint(e.clientX, e.clientY); $('#cv-stagewrap').classList.toggle('dropping', !!(over && over.closest('#cv-stagewrap'))); return; }
  const p = stagePt(e);
  if(drag.mode === 'move'){ const x = Math.max(0, Math.round(p[0] - drag.dx)), y = Math.max(0, Math.round(p[1] - drag.dy)); if(!drag.moved && Math.abs(x - drag.n.x) + Math.abs(y - drag.n.y) < 4) return;
    drag.moved = true; drag.n.x = x; drag.n.y = y; drag.el.style.left = x + 'px'; drag.el.style.top = y + 'px'; drawLinks(); }
  else $('#cv-temp').setAttribute('d', linkPath(drag.from, p));
});
document.addEventListener('pointerup', e => {
  if(!drag) return; const d = drag; drag = null;
  if(d.mode === 'move'){ if(d.moved) scheduleSave(); return; }
  if(d.mode === 'new'){ if(!d.moved) return;                                         // 끌지 않고 눌렀으면 click 이 놓음
    endDrag(d); noClick = true; setTimeout(() => { noClick = false; }, 0);
    const over = document.elementFromPoint(e.clientX, e.clientY); if(over && over.closest('#cv-stagewrap')) addNode(d.type, stagePt(e)); return; }
  endDrag(d);
  const el = document.elementFromPoint(e.clientX, e.clientY), port = el && el.closest('.cv-port.in'), nd = el && el.closest('.cv-node');
  if(nd) connect(d.a, nd.dataset.node, port && port.dataset.kind === d.kind ? port.dataset.port : null);
});
document.addEventListener('pointercancel', () => { if(drag){ const d = drag; drag = null; endDrag(d); } });
document.addEventListener('dblclick', e => { if(e.target.closest('.cv-x')) return; const nd = e.target.closest('.cv-node'); if(nd){ OPEN = nd.dataset.node; drawWin(); } });
document.addEventListener('click', e => {
  if(noClick) return;
  const t = e.target.closest('button, [data-act]'); if(!t) return; const d = t.dataset;
  if(d.lcls){ LOGIN_CLS = d.lcls; $$('#cv-login .seg button').forEach(b => b.classList.toggle('on', b.dataset.lcls === LOGIN_CLS)); return; }
  if(d.add){ addNode(d.add); return; }
  if(d.wact && t.tagName === 'BUTTON'){ act(d.wact, d.v); return; }
  if(d.act === 'win-close'){ OPEN = null; drawWin(); }
  else if(d.act === 'del-node') removeItem(d.id);
  else if(d.act === 'win-del') removeItem(OPEN);
  else if(d.act === 'del-sel'){ if(SEL) removeItem(); else toast('지울 위젯이나 선을 먼저 누르기'); }
  else if(d.act === 'open-sel'){ if(node(SEL)){ OPEN = SEL; drawWin(); } }
  else if(d.act === 'undo') undo();
  else if(d.act === 'login') openLogin();
  else if(d.act === 'login-close') $('#cv-login').remove();
  else if(d.act === 'example'){ const had = FLOW.nodes.length; if(had && !confirm('지금 캔버스를 지우고 예시 흐름을 불러올까요?')) return; if(had) snap(); FLOW = cleanFlow(EXAMPLE()); SEL = null; OPEN = null; compute(); drawAll(); drawWin(); if(had) toast('예시 흐름을 불러옴', true); }
  else if(d.act === 'clear'){ if(!FLOW.nodes.length){ toast('캔버스가 비어 있음'); return; } if(!confirm('캔버스의 위젯과 선을 모두 지울까요?')) return; snap(); FLOW = {nodes: [], links: [], seq: FLOW.seq}; SEL = null; OPEN = null; compute(); drawAll(); drawWin(); toast('모두 지움', true); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset || {}, n = node(OPEN); if(!n || !t.closest('#cv-win')) return;
  if(d.wfile){ const f = t.files && t.files[0]; if(!f) return; if(f.size > 300000){ toast('300KB보다 작은 CSV 파일만 올릴 수 있음'); return; }
    f.text().then(text => { try { CML.tableFromCSV(text, f.name); act('file', {text, name: f.name.replace(/\.csv$/i, '')}); } catch(er){ toast('읽을 수 없는 파일: ' + er.message); } }); return; }
  if(d.wact){ act(d.wact, [d.i != null ? d.i : d.v, t.value]); return; }
  if(d.k){ n.s[d.k] = d.t === 'num' ? +t.value : d.t === 'bool' ? t.checked : t.value; compute(); drawWin(true); }
});
document.addEventListener('dragstart', e => { const t = e.target.closest && e.target.closest('[data-drag]'); if(t) e.dataTransfer.setData('text/plain', t.dataset.drag); });
document.addEventListener('dragover', e => { if(e.target.closest && e.target.closest('[data-drop]')) e.preventDefault(); });
document.addEventListener('drop', e => { const t = e.target.closest && e.target.closest('[data-drop]'); if(!t) return; e.preventDefault(); const val = e.dataTransfer.getData('text/plain'); if(val) act('drop', {val, to: t.dataset.drop}); });
document.addEventListener('keydown', e => { if(/INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''))) return;
  if(e.key === 'Delete' || e.key === 'Backspace'){ if(SEL){ e.preventDefault(); removeItem(); } } else if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z'){ if(UNDO.length){ e.preventDefault(); undo(); } } else if(e.key === 'Escape' && OPEN){ OPEN = null; drawWin(); } else if(e.key === 'Enter' && SEL && SEL[0] === 'n'){ OPEN = SEL; drawWin(); } });

/* ═══ 로그인 (2026-12-29 밤) ═══
   선생님 「학생은 저장하면서(자동저장) 작성할 수 있도록」 — 로그인하지 않고 열면 이 컴퓨터에만 저장되므로, 여기서도 수업앱의 학번과 비밀번호로 들어올 수 있게 했습니다.
   다른 화면과 같은 열쇠(sessionStorage 의 projUser)에 남기므로 그 창에서 심화 탐구나 탐구 보고서를 열어도 이어집니다. 비밀번호는 어디에도 저장하지 않습니다. */
const AI_CLASSES = (typeof CLASSES !== 'undefined' ? CLASSES : []).filter(c => c.type === 'ai');
let LOGIN_CLS = AI_CLASSES.length ? AI_CLASSES[0].id : '';
async function sha256(s){ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function openLogin(){
  if($('#cv-login')) return;
  const d = document.createElement('div'); d.id = 'cv-login'; d.className = 'cv-modal';
  d.innerHTML = `<form class="box" id="cv-loginform"><h2>로그인</h2><p>수업앱에서 쓰는 학번과 비밀번호 그대로. 로그인하면 만든 흐름이 내 계정에 자동으로 저장됨</p>
    <div class="seg">${AI_CLASSES.map(c => `<button type="button" data-lcls="${c.id}" class="${c.id === LOGIN_CLS ? 'on' : ''}">${esc(c.label)}</button>`).join('')}</div>
    <input id="cv-lnum" placeholder="학번" autocomplete="username" inputmode="numeric"><input id="cv-lpw" type="password" placeholder="비밀번호" autocomplete="current-password">
    <div class="err" id="cv-lerr"></div><div class="row"><button type="button" class="cv-btn" data-act="login-close">닫기</button><button class="cv-btn go">들어가기</button></div></form>`;
  document.body.appendChild(d); $('#cv-lnum').focus();
}
async function doLogin(){
  const num = $('#cv-lnum').value.trim(), pw = $('#cv-lpw').value, err = $('#cv-lerr');
  if(!num || !pw){ err.textContent = '학번과 비밀번호를 입력하세요'; return; }
  if(!db){ err.textContent = '서버에 연결하지 못했습니다'; return; }
  err.textContent = '확인하는 중…';
  try {
    const st = (await withTimeout(db.ref(`students/${LOGIN_CLS}/${num}`).get(), 12000, '로그인')).val();
    if(!st){ err.textContent = '이 반에 없는 학번입니다'; return; }
    const hash = st.salt ? await sha256(st.salt + pw) : await sha256(pw);
    if(hash !== st.passwordHash){ err.textContent = '비밀번호가 다릅니다'; return; }
    if(st.isFirstLogin){ err.textContent = '수업앱에서 비밀번호를 먼저 바꾼 뒤 들어오세요'; return; }
    const had = FLOW.nodes.length;
    clearTimeout(saveTimer); try { localStorage.setItem(lsKey(), flowText()); } catch(e){}          // 로그인 전의 흐름은 이 컴퓨터에 그대로 둡니다
    USER = {number: num, name: st.name || '', classId: LOGIN_CLS};
    sessionStorage.setItem('projUser', JSON.stringify(USER));
    $('#cv-login').remove();
    const saved = await loadAccount();
    shell();
    if(saved){ FLOW = cleanFlow(saved); SEL = null; OPEN = null; UNDO = []; compute(); drawAll(); drawWin(); setSave('ok'); toast(had ? '계정에 저장해 둔 흐름을 불러옴. 로그인 전의 흐름은 이 컴퓨터에 남아 있음' : '계정에 저장해 둔 흐름을 불러옴'); }
    else { compute(); drawAll(); drawWin(); await saveNow(); if(had) toast('지금 흐름을 내 계정에 저장함'); }
  } catch(e){ err.textContent = e.message || '로그인하지 못했습니다'; }
}
document.addEventListener('submit', e => { if(e.target.id !== 'cv-loginform') return; e.preventDefault(); doLogin(); });
/* 계정에 저장해 둔 흐름과 실행 기록을 읽습니다. 없으면 null */
async function loadAccount(){
  if(!USER || !db) return null;
  try { const v = (await withTimeout(db.ref(`aiactivity/submissions/${USER.classId}/canvas/${USER.number}`).get(), 12000, '불러오기')).val();
    if(v && v.flow){ try { LOG = JSON.parse(v.log || '[]').map(x => { const {at, node: nd, ...e} = x; return {at, node: nd, sig: JSON.stringify(e), ...e}; }); } catch(e){} return JSON.parse(v.flow); } }
  catch(e){ toast('저장한 흐름을 불러오지 못함'); }
  return null;
}

(async function init(){
  try { const own = JSON.parse(sessionStorage.getItem('projUser') || 'null'), s = JSON.parse(sessionStorage.getItem('session') || 'null');
    const u = (own && own.number && own.classId) ? own : (s && s.ST_USER && /^ai-/.test(s.ST_USER.classId || '')) ? s.ST_USER : null;
    if(u) USER = {number: String(u.number), name: u.name || '', classId: u.classId}; } catch(e){}
  shell();
  let saved = await loadAccount();
  if(!saved){ try { saved = JSON.parse(localStorage.getItem(lsKey()) || 'null'); } catch(e){} }
  FLOW = cleanFlow(saved); compute(); drawAll(); setSave('ok'); clearTimeout(saveTimer);
  /* 심화 탐구 화면에서 연습용 데이터를 골라 넘어왔으면(canvas.html?data=t-…) 그 데이터가 놓인 「데이터 불러오기」를 놓고 창을 엽니다. 이미 있으면 그 위젯의 창만 엽니다 */
  const want = new URLSearchParams(location.search).get('data');
  if(want && CW.DATASETS.some(d => d.id === want)){
    let n = FLOW.nodes.find(x => x.type === 'file' && x.s.src === want);
    if(!n){ SEL = null; addNode('file'); n = node(SEL); n.s.src = want; }
    SEL = n.id; OPEN = n.id; compute(); drawAll(); drawWin();
  }
})();
})();
