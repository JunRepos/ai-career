# -*- coding: utf-8 -*-
"""verify/canvas-ml-check.py — 기계학습 캔버스 계산(js/canvas-ml.js)을 scikit-learn 값과 견줍니다 (CLAUDE.md 14).
   python verify/canvas-ml-check.py"""
import json, os, subprocess, sys
import numpy as np, pandas as pd
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import precision_recall_fscore_support, accuracy_score, confusion_matrix, mean_squared_error, mean_absolute_error, r2_score
sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
js = json.loads(subprocess.run(['node', os.path.join(HERE, 'canvas-ml-check.cjs')], capture_output=True, check=True).stdout.decode('utf-8'))
bad = 0
def ok(name, cond, note=''):
    global bad
    if not cond: bad += 1
    print(('✔ ' if cond else '✘ ') + name + (' — ' + note if note else ''))
same = lambda a, b: sum(1 for x, y in zip(a, b) if x == y)

# ── 분류 ──
f = js['fire']; df = pd.read_csv(os.path.join(ROOT, 'data', 'firewatch_ko.csv'), encoding='utf-8-sig')
feat = [c for c, t, r in f['cols'] if r == 'feature']; ok('산불: 속성은 수치형 8개', len(feat) == 8 and all(t == 'num' for c, t, r in f['cols'] if r == 'feature'), ', '.join(feat))
Xraw, y = df[feat].values.astype(float), df['관측 상태'].values; ytr, yte = y[:168], y[168:]
fill = lambda A: np.where(np.isnan(A), np.nanmean(A[:168], axis=0), A)      # 캔버스와 같이 훈련 데이터의 평균으로 결측치를 채움
X = fill(Xraw); Xtr, Xte = X[:168], X[168:]
print(f'  산불 데이터 결측치 {int(np.isnan(Xraw).sum())}개')
ok('산불: 평가 행의 실제 값', list(yte) == f['actual'])
# 지니 계수가 똑같은 분할이 둘 이상이면 scikit-learn 은 random_state 에 따라 고릅니다 — 씨앗 30개 가운데 가장 많이 맞는 것과 견줍니다
best = max((DecisionTreeClassifier(max_depth=3, random_state=rs).fit(Xtr, ytr) for rs in range(30)), key=lambda m: same(m.predict(Xte), f['tree'])); p = best.predict(Xte)
ok('결정 트리(깊이 3) 예측이 scikit-learn 과 같음', same(p, f['tree']) == len(p), f"{same(p, f['tree'])}/{len(p)} · 잎 {f['treeSize']['leaves']} (sklearn {best.get_n_leaves()}) · 씨앗 30개에서 맞은 수 {sorted(set(same(DecisionTreeClassifier(max_depth=3, random_state=rs).fit(Xtr, ytr).predict(Xte), f['tree']) for rs in range(30)))}")
p5 = KNeighborsClassifier(5).fit(Xtr, ytr).predict(Xte); ok('k-최근접 이웃(k=5) 예측', same(p5, f['knn']) >= len(p5) - 1, f"{same(p5, f['knn'])}/{len(p5)} (동점일 때만 다를 수 있음)")
p7 = KNeighborsClassifier(7, weights='distance', metric='manhattan').fit(Xtr, ytr).predict(Xte); ok('k-최근접 이웃(k=7, 맨해튼, 거리 가중) 예측', same(p7, f['knnD']) == len(p7), f"{same(p7, f['knnD'])}/{len(p7)}")
mn, mx = np.nanmin(Xraw, 0), np.nanmax(Xraw, 0); Xn = fill((Xraw - mn) / (mx - mn)); pn = KNeighborsClassifier(5).fit(Xn[:168], ytr).predict(Xn[168:]); ok('정규화(최소-최대) 뒤 k-최근접 이웃 예측', same(pn, f['knnNorm']) >= len(pn) - 1, f"{same(pn, f['knnNorm'])}/{len(pn)}")
cls = f['classes']; pr, rc, f1, _ = precision_recall_fscore_support(yte, f['tree'], labels=cls, zero_division=0)
ok('범주별 정밀도, 재현율, F1', all(abs(pr[i] - f['score']['per'][i]['precision']) < 1e-9 and abs(rc[i] - f['score']['per'][i]['recall']) < 1e-9 and abs(f1[i] - f['score']['per'][i]['f1']) < 1e-9 for i in range(len(cls))), ' '.join(f"{c} {pr[i]:.3f}/{rc[i]:.3f}" for i, c in enumerate(cls)))
w = precision_recall_fscore_support(yte, f['tree'], labels=cls, average='weighted', zero_division=0)
ok('범주 평균(가중) 정밀도, 재현율, F1, 정확도', abs(w[0] - f['score']['avg']['precision']) < 1e-9 and abs(w[1] - f['score']['avg']['recall']) < 1e-9 and abs(w[2] - f['score']['avg']['f1']) < 1e-9 and abs(accuracy_score(yte, f['tree']) - f['score']['avg']['ca']) < 1e-9, f"정확도 {f['score']['avg']['ca']:.4f}")
ok('혼동 행렬', confusion_matrix(yte, f['tree'], labels=cls).tolist() == f['cm'], str(f['cm']))
c0 = f['corr'][0]; ok('상관계수(가장 큰 쌍)', abs(df[c0['a']].corr(df[c0['b']]) - c0['r']) < 1e-9, f"{c0['a']} × {c0['b']} = {c0['r']:.4f}")
t = df['온도(℃)'].values; b = f['box']; ok('상자 그림 사분위수', all(abs(np.nanpercentile(t, q) - b[k]) < 1e-9 for q, k in ((25, 'q1'), (50, 'med'), (75, 'q3'))), f"Q1 {b['q1']} 중앙값 {b['med']} Q3 {b['q3']}")

# ── 회귀 ──
g = js['fruit']; d2 = pd.read_csv(os.path.join(ROOT, 'data', 'fruit_ko.csv'), encoding='utf-8-sig')
feat2 = [c for c, t, r in g['cols'] if r == 'feature']; num2 = [c for c, t, r in g['cols'] if r == 'feature' and t == 'num']; cat2 = [c for c, t, r in g['cols'] if r == 'feature' and t == 'cat']
print(f'  과일 데이터 결측치 {int(d2[feat2 + ["당도(Brix)"]].isna().sum().sum())}개')
for c in num2: d2[c] = d2[c].fillna(d2[c][:168].mean())
for c in cat2: d2[c] = d2[c].fillna(d2[c][:168].mode()[0])
y2 = d2['당도(Brix)'].values; H = pd.get_dummies(d2[feat2], columns=cat2).astype(float).values
trm = ~np.isnan(y2[:168]); tem = ~np.isnan(y2[168:])       # 목표 변수가 빈 행은 학습과 평가에서 뺌
pl = LinearRegression().fit(H[:168][trm], y2[:168][trm]).predict(H[168:][tem]); ok('선형 회귀 예측(범주형 속성 포함)', np.allclose(pl, g['lin'], atol=1e-4), f"가장 큰 차이 {np.abs(pl - np.array(g['lin'])).max():.2e} · 속성 {', '.join(feat2)}")
ok('MSE, RMSE, MAE, R2', abs(mean_squared_error(y2[168:][tem], g['lin']) - g['score']['mse']) < 1e-9 and abs(mean_absolute_error(y2[168:][tem], g['lin']) - g['score']['mae']) < 1e-9 and abs(r2_score(y2[168:][tem], g['lin']) - g['score']['r2']) < 1e-9, f"RMSE {g['score']['rmse']:.4f} R2 {g['score']['r2']:.4f}")
pk = KNeighborsRegressor(5).fit(H[:168][trm], y2[:168][trm]).predict(H[168:][tem]); ok('k-최근접 이웃 회귀 예측', np.allclose(pk, g['knn'], atol=1e-9), f"다른 행 {int((~np.isclose(pk, g['knn'])).sum())}")
Xn2 = d2[num2].values; fits = [DecisionTreeRegressor(max_depth=3, random_state=rs).fit(Xn2[:168][trm], y2[:168][trm]).predict(Xn2[168:][tem]) for rs in range(30)]
m = max(int(np.isclose(pt, g['tree']).sum()) for pt in fits)
ok('회귀 트리(깊이 3, 수치형 속성만) 예측이 scikit-learn 과 같음', m == len(g['tree']), f"{m}/{len(g['tree'])}")

# ── 결측치 ──
d = js['drinks']; d3 = pd.read_csv(os.path.join(ROOT, 'data', 'drinks_ko.csv'), encoding='utf-8-sig')
print('  음료 열:', d['cols'])
ok('결측치 개수', d['missing'] == int(d3.isna().sum().sum()), f"{d['missing']}개 · 평균으로 채운 뒤 {d['after']}개 · 결측 행 제거 {d['dropped']}행 (pandas {int(d3.isna().any(axis=1).sum())}행)")
ok('카페인 평균', abs(d3['카페인(mg)'].mean() - d['caffMean']) < 1e-9, f"{d['caffMean']:.3f}")
print('\n' + ('모두 맞음' if not bad else f'{bad}개가 어긋남'))
sys.exit(1 if bad else 0)
