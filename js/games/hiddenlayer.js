/* ═══════════════════════════════════════
   games/hiddenlayer.js — 🧠 은닉층 실습 (실습 장) · 2026-12-01

   선생님(12/1) 「실습도 버튼 누르면 실습 페이지로 연결되게 · 파일 보내는 거 너무 귀찮아」.
   복습 퀴즈 장과 같은 모양 — 큰 버튼 하나, 누르면 새 탭에 hidden-layer.html.
   수업자료 화면의 「＋ 실습 장 넣기 ▾ → 🧠 은닉층 실습」으로 끼웁니다.
   제출 · 순위는 없습니다(실습 페이지가 혼자 돌아감).
═══════════════════════════════════════ */

function _hlCard(sub){
  return _lqCard('🧠', '은닉층을 추가해 학습시키기', sub, 'hidden-layer.html', '실습 열기 ▶');
}
function vHiddenLayer(){ return _hlCard('버튼을 누르면 새 탭에 실습 화면이 열립니다'); }
function hlBoardForTeacher(){ return _hlCard('학생은 이 장에서 「실습 열기」를 누릅니다. 교실 화면에 같이 띄워 보여 줄 때도 이 버튼을 누르세요'); }
function hlLeave(){}
function hlLoadRank(){}

/* 🧪 텐서플로 플레이그라운드 한글판 (실습 장) · 2026-12-01
   선생님(12/1) 「영어 사이트라 애들이 이해 못해 · 한글 사이트로 · 생긴 것도 비슷하게」.
   원본(Apache 2.0)을 화면 글만 한글로 옮겨 playground/ 에 둠. 말은 교과서 129쪽 활동 7 의 이름대로. */
const TFPG_URL = 'playground/index.html#activation=tanh&batchSize=10&dataset=circle&regDataset=reg-plane&learningRate=0.03'
  + '&regularizationRate=0&noise=0&networkShape=4,2&seed=0.28553&showTestData=false&discretize=false&percTrainData=50'
  + '&x=true&y=true&xTimesY=false&xSquared=false&ySquared=false&cosX=false&sinX=false&cosY=false&sinY=false'
  + '&collectStats=false&problem=classification&initZero=false&hideText=false';
function _tpCard(sub){ return _lqCard('🧪', '텐서플로 플레이그라운드', sub, TFPG_URL, '플레이그라운드 열기 ▶'); }
function vTfPlayground(){ return _tpCard('버튼을 누르면 새 탭에 한글판 플레이그라운드가 열립니다'); }
function tpBoardForTeacher(){ return _tpCard('학생은 이 장에서 「플레이그라운드 열기」를 누릅니다. 교실 화면에 같이 띄울 때도 이 버튼을 누르세요'); }
function tpLeave(){}
function tpLoadRank(){}
