/* ═══════════════════════════════════════
   games/games.js — 실습 게임 목록

   실습 슬라이드(slides/{반}/decks/…/images 안의 {type:'game', gameId})와
   단원 구성(unitContent)에서 gameId 로 게임을 찾아 씁니다.

   게임을 새로 만들면 파일을 하나 만들고 여기에 한 줄만 더하면 됩니다.
   ⚠ index.html 에서 이 파일보다 게임 파일들이 먼저 실려야 합니다.
═══════════════════════════════════════ */
const GAMES = {
  'ml-quiz': {
    ico: '🏆', label: '복습 퀴즈',
    desc: '교실 화면에 문제 → 학생은 각자 화면에서 골라 답함 → 정답자 · 문제 설명 → 상위 5명 시상대 (ml-quiz.html)',
    view: () => vLiveQuiz(),
    leave: () => lqLeave(),
    loadRank: () => lqLoadRank(),
    teacherBoard: () => lqBoardForTeacher(),
  },
  'hidden-layer': {
    ico: '🧠', label: '은닉층 실습',
    desc: '은닉층과 노드 개수를 바꿔 학습 → 잘못 분류한 점 0개 만들기 (hidden-layer.html 새 탭)',
    view: () => vHiddenLayer(),
    leave: () => hlLeave(),
    loadRank: () => hlLoadRank(),
    teacherBoard: () => hlBoardForTeacher(),
  },
  'tf-playground': {
    ico: '🧪', label: '텐서플로 플레이그라운드',
    desc: '교과서 129쪽 활동 7 · 텐서플로 플레이그라운드 한글판을 새 탭에서 엶 (playground/)',
    view: () => vTfPlayground(),
    leave: () => tpLeave(),
    loadRank: () => tpLoadRank(),
    teacherBoard: () => tpBoardForTeacher(),
  },
  'plant-water': {
    ico: '🌿', label: '식물 물 주기',
    desc: '4×4 화분에 30초 동안 물 주기 → 끝나면 방금 쓴 지능 요소를 되짚어 줍니다',
    view: () => vPlantWater(),
    leave: () => pwLeave(),
    loadRank: () => pwLoadRank(),
    teacherBoard: () => pwBoardForTeacher(),
  },
  'maze': {
    ico: '🧭', label: '미로 탐사',
    desc: '미로의 갈림길이 곧 탐색 트리의 상태 → 너비 우선·깊이 우선으로 직접 탐사',
    view: () => vMaze(),
    leave: () => mzLeave(),
    loadRank: () => mzLoadRank(),
    teacherBoard: () => mzBoardForTeacher(),
  },
  'city-cost': {
    ico: '🏙', label: '도시 배달',
    desc: '길마다 걸리는 시간이 다른 도시에서 가장 빨리 가는 길 찾기 → 균일 비용 탐색을 스스로 찾아냄',
    view: () => vCityCost(),
    leave: () => ccLeave(),
    loadRank: () => ccLoadRank(),
    teacherBoard: () => ccBoardForTeacher(),
  },
  'city-astar': {
    ico: '🧭', label: '도시 배달 — 지도를 보고',
    desc: '도시마다 목적지까지의 직선거리가 적힌 지도 · g+h 가 가장 작은 곳부터 열어 A* 를 스스로 찾아냄',
    view: () => vCityAstar(),
    leave: () => caLeave(),
    loadRank: () => caLoadRank(),
    teacherBoard: () => caBoardForTeacher(),
  },
  'puzzle-astar': {
    ico: '🧠', label: '8퍼즐 A* 탐색',
    desc: '교과서 37쪽 활동3 · 만들어진 상태마다 g·h·f 를 직접 계산해 넣고 f 가 가장 작은 것을 고름',
    view: () => vPuzzleAstar(),
    leave: () => paLeave(),
    loadRank: () => paLoadRank(),
    teacherBoard: () => paBoardForTeacher(),
  },
  'rule-car': {
    ico: '🚗', label: '자율주행차 규칙 만들기',
    desc: '조건·행동 카드로 IF-THEN 규칙(지식 베이스)을 만들어 주행 시험 6개 상황을 통과 · 규칙이 부딪치면 충돌',
    view: () => vRuleCar(),
    leave: () => rcLeave(),
    loadRank: () => rcLoadRank(),
    teacherBoard: () => rcBoardForTeacher(),
  },
  'puzzle-8': {
    ico: '🧩', label: '8퍼즐 맞추기',
    desc: '학습지 앞면과 같은 판 · 빈칸을 옮겨 목표 상태 만들기 → 맞추면 깊이 2 탐색 트리로 내 경로 확인',
    view: () => vPuzzle8(),
    leave: () => p8Leave(),
    loadRank: () => p8LoadRank(),
    teacherBoard: () => p8BoardForTeacher(),
  },
  'data-fix': {
    ico: '🔁', label: '데이터를 바꾸면 모델이 달라진다',
    desc: '프로그램은 그대로 두고 학습 사진만 바꿔 두 번 학습 → 좋은 데이터가 좋은 모델을 만든다는 것을 직접 봄',
    view: () => vDataFix(),
    leave: () => dfLeave(),
    loadRank: () => dfLoadRank(),
    teacherBoard: () => dfBoardForTeacher(),
  },
};

// 모르는 id 가 와도 화면이 비지 않게 첫 게임으로 떨어집니다
/* 학생 홈 「🎮 실습 게임」 칸에 늘 보이는 게임 — 반 종류(type)별.
   수업자료에 끼우지 않고 홈에서 바로 엽니다 (2026-09-11 선생님 요청) */
const HOME_GAMES = { ai: ['rule-car'] };

/* gameId 가 없는 옛 실습 장은 식물 물 주기(처음 만든 게임)입니다.
   gameId 가 있는데 모르는 것은 **새로 만든 실습을 아직 못 받은 화면**입니다 — 12/1 은닉층 실습이
   식물 물 주기로 떠서 헷갈렸음. 새로고침하라고 알려 줍니다. */
const _GAME_STALE = {
  ico: '🔄', label: '새 실습',
  view: () => emptyBox('🔄', '새로 넣은 실습입니다. 화면을 새로고침(Ctrl+F5)하면 보입니다.'),
  leave(){}, loadRank(){},
  teacherBoard: () => emptyBox('🔄', '새로 넣은 실습입니다. 화면을 새로고침(Ctrl+F5)하면 보입니다.'),
};
function gameDef(id){ return GAMES[id] || (id ? _GAME_STALE : GAMES['plant-water']); }
function gameView(id){ return gameDef(id).view(); }
function gameTeacherBoard(id){ return gameDef(id).teacherBoard(); }
function gameLoadRank(id){ return gameDef(id).loadRank(); }

// 실습 장을 벗어날 때 — 어느 게임이 돌고 있었는지 몰라도 되게 전부 정리
function gameLeaveAll(){
  for(const g of Object.values(GAMES)){
    try { g.leave(); } catch(e){ /* 아직 안 실린 게임은 넘어갑니다 */ }
  }
}
