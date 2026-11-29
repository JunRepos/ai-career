/* ═══════════════════════════════════════
   games/livequiz.js — 🏆 복습 퀴즈 (실습 장) · 2026-11-30

   선생님(11/30) 「수업자료에서도 원하는 파트에 넣을 수 있도록 · 이렇게 복잡하게 말고」.
   수업자료 화면의 「＋ 실습 장 넣기 ▾ → 🏆 복습 퀴즈」로 지금 장 다음에 끼웁니다(다른 실습 게임과 같은 자리).

   · 선생님이 그 장으로 넘기면 선생님 화면에 진행판(ml-quiz.html?host)이,
     학생 화면에 퀴즈(ml-quiz.html)가 뜹니다. 방 번호를 따로 만들지 않습니다 —
     방 = 반 · 자료 id · 몇 번째 퀴즈 장인지로 정해져 같은 장이면 같은 방입니다.
   · 학생은 로그인한 학번 · 이름으로 바로 들어갑니다(같은 사이트라 퀴즈 창이 ST_USER 를 읽음).
   · 문제 · 점수 · 시상대는 ml-quiz.html 이 맡습니다. DB aiactivity/submissions/{반}/livequiz/{방}.
═══════════════════════════════════════ */

// 이 장의 방 이름 — 자료 id + 몇 번째 퀴즈 장인지 (다른 장을 끼우거나 빼도 바뀌지 않게)
function _lqRoom(page){
  const d = (typeof curDeck === 'function') ? curDeck() : null;
  const imgs = (d && d.images) || [];
  let k = 0;
  for(let i = 0; i < imgs.length && i < page; i++) if(imgs[i] && imgs[i].type === 'game' && imgs[i].gameId === 'ml-quiz') k++;
  return String((d && d.id) || 'deck').replace(/[.#$\[\]\/]/g, '_') + '-q' + (k + 1);
}

function _lqFrame(src, h){
  return `<div class="lq-wrap"><iframe class="lq-frame" src="${src}" style="height:${h}" allow="autoplay" title="복습 퀴즈"></iframe></div>`;
}

// 학생 화면
function vLiveQuiz(){
  const cid = (ST_USER && ST_USER.classId) || (SEL_CLS && SEL_CLS.id) || '';
  const live = (typeof _isUnitView === 'function' && _isUnitView()) ? {} : (SLIDE_LIVE || {});
  const page = (SLIDE_FOLLOW && live.on) ? _clampPage(live.page) : _clampPage(SLIDE_MYPAGE);
  if(!cid || !ST_USER) return emptyBox('🏆', '로그인한 학생만 퀴즈에 들어갈 수 있어요.');
  // let 으로 선언된 ST_USER 는 window 에 붙지 않아 퀴즈 창(iframe)이 못 읽음 → 이름표만 window 에 둠
  window.__lqUser = { number: String(ST_USER.number), name: ST_USER.name || '', classId: cid };
  return _lqFrame(`ml-quiz.html?embed=1&c=${encodeURIComponent(cid)}&room=${encodeURIComponent(_lqRoom(page))}`, 'min(78vh,820px)');
}

// 선생님 화면 (수업자료 → 이 장)
function lqBoardForTeacher(){
  const cid = TC_CLS ? TC_CLS.id : '';
  const page = _clampPage(SLIDE_LIVE && SLIDE_LIVE.page);
  return _lqFrame(`ml-quiz.html?host&embed=1&c=${encodeURIComponent(cid)}&room=${encodeURIComponent(_lqRoom(page))}`, 'min(80vh,860px)');
}

function lqLeave(){}
function lqLoadRank(){}

// 화면 꾸밈 — 퀴즈 틀 · 「＋ 실습 장 넣기 ▾」 메뉴 (styles.css 를 건드리지 않으려고 여기서 넣음)
(function(){
  const st = document.createElement('style');
  st.textContent =
    '.lq-wrap{border-radius:16px;overflow:hidden;background:#2a1460;box-shadow:0 6px 20px rgba(0,0,0,.12)}'
  + '.lq-frame{display:block;width:100%;border:0}'
  + '.sl-addmenu{position:relative;display:inline-block}'
  + '.sl-addmenu>summary{list-style:none;cursor:pointer}'
  + '.sl-addmenu>summary::-webkit-details-marker{display:none}'
  + '.sl-addmenu .sl-addlist{position:absolute;z-index:30;top:calc(100% + 6px);left:0;min-width:280px;background:#fff;border:1px solid #dfe3e8;border-radius:12px;'
  + 'box-shadow:0 10px 30px rgba(0,0,0,.14);padding:6px;display:flex;flex-direction:column;gap:2px}'
  + '.sl-addmenu .sl-addlist button{display:flex;gap:8px;align-items:center;width:100%;text-align:left;background:none;border:0;border-radius:8px;padding:9px 10px;font:inherit;font-size:14px;cursor:pointer}'
  + '.sl-addmenu .sl-addlist button:hover{background:#f1f4f2}'
  + '.sl-addmenu .sl-addlist .sl-addtop{border-bottom:1px solid #eef0f2;margin-bottom:4px;padding-bottom:10px;font-weight:800}';
  document.head.appendChild(st);
})();
