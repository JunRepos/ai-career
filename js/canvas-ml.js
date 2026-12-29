/* canvas-ml.js — 기계학습 캔버스의 계산 부분 (2026-12-29)
   Orange3(github.com/biolab/orange3, GPL-3.0)의 위젯 구성을 보고 필요한 기능만 새로 짠 것입니다. 원본의 코드와 그림은 가져오지 않았습니다.
   검산: verify/canvas-ml-check.py 가 같은 데이터로 scikit-learn 값과 견줍니다 (CLAUDE.md 14).

   표(Table) = {name, cols: [{name, type: 'num'|'cat'|'str', role: 'feature'|'target'|'meta'|'skip', values: [범주…]}], rows: [[값…]]}
     수치형은 숫자, 범주형과 문자는 글자, 결측치는 null. */
const CML = (function(){
'use strict';

/* ── 무작위 (같은 씨앗이면 같은 결과: Orange 의 「재현 가능한 샘플링」) ── */
function rng(seed){ let a = (seed >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(arr, r){ const a = arr.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ── CSV ── */
function parseCSV(text){
  text = String(text || '').replace(/^\uFEFF/, '');
  const rows = []; let row = [], cur = '', q = false;
  for(let i = 0; i < text.length; i++){
    const c = text[i];
    if(q){ if(c === '"'){ if(text[i + 1] === '"'){ cur += '"'; i++; } else q = false; } else cur += c; }
    else if(c === '"') q = true;
    else if(c === ','){ row.push(cur); cur = ''; }
    else if(c === '\n' || c === '\r'){ if(c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if(row.some(x => x.trim() !== '')) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if(row.some(x => x.trim() !== '')) rows.push(row);
  return rows;
}
const MISSING = new Set(['', '?', 'na', 'nan', 'n/a', 'null', '-']);     // 「없음」은 결측치가 아니라 값입니다 (효과 없음, 행사 없음)
const isNum = s => /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s);
/* 열의 유형을 스스로 정합니다 — 모두 숫자면 수치형, 값의 가짓수가 적으면 범주형, 나머지는 문자(메타). */
function tableFromCSV(text, name){
  const raw = parseCSV(text); if(raw.length < 2) throw new Error('데이터가 없는 파일');
  const head = raw[0].map(s => s.trim()), body = raw.slice(1), n = body.length;
  const cols = head.map((h, j) => {
    const vals = body.map(r => (r[j] == null ? '' : String(r[j]).trim())), ok = vals.filter(v => !MISSING.has(v.toLowerCase()));
    const uniq = [...new Set(ok)];
    let type = 'str';
    if(ok.length && ok.every(isNum)) type = 'num';
    else if(uniq.length <= Math.max(12, Math.sqrt(n)) && uniq.length < ok.length) type = 'cat';
    return {name: h || ('열' + (j + 1)), type, role: type === 'str' ? 'meta' : 'feature', values: type === 'cat' ? uniq.sort((a, b) => a.localeCompare(b, 'ko')) : []};
  });
  const rows = body.map(r => cols.map((c, j) => { const v = r[j] == null ? '' : String(r[j]).trim(); if(MISSING.has(v.toLowerCase())) return null; return c.type === 'num' ? +v : v; }));
  return {name: name || '', cols, rows};
}
/* 열의 유형이나 역할을 바꾼 새 표 */
function retype(t, over){
  const cols = t.cols.map((c, j) => { const o = (over || {})[c.name] || {}; const type = o.type || c.type; let values = c.values;
    if(type === 'cat' && c.type !== 'cat') values = [...new Set(t.rows.map(r => r[j]).filter(v => v != null).map(String))].sort((a, b) => a.localeCompare(b, 'ko', {numeric: true}));
    return {name: c.name, type, role: o.role || (type === 'str' && c.type !== 'str' && !o.role ? 'meta' : c.role), values: type === 'cat' ? values : []}; });
  const rows = t.rows.map(r => r.map((v, j) => { if(v == null) return null; const ty = cols[j].type, from = t.cols[j].type;
    if(ty === from) return v; if(ty === 'num') return isNum(String(v)) ? +v : null; return String(v); }));
  return {name: t.name, cols, rows};
}
const idx = (t, role) => t.cols.map((c, j) => c.role === role ? j : -1).filter(j => j >= 0);
const feats = t => idx(t, 'feature').filter(j => t.cols[j].type !== 'str');
const targetOf = t => { const j = idx(t, 'target')[0]; return j == null ? -1 : j; };
const withRows = (t, rows) => ({name: t.name, cols: t.cols, rows});
const nMissing = t => t.rows.reduce((s, r) => s + r.filter((v, j) => v == null && t.cols[j].role !== 'skip').length, 0);

/* ── 통계 ── */
const numsOf = (t, j) => t.rows.map(r => r[j]).filter(v => v != null);
const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
function quantile(sorted, p){ if(!sorted.length) return NaN; const h = (sorted.length - 1) * p, lo = Math.floor(h), hi = Math.ceil(h); return sorted[lo] + (sorted[hi] - sorted[lo]) * (h - lo); }
function boxStats(a){ const s = a.slice().sort((x, y) => x - y); if(!s.length) return null;
  const q1 = quantile(s, .25), med = quantile(s, .5), q3 = quantile(s, .75), iqr = q3 - q1, lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
  const inl = s.filter(v => v >= lo && v <= hi);
  return {n: s.length, min: s[0], max: s[s.length - 1], q1, med, q3, mean: mean(s), wlo: inl[0], whi: inl[inl.length - 1], out: s.filter(v => v < lo || v > hi)}; }
function mode(a){ const c = new Map(); let best = null, bn = -1; for(const v of a){ const k = (c.get(v) || 0) + 1; c.set(v, k); if(k > bn){ bn = k; best = v; } } return best; }
function pearson(x, y){ const n = x.length; if(n < 2) return NaN; const mx = mean(x), my = mean(y); let a = 0, b = 0, c = 0;
  for(let i = 0; i < n; i++){ const dx = x[i] - mx, dy = y[i] - my; a += dx * dy; b += dx * dx; c += dy * dy; } return b && c ? a / Math.sqrt(b * c) : NaN; }
function correlations(t){
  const js = t.cols.map((c, j) => (c.type === 'num' && (c.role === 'feature' || c.role === 'target')) ? j : -1).filter(j => j >= 0), out = [];
  for(let a = 0; a < js.length; a++) for(let b = a + 1; b < js.length; b++){
    const x = [], y = []; t.rows.forEach(r => { if(r[js[a]] != null && r[js[b]] != null){ x.push(r[js[a]]); y.push(r[js[b]]); } });
    out.push({a: t.cols[js[a]].name, b: t.cols[js[b]].name, r: pearson(x, y), n: x.length}); }
  return out.filter(o => !isNaN(o.r)).sort((p, q) => Math.abs(q.r) - Math.abs(p.r));
}

/* ── 변환 ── */
function impute(t, method){
  if(method === 'none') return {table: t, filled: 0, dropped: 0};
  const use = t.cols.map((c, j) => c.role !== 'skip' && c.role !== 'meta');
  if(method === 'drop'){ const rows = t.rows.filter(r => !r.some((v, j) => v == null && use[j])); return {table: withRows(t, rows), filled: 0, dropped: t.rows.length - rows.length}; }
  const fill = t.cols.map((c, j) => { if(!use[j]) return null; const a = numsOf(t, j); return c.type === 'num' ? mean(a) : mode(a); });
  let filled = 0;
  const rows = t.rows.map(r => r.map((v, j) => { if(v == null && use[j] && fill[j] != null && !(typeof fill[j] === 'number' && isNaN(fill[j]))){ filled++; return fill[j]; } return v; }));
  return {table: withRows(t, rows), filled, dropped: 0};
}
function normalize(t, method){
  const st = t.cols.map((c, j) => { if(c.type !== 'num' || c.role !== 'feature') return null; const a = numsOf(t, j); if(!a.length) return null;
    const m = mean(a), sd = Math.sqrt(mean(a.map(v => (v - m) * (v - m)))); return {min: Math.min(...a), max: Math.max(...a), m, sd}; });
  const rows = t.rows.map(r => r.map((v, j) => { const s = st[j]; if(v == null || !s) return v;
    return method === 'z' ? (s.sd ? (v - s.m) / s.sd : 0) : (s.max > s.min ? (v - s.min) / (s.max - s.min) : 0); }));
  return withRows(t, rows);
}
const OPS = {num: [['eq', '= (같다)'], ['ne', '≠ (같지 않다)'], ['lt', '< (작다)'], ['le', '≤ (작거나 같다)'], ['gt', '> (크다)'], ['ge', '≥ (크거나 같다)'], ['bt', '범위 안 (이상 ~ 이하)'], ['def', '결측치가 아니다']],
             cat: [['eq', '= (같다)'], ['ne', '≠ (같지 않다)'], ['def', '결측치가 아니다']]};
function testCond(v, c, type){
  if(c.op === 'def') return v != null; if(v == null) return false;
  if(type === 'num'){ const a = +c.v, b = +c.v2; switch(c.op){ case 'eq': return v === a; case 'ne': return v !== a; case 'lt': return v < a; case 'le': return v <= a; case 'gt': return v > a; case 'ge': return v >= a; case 'bt': return v >= Math.min(a, b) && v <= Math.max(a, b); } }
  return c.op === 'eq' ? String(v) === String(c.v) : String(v) !== String(c.v);
}
function selectRows(t, conds){
  const cs = (conds || []).map(c => ({c, j: t.cols.findIndex(x => x.name === c.col)})).filter(x => x.j >= 0 && (x.c.op === 'def' || (x.c.v !== '' && x.c.v != null)));
  const yes = [], no = []; t.rows.forEach(r => (cs.every(x => testCond(r[x.j], x.c, t.cols[x.j].type)) ? yes : no).push(r));
  return {match: withRows(t, yes), rest: withRows(t, no)};
}
/* 층화: 목표 변수의 범주마다 같은 비율로 뽑습니다 */
function sample(t, pct, seed, stratify){
  const r = rng(seed), tj = targetOf(t), n = t.rows.length, pick = new Array(n).fill(false);
  const groups = (stratify && tj >= 0 && t.cols[tj].type === 'cat') ? Object.values(t.rows.reduce((g, row, i) => { (g[row[tj]] = g[row[tj]] || []).push(i); return g; }, {})) : [t.rows.map((_, i) => i)];
  groups.forEach(g => { const s = shuffle(g, r), k = Math.round(s.length * pct / 100); s.slice(0, k).forEach(i => { pick[i] = true; }); });
  return {sample: withRows(t, t.rows.filter((_, i) => pick[i])), rest: withRows(t, t.rows.filter((_, i) => !pick[i]))};
}

/* ── 학습에 넣을 숫자 행렬 (결측치는 평균이나 최빈값으로 채우고, 범주형은 값마다 0/1 열로 — Orange 가 모델 안에서 하는 일) ── */
function makeEncoder(t, oneHot){
  const fj = feats(t), tj = targetOf(t);
  const fill = fj.map(j => t.cols[j].type === 'num' ? mean(numsOf(t, j)) : mode(numsOf(t, j)));
  const names = [], parts = [];
  fj.forEach((j, k) => { const c = t.cols[j];
    if(c.type === 'num' || !oneHot){ names.push(c.name); parts.push({name: c.name, type: c.type, fill: fill[k]}); }
    else c.values.forEach(v => { names.push(c.name + '=' + v); parts.push({name: c.name, type: 'hot', val: v, fill: fill[k]}); }); });
  const enc = (tt) => { const map = parts.map(p => tt.cols.findIndex(c => c.name === p.name));
    return tt.rows.map(r => parts.map((p, k) => { let v = map[k] < 0 ? null : r[map[k]]; if(v == null || (typeof v === 'number' && isNaN(v))) v = p.fill;
      if(p.type === 'hot') return String(v) === String(p.val) ? 1 : 0; if(p.type === 'num') return (v == null || isNaN(v)) ? 0 : +v; return v == null ? '' : String(v); })); };
  const tcol = tj >= 0 ? t.cols[tj] : null;
  return {names, parts, enc, target: tcol, kind: !tcol ? null : tcol.type === 'cat' ? 'class' : tcol.type === 'num' ? 'reg' : null,
          y: tt => { const j = tcol ? tt.cols.findIndex(c => c.name === tcol.name) : -1; return tt.rows.map(r => j < 0 ? null : r[j]); }};
}
const hasY = (X, y) => { const xs = [], ys = []; y.forEach((v, i) => { if(v != null){ xs.push(X[i]); ys.push(v); } }); return [xs, ys]; };

/* ── 결정 트리 (CART: 분류는 지니 계수, 회귀는 분산) ── */
function gini(counts, n){ let s = 1; for(const k in counts){ const p = counts[k] / n; s -= p * p; } return s; }
function leafOf(ys, kind, classes){
  if(kind === 'class'){ const c = {}; classes.forEach(k => { c[k] = 0; }); ys.forEach(v => { c[v]++; }); let best = classes[0]; classes.forEach(k => { if(c[k] > c[best]) best = k; });
    return {n: ys.length, counts: c, value: best, imp: gini(c, ys.length)}; }
  const m = mean(ys); return {n: ys.length, value: m, imp: mean(ys.map(v => (v - m) * (v - m)))};
}
function buildTree(X, y, enc, o){
  const kind = enc.kind, classes = kind === 'class' ? enc.target.values : null, P = enc.parts;
  const impOf = ys => { if(kind === 'class'){ const c = {}; ys.forEach(v => { c[v] = (c[v] || 0) + 1; }); return gini(c, ys.length); } const m = mean(ys); return mean(ys.map(v => (v - m) * (v - m))); };
  function grow(ix, depth){
    const ys = ix.map(i => y[i]), node = leafOf(ys, kind, classes);
    if(depth >= o.maxDepth || ix.length < o.minSplit || node.imp <= 1e-12) return node;
    if(kind === 'class' && node.counts[node.value] / node.n >= o.majority / 100) return node;
    let best = null;
    for(let f = 0; f < P.length; f++){
      if(P[f].type === 'num'){
        const s = ix.slice().sort((a, b) => X[a][f] - X[b][f]);
        if(kind === 'class'){
          const L = {}, R = {}; classes.forEach(k => { L[k] = 0; R[k] = 0; }); s.forEach(i => { R[y[i]]++; });
          for(let k = 0; k < s.length - 1; k++){ const i = s[k]; L[y[i]]++; R[y[i]]--; if(X[i][f] === X[s[k + 1]][f]) continue;
            const nl = k + 1, nr = s.length - nl; if(nl < o.minLeaf || nr < o.minLeaf) continue;
            const g = (nl * gini(L, nl) + nr * gini(R, nr)) / s.length;
            if(!best || g < best.g - 1e-12) best = {g, f, thr: (X[i][f] + X[s[k + 1]][f]) / 2}; }
        } else {
          let sl = 0, ql = 0, sr = 0, qr = 0; s.forEach(i => { sr += y[i]; qr += y[i] * y[i]; });
          for(let k = 0; k < s.length - 1; k++){ const i = s[k], v = y[i]; sl += v; ql += v * v; sr -= v; qr -= v * v; if(X[i][f] === X[s[k + 1]][f]) continue;
            const nl = k + 1, nr = s.length - nl; if(nl < o.minLeaf || nr < o.minLeaf) continue;
            const g = ((ql - sl * sl / nl) + (qr - sr * sr / nr)) / s.length;
            if(!best || g < best.g - 1e-12) best = {g, f, thr: (X[i][f] + X[s[k + 1]][f]) / 2}; }
        }
      } else {
        for(const val of new Set(ix.map(i => X[i][f]))){
          const l = ix.filter(i => X[i][f] === val), r = ix.filter(i => X[i][f] !== val); if(l.length < o.minLeaf || r.length < o.minLeaf) continue;
          const g = (l.length * impOf(l.map(i => y[i])) + r.length * impOf(r.map(i => y[i]))) / ix.length;
          if(!best || g < best.g - 1e-12) best = {g, f, val}; }
      }
    }
    if(!best || best.g >= node.imp - 1e-12) return node;
    const goL = i => best.thr != null ? X[i][best.f] <= best.thr : X[i][best.f] === best.val;
    node.f = best.f; node.name = P[best.f].name; node.thr = best.thr; node.val = best.val;
    node.left = grow(ix.filter(goL), depth + 1); node.right = grow(ix.filter(i => !goL(i)), depth + 1);
    return node;
  }
  return grow(X.map((_, i) => i), 0);
}
function treeLeaf(node, x){ while(node.left){ node = (node.thr != null ? x[node.f] <= node.thr : x[node.f] === node.val) ? node.left : node.right; } return node; }
function treeSize(node){ return node.left ? (a => ({nodes: 1 + a[0].nodes + a[1].nodes, leaves: a[0].leaves + a[1].leaves, depth: 1 + Math.max(a[0].depth, a[1].depth)}))([treeSize(node.left), treeSize(node.right)]) : {nodes: 1, leaves: 1, depth: 0}; }

/* ── 학습기: fit(훈련 표) → 모델 {predict(표) → 예측값 배열} ── */
function learner(type, s){
  s = Object.assign({}, s);
  const name = s.name || {tree: '결정트리', knn: 'k-최근접 이웃', linreg: '선형 회귀'}[type];
  function fit(t){
    const enc = makeEncoder(t, type !== 'tree');
    if(!enc.kind) throw new Error('타깃을 정하지 않음');
    if(!enc.parts.length) throw new Error('특징이 없음');
    if(type === 'linreg' && enc.kind !== 'reg') throw new Error('선형 회귀는 타깃이 수치형일 때만 사용');
    const [X, y] = hasY(enc.enc(t), enc.y(t)); if(!X.length) throw new Error('학습할 데이터가 없음');
    const m = {type, name, kind: enc.kind, enc, classes: enc.kind === 'class' ? enc.target.values : null, target: enc.target.name, nTrain: X.length};
    if(type === 'tree'){
      m.root = buildTree(X, y, enc, {maxDepth: s.limitDepth === false ? 1e9 : (+s.maxDepth || 100), minLeaf: Math.max(1, +s.minLeaf || 1), minSplit: Math.max(2, +s.minSplit || 2), majority: s.useMajority === false ? 101 : (+s.majority || 95)});
      m.size = treeSize(m.root); m.predictX = x => treeLeaf(m.root, x).value;
    } else if(type === 'knn'){
      const k = Math.max(1, Math.min(+s.k || 5, X.length)), man = s.metric === 'manhattan', wd = s.weights === 'distance';
      m.predictX = x => { const d = X.map((r, i) => { let v = 0; for(let j = 0; j < r.length; j++){ const e = r[j] - x[j]; v += man ? Math.abs(e) : e * e; } return [man ? v : Math.sqrt(v), i]; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, k);
        const w = d.map(p => wd ? 1 / (p[0] + 1e-9) : 1);
        if(enc.kind === 'reg') return d.reduce((a, p, i) => a + w[i] * y[p[1]], 0) / w.reduce((a, b) => a + b, 0);
        const vote = {}; d.forEach((p, i) => { vote[y[p[1]]] = (vote[y[p[1]]] || 0) + w[i]; });
        let best = null; m.classes.forEach(c => { if(vote[c] != null && (best == null || vote[c] > vote[best] + 1e-12)) best = c; }); return best; };
    } else {
      const p = X[0].length + 1, A = Array.from({length: p}, () => new Array(p + 1).fill(0));
      X.forEach((r, i) => { const row = [1, ...r]; for(let a = 0; a < p; a++){ for(let b = 0; b < p; b++) A[a][b] += row[a] * row[b]; A[a][p] += row[a] * y[i]; } });
      for(let a = 1; a < p; a++) A[a][a] += 1e-9;       // 겹치는 열이 있어도 풀리게 아주 작은 값
      for(let c = 0; c < p; c++){ let piv = c; for(let r = c + 1; r < p; r++) if(Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r; [A[c], A[piv]] = [A[piv], A[c]];
        const d = A[c][c] || 1e-12; for(let r = 0; r < p; r++){ if(r === c) continue; const f = A[r][c] / d; if(f) for(let k = c; k <= p; k++) A[r][k] -= f * A[c][k]; } }
      m.coef = A.map((r, i) => r[p] / (r[i] || 1e-12)); m.predictX = x => x.reduce((a, v, j) => a + v * m.coef[j + 1], m.coef[0]);
    }
    m.predict = tt => enc.enc(tt).map(m.predictX);
    return m;
  }
  return {type, name, settings: s, fit};
}

/* ── 평가 ── */
/* method: 'cv'(교차 검증) | 'random'(무작위 샘플링) | 'train'(훈련 데이터로 평가) | 'test'(테스트 데이터로 평가) */
function evaluate(t, learners, o, testT){
  const enc0 = makeEncoder(t, false); if(!enc0.kind) throw new Error('타깃을 정하지 않음');
  const tj = targetOf(t), rowsOK = t.rows.filter(r => r[tj] != null), data = withRows(t, rowsOK), n = rowsOK.length, r = rng(o.seed || 1);
  const pairs = [];       // [훈련 표, 평가 표]
  if(o.method === 'train') pairs.push([data, data]);
  else if(o.method === 'test'){ if(!testT) throw new Error('테스트 데이터가 연결되지 않음'); const j = testT.cols.findIndex(c => c.name === t.cols[tj].name); if(j < 0) throw new Error('테스트 데이터에 타깃이 없음');
    pairs.push([data, withRows(testT, testT.rows.filter(x => x[j] != null))]); }
  else {
    const strat = o.stratified !== false && enc0.kind === 'class';
    const groups = strat ? Object.values(rowsOK.reduce((g, row, i) => { (g[row[tj]] = g[row[tj]] || []).push(i); return g; }, {})) : [rowsOK.map((_, i) => i)];
    if(o.method === 'cv'){ const k = Math.max(2, Math.min(+o.folds || 5, n)), fold = new Array(n); let c = 0; groups.forEach(g => shuffle(g, r).forEach(i => { fold[i] = c++ % k; }));
      for(let f = 0; f < k; f++) pairs.push([withRows(t, rowsOK.filter((_, i) => fold[i] !== f)), withRows(t, rowsOK.filter((_, i) => fold[i] === f))]); }
    else for(let rep = 0; rep < (+o.repeats || 10); rep++){ const tr = new Array(n).fill(false);
      groups.forEach(g => { const s = shuffle(g, r); s.slice(0, Math.round(s.length * (+o.trainPct || 66) / 100)).forEach(i => { tr[i] = true; }); });
      pairs.push([withRows(t, rowsOK.filter((_, i) => tr[i])), withRows(t, rowsOK.filter((_, i) => !tr[i]))]); }
  }
  const res = {kind: enc0.kind, target: enc0.target.name, classes: enc0.kind === 'class' ? enc0.target.values : null, actual: [], names: learners.map(l => l.name), predicted: learners.map(() => []), errors: learners.map(() => null), nTrain: pairs[0][0].rows.length, nTest: 0, folds: pairs.length};
  pairs.forEach(([tr, te]) => { const j = te.cols.findIndex(c => c.name === enc0.target.name); te.rows.forEach(x => res.actual.push(x[j]));
    learners.forEach((l, k) => { if(res.errors[k]) return; try { const m = l.fit(tr); m.predict(te).forEach(v => res.predicted[k].push(v)); } catch(e){ res.errors[k] = e.message; } }); });
  res.nTest = res.actual.length;
  return res;
}
function confusion(actual, pred, classes){ const m = classes.map(() => classes.map(() => 0)), ix = {}; classes.forEach((c, i) => { ix[c] = i; });
  actual.forEach((a, i) => { if(ix[a] != null && ix[pred[i]] != null) m[ix[a]][ix[pred[i]]]++; }); return m; }
/* target: 범주 이름 또는 '' (범주별 값을 데이터 수로 가중 평균 — Orange 의 「범주 평균」) */
function scoreClass(actual, pred, classes, target){
  const m = confusion(actual, pred, classes), n = actual.length || 1, per = classes.map((c, i) => { const tp = m[i][i], fn = m[i].reduce((a, b) => a + b, 0) - tp, fp = m.reduce((a, r) => a + r[i], 0) - tp;
    const p = tp + fp ? tp / (tp + fp) : 0, rc = tp + fn ? tp / (tp + fn) : 0; return {p, r: rc, f1: p + rc ? 2 * p * rc / (p + rc) : 0, w: tp + fn}; });
  const ca = classes.reduce((a, c, i) => a + m[i][i], 0) / n, k = classes.indexOf(target);
  const avg = key => per.reduce((a, x) => a + x[key] * x.w, 0) / (per.reduce((a, x) => a + x.w, 0) || 1);
  return k >= 0 ? {ca, precision: per[k].p, recall: per[k].r, f1: per[k].f1} : {ca, precision: avg('p'), recall: avg('r'), f1: avg('f1')};
}
function scoreReg(actual, pred){ const n = actual.length || 1, m = mean(actual); let se = 0, ae = 0, tot = 0;
  actual.forEach((a, i) => { const e = pred[i] - a; se += e * e; ae += Math.abs(e); tot += (a - m) * (a - m); });
  return {mse: se / n, rmse: Math.sqrt(se / n), mae: ae / n, r2: tot ? 1 - se / tot : NaN}; }

return {rng, parseCSV, tableFromCSV, retype, idx, feats, targetOf, withRows, nMissing, numsOf, mean, boxStats, mode, pearson, correlations,
        impute, normalize, OPS, selectRows, sample, makeEncoder, learner, treeSize, evaluate, confusion, scoreClass, scoreReg};
})();
if(typeof module !== 'undefined') module.exports = CML;
