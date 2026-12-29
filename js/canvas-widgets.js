/* canvas-widgets.js — 기계학습 캔버스의 위젯 (2026-12-29)
   Orange3 의 위젯 가운데 수업에 필요한 것만 골라 같은 입출력 구성으로 새로 짰습니다. (원본: github.com/biolab/orange3, GPL-3.0. 코드와 그림은 가져오지 않음)
     Orange3 이름 → 여기 이름 (2026-12-29 저녁에 다시 정함. Orange 낱말을 옮기지 않고 교과서와 수업 노트북에서 쓴 낱말로)
     File 데이터 불러오기 · Data Table 데이터 표
     Impute 결측치 처리 · Box Plot 상자그림 · Select Rows 행 고르기 · Preprocess(Normalize) 정규화
     Scatter Plot 산점도 · Correlations 상관계수 · Select Columns 특징과 타깃 정하기
     Data Sampler 훈련·테스트 나누기 · Tree 결정트리 · kNN k-최근접 이웃 · Linear Regression 선형 회귀
     Test and Score 성능 평가 · Confusion Matrix 혼동 행렬 · Predictions 예측 · Tree Viewer 결정트리 그림
   낱말의 근거: 교과서 106쪽(특징, 타깃, 클래스), 100쪽(훈련 데이터, 테스트 데이터, 시드값), 75쪽(상자그림), 97쪽(실젯값, 예측값, 오차 함수), 108·115쪽(혼동 행렬, 정밀도, 재현율)
   묶음과 차례는 수업 노트북 서랍(js/nb-blocks.js 의 NB_BLOCK_GROUPS)과 같게 두었습니다.
   수업에서 다루지 않은 설정은 뺐습니다: 결정트리는 최대 깊이만(나머지는 scikit-learn 기본값과 같음), k-최근접 이웃의 가중치, 표준화, 무작위 샘플링, F1.
   신호 종류: data(데이터) · learner(알고리즘, 아직 학습하지 않은 것) · model(모델, 학습한 것) · eval(평가 결과)
   위젯 하나 = {type, name, cat, icon, ins, outs, init, run(inp, s, ctx) → {out, info, warn}, view(node, inp, res, ctx) → html, act?(node, 이름, 값, ctx)} */
const CW = (function(){
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (v, d) => v == null || (typeof v === 'number' && isNaN(v)) ? '?' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(d == null ? 3 : d).replace(/\.?0+$/, '')) : String(v);
const f3 = v => v == null || isNaN(v) ? '?' : v.toFixed(3);
const CATS = [['data', '데이터', ['file', 'table']], ['prep', '데이터 전처리', ['impute', 'box', 'rows', 'norm']], ['feat', '핵심 속성 추출', ['scatter', 'corr', 'cols']],
  ['model', '모델 만들고 학습', ['sampler', 'tree', 'knn', 'linreg']], ['eval', '성능 평가와 예측', ['test', 'cm', 'pred', 'treeview']]];
const TYPES = {num: '수치형', cat: '범주형', str: '문자열'}, ROLES = {feature: '특징', target: '타깃', meta: '표에만 표시', skip: '사용 안 함'};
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
const noIn = what => `<div class="cw-empty">${esc(what || '데이터가')} 연결되지 않음</div>`;
const shape = t => `${t.rows.length}행, 특징 ${CML.feats(t).length}개`;
const tinfo = t => { const m = CML.nMissing(t), tj = CML.targetOf(t); return `<div class="cw-info"><b>${t.rows.length}</b>행, 특징 <b>${CML.feats(t).length}</b>개, 타깃 <b>${tj >= 0 ? esc(t.cols[tj].name) : '정하지 않음'}</b>, 결측치 <b>${m}</b>개</div>`; };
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
    ${inp.data ? (m ? `<div class="cw-info">연결된 데이터 <b>${m.nTrain}</b>행으로 학습, 타깃 <b>${esc(m.target)}</b> (${m.kind === 'class' ? '분류' : '회귀'})</div>` : '') : '<div class="cw-note">데이터를 연결하면 그 데이터로 학습한 모델이 만들어짐. 「성능 평가」에는 「알고리즘」을 연결</div>'}`;
}
/* 화면에서 고르는 설정만 계산에 넘깁니다. 결정트리의 나머지 값은 scikit-learn 기본값(min_samples_leaf 1, min_samples_split 2)과 같게 고정합니다 */
const ENGINE = {tree: s => ({name: s.name, limitDepth: true, maxDepth: Math.max(1, +s.maxDepth || 3), minLeaf: 1, minSplit: 2, useMajority: false}),
  knn: s => ({name: s.name, k: s.k, metric: s.metric, weights: 'uniform'}), linreg: s => ({name: s.name})};
function runLearner(type){ return (inp, s) => { const L = CML.learner(type, ENGINE[type](s)), out = {learner: L}; let info = '', warn = '';
  if(inp.data){ try { out.model = L.fit(inp.data); info = type === 'tree' ? `깊이 ${out.model.size.depth}, 노드 ${out.model.size.nodes}개` : `${out.model.nTrain}행으로 학습`; } catch(e){ warn = e.message; } }
  return {out, info, warn}; }; }

const W = {};
const def = d => { W[d.type] = d; };

/* ════ 데이터 ════ */
def({type: 'file', name: '데이터 불러오기', en: 'File', cat: 'data', icon: '📄', ins: [], outs: [{id: 'data', name: '데이터', kind: 'data'}], init: {src: '', csv: '', fname: '', over: {}},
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
    const colTable = t => `<table class="cw-table cw-cols"><thead><tr><th>속성</th><th>유형</th><th>역할</th><th>값</th></tr></thead><tbody>${t.cols.map((c, j) => { const a = CML.numsOf(t, j);
        return `<tr><td><b>${esc(c.name)}</b></td><td>${up ? `<select data-wact="type" data-v="${esc(c.name)}">${opts(Object.entries(TYPES), c.type)}</select>` : esc(TYPES[c.type] || c.type)}</td>
          <td><select data-wact="role" data-v="${esc(c.name)}" class="role-${c.role}">${opts(Object.entries(ROLES), c.role)}</select></td>
          <td class="vals">${c.type === 'num' ? (a.length ? `${fmt(Math.min(...a), 2)} ~ ${fmt(Math.max(...a), 2)}` : '') : c.type === 'cat' ? esc(c.values.join(', ')) : ''}${a.length < t.rows.length ? ` <span class="na">결측치 ${t.rows.length - a.length}</span>` : ''}</td></tr>`; }).join('')}</tbody></table>`;
    const card = d => `<button class="cw-card ${s.src === d.id ? 'on' : ''}" data-wact="pick" data-v="${d.id}"><b>${esc(d.name)}</b><span>${esc(d.desc)}</span></button>`;
    const cur = DATASETS.find(d => d.id === s.src);
    const picked = t && !node._repick ? `<div class="cw-picked"><div><b>${esc(cur ? cur.name : s.fname || '내 파일')}</b><span>${cur ? (TOPIC_DATA.includes(cur) ? '연습용 데이터 (연습하려고 만든 값이고 실제 측정값이 아님)' : '수업에서 쓴 데이터') : '직접 올린 파일'}</span></div><button class="cw-btn" data-wact="repick">다른 데이터 고르기</button></div>` : '';
    return picked ? picked + `${tinfo(t)}<div class="cw-sec">속성 정보 <small>${up ? '유형과 역할을 바꿀 수 있음. ' : ''}예측하려는 속성의 역할을 「타깃」으로</small></div>` + colTable(t) : `<label class="cw-upload ${s.src === 'upload' ? 'on' : ''}"><i>＋</i><div><b>내 파일 올리기</b><span>${s.src === 'upload' && s.fname ? '지금 올린 파일: ' + esc(s.fname) : '직접 모은 데이터를 CSV 파일로 올리기 (첫 줄은 속성 이름, 300KB 이하)'}</span></div><em>파일 고르기</em><input type="file" accept=".csv,text/csv" hidden data-wfile="csv"></label>
      ${TOPIC_DATA.length ? `<div class="cw-sec">주제별 연습용 데이터 <small>연습하려고 만든 값이고 실제 측정값이 아님</small></div><div class="cw-cards c3">${TOPIC_DATA.map(card).join('')}</div>` : ''}
      <div class="cw-sec">수업에서 쓴 데이터</div><div class="cw-cards c3">${CLASS_DATA.map(card).join('')}</div>
`;
  },
  act(node, name, v, ctx){ const s = node.s;
    if(name === 'repick'){ node._repick = true; return; }
    if(name === 'pick'){ s.src = v; s.over = {}; s.csv = ''; s.fname = ''; node._repick = false; }
    else if(name === 'type' || name === 'role'){ const [c, val] = v; s.over[c] = Object.assign({}, s.over[c], {[name]: val});
      if(name === 'role' && val === 'target') ctx.curOut(node, 'data').cols.forEach(x => { if(x.name !== c && x.role === 'target') s.over[x.name] = Object.assign({}, s.over[x.name], {role: 'feature'}); }); }
    else if(name === 'file'){ s.src = 'upload'; s.csv = v.text; s.fname = v.name; s.over = {}; node._repick = false; }
  }});

def({type: 'table', name: '데이터 표', en: 'Data Table', cat: 'data', icon: '▦', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [], init: {},
  run(inp){ return {out: {}, info: inp.data ? shape(inp.data) : ''}; },
  view(node, inp){ return inp.data ? tinfo(inp.data) + dataTable(inp.data, 300) : noIn(); }});

def({type: 'corr', name: '상관계수', en: 'Correlations', cat: 'feat', icon: 'ρ', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [], init: {},
  run(inp){ if(!inp.data) return {out: {}}; const c = CML.correlations(inp.data); return {out: {}, info: c.length ? `${c[0].a} × ${c[0].b} ${fmt(c[0].r, 2)}` : ''}; },
  view(node, inp){ if(!inp.data) return noIn(); const c = CML.correlations(inp.data);
    return `<div class="cw-note">수치형 속성 두 개씩의 상관계수. 절댓값이 큰 순서</div>${c.length ? `<table class="cw-table cw-corr"><tbody>${c.map(o => `<tr><td class="n ${o.r < 0 ? 'neg' : 'pos'}"><b>${o.r >= 0 ? '+' : ''}${o.r.toFixed(3)}</b></td><td><div class="bar"><i style="width:${Math.abs(o.r) * 100}%" class="${o.r < 0 ? 'neg' : 'pos'}"></i></div></td><td>${esc(o.a)}</td><td>${esc(o.b)}</td></tr>`).join('')}</tbody></table>` : '<div class="cw-empty">수치형 속성이 둘 이상 있어야 함</div>'}`; }});

/* ════ 특징과 타깃, 행 고르기, 나누기, 결측치, 정규화 ════ */
def({type: 'cols', name: '특징과 타깃 정하기', en: 'Select Columns', cat: 'feat', icon: '☰', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'data', name: '데이터', kind: 'data'}], init: {roles: {}},
  run(inp, s){ if(!inp.data) return {out: {}}; const t = CML.retype(inp.data, Object.fromEntries(Object.entries(s.roles).map(([k, r]) => [k, {role: r}])));
    return {out: {data: t}, info: `특징 ${CML.feats(t).length}개` + (CML.targetOf(t) >= 0 ? '' : ', 타깃을 정하지 않음')}; },
  view(node, inp, res){ if(!inp.data) return noIn(); const t = res.out.data, pick = node._pick || (node._pick = {});
    const list = (role, title, hint) => `<div class="cw-list" data-drop="${role}"><div class="hd"><b>${title}</b><small>${hint}</small><button data-wact="move" data-v="${role}">고른 속성 넣기</button></div>
      <div class="items">${t.cols.filter(c => c.role === role).map(c => `<button class="cw-item ${pick[c.name] ? 'on' : ''} t-${c.type}" draggable="true" data-drag="${esc(c.name)}" data-wact="sel" data-v="${esc(c.name)}"><i>${c.type === 'num' ? '수' : c.type === 'cat' ? '범' : '문'}</i>${esc(c.name)}</button>`).join('')}</div></div>`;
    return `<div class="cw-note">속성을 눌러 고른 뒤 넣을 칸의 「고른 속성 넣기」를 누르거나, 속성을 끌어서 옮김</div><div class="cw-lists">${list('feature', '특징', '타깃을 예측하려고 사용하는 속성')}${list('target', '타깃', '예측하려는 속성, 하나만')}${list('meta', '표에만 표시', '학습에 쓰지 않음')}${list('skip', '사용 안 함', '')}</div>`; },
  act(node, name, v, ctx){ const t = ctx.curOut(node, 'data'); node._pick = node._pick || {};
    const put = (names, role) => { names.forEach(n => { node.s.roles[n] = role; });
      if(role === 'target'){ const keep = names[names.length - 1]; t.cols.forEach(c => { if(c.name !== keep && (c.role === 'target' || names.includes(c.name))) node.s.roles[c.name] = 'feature'; }); } };
    if(name === 'sel'){ node._pick[v] = !node._pick[v]; }
    else if(name === 'move'){ const names = Object.keys(node._pick).filter(k => node._pick[k]); if(names.length) put(names, v); node._pick = {}; }
    else if(name === 'drop'){ put([v.val], v.to); node._pick = {}; }
  }});

def({type: 'rows', name: '행 고르기', en: 'Select Rows', cat: 'prep', icon: '⧩', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'match', name: '조건에 맞는 행', kind: 'data'}, {id: 'rest', name: '조건에 맞지 않는 행', kind: 'data'}], init: {conds: []},
  run(inp, s){ if(!inp.data) return {out: {}}; const r = CML.selectRows(inp.data, s.conds); return {out: r, info: `맞음 ${r.match.rows.length}행, 맞지 않음 ${r.rest.rows.length}행`}; },
  view(node, inp, res){ if(!inp.data) return noIn(); const t = inp.data, cs = t.cols.filter(c => c.type !== 'str' && c.role !== 'skip');
    return `<div class="cw-note">조건에 모두 맞는 행만 남김. 이상치가 있는 행을 삭제할 때 사용</div>
      ${node.s.conds.map((c, i) => { const cc = t.cols[col(t, c.col)] || cs[0], ty = cc.type === 'num' ? 'num' : 'cat';
        return `<div class="cw-cond"><select data-wact="ccol" data-i="${i}">${opts(cs.map(x => x.name), cc.name)}</select><select data-wact="cop" data-i="${i}">${opts(CML.OPS[ty], c.op)}</select>
          ${c.op === 'def' ? '' : ty === 'num' ? `<input type="number" step="any" data-wact="cv" data-i="${i}" value="${esc(c.v)}">${c.op === 'bt' ? `<span>~</span><input type="number" step="any" data-wact="cv2" data-i="${i}" value="${esc(c.v2)}">` : ''}` : `<select data-wact="cv" data-i="${i}">${opts(['', ...cc.values], c.v)}</select>`}
          <button class="x" data-wact="cdel" data-v="${i}">✕</button></div>`; }).join('')}
      <button class="cw-btn" data-wact="cadd">조건 추가</button>
      <div class="cw-info">조건에 맞는 행 <b>${res.out.match.rows.length}</b>개, 맞지 않는 행 <b>${res.out.rest.rows.length}</b>개</div>`; },
  act(node, name, v, ctx){ const cs = node.s.conds, t = ctx.curIn(node, 'data'); if(!t) return;
    if(name === 'cadd'){ const c = t.cols.find(x => x.type === 'num' && x.role !== 'skip') || t.cols.find(x => x.type !== 'str'); if(c) cs.push({col: c.name, op: c.type === 'num' ? 'le' : 'eq', v: '', v2: ''}); }
    else if(name === 'cdel') cs.splice(+v, 1);
    else { const [i, val] = v, c = cs[+i]; if(!c) return;
      if(name === 'ccol'){ c.col = val; c.op = t.cols[col(t, val)].type === 'num' ? 'le' : 'eq'; c.v = ''; c.v2 = ''; } else if(name === 'cop') c.op = val; else if(name === 'cv') c.v = val; else if(name === 'cv2') c.v2 = val; }
  }});

def({type: 'sampler', name: '훈련·테스트 나누기', en: 'Data Sampler', cat: 'model', icon: '◔', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'sample', name: '훈련 데이터', kind: 'data'}, {id: 'rest', name: '테스트 데이터', kind: 'data'}], init: {pct: 70, stratify: true, seed: 42},
  run(inp, s){ if(!inp.data) return {out: {}}; const r = CML.sample(inp.data, Math.max(1, Math.min(99, +s.pct || 70)), +s.seed || 42, s.stratify); return {out: r, info: `훈련 ${r.sample.rows.length}행, 테스트 ${r.rest.rows.length}행`}; },
  view(node, inp, res){ const s = node.s; return `<div class="cw-form"><label>훈련 데이터 비율(%)</label>${num('pct', s.pct, 1, 99)}<label>시드값</label>${num('seed', s.seed, 1, 9999)}</div>
      ${inp.data && (CML.targetOf(inp.data) < 0 || inp.data.cols[CML.targetOf(inp.data)].type !== 'cat') ? '' : chk('stratify', s.stratify, '클래스를 두 쪽에 고르게 나누기')}<div class="cw-note">행을 무작위로 나눔. 같은 시드값을 사용하면 같은 결과가 나옴. 훈련 데이터는 모델 학습에, 테스트 데이터는 성능 평가에 사용</div>
      ${inp.data ? `<div class="cw-info">훈련 데이터 <b>${res.out.sample.rows.length}</b>행, 테스트 데이터 <b>${res.out.rest.rows.length}</b>행</div>` : noIn()}`; }});

def({type: 'impute', name: '결측치 처리', en: 'Impute', cat: 'prep', icon: '?', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'data', name: '데이터', kind: 'data'}], init: {method: 'drop'},
  run(inp, s){ if(!inp.data) return {out: {}}; const r = CML.impute(inp.data, s.method); return {out: {data: r.table}, info: s.method === 'drop' ? `${r.dropped}행 삭제` : s.method === 'mean' ? `${r.filled}개 채움` : '그대로 둠', _r: r}; },
  view(node, inp, res){ if(!inp.data) return noIn(); const r = res._r;
    return `<div class="cw-radios">${radio('method', node.s.method, [['drop', '결측치가 있는 행 삭제'], ['mean', '평균(수치형)이나 가장 많은 값(범주형)으로 채우기'], ['none', '그대로 두기']])}</div>
      <div class="cw-info">들어온 데이터의 결측치 <b>${CML.nMissing(inp.data)}</b>개 → ${node.s.method === 'drop' ? `<b>${r.dropped}</b>행 삭제, 남은 데이터 <b>${r.table.rows.length}</b>행` : node.s.method === 'mean' ? `<b>${r.filled}</b>개 채움` : '그대로 둠'}</div>`; }});

def({type: 'norm', name: '정규화', en: 'Preprocess', cat: 'prep', icon: '⇲', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'data', name: '데이터', kind: 'data'}], init: {method: 'minmax'},
  run(inp){ if(!inp.data) return {out: {}}; return {out: {data: CML.normalize(inp.data, 'minmax')}, info: '0과 1 사이로'}; },
  view(node, inp){ return `<div class="cw-info">최소-최대 정규화: 수치형 특징마다 최솟값을 0, 최댓값을 1로 만듦</div><div class="cw-note">타깃은 바꾸지 않음</div>${inp.data ? '' : noIn()}`; }});

/* ════ 시각화 ════ */
function axis(min, max){ if(min === max){ min -= 1; max += 1; } const span = max - min, step = Math.pow(10, Math.floor(Math.log10(span / 4))), m = span / step / 4, st = step * (m >= 5 ? 5 : m >= 2 ? 2 : 1);
  const lo = Math.floor(min / st) * st, hi = Math.ceil(max / st) * st, ticks = []; for(let v = lo; v <= hi + st / 2; v += st) ticks.push(+v.toFixed(10)); return {lo, hi, ticks}; }
def({type: 'box', name: '상자그림', en: 'Box Plot', cat: 'prep', icon: '▭', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [], init: {v: '', g: ''},
  run(inp){ return {out: {}, info: inp.data ? `${inp.data.rows.length}행` : ''}; },
  view(node, inp){ if(!inp.data) return noIn(); const t = inp.data, ns = numCols(t); if(!ns.length) return '<div class="cw-empty">수치형 속성이 없음</div>';
    const v = ns.includes(node.s.v) ? node.s.v : ns[0], g = catCols(t).includes(node.s.g) ? node.s.g : '', vj = col(t, v), gj = g ? col(t, g) : -1;
    const groups = gj < 0 ? [['전체', CML.numsOf(t, vj)]] : t.cols[gj].values.map(k => [k, t.rows.filter(r => r[gj] === k && r[vj] != null).map(r => r[vj])]);
    const st = groups.map(([k, a]) => [k, CML.boxStats(a)]).filter(x => x[1]), all = CML.numsOf(t, vj), ax = axis(Math.min(...all), Math.max(...all));
    const Wd = 640, L = 110, R = 20, H = 46, X = x => L + (x - ax.lo) / (ax.hi - ax.lo) * (Wd - L - R), ht = st.length * H + 40;
    return `<div class="cw-form"><label>속성</label>${sel('v', ns, v)}<label>나누어 그릴 기준</label>${sel('g', [['', '나누지 않음'], ...catCols(t)], g)}</div>
      <svg class="cw-svg" viewBox="0 0 ${Wd} ${ht}">${ax.ticks.map(k => `<line x1="${X(k)}" x2="${X(k)}" y1="8" y2="${ht - 26}" class="grid"/><text x="${X(k)}" y="${ht - 8}" class="tick" text-anchor="middle">${fmt(k, 2)}</text>`).join('')}
      ${st.map(([k, b], i) => { const y = 14 + i * H, c = PAL[i % PAL.length];
        return `<text x="${L - 8}" y="${y + 18}" text-anchor="end" class="lab">${esc(k)}</text><line x1="${X(b.wlo)}" x2="${X(b.whi)}" y1="${y + 14}" y2="${y + 14}" stroke="${c}" stroke-width="2"/>
          <rect x="${X(b.q1)}" y="${y}" width="${Math.max(1, X(b.q3) - X(b.q1))}" height="28" fill="${c}" fill-opacity=".25" stroke="${c}" stroke-width="2"/><line x1="${X(b.med)}" x2="${X(b.med)}" y1="${y}" y2="${y + 28}" stroke="${c}" stroke-width="3"/>
          ${b.out.map(o => `<circle cx="${X(o)}" cy="${y + 14}" r="3.5" fill="none" stroke="${c}" stroke-width="1.5"/>`).join('')}`; }).join('')}</svg>
      <div class="cw-tablewrap"><table class="cw-table"><thead><tr><th></th><th>개수</th><th>1사분위수<small>Q1</small></th><th>중앙값<small>Q2</small></th><th>3사분위수<small>Q3</small></th><th>IQR<small>Q3 − Q1</small></th><th>최솟값<small>Q1 − IQR×1.5</small></th><th>최댓값<small>Q3 + IQR×1.5</small></th><th>이상치</th></tr></thead><tbody>
      ${st.map(([k, b]) => `<tr><td><b>${esc(k)}</b></td>${[b.n, b.q1, b.med, b.q3, b.q3 - b.q1, b.q1 - (b.q3 - b.q1) * 1.5, b.q3 + (b.q3 - b.q1) * 1.5].map(x => `<td class="n">${fmt(x, 2)}</td>`).join('')}<td class="n">${b.out.length}개${b.out.length ? ` <small>(${b.out.slice(0, 6).map(x => fmt(x, 2)).join(', ')}${b.out.length > 6 ? ' …' : ''})</small>` : ''}</td></tr>`).join('')}</tbody></table></div>
      <div class="cw-note">동그라미는 이상치. 최솟값(Q1 − IQR×1.5)과 최댓값(Q3 + IQR×1.5)을 벗어난 값</div>`; }});

def({type: 'scatter', name: '산점도', en: 'Scatter Plot', cat: 'feat', icon: '∴', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [], init: {x: '', y: '', c: '', line: false},
  run(inp){ return {out: {}, info: inp.data ? `${inp.data.rows.length}행` : ''}; },
  view(node, inp){ if(!inp.data) return noIn(); const t = inp.data, ns = numCols(t); if(ns.length < 2) return '<div class="cw-empty">수치형 속성이 둘 이상 있어야 함</div>';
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
      <div class="cw-info">상관계수 <b>${fmt(r, 3)}</b>, 점 ${pts.length}개${cj >= 0 ? ', ' + t.cols[cj].values.map((v, i) => `<span class="lg"><i style="background:${PAL[i % PAL.length]}"></i>${esc(v)}</span>`).join('') : ''}</div>`; }});

def({type: 'treeview', name: '결정트리 그림', en: 'Tree Viewer', cat: 'eval', icon: '⑂', ins: [{id: 'model', name: '모델', kind: 'model'}], outs: [], init: {},
  run(inp){ const m = inp.model; if(m && m.type !== 'tree') return {out: {}, warn: '결정트리 모델만 그릴 수 있음'}; return {out: {}, info: m ? `깊이 ${m.size.depth}, 노드 ${m.size.nodes}개` : ''}; },
  view(node, inp){ const m = inp.model; if(!m) return noIn('결정트리의 「모델」이'); if(m.type !== 'tree') return '<div class="cw-empty">결정트리 모델만 그릴 수 있음</div>';
    const box = (n, edge) => `<li>${edge ? `<span class="edge">${esc(edge)}</span>` : ''}<div class="tn ${n.left ? '' : 'leaf'}"><b>${m.kind === 'class' ? esc(n.value) : fmt(n.value, 2)}</b>
        <small>데이터 ${n.n}개${m.kind === 'class' ? '<br>' + m.classes.filter(c => n.counts[c]).map(c => `${esc(c)} ${n.counts[c]}`).join(', ') + `<br>지니 계수 ${n.imp.toFixed(3)}` : `<br>분산 ${fmt(n.imp, 2)}`}</small>${n.left ? `<em>${esc(n.name)}</em>` : ''}</div>
        ${n.left ? `<ul>${box(n.left, n.thr != null ? `≤ ${fmt(n.thr, 2)}` : `= ${n.val}`)}${box(n.right, n.thr != null ? `> ${fmt(n.thr, 2)}` : `≠ ${n.val}`)}</ul>` : ''}</li>`;
    return `<div class="cw-info">깊이 <b>${m.size.depth}</b>, 노드 <b>${m.size.nodes}</b>개, 타깃 <b>${esc(m.target)}</b></div><div class="cw-treewrap"><ul class="cw-tree">${box(m.root, '')}</ul></div>
      <div class="cw-note">맨 위가 루트 노드. 굵은 글자는 그 노드의 예측값${m.kind === 'class' ? '(데이터가 가장 많은 클래스)' : '(타깃의 평균)'}, 기울인 글자는 분할에 사용한 특징</div>`; }});

/* ════ 모델 ════ */
def({type: 'tree', name: '결정트리', en: 'Tree', cat: 'model', icon: '🌳', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'learner', name: '알고리즘', kind: 'learner'}, {id: 'model', name: '모델', kind: 'model'}],
  init: {name: '', maxDepth: 3}, run: runLearner('tree'),
  view(node, inp, res){ const s = node.s; return learnerBox(node, inp, res, `<label>최대 깊이</label>${num('maxDepth', s.maxDepth, 1, 30)}`)
      + (res.out && res.out.model ? `<div class="cw-info">만들어진 트리: 깊이 <b>${res.out.model.size.depth}</b>, 노드 <b>${res.out.model.size.nodes}</b>개</div>` : '') + '<div class="cw-note">루트 노드에서부터 분기마다 특징에 대한 분할 기준을 만들어 데이터를 분할. 분할 기준은 지니 계수(데이터의 불순도)가 가장 많이 낮아지는 것으로 정함. 타깃이 수치형이면 분산을 사용</div>'; }});

def({type: 'knn', name: 'k-최근접 이웃', en: 'kNN', cat: 'model', icon: '⊚', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'learner', name: '알고리즘', kind: 'learner'}, {id: 'model', name: '모델', kind: 'model'}],
  init: {name: '', k: 5, metric: 'euclid'}, run: runLearner('knn'),
  view(node, inp, res){ const s = node.s; return learnerBox(node, inp, res, `<label>k (가장 가까운 데이터의 개수)</label>${num('k', s.k, 1, 100)}<label>거리를 구하는 방법</label>${sel('metric', [['euclid', '유클리디언 거리'], ['manhattan', '맨해튼 거리']], s.metric)}`)
      + '<div class="cw-note">예측할 데이터에서 가장 가까운 k개의 데이터로 예측. 특징마다 값의 범위가 다르면 범위가 큰 특징이 거리에 지나치게 반영되므로 앞에 「정규화」를 연결해 비교</div>'; }});

def({type: 'linreg', name: '선형 회귀', en: 'Linear Regression', cat: 'model', icon: '⟋', ins: [{id: 'data', name: '데이터', kind: 'data'}], outs: [{id: 'learner', name: '알고리즘', kind: 'learner'}, {id: 'model', name: '모델', kind: 'model'}],
  init: {name: ''}, run: runLearner('linreg'),
  view(node, inp, res){ const m = res.out && res.out.model; return learnerBox(node, inp, res, '') + (res.warn ? `<div class="cw-warn">${esc(res.warn)}</div>` : '')
      + (m ? `<div class="cw-sec">회귀계수와 절편</div><table class="cw-table"><thead><tr><th>특징</th><th>회귀계수</th></tr></thead><tbody>${m.enc.names.map((n, i) => `<tr><td>${esc(n)}</td><td class="n">${fmt(m.coef[i + 1], 4)}</td></tr>`).join('')}<tr><td><b>절편</b></td><td class="n">${fmt(m.coef[0], 4)}</td></tr></tbody></table>` : '')
      + '<div class="cw-note">타깃이 수치형일 때만 사용. 범주형 특징은 값마다 0과 1로 바꿔 계산</div>'; }});

/* ════ 평가 ════ */
const SCORE_COLS = {class: [['ca', '정확도'], ['precision', '정밀도'], ['recall', '재현율']], reg: [['mse', 'MSE', '평균제곱오차'], ['rmse', 'RMSE', '평균제곱근오차'], ['mae', 'MAE', '평균절대오차'], ['r2', '결정계수', 'R²']]};
const scoreHead = cols => cols.map(c => `<th>${c[1]}${c[2] ? `<small>${c[2]}</small>` : ''}</th>`).join('');
const basisSel = (classes, cur) => `<div class="cw-form"><label>정밀도, 재현율을 구할 클래스</label>${sel('target', [['', '클래스마다 구한 값의 평균'], ...classes], cur)}</div>`;
function scoresOf(ev, k, target){ return ev.kind === 'class' ? CML.scoreClass(ev.actual, ev.predicted[k], ev.classes, target) : CML.scoreReg(ev.actual, ev.predicted[k]); }
def({type: 'test', name: '성능 평가', en: 'Test and Score', cat: 'eval', icon: '✓', ins: [{id: 'data', name: '데이터', kind: 'data'}, {id: 'test', name: '테스트 데이터', kind: 'data'}, {id: 'learner', name: '알고리즘', kind: 'learner', multi: true}], outs: [{id: 'eval', name: '평가 결과', kind: 'eval'}],
  init: {method: 'test', folds: 5, stratified: true, repeats: 10, trainPct: 66, target: '', seed: 1},
  run(inp, s){ const L = inp.learner || []; if(!inp.data) return {out: {}, warn: '데이터가 연결되지 않음'}; if(!L.length) return {out: {}, warn: '알고리즘이 연결되지 않음'};
    const m0 = s.method === 'random' ? 'cv' : s.method, method = m0 === 'test' && !inp.test ? null : m0; if(!method) return {out: {}, warn: '테스트 데이터가 연결되지 않음'};   // 무작위 샘플링은 뺐음 (옛 흐름은 교차 검증으로)
    let ev; try { ev = CML.evaluate(inp.data, L, {method, folds: s.folds, stratified: s.stratified, repeats: s.repeats, trainPct: s.trainPct, seed: s.seed}, inp.test); } catch(e){ return {out: {}, warn: e.message}; }
    ev.method = method; ev.target0 = ev.kind === 'class' && ev.classes.includes(s.target) ? s.target : '';
    ev.scores = ev.names.map((n, k) => ev.errors[k] ? null : scoresOf(ev, k, ev.target0));
    const a = ev.scores.find(Boolean); return {out: {eval: ev}, info: a ? (ev.kind === 'class' ? `정확도 ${f3(a.ca)}` : `RMSE ${fmt(a.rmse, 3)}`) : '', warn: ev.errors.find(Boolean) || ''}; },
  view(node, inp, res){ const s = node.s, ev = res.out && res.out.eval;
    const left = `<div class="cw-radios">${radio('method', s.method === 'random' ? 'cv' : s.method, [['test', '테스트 데이터로 평가', `<span class="sub">${inp.test ? '「데이터」로 학습하고 「테스트 데이터」로 평가' : '「테스트 데이터」 연결점에 테스트 데이터를 연결해야 함'}</span>`],
        ['train', '훈련 데이터로 평가', '<span class="sub">「데이터」로 학습하고 같은 데이터로 평가</span>'],
        ['cv', 'k-폴드 교차 검증', `<span class="sub">k ${sel('folds', [2, 3, 5, 10], s.folds, 'num')} ${chk('stratified', s.stratified, '클래스를 고르게 나누기')}</span>`]])}</div>`;
    if(!ev) return left + `<div class="cw-empty">${esc(res.warn || '데이터와 알고리즘을 연결')}</div>`;
    const cols = SCORE_COLS[ev.kind === 'class' ? 'class' : 'reg'];
    return left + (ev.kind === 'class' ? basisSel(ev.classes, ev.target0) : '')
      + `<table class="cw-table cw-score"><thead><tr><th>모델</th>${scoreHead(cols)}</tr></thead><tbody>${ev.names.map((n, k) => `<tr><td><b>${esc(n)}</b></td>${ev.scores[k] ? cols.map(c => `<td class="n">${ev.kind === 'class' || c[0] === 'r2' ? f3(ev.scores[k][c[0]]) : fmt(ev.scores[k][c[0]], 3)}</td>`).join('') : `<td colspan="${cols.length}" class="na">${esc(ev.errors[k])}</td>`}</tr>`).join('')}</tbody></table>
      <div class="cw-info">타깃 <b>${esc(ev.target)}</b> (${ev.kind === 'class' ? '분류' : '회귀'}), ${ev.method === 'test' ? `훈련 데이터 <b>${ev.nTrain}</b>행으로 학습, 테스트 데이터 <b>${ev.nTest}</b>행으로 평가` : ev.method === 'train' ? `<b>${ev.nTest}</b>행으로 학습하고 같은 데이터로 평가` : `<b>${ev.nTest}</b>행을 ${s.folds}개로 나누어, 나눈 것 하나씩을 번갈아 평가에 쓰고 나머지로 학습`}</div>
      ${ev.method === 'train' ? '<div class="cw-note">학습에 쓴 데이터로 평가한 값. 테스트 데이터로 평가한 값이 이보다 많이 낮으면 과적합</div>' : ''}`; }});

def({type: 'cm', name: '혼동 행렬', en: 'Confusion Matrix', cat: 'eval', icon: '▦', ins: [{id: 'eval', name: '평가 결과', kind: 'eval'}], outs: [], init: {k: 0, show: 'n'},
  run(inp){ const ev = inp.eval; if(ev && ev.kind !== 'class') return {out: {}, warn: '분류 모델만 볼 수 있음'}; return {out: {}, info: ev ? ev.names.join(', ') : ''}; },
  view(node, inp){ const ev = inp.eval; if(!ev) return noIn('「성능 평가」의 「평가 결과」가'); if(ev.kind !== 'class') return '<div class="cw-empty">타깃이 범주형인 분류 모델만 볼 수 있음</div>';
    const k = Math.min(+node.s.k || 0, ev.names.length - 1), show = node.s.show; if(ev.errors[k]) return `<div class="cw-empty">${esc(ev.errors[k])}</div>`;
    const m = CML.confusion(ev.actual, ev.predicted[k], ev.classes), rs = m.map(r => r.reduce((a, b) => a + b, 0)), cs = ev.classes.map((_, j) => m.reduce((a, r) => a + r[j], 0)), n = rs.reduce((a, b) => a + b, 0);
    const cell = (i, j) => show === 'n' ? m[i][j] : show === 'pred' ? (cs[j] ? (m[i][j] / cs[j] * 100).toFixed(1) + '%' : '') : (rs[i] ? (m[i][j] / rs[i] * 100).toFixed(1) + '%' : '');
    return `<div class="cw-form"><label>모델</label>${sel('k', ev.names.map((x, i) => [i, x]), k, 'num')}<label>표시</label>${sel('show', [['n', '개수'], ['pred', '예측값이 같은 것 중의 비율 (대각선이 정밀도)'], ['act', '실젯값이 같은 것 중의 비율 (대각선이 재현율)']], show)}</div>
      <table class="cw-table cw-cm"><thead><tr><th rowspan="2" colspan="2"></th><th colspan="${ev.classes.length}" class="hd">예측값</th><th rowspan="2">합계</th></tr><tr>${ev.classes.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${ev.classes.map((c, i) => `<tr>${i === 0 ? `<th rowspan="${ev.classes.length}" class="hd v">실젯값</th>` : ''}<th>${esc(c)}</th>${ev.classes.map((_, j) => `<td class="n ${i === j ? 'ok' : m[i][j] ? 'bad' : ''}" style="--a:${n ? (m[i][j] / Math.max(...rs)).toFixed(2) : 0}">${cell(i, j)}</td>`).join('')}<td class="n sum">${rs[i]}</td></tr>`).join('')}
      <tr><th colspan="2">합계</th>${cs.map(v => `<td class="n sum">${v}</td>`).join('')}<td class="n sum">${n}</td></tr></tbody></table>
      <div class="cw-note">행은 실젯값, 열은 예측값. 대각선은 예측값과 실젯값이 같은 데이터의 개수</div>`; }});

def({type: 'pred', name: '예측', en: 'Predictions', cat: 'eval', icon: '➜', ins: [{id: 'data', name: '데이터', kind: 'data'}, {id: 'model', name: '모델', kind: 'model', multi: true}], outs: [], init: {target: ''},
  run(inp){ const M = inp.model || []; return {out: {}, info: inp.data && M.length ? `${inp.data.rows.length}행 예측` : '', warn: !inp.data ? '데이터가 연결되지 않음' : !M.length ? '모델이 연결되지 않음' : ''}; },
  view(node, inp, res){ const t = inp.data, M = inp.model || []; if(!t || !M.length) return `<div class="cw-empty">${esc(res.warn)}</div>`;
    const P = M.map(m => { try { return m.predict(t); } catch(e){ return null; } }), tj = col(t, M[0].target), cls = M[0].kind === 'class';
    let score = '';
    if(tj >= 0){ const ok = t.rows.map((r, i) => i).filter(i => t.rows[i][tj] != null), act = ok.map(i => t.rows[i][tj]), tg = cls && M[0].classes.includes(node.s.target) ? node.s.target : '';
      const cols = SCORE_COLS[cls ? 'class' : 'reg'];
      score = (cls ? basisSel(M[0].classes, tg) : '')
        + `<table class="cw-table cw-score"><thead><tr><th>모델</th>${scoreHead(cols)}</tr></thead><tbody>${M.map((m, k) => { if(!P[k]) return ''; const sc = cls ? CML.scoreClass(act, ok.map(i => P[k][i]), m.classes, tg) : CML.scoreReg(act, ok.map(i => P[k][i]));
          return `<tr><td><b>${esc(m.name)}</b></td>${cols.map(c => `<td class="n">${cls || c[0] === 'r2' ? f3(sc[c[0]]) : fmt(sc[c[0]], 3)}</td>`).join('')}</tr>`; }).join('')}</tbody></table>`; }
    return score + dataTable(t, 200, {heads: M.map(m => m.name), cells: i => M.map((m, k) => { if(!P[k]) return '?'; const v = P[k][i], a = tj >= 0 ? t.rows[i][tj] : null;
        return cls ? `<span class="${a == null ? '' : a === v ? 'hit' : 'miss'}">${esc(v)}</span>` : `${fmt(v, 2)}${a == null ? '' : ` <small>(${v - a >= 0 ? '+' : ''}${fmt(v - a, 2)})</small>`}`; })})
      + `<div class="cw-note">${tj >= 0 ? (cls ? '빨간 글자는 실젯값과 다른 예측값' : '괄호 안은 예측값에서 실젯값을 뺀 값') : '이 데이터에는 타깃이 없어 성능을 구하지 않음'}</div>`; }});

return {W, CATS, DATASETS, esc, fmt};
})();
