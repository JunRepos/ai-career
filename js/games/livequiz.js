/* ═══════════════════════════════════════
   games/livequiz.js — 🏆 복습 퀴즈 (실습 장) · 2026-11-30

   선생님(11/30) 「수업자료에서도 원하는 파트에 넣을 수 있도록 · 이렇게 복잡하게 말고」
   → 「그냥 사이트 연결되게 · 애들 버튼 클릭하면 새 탭에 문제 사이트」.
   수업자료 화면의 「＋ 실습 장 넣기 ▾ → 🏆 복습 퀴즈」로 지금 장 다음에 끼웁니다(다른 실습 게임과 같은 자리).

   · 이 장에는 큰 버튼 하나만 있습니다. 누르면 새 탭에 ml-quiz.html 이 열립니다.
       선생님 → 진행판(?host) · 학생 → 퀴즈 (로그인한 학번 · 이름으로 바로 입장)
   · 방 = 반 · 자료 id · 몇 번째 퀴즈 장인지로 정해져, 같은 장이면 모두 같은 방에 모입니다.
   · 이름은 주소에 싣지 않고 localStorage(같은 사이트끼리만 보임)로 새 탭에 넘깁니다.
     학생이 이름을 직접 쓰는 칸은 없습니다(11/30 「학생들이 이름으로 장난을 많이 쳐서」).
═══════════════════════════════════════ */

// 이 장의 방 이름 — 자료 id + 몇 번째 퀴즈 장인지 (다른 장을 끼우거나 빼도 바뀌지 않게)
function _lqRoom(page){
  const d = (typeof curDeck === 'function') ? curDeck() : null;
  const imgs = (d && d.images) || [];
  let k = 0;
  for(let i = 0; i < imgs.length && i < page; i++) if(imgs[i] && imgs[i].type === 'game' && imgs[i].gameId === 'ml-quiz') k++;
  return String((d && d.id) || 'deck').replace(/[.#$\[\]\/]/g, '_') + '-q' + (k + 1);
}

function _lqCard(ico, title, sub, href, btn){
  return `<div class="lq-card">
    <div class="lq-ico">${ico}</div>
    <div class="lq-t">${title}</div>
    <div class="lq-s">${sub}</div>
    <a class="lq-go" href="${href}" target="_blank" rel="noopener">${btn}</a>
  </div>`;
}

// 학생 화면
function vLiveQuiz(){
  const cid = (ST_USER && ST_USER.classId) || (SEL_CLS && SEL_CLS.id) || '';
  const live = (typeof _isUnitView === 'function' && _isUnitView()) ? {} : (SLIDE_LIVE || {});
  const page = (SLIDE_FOLLOW && live.on) ? _clampPage(live.page) : _clampPage(SLIDE_MYPAGE);
  if(!cid || !ST_USER) return emptyBox('🏆', '로그인한 학생만 퀴즈에 들어갈 수 있어요.');
  const room = _lqRoom(page);
  // 새 탭이 읽을 이름표 — 이 화면을 그릴 때마다 지금 로그인한 학생으로 덮어씀
  try {
    localStorage.setItem('mlqAuto', JSON.stringify({ sid: String(ST_USER.number), name: ST_USER.name || '', cls: cid, room, ts: Date.now() }));
  } catch(e){}
  return _lqCard('🏆', '기계학습 복습 퀴즈',
    `${esc(ST_USER.name || '')} 님 이름으로 바로 들어갑니다`,
    `ml-quiz.html?from=app&c=${encodeURIComponent(cid)}&room=${encodeURIComponent(room)}`,
    '퀴즈 참여하기 ▶');
}

// 선생님 화면 (수업자료 → 이 장)
function lqBoardForTeacher(){
  const cid = TC_CLS ? TC_CLS.id : '';
  const page = _clampPage(SLIDE_LIVE && SLIDE_LIVE.page);
  // 진행판의 「✏️ 문제 고치기」는 선생님 화면에서 연 경우에만 열림 (학생 컴퓨터에는 이 표시가 없음)
  try { localStorage.setItem('mlqTeacher', JSON.stringify({ cls: cid, ts: Date.now() })); } catch(e){}
  return _lqCard('🏆', '기계학습 복습 퀴즈',
    '진행판을 새 탭에서 열어 교실 화면에 띄우세요 · 학생은 이 장에서 「퀴즈 참여하기」를 누릅니다',
    `ml-quiz.html?host&c=${encodeURIComponent(cid)}&room=${encodeURIComponent(_lqRoom(page))}`,
    '퀴즈 진행판 열기 ▶');
}

function lqLeave(){}
function lqLoadRank(){}

// 화면 꾸밈 — 퀴즈 장 카드 · 「＋ 실습 장 넣기 ▾」 메뉴 (styles.css 를 건드리지 않으려고 여기서 넣음)
(function(){
  const st = document.createElement('style');
  st.textContent =
    '.lq-card{max-width:720px;margin:24px auto;padding:44px 36px;border-radius:24px;text-align:center;color:#fff;'
  + 'background:radial-gradient(600px 300px at 10% -10%,#4b2aa8,transparent 60%),#2a1460;box-shadow:0 10px 30px rgba(0,0,0,.15)}'
  + '.lq-ico{font-size:72px;line-height:1}'
  + '.lq-t{font-size:32px;font-weight:900;margin-top:12px}'
  + '.lq-s{font-size:17px;opacity:.9;margin-top:10px;line-height:1.6}'
  + '.lq-go{display:inline-block;margin-top:24px;padding:18px 40px;border-radius:18px;background:#18a874;color:#fff;font-size:24px;font-weight:900;'
  + 'text-decoration:none;box-shadow:0 6px 0 #0d6b48}'
  + '.lq-go:active{transform:translateY(3px);box-shadow:0 3px 0 #0d6b48}'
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
