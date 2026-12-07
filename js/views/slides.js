/* ═══════════════════════════════════════
   views/slides.js — 🖥️ 수업자료 슬라이드

   PPT 를 이미지로 내보내서 올리면, 선생님이 넘기는 대로
   모든 학생 화면이 같이 넘어갑니다.
     선생님: 업로드 → '같이 보기 시작' → ← → 로 넘김
     학생  : 홈에 '지금 수업 중' 배너 → 누르면 같은 장면
             혼자 앞뒤로 보다가 '선생님 화면으로' 누르면 다시 합류
═══════════════════════════════════════ */

/* 지금 화면에 그릴 자료.
   학생이 단원에서 연 자료(SLIDE_VIEW_DECK)가 있으면 그것을, 없으면 이번 시간 자료를. */
function curDeck(){
  if(SLIDE_VIEW_DECK) return deckById(SLIDE_VIEW_DECK);
  return SLIDE_DECK;
}
// 단원에서 연 자료를 보는 중인지 (혼자 보기 — 선생님을 따라가지 않음)
function _isUnitView(){ return !!SLIDE_VIEW_DECK; }

function _slideImgs(){ const d = curDeck(); return (d && d.images) || []; }
// 실습 슬라이드인지 (이미지 대신 게임이 뜨는 장)
function _isGame(im){ return !!(im && im.type === 'game'); }
function _slideCount(){ return _slideImgs().length; }
function _clampPage(p){ return Math.max(0, Math.min(_slideCount() - 1, p || 0)); }

/* ── 학생 ── */
function vStSlides(){
  const imgs = _slideImgs();
  if(!imgs.length){
    // 단원에서 연 자료인데 선생님이 그 자료를 지운 경우
    if(_isUnitView()) return emptyBox('🖥️', '이 수업자료는 선생님이 지웠어요.');
    return emptyBox('🖥️', '이번 시간에 볼 수업자료가 아직 없어요.');
  }

  /* 단원에서 연 자료는 '혼자 보기' 입니다 — 선생님이 지금 다른 자료를 넘기고 있어도
     따라가지 않습니다. (복습용으로 여는 것이므로) */
  const unitView = _isUnitView();
  const live = unitView ? {} : (SLIDE_LIVE || {});
  const teacherPage = _clampPage(live.page);
  const page = (!unitView && SLIDE_FOLLOW && live.on) ? teacherPage : _clampPage(SLIDE_MYPAGE);
  const im = imgs[page];

  if(SLIDE_SHOW_ALL) return _vStNotesAll();
  if(SLIDE_FULL && !_isGame(im)) return _vStSlideFull(imgs, page, live, teacherPage, unitView);

  // 실습 슬라이드 — 선생님이 이 장으로 넘기면 각자 화면에서 게임이 시작 가능
  if(_isGame(im)){
    const back = (live.on && !SLIDE_FOLLOW)
      ? `<button class="sl-rejoin" data-action="sl-follow">선생님 화면으로 돌아가기 (${teacherPage + 1}장)</button>` : '';
    return `<div class="sl-bar">
        ${live.on ? '<span class="sl-live"><i></i>같이 보는 중</span>' : '<span class="sl-chip">실습</span>'}
        <span class="sl-page">${page + 1} / ${imgs.length}</span>
      </div>${back}${gameView(im.gameId)}`;
  }

  const offBar = (live.on && !SLIDE_FOLLOW)
    ? `<button class="sl-rejoin" data-action="sl-follow">선생님 화면으로 돌아가기 (${teacherPage + 1}장)</button>`
    : '';

  const statusChip = unitView
    ? `<span class="sl-chip">다시 보기 — 수업 때 쓴 메모가 그대로 있어요</span>`
    : live.on
    ? `<span class="sl-live"><i></i>같이 보는 중</span>`
    : `<span class="sl-chip">혼자 보는 중 — 선생님이 시작하면 자동으로 따라갑니다</span>`;

  // 메모가 있는 장에 점을 찍어 나중에 찾기 쉽게
  const dots = imgs.map((_, i) => {
    const has = (SLIDE_NOTES[i] || '').trim();
    return `<i class="sl-dot${i === page ? ' on' : ''}${has ? ' has' : ''}" title="${i + 1}장${has ? ' · 메모 있음' : ''}"></i>`;
  }).join('');

  const noteCount = Object.values(SLIDE_NOTES).filter(v => (v || '').trim()).length;
  const savedTxt = SLIDE_NOTE_SAVED ? `저장됨 ${fmtDt(SLIDE_NOTE_SAVED)}` : '입력하면 자동 저장돼요';

  return `
    <div class="sl-bar">
      ${curDeck()?.title ? `<span class="sl-deck-title">${esc(curDeck().title)}</span>` : ''}
      ${statusChip}
      <span class="sl-page">${page + 1} / ${imgs.length}</span>
    </div>
    ${offBar}
    <div class="sl-split">
      <div class="sl-left">
        <div class="sl-stage">
          <img class="sl-img" decoding="sync" fetchpriority="high" src="${esc(im.url)}" alt="${page + 1}번째 슬라이드"
               data-ink-deck="${esc(curDeck()?.id || '')}" data-ink-page="${page}"
               data-action="sl-full"/>
        </div>
        <div class="sl-dots">${dots}</div>
        <div class="sl-nav">
          <button class="sl-btn" data-action="sl-prev" ${page === 0 ? 'disabled' : ''}>← 이전</button>
          <button class="sl-btn" data-action="sl-full">⛶ 전체 화면</button>
          <button class="sl-btn" data-action="sl-next" ${page === imgs.length - 1 ? 'disabled' : ''}>다음 →</button>
        </div>
      </div>

      <div class="sl-right">
        <div class="sl-note-head">
          <div>
            <div class="sl-note-title">${page + 1}장 메모</div>
            <div class="sl-note-sub">${esc(savedTxt)}</div>
          </div>
          <button class="btn-xs" data-action="sl-notes-all">모아보기${noteCount ? ` (${noteCount})` : ''}</button>
        </div>
        <textarea class="sl-note" data-action="sl-note" data-page="${page}"
          placeholder="이 장에서 기억할 점을 적어보세요.&#10;선생님이 다음 장으로 넘겨도 여기 적은 건 그대로 남아요.">${esc(SLIDE_NOTES[page] || '')}</textarea>
        <div class="sl-note-foot">이 메모는 선생님이 볼 수 있어요</div>
      </div>
    </div>`;
}

/* ⛶ 전체 화면 (2026-11-10 선생님 — 「전체보기 했을 때도 메모 작성할 수 있도록 · 같이 넘어가도록」)
   예전 「크게 보기」는 사진 한 장을 띄우는 창이라 선생님이 넘겨도 그대로였고 메모도 못 썼습니다.
   이제는 render() 가 그리는 화면이라 선생님이 넘기면 함께 넘어가고, 오른쪽 메모 칸에 바로 씁니다.
   메모는 보통 화면과 같은 칸(data-action="sl-note")이라 저장도 같습니다. */
let SLIDE_FULL = false;
let SLIDE_FULL_MEMO = true;      // 전체 화면에서 메모 칸 보이기
function _vStSlideFull(imgs, page, live, teacherPage, unitView){
  const im = imgs[page];
  const back = (live.on && !SLIDE_FOLLOW)
    ? `<button class="slf-rejoin" data-action="sl-follow">선생님 화면으로 (${teacherPage + 1}장)</button>` : '';
  const chip = unitView ? '<span class="slf-chip">다시 보기</span>'
    : live.on ? '<span class="sl-live"><i></i>같이 보는 중</span>' : '<span class="slf-chip">혼자 보는 중</span>';
  const savedTxt = SLIDE_NOTE_SAVED ? `저장됨 ${fmtDt(SLIDE_NOTE_SAVED)}` : '입력하면 자동 저장돼요';
  return `<div class="slf${SLIDE_FULL_MEMO ? ' memo' : ''}" id="slf">
    <div class="slf-bar">
      ${chip}
      <span class="slf-page">${page + 1} / ${imgs.length}</span>
      ${back}
      <span class="slf-sp"></span>
      <button class="slf-b" data-action="sl-full-memo">${SLIDE_FULL_MEMO ? '메모 숨기기' : '📝 메모'}</button>
      <button class="slf-b" data-action="sl-full-close">✕ 닫기</button>
    </div>
    <div class="slf-body">
      <div class="slf-stage">
        <button class="slf-arrow l" data-action="sl-prev" ${page === 0 ? 'disabled' : ''} aria-label="이전">‹</button>
        <img class="slf-img" decoding="sync" fetchpriority="high" src="${esc(im.url)}" alt="${page + 1}번째 슬라이드"
          data-ink-deck="${esc(curDeck()?.id || '')}" data-ink-page="${page}"/>
        <button class="slf-arrow r" data-action="sl-next" ${page === imgs.length - 1 ? 'disabled' : ''} aria-label="다음">›</button>
      </div>
      ${SLIDE_FULL_MEMO ? `<div class="slf-memo">
        <div class="sl-note-title">${page + 1}장 메모</div>
        <div class="sl-note-sub">${esc(savedTxt)}</div>
        <textarea class="sl-note slf-note" data-action="sl-note" data-page="${page}"
          placeholder="이 장에서 기억할 점을 적어보세요.">${esc(SLIDE_NOTES[page] || '')}</textarea>
      </div>` : ''}
    </div>
  </div>`;
}

/* 내 메모 모아보기 — 수업 끝나고 복습·정리용 */
function _vStNotesAll(){
  const imgs = _slideImgs();
  const rows = imgs.map((im, i) => {
    const t = (SLIDE_NOTES[i] || '').trim();
    if(!t) return '';
    return `<div class="sl-nrow">
      <button class="sl-nrow-thumb" data-action="sl-goto" data-i="${i}">
        <img src="${esc(im.url)}" alt=""/><span>${i + 1}</span>
      </button>
      <div class="sl-nrow-text">${esc(t)}</div>
    </div>`;
  }).filter(Boolean).join('');

  return `<button class="rep-back" data-action="sl-notes-all">← 슬라이드로</button>
    <div class="sl-note-head" style="margin-bottom:14px">
      <div class="sl-note-title">내가 적은 메모</div>
      ${rows ? `<button class="btn-xs" data-action="sl-copy-notes">📋 전체 복사</button>` : ''}
    </div>
    ${rows || emptyBox('📝', '아직 적은 메모가 없어요. 슬라이드를 보면서 적어보세요.')}`;
}

/* ── 선생님 ──
   두 화면입니다.
     목록(SLIDE_TC_SEL = null) : 올려둔 수업자료가 카드로. 여기서 '이번 시간에 열기'
     자료 하나(SLIDE_TC_SEL)   : 넘기기·발표 모드·실습 넣기 등 기존 조작판
*/
function vTcSlides(){
  if(!TC_CLS) return emptyBox('👆', '관리할 반을 먼저 선택하세요.');
  return SLIDE_TC_SEL ? _vTcDeckDetail() : _vTcDeckList();
}

/* 새 수업자료 올리기 상자 — 목록 아래에 늘 붙어 있습니다 */
function _vTcDeckUpload(){
  return `<div class="section">
    <div class="sec-title">새 수업자료 올리기</div>
    <div class="box-info" style="margin-bottom:12px">
      파워포인트에서 <b>파일 → 내보내기 → 그림으로</b> (또는 다른 이름으로 저장 → PNG) 하면
      슬라이드가 장당 이미지로 나옵니다. 그 이미지들을 <b>한꺼번에</b> 선택해서 올려주세요.
      파일 이름 순서대로 정렬됩니다.
    </div>
    <div class="form">
      <div class="field">
        <label>슬라이드 이미지 (여러 장 선택)</label>
        <input id="sl-file" type="file" accept="image/*" multiple/>
      </div>
      <div class="field"><label>제목</label>
        <input id="sl-title" type="text" placeholder="예) 1차시 지능과 인공지능"/></div>
      ${multiClassPicker('sl', TC_CLS?.id, {
        sameSubject: true, allChecked: true, label: '올릴 반 (체크한 반에 모두 올라갑니다)' })}
      <div class="prog-wrap" id="sl-prog">
        <div class="prog-label">올리는 중... <span id="sl-pct">0%</span></div>
        <div class="prog-bar"><div class="prog-fill" id="sl-pfill" style="width:0%"></div></div>
      </div>
      <div id="sl-err" class="err"></div>
      <button id="sl-upload" class="btn-p" data-action="sl-upload" ${SLIDE_UPLOADING ? 'disabled' : ''}>
        올리기</button>
    </div>
  </div>`;
}

/* 수업자료 목록 — 차시별로 쌓아두고, 이번 시간에 볼 것 하나를 고릅니다 */
function _vTcDeckList(){
  const live = SLIDE_LIVE || {};
  // deckId 가 없던 시절 자료는 syncCurrentDeck() 이 '그 하나'를 열어둔 것으로 칩니다.
  // 목록 표시도 학생이 실제로 보는 것과 같아야 하므로 SLIDE_DECK 기준으로 맞춥니다.
  const openId = live.deckId || SLIDE_DECK?.id || null;

  const cards = SLIDE_DECKS.map(d => {
    const n = (d.images || []).length;
    const cover = (d.images || []).find(im => !_isGame(im));
    const isOpen = d.id === openId;
    const games = (d.images || []).filter(_isGame).length;
    return `<div class="deck-card${isOpen ? ' on' : ''}">
      <button class="deck-cover" data-action="sl-open" data-id="${esc(d.id)}">
        ${cover ? `<img src="${esc(cover.url)}" alt=""/>` : '<span class="deck-cover-none">🖥️</span>'}
        ${isOpen ? `<span class="deck-badge">${live.on ? '같이 보는 중' : '이번 시간'}</span>` : ''}
      </button>
      <div class="deck-body">
        <div class="deck-title">${esc(d.title || '제목 없는 수업자료')}</div>
        <div class="deck-meta">${n}장${games ? ` · 실습 ${games}개` : ''}${d.updatedAt ? ` · ${fmtDt(d.updatedAt)}` : ''}</div>
        <div class="deck-btns">
          <button class="btn-xs" data-action="sl-open" data-id="${esc(d.id)}">열어보기</button>
          <button class="btn-xs" data-action="sl-rename" data-id="${esc(d.id)}">이름 바꾸기</button>
          ${isOpen
            ? `<button class="btn-xs btn-danger" data-action="sl-unpick">이번 시간에서 내리기</button>`
            : `<button class="btn-xs btn-pick" data-action="sl-pick" data-id="${esc(d.id)}">이번 시간에 열기</button>`}
          <button class="btn-xs btn-danger" data-action="sl-delete" data-id="${esc(d.id)}">삭제</button>
        </div>
      </div>
    </div>`;
  }).join('');

  const head = `<div class="section">
    <div class="sec-title">수업자료</div>
    <div class="box-info" style="margin-bottom:12px">
      차시마다 자료를 올려두고, <b>이번 시간에 볼 것 하나</b>를 고르세요.
      고른 자료는 학생 홈 화면에 바로 뜹니다.
      ${openId ? '' : '<br>지금은 아무것도 열지 않아서 학생 화면에는 수업자료가 보이지 않습니다.'}
    </div>
    ${SLIDE_DECKS.length ? `<div class="deck-grid">${cards}</div>`
      : emptyBox('🖥️', '아직 올린 수업자료가 없어요. 아래에서 올려보세요.')}
  </div>`;

  return head + _vTcDeckUpload();
}

/* 자료 하나 — 넘기기·발표 모드 조작판 (기존 화면) */
function _vTcDeckDetail(){
  const deck = deckById(SLIDE_TC_SEL);
  if(!deck) { SLIDE_TC_SEL = null; return _vTcDeckList(); }

  const live = SLIDE_LIVE || {};
  // 목록과 같은 기준 — deckId 가 없던 시절 자료도 '열린 것'으로 봅니다
  const isOpen = (live.deckId || SLIDE_DECK?.id || null) === deck.id;
  const imgs = deck.images || [];
  const back = `<button class="rep-back" data-action="sl-back">← 수업자료 목록</button>`;

  if(!imgs.length) return back + emptyBox('🖥️', '이 자료에는 슬라이드가 없습니다.');

  // 넘기기는 '이번 시간에 연 자료' 에만 의미가 있습니다 (학생 화면이 따라오는 대상)
  if(!isOpen){
    const thumbs = imgs.map((im, i) => `
      <div class="sl-thumb${_isGame(im) ? ' game' : ''}">
        ${_isGame(im) ? '<span class="sl-thumb-game">실습</span>' : `<img src="${esc(im.url)}" alt=""/>`}
        <span>${i + 1}</span>
      </div>`).join('');
    return back + `<div class="section">
      <div class="sl-ctrl-head">
        <div>
          <div class="sec-title" style="margin:0">${esc(deck.title || '수업자료')} · ${imgs.length}장</div>
          <div class="sl-ctrl-sub">이번 시간 자료가 아닙니다. 열어야 넘기기·발표 모드를 쓸 수 있어요.</div>
        </div>
        <div class="sl-ctrl-btns">
          <button class="btn-p" data-action="sl-pick" data-id="${esc(deck.id)}">이번 시간에 열기</button>
        </div>
      </div>
      <div class="sl-stage tc"><img class="sl-img" decoding="sync" src="${esc((imgs.find(im=>!_isGame(im))||imgs[0]).url)}" alt=""/></div>
      <div class="sl-thumbs">${thumbs}</div>
    </div>`;
  }

  const page = _clampPage(live.page);
  const thumbs = imgs.map((im, i) => `
    <button class="sl-thumb${i === page ? ' on' : ''}${_isGame(im) ? ' game' : ''}" data-action="sl-go" data-i="${i}">
      ${_isGame(im) ? '<span class="sl-thumb-game">실습</span>' : `<img src="${esc(im.url)}" alt=""/>`}
      <span>${i + 1}</span>
    </button>`).join('');

  const control = `<div class="section">
    <div class="sl-ctrl-head">
      <div>
        <div class="sec-title" style="margin:0">${esc(deck.title || '수업자료')} · ${imgs.length}장</div>
        <div class="sl-ctrl-sub">${live.on
          ? '학생 화면이 지금 이 장을 따라오고 있습니다.'
          : '학생 홈에 이 자료가 떠 있습니다. 같이 보기를 켜면 모든 학생 화면이 이 장으로 맞춰집니다.'}</div>
      </div>
      <div class="sl-ctrl-btns">
        ${_isGame(imgs[page])
          ? `<button class="btn-xs btn-danger" data-action="sl-game-del">실습 장 빼기</button>`
          : `<details class="sl-addmenu"><summary class="btn-sm">＋ 실습 장 넣기 ▾</summary>
              <div class="sl-addlist">${Object.entries(GAMES).map(([gid, g], i) =>
                `<button class="${i === 0 ? 'sl-addtop' : ''}" data-action="sl-game-add" data-gameid="${gid}"
                   title="${esc(g.desc || '')}">${g.ico} ${esc(g.label)}</button>`).join('')}</div></details>`}
        <button class="btn-sm" data-action="sl-present">🔳 발표 모드</button>
        <button class="btn-sm" data-action="sl-presenter">🎤 발표자 보기</button>
        <button class="${live.on ? 'btn-sm btn-danger' : 'btn-p'}" data-action="sl-toggle" data-on="${live.on ? '0' : '1'}">
          ${live.on ? '같이 보기 끝내기' : '같이 보기 시작'}
        </button>
      </div>
    </div>

    ${_isGame(imgs[page])
      ? `<div class="sl-stage tc game">${gameTeacherBoard(imgs[page].gameId)}</div>`
      : `${typeof inkToolbar === 'function' ? inkToolbar('tc') : ''}<div class="sl-stage tc"><img class="sl-img" decoding="sync" fetchpriority="high" src="${esc(imgs[page].url)}" alt=""
          data-ink-deck="${esc(deck.id)}" data-ink-page="${page}"/></div>`}
    <div class="sl-nav">
      <button class="sl-btn" data-action="sl-prev" ${page === 0 ? 'disabled' : ''}>← 이전</button>
      <span class="sl-page">${page + 1} / ${imgs.length}</span>
      <button class="sl-btn" data-action="sl-next" ${page === imgs.length - 1 ? 'disabled' : ''}>다음 →</button>
    </div>
    <div class="sl-hint">키보드 <b>←</b> <b>→</b> 로도 넘길 수 있어요 ·
      <b>🎤 발표자 보기</b>를 누르면 노트북에 다음 장·내 메모가 뜹니다</div>
    <div class="sl-thumbs">${thumbs}</div>
    ${_vTcMemoBox(page)}
    ${_vTcSlideNotes(page)}
  </div>`;

  return back + control;
}

/* 선생님: 이 장에서 할 말 (대본) — 발표자 보기 창에서도 같은 것을 씁니다.
   학생 메모와 다른 곳(slides/{반}/tcNotes)에 저장돼 학생에게는 안 보입니다. */
function _vTcMemoBox(page){
  const memoCount = Object.values(SLIDE_TC_MEMO || {}).filter(v => (v || '').trim()).length;
  return `<div class="sl-memo">
    <div class="sl-memo-head">
      <span class="sl-memo-t">🎤 ${page + 1}장에서 할 말</span>
      <span class="sl-memo-sub">나만 봅니다${memoCount ? ` · 적어둔 장 ${memoCount}개` : ''}</span>
    </div>
    <textarea class="sl-memo-input" data-action="sl-memo" data-page="${page}"
      placeholder="이 장에서 할 말을 적어두세요. 발표자 보기 창에도 그대로 보입니다."
      >${esc(SLIDE_TC_MEMO[page] || '')}</textarea>
  </div>`;
}

/* 선생님: 지금 장에 학생들이 적은 메모 — "따라오고 있나" 확인용 */
function _vTcSlideNotes(page){
  const entries = Object.entries(SLIDE_NOTE_ALL || {})
    .map(([snum, byPage]) => ({ snum, text: (byPage || {})[page] || '' }))
    .filter(e => e.text.trim());

  const head = `<div class="sl-tcn-head">
    <span>이 장에 메모한 학생 <b>${entries.length}명</b>${STUDENTS.length ? ` / ${STUDENTS.length}` : ''}</span>
    <button class="btn-xs" data-action="sl-tc-notes">${SLIDE_TC_NOTES ? '접기' : '메모 보기'}</button>
  </div>`;

  if(!SLIDE_TC_NOTES) return head;
  if(!entries.length) return head + `<div class="sl-tcn-empty">아직 이 장에 메모한 학생이 없습니다.</div>`;

  const rows = entries.map(e => {
    const st = STUDENTS.find(s => s.number === e.snum);
    return `<div class="sl-tcn-row">
      <div class="sl-tcn-who">${esc(st?.name || e.snum)}</div>
      <div class="sl-tcn-text">${esc(e.text)}</div>
    </div>`;
  }).join('');
  return head + `<div class="sl-tcn-list">${rows}</div>`;
}

/* ═══════════════════════════════════════
   🔳 발표 모드 — 교실 화면에 띄우는 전체화면 (PPT 슬라이드쇼처럼)

   #root 를 다시 그려도 사라지지 않게 #modal-root 에 따로 올리고,
   페이지가 바뀔 때 _presentSync() 로 그림만 갈아끼웁니다.
     ← → PageUp/PageDown Space : 넘기기 (프리젠터 리모컨 포함)
     화면 왼쪽/오른쪽 클릭       : 이전/다음
     B                        : 검은 화면 (칠판 볼 때)
     ESC                      : 끝내기
═══════════════════════════════════════ */
let PRESENT_ON = false;
let PRESENT_NEXT = false;      // 발표자 보기(다음 장 미리보기) 켜짐 여부 — N 키
let _presentHideTimer = null;

function openPresent(){
  if(!_slideCount()) return;
  PRESENT_ON = true;
  const host = document.getElementById('modal-root');
  host.innerHTML = `
    <div class="pv" id="pv">
      <img class="pv-img" id="pv-img" decoding="sync" fetchpriority="high" src="" alt=""/>
      <div class="pv-game" id="pv-game"></div>
      <div class="pv-black" id="pv-black"></div>
      <div class="pv-bar" id="pv-bar">
        <button class="pv-btn" data-action="pv-prev">←</button>
        <span class="pv-page" id="pv-page"></span>
        <button class="pv-btn" data-action="pv-next">→</button>
        <span class="pv-sep"></span>
        <button class="pv-btn pv-nextbtn" data-action="pv-nexttoggle">다음 장</button>
        <span class="pv-hint">← → 넘기기 · N 다음장 · B 검은화면 · ESC 끝내기</span>
        <button class="pv-btn pv-exit" data-action="pv-exit">끝내기</button>
      </div>
      <div class="pv-zone left"  data-action="pv-prev"></div>
      <div class="pv-zone right" data-action="pv-next"></div>
      ${typeof inkToolbar === 'function' ? inkToolbar('pv') : ''}  <!-- ✏️ 필기 (js/slide-ink.js) -->

      <!-- 발표자 보기 — 다음 장 미리보기. N 키로 켜고 끕니다.
           교실 화면 한 대만 쓰면 학생도 보이므로 기본은 꺼둡니다. -->
      <div class="pv-next${PRESENT_NEXT ? ' on' : ''}" id="pv-next">
        <div class="pv-next-h">다음 장 <b id="pv-next-n"></b></div>
        <div class="pv-next-body" id="pv-next-body"></div>
      </div>
    </div>`;

  const pv = document.getElementById('pv');
  pv.requestFullscreen?.().catch(() => {});   // 실패해도 화면 전체를 덮는 오버레이라 사용 가능
  _presentSync();
  _pvPokeBar();

  pv.addEventListener('mousemove', _pvPokeBar);
  document.addEventListener('fullscreenchange', _pvOnFsChange);
}

function closePresent(){
  PRESENT_ON = false;
  clearInterval(_pvRankTimer); _pvRankTimer = null;
  document.removeEventListener('fullscreenchange', _pvOnFsChange);
  if(document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  document.getElementById('modal-root').innerHTML = '';
  render();
}

// 전체화면을 ESC·F11 로 빠져나가면 발표 모드도 함께 끝냄
function _pvOnFsChange(){
  if(!document.fullscreenElement && PRESENT_ON) closePresent();
}

// 페이지가 바뀌었을 때 그림만 교체 (오버레이는 그대로)
function _presentSync(){
  if(!PRESENT_ON) return;
  const imgs = _slideImgs();
  const page = _clampPage(SLIDE_LIVE?.page);
  const img  = document.getElementById('pv-img');
  const game = document.getElementById('pv-game');
  const label = document.getElementById('pv-page');
  const isGame = _isGame(imgs[page]);

  if(img)  img.style.display  = isGame ? 'none' : '';
  if(game){
    game.style.display = isGame ? 'flex' : 'none';
    // 실습 장에서는 순위판을 띄우고 3초마다 갱신 — 앞에서 순위가 오르내리는 게 보이게
    if(isGame){ game.innerHTML = gameTeacherBoard(imgs[page].gameId); _pvRankPoll(true, imgs[page].gameId); }
    else _pvRankPoll(false);
  }
  if(!isGame && img && imgs[page]) img.src = imgs[page].url;
  // ✏️ 필기 — 이 그림이 어느 자료 몇 장인지 (실습 장이면 지움)
  if(img){ if(isGame){ delete img.dataset.inkPage; } else { img.dataset.inkDeck = curDeck()?.id || ''; img.dataset.inkPage = page; } }
  if(label) label.textContent = `${page + 1} / ${imgs.length}`;
  _pvNextSync(page, imgs);
}

/* 다음 장 미리보기 갱신 — 실습 장이면 그림 대신 '실습' 이라고 알려줍니다. */
function _pvNextSync(page, imgs){
  const box  = document.getElementById('pv-next');
  const body = document.getElementById('pv-next-body');
  const numEl= document.getElementById('pv-next-n');
  if(!box || !body) return;
  box.classList.toggle('on', PRESENT_NEXT);
  if(!PRESENT_NEXT) return;

  const nx = imgs[page + 1];
  if(!nx){
    if(numEl) numEl.textContent = '';
    body.innerHTML = `<div class="pv-next-end">마지막 장입니다</div>`;
    return;
  }
  if(numEl) numEl.textContent = `${page + 2} / ${imgs.length}`;
  body.innerHTML = _isGame(nx)
    ? `<div class="pv-next-game">${gameDef(nx.gameId).ico} 실습<span>${esc(gameDef(nx.gameId).label)}</span></div>`
    : `<img src="${esc(nx.url)}" alt=""/>`;
}

function _pvToggleNext(){
  PRESENT_NEXT = !PRESENT_NEXT;
  _pvNextSync(_clampPage(SLIDE_LIVE?.page), _slideImgs());
  _pvPokeBar();
}

// 발표 중 실습 장에서만 도는 순위 갱신 타이머
let _pvRankTimer = null;
function _pvRankPoll(on, gameId){
  clearInterval(_pvRankTimer); _pvRankTimer = null;
  if(!on || !TC_CLS) return;
  const tick = async () => {
    const all = await loadGameScores(TC_CLS.id, gameId);
    const rows = Object.entries(all).map(([n, v]) => ({ num: n, name: v.name, best: v.best || 0 }));
    if(gameId === 'puzzle-8'){
      P8_RANK = rows.map(r => ({ ...r, moves: p8ToMoves(r.best) })).sort((a, b) => a.moves - b.moves);
    } else {
      PW_RANK = rows.sort((a, b) => b.best - a.best);
    }
    const g = document.getElementById('pv-game');
    if(g && PRESENT_ON) g.innerHTML = gameTeacherBoard(gameId);
  };
  tick();
  _pvRankTimer = setInterval(tick, 3000);
}

// 조작 바는 2.5초 뒤 사라졌다가 마우스를 움직이면 다시 나옴
function _pvPokeBar(){
  const bar = document.getElementById('pv-bar');
  if(!bar) return;
  bar.classList.remove('hide');
  clearTimeout(_presentHideTimer);
  _presentHideTimer = setTimeout(() => bar.classList.add('hide'), 2500);
}

function _pvToggleBlack(){
  document.getElementById('pv-black')?.classList.toggle('on');
}

/* ═══════════════════════════════════════
   🎤 발표자 보기 — 창을 두 개로 (노트북 + 프로젝터)

   교실 화면(프로젝터) : 지금 슬라이드만        ← 발표 모드 창
   내 화면(노트북)     : 다음 장 + 내 대본 메모 ← 이 창

   같은 앱이 연 창이라 부모 창의 상태를 그대로 씁니다. 넘기기는 Firebase 의
   live 를 거치므로 학생 화면도 같이 따라옵니다.
   대본 메모는 slides/{반}/tcNotes 에 저장 — 학생에게는 안 보입니다.
═══════════════════════════════════════ */
let PRESENTER_WIN = null;
let _pwMemoTimer = null;
let _pwMemoPage = null;
let _pwClock = null;
let _pwStart = 0;

function openPresenter(){
  if(!TC_CLS || !_slideCount()){ toast('먼저 수업자료를 열어주세요.', 'err'); return; }

  const w = window.open('', 'sd-presenter', 'width=1180,height=780');
  if(!w){ toast('팝업이 막혀 있습니다. 주소창 오른쪽에서 허용해 주세요.', 'err'); return; }
  PRESENTER_WIN = w;
  _pwStart = Date.now();

  w.document.open();
  w.document.write(_pwShellHtml());
  w.document.close();

  const $ = id => w.document.getElementById(id);
  $('prev').onclick  = () => _pwGo(-1);
  $('next').onclick  = () => _pwGo(1);
  $('black').onclick = () => _pvToggleBlack();
  $('reset').onclick = () => { _pwStart = Date.now(); };
  $('memo').addEventListener('input', () => _pwQueueMemo($('memo').value));

  // 이 창은 별개 문서라 앱 쪽 드롭 차단이 닿지 않습니다 — 여기에도 걸어 둡니다
  ['dragenter', 'dragover', 'drop'].forEach(type => {
    w.document.addEventListener(type, e => {
      if(!e.target || e.target.tagName !== 'TEXTAREA') return;
      e.preventDefault();
      e.stopPropagation();
      if(e.dataTransfer) e.dataTransfer.dropEffect = 'none';
    }, true);
  });

  w.addEventListener('keydown', e => {
    if(e.target && e.target.tagName === 'TEXTAREA') return;
    if(['ArrowRight', 'PageDown', ' '].includes(e.key)){ e.preventDefault(); _pwGo(1); }
    else if(['ArrowLeft', 'PageUp'].includes(e.key)){ e.preventDefault(); _pwGo(-1); }
    else if(e.key === 'b' || e.key === 'B'){ e.preventDefault(); _pvToggleBlack(); }
  });
  w.addEventListener('beforeunload', () => { PRESENTER_WIN = null; });

  presenterSync();
  loadTcSlideMemo(TC_CLS.id, curDeck()?.id).then(() => presenterSync());
  clearInterval(_pwClock);
  _pwClock = setInterval(_pwTick, 1000);
}

function _pwShellHtml(){
  const title = esc(curDeck()?.title || '수업자료');
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8">'
    + '<title>발표자 보기 — ' + title + '</title><style>'
    + '*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}'
    + 'body{height:100vh;overflow:hidden;background:#17181B;color:#ECEDEF;'
    + 'font-family:Pretendard,-apple-system,"Segoe UI",system-ui,sans-serif;'
    + 'display:flex;flex-direction:column}'
    + '.top{display:flex;align-items:center;gap:12px;padding:10px 16px;'
    + 'background:#101114;border-bottom:1px solid #2A2B2F;flex:none;flex-wrap:wrap}'
    + '.pg{font-size:15px;font-weight:800;font-variant-numeric:tabular-nums}'
    + '.clock{font-size:15px;font-weight:800;color:#FFC83D;font-variant-numeric:tabular-nums}'
    + '.live{font-size:12px;font-weight:800;padding:4px 10px;border-radius:99px;'
    + 'background:#2A2B2F;color:#B7B9BF}'
    + '.live.on{background:#FFC83D;color:#1B1B1D}'
    + '.sp{flex:1}'
    + 'button{font:inherit;font-size:13px;font-weight:700;padding:7px 14px;border-radius:8px;'
    + 'border:1px solid #2A2B2F;background:#1E1F23;color:#ECEDEF;cursor:pointer}'
    + 'button:hover{background:#2A2B2F}'
    + 'button.main{background:#FFC83D;border-color:#FFC83D;color:#1B1B1D}'
    + '.body{flex:1;display:grid;grid-template-columns:1.35fr 1fr;gap:14px;padding:14px;min-height:0}'
    + '.col{display:flex;flex-direction:column;gap:10px;min-height:0;min-width:0}'
    + '.lab{font-size:11.5px;font-weight:800;color:#7A7C83;letter-spacing:.04em}'
    + '.stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;'
    + 'background:#000;border:1px solid #2A2B2F;border-radius:10px;overflow:hidden}'
    + '.stage img{max-width:100%;max-height:100%;object-fit:contain;display:block}'
    + '.stage .game{color:#FFC83D;font-weight:800;font-size:20px;text-align:center;padding:20px}'
    + '.stage .end{color:#7A7C83;font-size:14px}'
    + '.next{flex:none;height:34%}'
    + '.memo{flex:1;min-height:0;display:flex;flex-direction:column}'
    + 'textarea{flex:1;min-height:0;width:100%;resize:none;padding:13px 15px;'
    + 'background:#1E1F23;color:#ECEDEF;border:1px solid #2A2B2F;border-radius:10px;'
    + 'font:inherit;font-size:15px;line-height:1.75;outline:none}'
    + 'textarea:focus{border-color:#FFC83D}'
    + '.saved{font-size:11.5px;color:#7A7C83;margin-top:5px;min-height:15px}'
    + '.hint{padding:8px 16px;font-size:11.5px;color:#5F6167;border-top:1px solid #2A2B2F;flex:none}'
    + '@media (max-width:900px){.body{grid-template-columns:1fr}}'
    + '</style></head><body>'
    + '<div class="top">'
    +   '<span class="pg" id="pg"></span>'
    +   '<span class="live" id="live"></span>'
    +   '<span class="clock" id="clock">00:00</span>'
    +   '<span class="sp"></span>'
    +   '<button id="prev">← 이전</button>'
    +   '<button class="main" id="next">다음 →</button>'
    +   '<button id="black">검은 화면</button>'
    +   '<button id="reset">시간 초기화</button>'
    + '</div>'
    + '<div class="body">'
    +   '<div class="col"><div class="lab">지금 — 교실 화면에 나가는 것</div>'
    +     '<div class="stage" id="cur"></div></div>'
    +   '<div class="col"><div class="lab">다음 장</div>'
    +     '<div class="stage next" id="nxt"></div>'
    +     '<div class="memo">'
    +       '<div class="lab" style="margin-bottom:6px">내 메모 — 이 장에서 할 말'
    +         ' <span style="color:#5F6167;font-weight:600">(학생에게 안 보임)</span></div>'
    +       '<textarea id="memo" placeholder="이 장에서 할 말을 적어두세요. 자동으로 저장됩니다."></textarea>'
    +       '<div class="saved" id="saved"></div>'
    +     '</div></div>'
    + '</div>'
    + '<div class="hint">← → 넘기기 · B 검은 화면 &nbsp;|&nbsp; 이 창은 노트북에, 발표 모드 창은 프로젝터에 두세요</div>'
    + '</body></html>';
}

async function _pwGo(d){
  if(!TC_CLS) return;
  await _pwFlushMemo();                         // 넘어가기 전에 쓰던 메모부터 저장
  await setLive(TC_CLS.id, { page: _clampPage((SLIDE_LIVE?.page || 0) + d) });
  _presentSync();                               // 프로젝터(발표 모드) 화면
  presenterSync();                              // 내 화면
  render();
}

function _pwTick(){
  const w = PRESENTER_WIN;
  if(!w || w.closed){ clearInterval(_pwClock); _pwClock = null; PRESENTER_WIN = null; return; }
  const el = w.document.getElementById('clock');
  if(!el) return;
  const s = Math.floor((Date.now() - _pwStart) / 1000);
  el.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

// 슬라이드 한 장을 발표자 창에 그리는 조각
function _pwSlideHtml(im, endText){
  if(!im) return '<span class="end">' + esc(endText) + '</span>';
  if(_isGame(im)) return '<div class="game">' + gameDef(im.gameId).ico + ' 실습<br>'
    + '<span style="font-size:14px;color:#B7B9BF">' + esc(gameDef(im.gameId).label) + '</span></div>';
  return '<img src="' + esc(im.url) + '" alt=""/>';
}

function presenterSync(){
  const w = PRESENTER_WIN;
  if(!w || w.closed){ PRESENTER_WIN = null; return; }
  const d = w.document;
  const imgs = _slideImgs();
  const page = _clampPage(SLIDE_LIVE?.page);

  const pg = d.getElementById('pg');
  if(pg) pg.textContent = (page + 1) + ' / ' + imgs.length;

  const live = d.getElementById('live');
  if(live){
    live.textContent = SLIDE_LIVE?.on ? '학생과 같이 보는 중' : '학생에게 아직 안 보임';
    live.className = 'live' + (SLIDE_LIVE?.on ? ' on' : '');
  }

  const cur = d.getElementById('cur');
  if(cur) cur.innerHTML = _pwSlideHtml(imgs[page], '슬라이드 없음');
  const nxt = d.getElementById('nxt');
  if(nxt) nxt.innerHTML = _pwSlideHtml(imgs[page + 1], '마지막 장입니다');

  // 메모 — 쓰는 중에는 건드리지 않습니다 (커서가 튀지 않게)
  const memo = d.getElementById('memo');
  if(memo && d.activeElement !== memo){
    memo.value = SLIDE_TC_MEMO[page] || '';
    const sv = d.getElementById('saved');
    if(sv) sv.textContent = '';
  }
}

/* 대본 메모 자동 저장 (1.2초) — 장을 넘길 때는 넘어가기 전에 먼저 저장 */
function _pwQueueMemo(text){
  const w = PRESENTER_WIN;
  if(!w || w.closed) return;
  _pwMemoPage = _clampPage(SLIDE_LIVE?.page);
  SLIDE_TC_MEMO[_pwMemoPage] = text;
  const sv = w.document.getElementById('saved');
  if(sv) sv.textContent = '쓰는 중…';
  clearTimeout(_pwMemoTimer);
  _pwMemoTimer = setTimeout(() => _pwFlushMemo(), 1200);
}

async function _pwFlushMemo(){
  clearTimeout(_pwMemoTimer); _pwMemoTimer = null;
  if(_pwMemoPage === null || !TC_CLS) return;
  const page = _pwMemoPage;
  _pwMemoPage = null;
  try {
    await saveTcSlideMemo(TC_CLS.id, curDeck()?.id, page, SLIDE_TC_MEMO[page] || '');
    const w = PRESENTER_WIN;
    if(w && !w.closed){
      const sv = w.document.getElementById('saved');
      if(sv) sv.textContent = '저장됨';
    }
  } catch(e){ console.warn('[발표자] 메모 저장 실패:', e.message || e); }
}

function closePresenter(){
  clearInterval(_pwClock); _pwClock = null;
  if(PRESENTER_WIN && !PRESENTER_WIN.closed) PRESENTER_WIN.close();
  PRESENTER_WIN = null;
}
