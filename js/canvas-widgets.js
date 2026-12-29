/* canvas-widgets.js — 기계학습 캔버스의 위젯 (2026-12-29)
   Orange3 의 위젯 가운데 수업에 필요한 것만 골라 같은 입출력 구성으로 새로 짰습니다. (원본: github.com/biolab/orange3, GPL-3.0. 코드와 그림은 가져오지 않음)
     Orange3 이름 → 여기 이름
     File 파일 · Data Table 데이터 표 · Correlations 상관관계
     Select Columns 열 선택 · Select Rows 행 선택 · Data Sampler 데이터 샘플러 · Impute 결측치 처리 · Preprocess(Normalize) 정규화
     Box Plot 상자 그림 · Scatter Plot 산점도 · Tree Viewer 트리 뷰어
     Tree 결정 트리 · kNN k-최근접 이웃 · Linear Regression 선형 회귀
     Test and Score 성능 평가 · Confusion Matrix 혼동 행렬 · Predictions 예측
   신호 종류: data(데이터) · learner(학습기) · model(모델) · eval(평가 결과)
   위젯 하나 = {type, name, cat, icon, ins, outs, init, run(inp, s, ctx) → {out, info, warn}, view(node, inp, res, ctx) → html, act?(node, 이름, 값, ctx)} */
const CW = (function(){
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (v, d) => v == null || (typeof v === 'number' && isNaN(v)) ? '?' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(d == null ? 3 : d).replace(/\.?0+$/, '')) : String(v);
const f3 = v => v == null || isNaN(v) ? '?' : v.toFixed(3);
const CATS = [['data', '데이터'], ['transform', '변환'], ['viz', '시각화'], ['model', '모델'], ['eval', '평가']];
const TYPES = {num: '수치형', cat: '범주형', str: '문자'}, ROLES = {feature: '속성', target: '목표 변수', meta: '메타', skip: '건너뛰기'};
/* 들어 있는 데이터 — 주제별 연습용 데이터(js/canvas-datasets.js, verify/canvas-data.py 가 만듦)와 수업에서 쓴 데이터 */
const CLASS_DATA = [
  {id: 'firewatch', file: 'data/firewatch_ko.csv', name: '산불 감시 관측소', desc: '관측 상태(정상, 연무, 화재)와 온도, 습도, 미세먼지 등 240행'},
  {id: 'farmland', file: 'data/farmland_ko.csv', name: '위성 영상 토지 유형', desc: '토지 유형(농경지, 산림, 시가지)과 식생지수, 지표면 온도 등 240행'},
  {id: 'wafer', file: 'data/wafer_ko.csv', name: '반도체 웨이퍼 검사', desc: '등급과 대기 전류, 불량 셀 수 등 240행'},
  {id: 'remicon', file: 'data/remicon_ko.csv', name: '레미콘 품질 검사', desc: '판정과 슬럼프, 공기량, 콘크리트 온도 등 240행'},
  {id: 'fruit', file: 'data/fruit_ko.csv', name: '과일', desc: '종류, 산지, 무게, 지름, 당도, 껍질 두께 240행'},
  {id: 'drinks', file: 'data/drinks_ko.csv', name: '음료', desc: '분류, 용량, 가격, 칼로리, 당류, 카페인 62행'},
];
const TOPIC_DATA = typeof CANVAS_TOPIC_DATA !== 'undefined' ? CANVAS_TOPIC_DATA : [];
const DATASETS = [...TOPIC_DATA, ...CLASS_DATA];
const opts = (list, cur) => list.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
const sel = (k, list, cur, t) => `<select data-k="${k}" ${t ? `data-t="${t}"` : ''}>${opts(list, cur)}</select>`;
const num = (k, v, min, max, step) => `<input type="number" data-k="${k}" data-t="num" value="${esc(v)}" min="${min}" max="${max}" step="${step || 1}">`;
const chk = (k, v, label) => `<label class="cw-chk"><input type="checkbox" data-k="${k}" data-t="bool" ${v ? 'checked' : ''}>${esc(label)}</label>`;
const radio = (k, cur, list) => list.map(([v, l, extra]) => `<label class="cw-radio"><input type="radio" name="${k}" data-k="${k}" value="${v}" ${cur === v ? 'checked' : ''}><span>${esc(l)}</span>${extra || ''}</label>`).join('');
const noIn = what => `<div class="cw-empty">${esc(what || '데이터')}가 연결되지 않음</div>`;
const shape = t => `${t.rows.length}행, 속성 ${CML.feats(t).length}개`;
const tinfo = t => { const m = CML.nMissing(t), tj = CML.targetOf(t); return `<div class="cw-info"><b>${t.rows.length}</b>행 · 속성 <b>${CML.feats(t).length}</b>개 · 목표 변수 <b>${tj >= 0 ? esc(t.cols[tj].name) : '없음'}</b> · 결측치 <b>${m}</b>개</div>`; };
const numCols = t => t.cols.filter(c => c.type === 'num' && c.role !== 'skip').map(c => c.name);
const catCols = t => t.cols.filter(c => c.type === 'cat' && c.role !== 'skip').map(c => c.name);
const col = (t, name) => t.cols.findIndex(c => c.name === name);
const PAL = ['#2E86C1', '#E67E22', '#27AE60', '#8E44AD', '#C0392B', '#16A085', '#7F8C8D', '#D4AC0D'];

function dataTable(t, limit, extra){
  const js = t.cols.map((c, j) => c.role === 'skip' ? -1 : j).filter(j => j >= 0), rows = t.rows.slice(0, limit || 200), ex = extra || {heads: [], cells: () => []};
  return `<div class="cw-tablewrap"><table class="cw-table"><thead><tr><th></th>${ex.heads.map(x => `<th class="r-pred">${esc(x)}</th>`).join('')}${js.map(j => `<th class="r-${t.cols[j].role}">${esc(t.cols[j].name)}<small>${ROLES[t.cols[j].role]}</small></th>`).join('')}</tr></thead>
    <tbody>${rows.map((r, i) => `<tr><td class="ix">${i + 1}</td>${ex.cells(i).map(x => `<td class="r-pred">${x}</td>`).join('')}${js.map(j => r[j] == null ? '<td class="na">?</td>' : `<td class="${t.cols[j].type === 'num' ? 'n' : ''}">${esc(fmt(r[j], 3))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${t.rows.length > rows.length ? `<div class="cw-note">앞의 ${rows.length}행만 표시 (전체 ${t.rows.length}행)</div>` : ''}`;
}
function learnerBox(node, inp, res, body){
  const m = res.out && res.out.model;
  return `<div class="cw-form"><label>이름</label><input type="text" data-k="name" value="${esc(node.s.name || '')}" placeholder="${esc(W[node.type].name)}">${body}</div>
    ${inp.data ? (m ? `<div class="cw-info">훈련 데이터 <b>${m.nTrain}</b>행으로 학습함 · 목표 변수 <b>${esc(m.target)}</b> (${m.kind === 'class' ? '분류' : '회귀'})</div>` : '') : '<div class="cw-note">데이터를 연결하면 모델이 만들어짐. 성능 평가에는 「학습기」를 연결</div>'}`;
}
function runLearner(type){ return (inp, s) => { const L = CML.learner(type, s), out = {learner: L}; let info = '', warn = '';
  if(inp.data){ try { out.model = L.fit(inp.data); info = type === 'tree' ? `잎 ${out.model.size.leaves}개, 깊이 ${out.model.size.depth}` : `${out.model.nTrain}행으로 학습`; } catch(e){ warn = e.message; } }
  return {out, info, warn}; }; }

const W = {};
const def = d => { W[d.type] = d; };

/* ════ 데이터 ════ */
def({type: 'file', name: '파일', cat: 'data', icon: '📄', ins: [], outs: [{id: 'data', name: '데이터', kind: 'data'}], init: {src: '', csv: '', fname: '', over: {}},
  run(inp, s, ctx){
    let t = null;
    if(s.src === 'upload'){ if(!s.csv) return {out: {}, warn: '파일을 고르지 않음'}; t = CML.tableFromCSV(s.csv, s.fname); }
    else if(s.src){ t = ctx.getTable(s.src); if(!t) return {out: {}, info: '불러오는 중…'}; }
    else return {out: {}, warn: '데이터를 고르지 않음'};
    const out = CML.retype(t, s.over); return {out: {data: out}, info: out.name || shape(out)};
  },
  view(node, inp, res){
    const s = node.s, t = res.out && res.out.data;
    const up = s.src === 'upload';   /* 유형은 직접 올린 파일에서만 바꿀 수 있음 (준비된 데이터는 이미 맞게 정해져 있음) */
    const colTable = t => `<table class="cw-table cw-cols"><thead><tr><th>이름</th><th>유형</th><th>역할</th><th>값</th></tr></thead><tbody>${t.cols.map((c, j) => { const a = CML.numsOf(t, j);
        return `<tr><td><b>${esc(c.name)}</b></td><td>${up ? `<select data-wact="type" data-v="${esc(c.name)}">${opts(Object.entries(TYPES), c.type)}</select>` : esc(TYPES[c.type] || c.type)}</td>
          <td><select data-wact="role" data-v="${esc(c.name)}" class="role-${c.role}">${opts(Object.entries(ROLES), c.role)}</select></td>
          <td class="vals">${c.type === 'num' ? (a.length ? `${fmt(Math.min(...a), 2)} ~ ${fmt(Math.max(...a), 2)}` : '') : c.type === 'cat' ? esc(c.values.join(', ')) : ''}${a.length < t.rows.length ? ` <span class="na">결측치 ${t.rows.length - a.length}</span>` : ''}</td></tr>`; }).join('')}</tbody></table>`;
    const card = d => `<button class="cw-card ${s.src === d.id ? 'on' : ''}" data-wact="pick" data-v="${d.id}"><b>${esc(d.name)}</b><span>${esc(d.desc)}</span></button>`;
    const cur = DATASETS.find(d => d.id === s.src);
    const picked = t && !node._repick ? `<div class="cw-picked"><div><b>${esc(cur ? cur.name : s.fname || '내 파일')}</b><span>${cur ? (TOPIC_DATA.includes(cur) ? '연습용 데이터 (연습하려고 만든 값이고 실제 측정값이 아님)' : '수업에서 쓴 데이터') : '직접 올린 파일'}</span></div><button class="cw-btn" data-wact="repick">다른 데이터 고르기</button></div>` : '';
    return picked ? picked + `${tinfo(t)}<div class="cw-sec">열 정보 <small>${up ? '유형과 역할을 바꿀 수 있음. ' : ''}맞히려는 열의 역할을 「목표 변수」로</small></div>` + colTable(t) : `${TOPIC_DATA.length ? `<div class="cw-sec">주제별 연습용 데이터 <small>연습하려고 만든 값이고 실제 측정값이 아님</small></div><div class="cw-cards c3">${TOPIC_DATA.map(card).join('')}</div>` : ''}
      <div class="cw-sec">수업에서 쓴 데이터</div><div class="cw-cards c3">${CLASS_DATA.map(card).join('')}</div>
      <div class="cw-sec">내 데이터</div><div class="cw-cards"><label class="cw-card ${s.src === 'upload' ? 'on' : ''}"><b>내 파일 올리기</b><span>${s.src === 'upload' && s.fname ? esc(s.fname) : '직접 모은 데이터 (CSV, 첫 줄은 열 이름)'}</span><input type="file" accept=".csv,text/csv" hidden data-wfile="csv"></label></div>
`;
  },
  act(node, name, v, ctx){ const s = node.s;
    if(name === 'repick'){ node._repick = true; return; }
    if(name === 'pick'){ s.src = v; s.over = {}; s.csv = ''; s.fname = ''; node._repick = false; }
    else if(name === 'type' || name === 'role'){ const [c, val] = v; s.over[c] = Object.assign({}, s.over[c], {[name]: val});
      if(name === 'role' && val === 'target') ctx.curOut(node, 'data').cols.forEach(x => { if(x.name !== c && x.role === 'target') s.over[x.name] = Object.assign({}, s.over[x.name], {role: 'feature'}); }); }
    else if(name === 'file'){ s.src = 'upload'; s.csv = v.text; s.fname = v.name; s.over = {}; node._repick = false; }
  }});

def({type: 'table', name: '데이터 표', cat: 'data', icon: '▦', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [], init: {},
  run(inp){ return {out: {}, info: inp.data ? shape(inp.data) : ''}; },
  view(node, inp){ return inp.data ? tinfo(inp.data) + dataTable(inp.data, 300) : noIn(); }});

def({type: 'corr', name: '상관관계', cat: 'data', icon: 'ρ', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [], init: {},
  run(inp){ if(!inp.data) return {out: {}}; const c = CML.correlations(inp.data); return {out: {}, info: c.length ? `${c[0].a} × ${c[0].b} ${fmt(c[0].r, 2)}` : ''}; },
  view(node, inp){ if(!inp.data) return noIn(); const c = CML.correlations(inp.data);
    return `<div class="cw-note">수치형 열끼리의 피어슨 상관계수. 절댓값이 큰 순서</div>${c.length ? `<table class="cw-table cw-corr"><tbody>${c.map(o => `<tr><td class="n ${o.r < 0 ? 'neg' : 'pos'}"><b>${o.r >= 0 ? '+' : ''}${o.r.toFixed(3)}</b></td><td><div class="bar"><i style="width:${Math.abs(o.r) * 100}%" class="${o.r < 0 ? 'neg' : 'pos'}"></i></div></td><td>${esc(o.a)}</td><td>${esc(o.b)}</td></tr>`).join('')}</tbody></table>` : '<div class="cw-empty">수치형 열이 둘 이상 있어야 함</div>'}`; }});

/* ════ 변환 ════ */
def({type: 'cols', name: '열 선택', cat: 'transform', icon: '☰', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'data', name: '데이터', kind: 'data'}], init: {roles: {}},
  run(inp, s){ if(!inp.data) return {out: {}}; const t = CML.retype(inp.data, Object.fromEntries(Object.entries(s.roles).map(([k, r]) => [k, {role: r}])));
    return {out: {data: t}, info: `속성 ${CML.feats(t).length}개` + (CML.targetOf(t) >= 0 ? '' : ', 목표 변수 없음')}; },
  view(node, inp, res){ if(!inp.data) return noIn(); const t = res.out.data, pick = node._pick || (node._pick = {});
    const list = (role, title, hint) => `<div class="cw-list" data-drop="${role}"><div class="hd"><b>${title}</b><small>${hint}</small><button data-wact="move" data-v="${role}">선택한 열 넣기</button></div>
      <div class="items">${t.cols.filter(c => c.role === role).map(c => `<button class="cw-item ${pick[c.name] ? 'on' : ''} t-${c.type}" draggable="true" data-drag="${esc(c.name)}" data-wact="sel" data-v="${esc(c.name)}"><i>${c.type === 'num' ? 'N' : c.type === 'cat' ? 'C' : 'S'}</i>${esc(c.name)}</button>`).join('')}</div></div>`;
    return `<div class="cw-note">열을 눌러 고른 뒤 넣을 칸의 단추를 누르거나, 열을 끌어서 옮김</div><div class="cw-lists">${list('skip', '사용하지 않는 열', '')}${list('feature', '속성', '독립변수')}${list('target', '목표 변수', '종속변수, 하나만')}${list('meta', '메타', '학습에 쓰지 않고 표에만 표시')}</div>`; },
  act(node, name, v, ctx){ const t = ctx.curOut(node, 'data'); node._pick = node._pick || {};
    const put = (names, role) => { names.forEach(n => { node.s.roles[n] = role; });
      if(role === 'target'){ const keep = names[names.length - 1]; t.cols.forEach(c => { if(c.name !== keep && (c.role === 'target' || names.includes(c.name))) node.s.roles[c.name] = 'feature'; }); } };
    if(name === 'sel'){ node._pick[v] = !node._pick[v]; }
    else if(name === 'move'){ const names = Object.keys(node._pick).filter(k => node._pick[k]); if(names.length) put(names, v); node._pick = {}; }
    else if(name === 'drop'){ put([v.val], v.to); node._pick = {}; }
  }});

def({type: 'rows', name: '행 선택', cat: 'transform', icon: '⧩', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'match', name: '조건에 맞는 데이터', kind: 'data'}, {id: 'rest', name: '조건에 맞지 않는 데이터', kind: 'data'}], init: {conds: []},
  run(inp, s){ if(!inp.data) return {out: {}}; const r = CML.selectRows(inp.data, s.conds); return {out: r, info: `맞음 ${r.match.rows.length}행, 맞지 않음 ${r.rest.rows.length}행`}; },
  view(node, inp, res){ if(!inp.data) return noIn(); const t = inp.data, cs = t.cols.filter(c => c.type !== 'str' && c.role !== 'skip');
    return `<div class="cw-note">조건을 모두 만족하는 행만 남김. 이상치를 뺄 때 사용</div>
      ${node.s.conds.map((c, i) => { const cc = t.cols[col(t, c.col)] || cs[0], ty = cc.type === 'num' ? 'num' : 'cat';
        return `<div class="cw-cond"><select data-wact="ccol" data-i="${i}">${opts(cs.map(x => x.name), cc.name)}</select><select data-wact="cop" data-i="${i}">${opts(CML.OPS[ty], c.op)}</select>
          ${c.op === 'def' ? '' : ty === 'num' ? `<input type="number" step="any" data-wact="cv" data-i="${i}" value="${esc(c.v)}">${c.op === 'bt' ? `<span>와</span><input type="number" step="any" data-wact="cv2" data-i="${i}" value="${esc(c.v2)}">` : ''}` : `<select data-wact="cv" data-i="${i}">${opts(['', ...cc.values], c.v)}</select>`}
          <button class="x" data-wact="cdel" data-v="${i}">✕</button></div>`; }).join('')}
      <button class="cw-btn" data-wact="cadd">조건 추가</button>
      <div class="cw-info">조건에 맞는 데이터 <b>${res.out.match.rows.length}</b>행 · 맞지 않는 데이터 <b>${res.out.rest.rows.length}</b>행</div>`; },
  act(node, name, v, ctx){ const cs = node.s.conds, t = ctx.curIn(node, 'data'); if(!t) return;
    if(name === 'cadd'){ const c = t.cols.find(x => x.type === 'num' && x.role !== 'skip') || t.cols.find(x => x.type !== 'str'); if(c) cs.push({col: c.name, op: c.type === 'num' ? 'le' : 'eq', v: '', v2: ''}); }
    else if(name === 'cdel') cs.splice(+v, 1);
    else { const [i, val] = v, c = cs[+i]; if(!c) return;
      if(name === 'ccol'){ c.col = val; c.op = t.cols[col(t, val)].type === 'num' ? 'le' : 'eq'; c.v = ''; c.v2 = ''; } else if(name === 'cop') c.op = val; else if(name === 'cv') c.v = val; else if(name === 'cv2') c.v2 = val; }
  }});

def({type: 'sampler', name: '데이터 샘플러', cat: 'transform', icon: '◔', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'sample', name: '샘플 데이터', kind: 'data'}, {id: 'rest', name: '나머지 데이터', kind: 'data'}], init: {pct: 70, stratify: true, seed: 42},
  run(inp, s){ if(!inp.data) return {out: {}}; const r = CML.sample(inp.data, Math.max(1, Math.min(99, +s.pct || 70)), +s.seed || 42, s.stratify); return {out: r, info: `샘플 ${r.sample.rows.length}행, 나머지 ${r.rest.rows.length}행`}; },
  view(node, inp, res){ const s = node.s; return `<div class="cw-form"><label>샘플 비율(%)</label>${num('pct', s.pct, 1, 99)}<label>무작위 씨앗</label>${num('seed', s.seed, 1, 9999)}</div>
      ${chk('stratify', s.stratify, '목표 변수의 범주 비율을 그대로 유지 (층화)')}<div class="cw-note">씨앗이 같으면 뽑히는 행이 같음. 「샘플 데이터」는 훈련 데이터로, 「나머지 데이터」는 테스트 데이터로 사용</div>
      ${inp.data ? `<div class="cw-info">샘플 데이터 <b>${res.out.sample.rows.length}</b>행 · 나머지 데이터 <b>${res.out.rest.rows.length}</b>행</div>` : noIn()}`; }});

def({type: 'impute', name: '결측치 처리', cat: 'transform', icon: '?', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'data', name: '데이터', kind: 'data'}], init: {method: 'mean'},
  run(inp, s){ if(!inp.data) return {out: {}}; const r = CML.impute(inp.data, s.method); return {out: {data: r.table}, info: s.method === 'drop' ? `${r.dropped}행 제거` : s.method === 'mean' ? `${r.filled}개 채움` : '채우지 않음', _r: r}; },
  view(node, inp, res){ if(!inp.data) return noIn(); const r = res._r;
    return `<div class="cw-radios">${radio('method', node.s.method, [['mean', '평균값(수치형)이나 가장 많은 값(범주형)으로 채우기'], ['drop', '결측치가 있는 행 제거'], ['none', '채우지 않음']])}</div>
      <div class="cw-info">들어온 데이터의 결측치 <b>${CML.nMissing(inp.data)}</b>개 → ${node.s.method === 'drop' ? `<b>${r.dropped}</b>행 제거, 남은 데이터 <b>${r.table.rows.length}</b>행` : node.s.method === 'mean' ? `<b>${r.filled}</b>개 채움` : '그대로 둠'}</div>`; }});

def({type: 'norm', name: '정규화', cat: 'transform', icon: '⇲', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'data', name: '데이터', kind: 'data'}], init: {method: 'minmax'},
  run(inp, s){ if(!inp.data) return {out: {}}; return {out: {data: CML.normalize(inp.data, s.method)}, info: s.method === 'z' ? '표준화' : '0과 1 사이로'}; },
  view(node, inp){ return `<div class="cw-radios">${radio('method', node.s.method, [['minmax', '최솟값을 0, 최댓값을 1로 (최소-최대 정규화)'], ['z', '평균을 0, 표준편차를 1로 (표준화)']])}</div><div class="cw-note">수치형 속성만 바꿈. 목표 변수는 그대로</div>${inp.data ? '' : noIn()}`; }});

/* ════ 시각화 ════ */
function axis(min, max){ if(min === max){ min -= 1; max += 1; } const span = max - min, step = Math.pow(10, Math.floor(Math.log10(span / 4))), m = span / step / 4, st = step * (m >= 5 ? 5 : m >= 2 ? 2 : 1);
  const lo = Math.floor(min / st) * st, hi = Math.ceil(max / st) * st, ticks = []; for(let v = lo; v <= hi + st / 2; v += st) ticks.push(+v.toFixed(10)); return {lo, hi, ticks}; }
def({type: 'box', name: '상자 그림', cat: 'viz', icon: '▭', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [], init: {v: '', g: ''},
  run(inp){ return {out: {}, info: inp.data ? `${inp.data.rows.length}행` : ''}; },
  view(node, inp){ if(!inp.data) return noIn(); const t = inp.data, ns = numCols(t); if(!ns.length) return '<div class="cw-empty">수치형 열이 없음</div>';
    const v = ns.includes(node.s.v) ? node.s.v : ns[0], g = catCols(t).includes(node.s.g) ? node.s.g : '', vj = col(t, v), gj = g ? col(t, g) : -1;
    const groups = gj < 0 ? [['전체', CML.numsOf(t, vj)]] : t.cols[gj].values.map(k => [k, t.rows.filter(r => r[gj] === k && r[vj] != null).map(r => r[vj])]);
    const st = groups.map(([k, a]) => [k, CML.boxStats(a)]).filter(x => x[1]), all = CML.numsOf(t, vj), ax = axis(Math.min(...all), Math.max(...all));
    const Wd = 640, L = 110, R = 20, H = 46, X = x => L + (x - ax.lo) / (ax.hi - ax.lo) * (Wd - L - R), ht = st.length * H + 40;
    return `<div class="cw-form"><label>변수</label>${sel('v', ns, v)}<label>묶을 기준</label>${sel('g', [['', '없음'], ...catCols(t)], g)}</div>
      <svg class="cw-svg" viewBox="0 0 ${Wd} ${ht}">${ax.ticks.map(k => `<line x1="${X(k)}" x2="${X(k)}" y1="8" y2="${ht - 26}" class="grid"/><text x="${X(k)}" y="${ht - 8}" class="tick" text-anchor="middle">${fmt(k, 2)}</text>`).join('')}
      ${st.map(([k, b], i) => { const y = 14 + i * H, c = PAL[i % PAL.length];
        return `<text x="${L - 8}" y="${y + 18}" text-anchor="end" class="lab">${esc(k)}</text><line x1="${X(b.wlo)}" x2="${X(b.whi)}" y1="${y + 14}" y2="${y + 14}" stroke="${c}" stroke-width="2"/>
          <rect x="${X(b.q1)}" y="${y}" width="${Math.max(1, X(b.q3) - X(b.q1))}" height="28" fill="${c}" fill-opacity=".25" stroke="${c}" stroke-width="2"/><line x1="${X(b.med)}" x2="${X(b.med)}" y1="${y}" y2="${y + 28}" stroke="${c}" stroke-width="3"/>
          ${b.out.map(o => `<circle cx="${X(o)}" cy="${y + 14}" r="3.5" fill="none" stroke="${c}" stroke-width="1.5"/>`).join('')}`; }).join('')}</svg>
      <table class="cw-table"><thead><tr><th></th><th>개수</th><th>최솟값</th><th>1사분위수</th><th>중앙값</th><th>3사분위수</th><th>최댓값</th><th>평균</th><th>이상치</th></tr></thead><tbody>
      ${st.map(([k, b]) => `<tr><td><b>${esc(k)}</b></td>${[b.n, b.min, b.q1, b.med, b.q3, b.max, b.mean].map(x => `<td class="n">${fmt(x, 2)}</td>`).join('')}<td class="n">${b.out.length}개</td></tr>`).join('')}</tbody></table>
      <div class="cw-note">동그라미는 상자에서 사분위 범위의 1.5배보다 멀리 떨어진 값</div>`; }});

def({type: 'scatter', name: '산점도', cat: 'viz', icon: '∴', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [], init: {x: '', y: '', c: '', line: false},
  run(inp){ return {out: {}, info: inp.data ? `${inp.data.rows.length}행` : ''}; },
  view(node, inp){ if(!inp.data) return noIn(); const t = inp.data, ns = numCols(t); if(ns.length < 2) return '<div class="cw-empty">수치형 열이 둘 이상 있어야 함</div>';
    const s = node.s, x = ns.includes(s.x) ? s.x : ns[0], y = ns.includes(s.y) ? s.y : ns[1], cs = catCols(t), tj = CML.targetOf(t);
    const c = s.c === '-' ? '' : cs.includes(s.c) ? s.c : (tj >= 0 && t.cols[tj].type === 'cat' ? t.cols[tj].name : ''), xj = col(t, x), yj = col(t, y), cj = c ? col(t, c) : -1;
    const pts = t.rows.filter(r => r[xj] != null && r[yj] != null), ax = axis(Math.min(...pts.map(r => r[xj])), Math.max(...pts.map(r => r[xj]))), ay = axis(Math.min(...pts.map(r => r[yj])), Math.max(...pts.map(r => r[yj])));
    const Wd = 640, Ht = 420, L = 60, B = 44, X = v => L + (v - ax.lo) / (ax.hi - ax.lo) * (Wd - L - 16), Y = v => Ht - B - (v - ay.lo) / (ay.hi - ay.lo) * (Ht - B - 12);
    const r = CML.pearson(pts.map(p => p[xj]), pts.map(p => p[yj])); let line = '';
    if(s.line && pts.length > 1){ const mx = CML.mean(pts.map(p => p[xj])), my = CML.mean(pts.map(p => p[yj])); let a = 0, b = 0; pts.forEach(p => { a += (p[xj] - mx) * (p[yj] - my); b += (p[xj] - mx) * (p[xj] - mx); });
      const k = b ? a / b : 0, f = v => my + k * (v - mx); line = `<line x1="${X(ax.lo)}" y1="${Y(f(ax.lo))}" x2="${X(ax.hi)}" y2="${Y(f(ax.hi))}" stroke="#333" stroke-width="2" stroke-dasharray="6 4"/>`; }
    return `<div class="cw-form"><label>가로축</label>${sel('x', ns, x)}<label>세로축</label>${sel('y', ns, y)}<label>색</label>${sel('c', [['-', '없음'], ...cs], c || '-')}</div>${chk('line', s.line, '회귀선 표시')}
      <svg class="cw-svg" viewBox="0 0 ${Wd} ${Ht}"><clipPath id="cl${node.id}"><rect x="${L}" y="0" width="${Wd - L}" height="${Ht - B}"/></clipPath>
      ${ax.ticks.map(k => `<line x1="${X(k)}" x2="${X(k)}" y1="12" y2="${Ht - B}" class="grid"/><text x="${X(k)}" y="${Ht - B + 16}" class="tick" text-anchor="middle">${fmt(k, 2)}</text>`).join('')}
      ${ay.ticks.map(k => `<line x1="${L}" x2="${Wd - 16}" y1="${Y(k)}" y2="${Y(k)}" class="grid"/><text x="${L - 6}" y="${Y(k) + 4}" class="tick" text-anchor="end">${fmt(k, 2)}</text>`).join('')}
      <text x="${(L + Wd) / 2}" y="${Ht - 6}" class="lab" text-anchor="middle">${esc(x)}</text><text transform="translate(14 ${(Ht - B) / 2}) rotate(-90)" class="lab" text-anchor="middle">${esc(y)}</text>
      <g clip-path="url(#cl${node.id})">${pts.map(p => `<circle cx="${X(p[xj]).toFixed(1)}" cy="${Y(p[yj]).toFixed(1)}" r="4" fill="${cj >= 0 ? PAL[Math.max(0, t.cols[cj].values.indexOf(p[cj])) % PAL.length] : PAL[0]}" fill-opacity=".65"/>`).join('')}${line}</g></svg>
      <div class="cw-info">상관계수 <b>${fmt(r, 3)}</b> · 점 ${pts.length}개${cj >= 0 ? ' · ' + t.cols[cj].values.map((v, i) => `<span class="lg"><i style="background:${PAL[i % PAL.length]}"></i>${esc(v)}</span>`).join('') : ''}</div>`; }});

def({type: 'treeview', name: '트리 뷰어', cat: 'viz', icon: '⑂', ins: [{id: 'model', name: '트리', kind: 'model'}], outs: [], init: {},
  run(inp){ const m = inp.model; if(m && m.type !== 'tree') return {out: {}, warn: '결정 트리 모델만 볼 수 있음'}; return {out: {}, info: m ? `잎 ${m.size.leaves}개, 깊이 ${m.size.depth}` : ''}; },
  view(node, inp){ const m = inp.model; if(!m) return noIn('결정 트리의 「모델」'); if(m.type !== 'tree') return '<div class="cw-empty">결정 트리 모델만 볼 수 있음</div>';
    const box = (n, edge) => `<li>${edge ? `<span class="edge">${esc(edge)}</span>` : ''}<div class="tn ${n.left ? '' : 'leaf'}"><b>${m.kind === 'class' ? esc(n.value) : fmt(n.value, 2)}</b>
        <small>${n.n}개${m.kind === 'class' ? ' · ' + m.classes.filter(c => n.counts[c]).map(c => `${esc(c)} ${n.counts[c]}`).join(', ') + ` · 지니 ${n.imp.toFixed(3)}` : ` · 분산 ${fmt(n.imp, 2)}`}</small>${n.left ? `<em>${esc(n.name)}</em>` : ''}</div>
        ${n.left ? `<ul>${box(n.left, n.thr != null ? `≤ ${fmt(n.thr, 2)}` : `= ${n.val}`)}${box(n.right, n.thr != null ? `> ${fmt(n.thr, 2)}` : `≠ ${n.val}`)}</ul>` : ''}</li>`;
    return `<div class="cw-info">노드 <b>${m.size.nodes}</b>개 · 잎 <b>${m.size.leaves}</b>개 · 깊이 <b>${m.size.depth}</b> · 목표 변수 <b>${esc(m.target)}</b></div><div class="cw-treewrap"><ul class="cw-tree">${box(m.root, '')}</ul></div>
      <div class="cw-note">상자의 굵은 글자는 그 노드의 예측값, 아래 기울인 글자는 데이터를 나누는 속성</div>`; }});

/* ════ 모델 ════ */
def({type: 'tree', name: '결정 트리', cat: 'model', icon: '🌳', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'learner', name: '학습기', kind: 'learner'}, {id: 'model', name: '모델', kind: 'model'}],
  init: {name: '', minLeaf: 2, minSplit: 5, limitDepth: true, maxDepth: 100, useMajority: true, majority: 95}, run: runLearner('tree'),
  view(node, inp, res){ const s = node.s; return learnerBox(node, inp, res, `<label>잎의 최소 데이터 수</label>${num('minLeaf', s.minLeaf, 1, 100)}<label>이보다 적은 데이터는 나누지 않음</label>${num('minSplit', s.minSplit, 2, 200)}
      <label>${chk('limitDepth', s.limitDepth, '최대 깊이 제한')}</label>${num('maxDepth', s.maxDepth, 1, 100)}<label>${chk('useMajority', s.useMajority, '한 범주의 비율(%)이 이만큼 되면 멈춤')}</label>${num('majority', s.majority, 50, 100)}`)
      + (res.out && res.out.model ? `<div class="cw-info">노드 <b>${res.out.model.size.nodes}</b>개 · 잎 <b>${res.out.model.size.leaves}</b>개 · 깊이 <b>${res.out.model.size.depth}</b></div>` : '') + '<div class="cw-note">분류는 지니 계수, 회귀는 분산이 가장 많이 줄어드는 속성으로 나눔</div>'; }});

def({type: 'knn', name: 'k-최근접 이웃', cat: 'model', icon: '⊚', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'learner', name: '학습기', kind: 'learner'}, {id: 'model', name: '모델', kind: 'model'}],
  init: {name: '', k: 5, metric: 'euclid', weights: 'uniform'}, run: runLearner('knn'),
  view(node, inp, res){ const s = node.s; return learnerBox(node, inp, res, `<label>이웃 수 k</label>${num('k', s.k, 1, 100)}<label>거리</label>${sel('metric', [['euclid', '유클리드 거리'], ['manhattan', '맨해튼 거리']], s.metric)}
      <label>가중치</label>${sel('weights', [['uniform', '모두 같게'], ['distance', '가까울수록 크게']], s.weights)}`) + '<div class="cw-note">속성마다 값의 범위가 다르면 범위가 큰 속성이 거리를 좌우함. 「정규화」 위젯을 앞에 연결해 비교</div>'; }});

def({type: 'linreg', name: '선형 회귀', cat: 'model', icon: '⟋', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'learner', name: '학습기', kind: 'learner'}, {id: 'model', name: '모델', kind: 'model'}],
  init: {name: ''}, run: runLearner('linreg'),
  view(node, inp, res){ const m = res.out && res.out.model; return learnerBox(node, inp, res, '') + (res.warn ? `<div class="cw-warn">${esc(res.warn)}</div>` : '')
      + (m ? `<div class="cw-sec">계수</div><table class="cw-table"><tbody><tr><td>절편</td><td class="n">${fmt(m.coef[0], 4)}</td></tr>${m.enc.names.map((n, i) => `<tr><td>${esc(n)}</td><td class="n">${fmt(m.coef[i + 1], 4)}</td></tr>`).join('')}</tbody></table>` : '')
      + '<div class="cw-note">목표 변수가 수치형일 때만 사용. 범주형 속성은 값마다 0과 1로 바꿔 넣음</div>'; }});

/* ════ 평가 ════ */
const METHODS = [['cv', '교차 검증'], ['random', '무작위 샘플링'], ['train', '훈련 데이터로 평가'], ['test', '테스트 데이터로 평가']];
function scoresOf(ev, k, target){ return ev.kind === 'class' ? CML.scoreClass(ev.actual, ev.predicted[k], ev.classes, target) : CML.scoreReg(ev.actual, ev.predicted[k]); }
def({type: 'test', name: '성능 평가', cat: 'eval', icon: '✓', ins: [{id: 'data', name: '데이터', kind: 'data'}, {id: 'test', name: '테스트 데이터', kind: 'data'}, {id: 'learner', name: '학습기', kind: 'learner', multi: true}], outs: [{id: 'eval', name: '평가 결과', kind: 'eval'}],
  init: {method: 'cv', folds: 5, stratified: true, repeats: 10, trainPct: 66, target: '', seed: 1},
  run(inp, s){ const L = inp.learner || []; if(!inp.data) return {out: {}, warn: '데이터가 연결되지 않음'}; if(!L.length) return {out: {}, warn: '학습기가 연결되지 않음'};
    const method = s.method === 'test' && !inp.test ? null : s.method; if(!method) return {out: {}, warn: '테스트 데이터가 연결되지 않음'};
    let ev; try { ev = CML.evaluate(inp.data, L, {method, folds: s.folds, stratified: s.stratified, repeats: s.repeats, trainPct: s.trainPct, seed: s.seed}, inp.test); } catch(e){ return {out: {}, warn: e.message}; }
    ev.method = method; ev.target0 = ev.kind === 'class' && ev.classes.includes(s.target) ? s.target : '';
    ev.scores = ev.names.map((n, k) => ev.errors[k] ? null : scoresOf(ev, k, ev.target0));
    const a = ev.scores.find(Boolean); return {out: {eval: ev}, info: a ? (ev.kind === 'class' ? `정확도 ${f3(a.ca)}` : `RMSE ${fmt(a.rmse, 3)}`) : '', warn: ev.errors.find(Boolean) || ''}; },
  view(node, inp, res){ const s = node.s, ev = res.out && res.out.eval;
    const left = `<div class="cw-radios">${radio('method', s.method, [['cv', '교차 검증', `<span class="sub">폴드 수 ${sel('folds', [2, 3, 5, 10], s.folds, 'num')} ${chk('stratified', s.stratified, '층화')}</span>`],
        ['random', '무작위 샘플링', `<span class="sub">반복 ${sel('repeats', [2, 5, 10, 20], s.repeats, 'num')} 훈련 데이터 ${sel('trainPct', [50, 60, 66, 70, 75, 80, 90].map(v => [v, v + '%']), s.trainPct, 'num')}</span>`],
        ['train', '훈련 데이터로 평가'], ['test', '테스트 데이터로 평가', inp.test ? '' : '<span class="sub">「테스트 데이터」에 연결해야 함</span>']])}</div>`;
    if(!ev) return left + `<div class="cw-empty">${esc(res.warn || '데이터와 학습기를 연결')}</div>`;
    const cols = ev.kind === 'class' ? [['ca', '정확도'], ['precision', '정밀도'], ['recall', '재현율'], ['f1', 'F1']] : [['mse', 'MSE'], ['rmse', 'RMSE'], ['mae', 'MAE'], ['r2', '결정계수']];
    return left + (ev.kind === 'class' ? `<div class="cw-form"><label>정밀도와 재현율의 기준 범주</label>${sel('target', [['', '범주 평균'], ...ev.classes], ev.target0)}</div>` : '')
      + `<table class="cw-table cw-score"><thead><tr><th>모델</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${ev.names.map((n, k) => `<tr><td><b>${esc(n)}</b></td>${ev.scores[k] ? cols.map(c => `<td class="n">${ev.kind === 'class' || c[0] === 'r2' ? f3(ev.scores[k][c[0]]) : fmt(ev.scores[k][c[0]], 3)}</td>`).join('') : `<td colspan="${cols.length}" class="na">${esc(ev.errors[k])}</td>`}</tr>`).join('')}</tbody></table>
      <div class="cw-info">목표 변수 <b>${esc(ev.target)}</b> (${ev.kind === 'class' ? '분류' : '회귀'}) · 평가한 예측 <b>${ev.nTest}</b>개${ev.method === 'test' ? ` · 훈련 <b>${ev.nTrain}</b>행` : ''}</div>`; }});

def({type: 'cm', name: '혼동 행렬', cat: 'eval', icon: '▦', ins: [{id: 'eval', name: '평가 결과', kind: 'eval'}], outs: [], init: {k: 0, show: 'n'},
  run(inp){ const ev = inp.eval; if(ev && ev.kind !== 'class') return {out: {}, warn: '분류 결과만 볼 수 있음'}; return {out: {}, info: ev ? ev.names.join(', ') : ''}; },
  view(node, inp){ const ev = inp.eval; if(!ev) return noIn('「평가 결과」'); if(ev.kind !== 'class') return '<div class="cw-empty">목표 변수가 범주형일 때만 볼 수 있음</div>';
    const k = Math.min(+node.s.k || 0, ev.names.length - 1), show = node.s.show; if(ev.errors[k]) return `<div class="cw-empty">${esc(ev.errors[k])}</div>`;
    const m = CML.confusion(ev.actual, ev.predicted[k], ev.classes), rs = m.map(r => r.reduce((a, b) => a + b, 0)), cs = ev.classes.map((_, j) => m.reduce((a, r) => a + r[j], 0)), n = rs.reduce((a, b) => a + b, 0);
    const cell = (i, j) => show === 'n' ? m[i][j] : show === 'pred' ? (cs[j] ? (m[i][j] / cs[j] * 100).toFixed(1) + '%' : '') : (rs[i] ? (m[i][j] / rs[i] * 100).toFixed(1) + '%' : '');
    return `<div class="cw-form"><label>모델</label>${sel('k', ev.names.map((x, i) => [i, x]), k, 'num')}<label>표시</label>${sel('show', [['n', '개수'], ['pred', '예측한 것 가운데 비율'], ['act', '실제 가운데 비율']], show)}</div>
      <table class="cw-table cw-cm"><thead><tr><th rowspan="2" colspan="2"></th><th colspan="${ev.classes.length}" class="hd">예측</th><th rowspan="2">합계</th></tr><tr>${ev.classes.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${ev.classes.map((c, i) => `<tr>${i === 0 ? `<th rowspan="${ev.classes.length}" class="hd v">실제</th>` : ''}<th>${esc(c)}</th>${ev.classes.map((_, j) => `<td class="n ${i === j ? 'ok' : m[i][j] ? 'bad' : ''}" style="--a:${n ? (m[i][j] / Math.max(...rs)).toFixed(2) : 0}">${cell(i, j)}</td>`).join('')}<td class="n sum">${rs[i]}</td></tr>`).join('')}
      <tr><th colspan="2">합계</th>${cs.map(v => `<td class="n sum">${v}</td>`).join('')}<td class="n sum">${n}</td></tr></tbody></table>
      <div class="cw-note">가로줄은 실제 범주, 세로줄은 모델이 예측한 범주. 대각선이 맞게 예측한 개수</div>`; }});

def({type: 'pred', name: '예측', cat: 'eval', icon: '➜', ins: [{id: 'data', name: '데이터', kind: 'data'}, {id: 'model', name: '모델', kind: 'model', multi: true}], outs: [], init: {target: ''},
  run(inp){ const M = inp.model || []; return {out: {}, info: inp.data && M.length ? `${inp.data.rows.length}행 예측` : '', warn: !inp.data ? '데이터가 연결되지 않음' : !M.length ? '모델이 연결되지 않음' : ''}; },
  view(node, inp, res){ const t = inp.data, M = inp.model || []; if(!t || !M.length) return `<div class="cw-empty">${esc(res.warn)}</div>`;
    const P = M.map(m => { try { return m.predict(t); } catch(e){ return null; } }), tj = col(t, M[0].target), cls = M[0].kind === 'class';
    let score = '';
    if(tj >= 0){ const ok = t.rows.map((r, i) => i).filter(i => t.rows[i][tj] != null), act = ok.map(i => t.rows[i][tj]), tg = cls && M[0].classes.includes(node.s.target) ? node.s.target : '';
      const cols = cls ? [['ca', '정확도'], ['precision', '정밀도'], ['recall', '재현율'], ['f1', 'F1']] : [['mse', 'MSE'], ['rmse', 'RMSE'], ['mae', 'MAE'], ['r2', '결정계수']];
      score = (cls ? `<div class="cw-form"><label>정밀도와 재현율의 기준 범주</label>${sel('target', [['', '범주 평균'], ...M[0].classes], tg)}</div>` : '')
        + `<table class="cw-table cw-score"><thead><tr><th>모델</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${M.map((m, k) => { if(!P[k]) return ''; const sc = cls ? CML.scoreClass(act, ok.map(i => P[k][i]), m.classes, tg) : CML.scoreReg(act, ok.map(i => P[k][i]));
          return `<tr><td><b>${esc(m.name)}</b></td>${cols.map(c => `<td class="n">${cls || c[0] === 'r2' ? f3(sc[c[0]]) : fmt(sc[c[0]], 3)}</td>`).join('')}</tr>`; }).join('')}</tbody></table>`; }
    return score + dataTable(t, 200, {heads: M.map(m => m.name), cells: i => M.map((m, k) => { if(!P[k]) return '?'; const v = P[k][i], a = tj >= 0 ? t.rows[i][tj] : null;
        return cls ? `<span class="${a == null ? '' : a === v ? 'hit' : 'miss'}">${esc(v)}</span>` : `${fmt(v, 2)}${a == null ? '' : ` <small>(${v - a >= 0 ? '+' : ''}${fmt(v - a, 2)})</small>`}`; })})
      + `<div class="cw-note">${tj >= 0 ? (cls ? '빨간 글자는 실제 값과 다른 예측' : '괄호 안은 예측값에서 실제 값을 뺀 차이') : '이 데이터에는 목표 변수가 없어 점수를 구하지 않음'}</div>`; }});

return {W, CATS, DATASETS, esc, fmt};
})();
