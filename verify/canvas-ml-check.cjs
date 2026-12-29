/* verify/canvas-ml-check.py 가 부릅니다 — js/canvas-ml.js 로 계산한 값을 JSON 으로 내보냅니다. */
const fs = require('fs'), path = require('path');
const CML = new Function(fs.readFileSync(path.join(__dirname, '..', 'js', 'canvas-ml.js'), 'utf8') + '; return CML;')();
const load = (f, target, skip) => { const t = CML.tableFromCSV(fs.readFileSync(path.join(__dirname, '..', 'data', f), 'utf8'), f);
  t.cols.forEach(c => { if(c.name === target) c.role = 'target'; else if((skip || []).includes(c.name)) c.role = 'skip'; }); return t; };
const cut = (t, k) => [CML.withRows(t, t.rows.slice(0, k)), CML.withRows(t, t.rows.slice(k))];
const out = {};
{ // 분류: 산불 감시 (수치형 속성만)
  const t = load('firewatch_ko.csv', '관측 상태', ['관측소 ID']), [tr, te] = cut(t, 168), tj = CML.targetOf(t);
  out.fire = {cols: t.cols.map(c => [c.name, c.type, c.role]), n: t.rows.length, classes: t.cols[tj].values, actual: te.rows.map(r => r[tj])};
  const tree = CML.learner('tree', {maxDepth: 3, minLeaf: 1, minSplit: 2, useMajority: false}).fit(tr); out.fire.tree = tree.predict(te); out.fire.treeSize = tree.size;
  out.fire.knn = CML.learner('knn', {k: 5}).fit(tr).predict(te);
  out.fire.knnD = CML.learner('knn', {k: 7, metric: 'manhattan', weights: 'distance'}).fit(tr).predict(te);
  out.fire.score = {avg: CML.scoreClass(out.fire.actual, out.fire.tree, out.fire.classes, ''), per: out.fire.classes.map(c => CML.scoreClass(out.fire.actual, out.fire.tree, out.fire.classes, c))};
  out.fire.cm = CML.confusion(out.fire.actual, out.fire.tree, out.fire.classes);
  out.fire.corr = CML.correlations(t).slice(0, 5);
  out.fire.box = CML.boxStats(CML.numsOf(t, t.cols.findIndex(c => c.name === '온도(℃)')));
  const nz = CML.normalize(t, 'minmax'); out.fire.knnNorm = CML.learner('knn', {k: 5}).fit(CML.withRows(nz, nz.rows.slice(0, 168))).predict(CML.withRows(nz, nz.rows.slice(168)));
}
{ // 회귀: 과일 (범주형 속성 포함)
  const t = load('fruit_ko.csv', '당도(Brix)'), tj = CML.targetOf(t), [tr, te0] = cut(t, 168), te = CML.withRows(te0, te0.rows.filter(r => r[tj] != null));   // 목표 변수가 빈 행은 평가에서 뺌
  out.fruit = {cols: t.cols.map(c => [c.name, c.type, c.role]), actual: te.rows.map(r => r[tj])};
  out.fruit.lin = CML.learner('linreg', {}).fit(tr).predict(te);
  const numOnly = x => ({name: x.name, rows: x.rows, cols: x.cols.map(c => c.type === 'cat' ? Object.assign({}, c, {role: 'skip'}) : c)});
  out.fruit.tree = CML.learner('tree', {maxDepth: 3, minLeaf: 1, minSplit: 2}).fit(numOnly(tr)).predict(numOnly(te));
  out.fruit.knn = CML.learner('knn', {k: 5}).fit(tr).predict(te);
  out.fruit.score = CML.scoreReg(out.fruit.actual, out.fruit.lin);
}
{ // 결측치가 있는 데이터
  const t = CML.tableFromCSV(fs.readFileSync(path.join(__dirname, '..', 'data', 'drinks_ko.csv'), 'utf8'), 'drinks');
  out.drinks = {cols: t.cols.map(c => [c.name, c.type, c.role, c.values.length]), missing: CML.nMissing(t), n: t.rows.length};
  const im = CML.impute(t, 'mean'), dr = CML.impute(t, 'drop'); out.drinks.filled = im.filled; out.drinks.dropped = dr.dropped; out.drinks.after = CML.nMissing(im.table);
  out.drinks.caffMean = CML.mean(CML.numsOf(t, t.cols.findIndex(c => c.name === '카페인(mg)')));
}
process.stdout.write(JSON.stringify(out));
