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
