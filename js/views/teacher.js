/* ═══════════════════════════════════════
   views/teacher.js — 선생님 대시보드

   선생님이 로그인한 뒤 보는 모든 탭 화면:
   공지, 과제, 게시판, 출결, 학생관리, 파일, 설정
═══════════════════════════════════════ */

// 선생님 대시보드 메인
function vTeacher(){
  // 반 전환은 사이드바('관리 반' 선택)로 옮겼습니다 — views/shared.js
  const globalTabs = ['settings', 'curriculum'];
  if(!TC_CLS && !globalTabs.includes(TC_TAB)){
    return pwReqBox() + `<div class="tc-empty">
      <div class="tc-empty-dots">${_dotGrid('pick-a-class')}</div>
      <div class="tc-empty-title">관리할 반을 골라주세요</div>
      <div class="tc-empty-sub">왼쪽 메뉴 위쪽의 <b>관리 반</b>에서 선택하면 이 자리에 내용이 나옵니다.</div>
    </div>`;
  }
  _tcNormalizeTab();
  // 비밀번호 초기화 요청은 들어오자마자 보이는 공지 탭과 학생관리 탭 위에 띄웁니다
  // 인공지능 프로젝트 제출 현황으로 가는 큰 단추 (인공지능 기초 반, 공지 탭 위) — projLinkBtn 은 views/student.js
  const proj = (TC_CLS?.type === 'ai' && TC_TAB === 'notice') ? projLinkBtn('프로젝트 제출 현황', '학생별 탐구 보고서와 발표자료 확인') : '';
  const deep = (TC_CLS?.type === 'ai' && TC_TAB === 'notice') ? deepLinkBtn('심화 탐구 제출 현황', '학생별 질문 고치기, 학생에게 열기, 학생이 쓴 글 확인') : '';
  return (['notice', 'students'].includes(TC_TAB) ? pwReqBox() : '') + proj + deep + ((TC_CLS?.type === 'ai' && TC_TAB === 'notice') ? canvasLinkBtn('위젯을 이어 데이터 전처리, 모델 학습, 성능 평가를 직접 해 보기. 선생님 계정으로 열면 이 컴퓨터에만 저장됨') : '') + _tcTabBody();
}

/* ── 🗂️ 포트폴리오 (선생님) ────────────────────────────────
   학생을 고르면 그 학생의 차시별 기록을 학생 화면과 똑같이 보여줍니다.
   세특 쓸 때 근거로 쓰라고 '텍스트로 복사' 버튼을 붙였습니다.
──────────────────────────────────────────────────────── */
function vTcPortfolio(){
  if(!STUDENTS.length) return emptyBox('👥', '등록된 학생이 없습니다. 학생관리에서 먼저 등록하세요.');

  // ① 학생을 고르지 않았으면 명단 그리드
  if(!TC_PF_SNUM){
    const total = ASSIGNMENTS.length;
    const cards = [...STUDENTS].sort((a, b) => a.number.localeCompare(b.number)).map(st => {
      const done = ASSIGNMENTS.filter(a => SUBMISSIONS[a.id]?.[st.number]).length;
      const pct = total ? Math.round(done / total * 100) : 0;
      const tone = !total ? 'none' : pct >= 80 ? 'good' : pct >= 40 ? 'mid' : 'low';
      return `<button class="pf-st ${tone}" data-action="tc-pf-pick" data-snum="${esc(st.number)}">
        <div class="pf-st-top">
          <div class="pf-st-name">${esc(st.name)}</div>
          <div class="pf-st-num">${esc(st.number)}</div>
        </div>
        <div class="pf-st-bar"><div class="pf-st-fill" style="width:${pct}%"></div></div>
        <div class="pf-st-meta">${total ? `제출 ${done} / ${total}` : '수업 없음'}</div>
      </button>`;
    }).join('');
    return `<div class="box-info" style="margin-bottom:16px">학생을 누르면 그 학생이 차시별로 무엇을 했는지 볼 수 있어요. 세특 근거 자료로 그대로 복사할 수 있습니다.</div>
      <div class="pf-st-grid">${cards}</div>`;
  }

  // ② 선택한 학생의 기록
  const st = STUDENTS.find(s => s.number === TC_PF_SNUM);
  if(!st){ TC_PF_SNUM = null; return vTcPortfolio(); }

  return `<div class="pf-head">
      <button class="btn-sm" data-action="tc-pf-back">← 명단으로</button>
      <div class="pf-head-who"><b>${esc(st.name)}</b> · ${esc(st.number)}</div>
      <button class="btn-p btn-sm" data-action="tc-pf-copy" data-snum="${esc(st.number)}">📋 텍스트로 복사</button>
    </div>`
    + _pfBody(TC_PF_SNUM, { clickable: false });
}

// 선생님 사이드바 그룹
function _tcNavGroups(isInfo){
  // 진로는 단원도 '수업'도 안 쓰고 학습지로만 운영합니다.
  const useAssign = isInfo || assignUnits().length > 0;
  const classItems = [{key:'notice', ico:'📢', label:'공지'},
                      {key:'slides', ico:'🖥️', label:'수업자료'}];
  if(useAssign) classItems.push({key:'assign', ico:'📖', label:'수업'});
  classItems.push({key:'attend',   ico:'🗓️', label:'출결'});
  classItems.push({key:'students', ico:'👥', label:'학생관리'});

  const groups = [{ items: [
    {key:'portfolio', ico:'🗂️', label:'포트폴리오'},
  ]}, { label: '학급', items: classItems }];
  // 정보 외 교과반: 단원을 쓰는 과목(인공지능 기초)만 '단원 구성' 노출.
  // 진로는 단원이 없어서 '수업' 탭으로만 운영합니다.
  if(!isInfo && isSubjectCls(TC_CLS)){
    const items = [];
    if(assignUnits().length) items.push({key:'unit', ico:'📚', label:'단원 구성'});
    if(aiaListFor(TC_CLS).length) items.push({key:'aia', ico:'📋', label:'학습지'});
    // Colab 노트북(.ipynb)을 올려 학생이 사이트에서 실행 — 단원 항목 '노트북'으로 학생에게 엽니다
    if(TC_CLS?.type === 'ai') items.push({key:'notebook', ico:'📓', label:'노트북'});
    if(items.length) groups.push({ label: '콘텐츠', items });
  }
  if(TC_CLS?.type === 'ai') groups.push({ label: '계획', items: [{key:'aiplan', ico:'📅', label:'진도 계획'}] });
  if(TC_CLS?.type === 'ai') groups.push({ label: '평가', items: [
    {key:'assess1', ico:'📝', label:'1차 수행평가'},
    {key:'assess2', ico:'📝', label:'2차 수행평가'},
    {key:'assess3', ico:'📝', label:'3차 수행평가'},
    {key:'observe', ico:'✍️', label:'관찰 기록'},
    {key:'scan', ico:'📄', label:'활동지 스캔'},
  ] });
  if(isInfo){
    groups.push({ label: '콘텐츠', items: [
      {key:'unit',     ico:'📚', label:'단원 구성'},
      {key:'notebook', ico:'📓', label:'노트북'},
      {key:'oj',       ico:'💻', label:'OJ'},
      {key:'coderead', ico:'🧩', label:'퀴즈'},
      {key:'aicode',   ico:'💬', label:'AI 코딩'},
    ]});
    groups.push({ label: 'AI·평가', items: [
      {key:'ml',       ico:'🤖', label:'기계학습'},
      {key:"aia",      ico:"📋", label:"학습지"},
      {key:'asmt',     ico:'📝', label:'수행평가'},
      {key:'mlassess', ico:'🧪', label:'ML 수행평가'},
      {key:'scores',   ico:'🏆', label:'점수 관리'},
    ]});
  }
  // 진도 계획은 정보 2-A/2-B 시간표를 전제로 만든 화면 — 정보반이 있을 때만 노출
  const allItems = CLASSES.some(c => c.type === 'info')
    ? [{key:'curriculum', ico:'📅', label:'진도 계획'}, {key:'settings', ico:'⚙️', label:'설정'}]
    : [{key:'settings', ico:'⚙️', label:'설정'}];
  groups.push({ label: '전체', items: allItems });
  return groups;
}

// 본문을 넓게(IDE/표형) 쓰는 선생님 탭
function _tcWideTab(){
  return ['notebook','oj','coderead','curriculum','asmt','scores','mlassess','aicode','assess1','assess2','assess3','aiplan','observe','scan'].includes(TC_TAB);
}
function _tcAutoCollapse(){ return TC_TAB === 'notebook'; }
function toggleTcNav(){ TC_NAV_COLLAPSED = !TC_NAV_COLLAPSED; render(); }

// 선생님 본문 탭 내용
function _tcTabBody(){
  if     (TC_TAB === 'slides')     return vTcSlides();
  else if(TC_TAB === 'portfolio')  return vTcPortfolio();
  else if(TC_TAB === 'notice')     return vTcNotice();
  else if(TC_TAB === 'assign')     return vTcAssign();
  else if(TC_TAB === 'unit')       return vTcUnit();
  else if(TC_TAB === 'board')      return vTcBoard();
  else if(TC_TAB === 'attend')     return vTcAttend();
  else if(TC_TAB === 'students')   return vTcStudents();
  else if(TC_TAB === 'oj')         return vTcOJ();
  else if(TC_TAB === 'notebook')   return vTcNotebook();
  else if(TC_TAB === 'coderead')   return vTcCodeRead();
  else if(TC_TAB === 'aicode')     return vTcAiCode();
  else if(TC_TAB === 'aia')        return vTcAiActivity();
  else if(TC_TAB === 'ml')         return vTcMl();
  else if(TC_TAB === 'asmt')       return vTcAssessment();
  else if(TC_TAB === 'mlassess')   return vTcMlAssess();
  else if(TC_TAB === 'assess1')    return vTcAssess1();
  else if(TC_TAB === 'assess2')    return vTcAssess2();
  else if(TC_TAB === 'assess3')    return vTcAssess3();
  else if(TC_TAB === 'aiplan')     return vTcAiPlan();
  else if(TC_TAB === 'observe')    return vTcObserve();
  else if(TC_TAB === 'scan')       return vTcScan();
  else if(TC_TAB === 'scores')     return vTcScores();
  else if(TC_TAB === 'curriculum') return vTcCurriculum();
  else if(TC_TAB === 'settings')   return vTcSettings();
  return '';
}

// 단원을 안 쓰는 반(진로)에서 '단원 구성' 탭이 남아 있으면 '수업'으로 되돌림
function _tcNormalizeTab(){
  if(!TC_CLS) return;
  const noAssign = TC_CLS.type !== 'info' && !assignUnits().length;   // 진로
  if(TC_TAB === 'unit' && !assignUnits().length) TC_TAB = noAssign ? 'notice' : 'assign';
  if(TC_TAB === 'assign' && noAssign) TC_TAB = 'notice';
}

function setTC(t){
  TC_TAB = t;
  // 1차 수행평가 실시간 구독은 그 탭에 있을 때만
  if(t !== 'assess1') a1TcStop(); else { A1_TC_VIEW = 'list'; A1_TC_SNUM = null; }
  // 2차도 같습니다 (2026-11-05) — 탭을 떠나면 구독을 끊고, 들어오면 명단부터
  if(t !== 'assess2') a2TcStop(); else { A2_VIEW = 'list'; A2_SNUM = null; }
  if(t !== 'assess3') a3TcStop(); else { A3_TC_VIEW = 'list'; A3_TC_SNUM = null; }
  // 수업자료 탭은 늘 목록부터 (지난번에 열어본 자료가 그대로 뜨지 않게)
  if(t === 'slides' && TC_CLS){
    SLIDE_TC_SEL = null; SLIDE_TC_NOTES = false;
    SLIDE_TC_MEMO = {};
    loadAllNotes(TC_CLS.id).then(render);
  }
  if(t === 'portfolio') TC_PF_SNUM = null;   // 탭 다시 누르면 명단부터
  if(t === 'attend' && TC_CLS){
    loadAttendance(TC_CLS.id, AT_DATE).then(render);
  } else if(t === 'curriculum'){
    // 진도 계획은 전역 하나, 최초 진입 시 로드
    loadCurriculum().then(render);
  } else if(t === 'aicode' && TC_CLS){
    // AI 코딩 탭 — active + 전체 학생 세션 로드
    AIC_VIEW = 'manage';
    AIC_TC_SEL_SNUM = null;
    Promise.all([
      loadAicActive(TC_CLS.id),
      loadAllAicSessions(TC_CLS.id)
    ]).then(([_active, sessions]) => {
      AIC_ALL_SESSIONS = sessions || {};
      render();
    });
  } else if(t === 'asmt' && TC_CLS){
    // 수행평가 — 전체 제출 + 점수 로드
    ASMT_TC_VIEW = 'manage';
    ASMT_TC_SEL_SNUM = null;
    Promise.all([
      loadAllAsmtSubmissions(TC_CLS.id),
      loadAllAsmtScores(TC_CLS.id)
    ]).then(([subs, scores]) => {
      ASMT_ALL_SUBS = subs || {};
      ASMT_ALL_SCORES = scores || {};
      render();
    });
  } else if(t === 'aia' && TC_CLS){
    // AI 학습지 관리 — active 확인, 활동 목록으로 초기화
    AIA_VIEW = 'list';
    AIA_SEL = null;
    AIA_TC_SEL_SNUM = null;
    AIA_ALL_SUBS = {};
    AIA_EDIT = null; AIA_DRAFT = null;
    Promise.all([loadAiaActive(TC_CLS.id), loadCustomActivities(TC_CLS.id)]).then(() => render());
  } else if(t === 'ml' && TC_CLS){
    // 🤖 기계학습 체험 관리 — active 토글 + 강화학습 설명
    Promise.all([loadMlActive(TC_CLS.id), loadMlRlDesc(TC_CLS.id)]).then(() => render());
  } else if(t === 'mlassess' && TC_CLS){
    // 📝 ML 수행평가 관리 — 응시토글 + 답안 + 점수 일괄 로드
    MLA_TC_VIEW = 'list'; MLA_TC_SNUM = null; MLA_ALL_SUBS = {}; MLA_TC_SCORES = {};
    MLA_EDIT_DRAFT = null; MLA_EDIT_SAVING = false;
    const cid = TC_CLS.id;
    Promise.all([
      loadMlaActive(cid),
      loadAllAiaSubmissions(cid, 'mlassess'),
      loadAllAsmtScoresExt(cid, 'aicode'),
      loadMlaConfig(cid),
    ]).then(([_a, subs, scores]) => {
      MLA_ALL_SUBS = subs || {};
      MLA_TC_SCORES = scores || {};
      render();
    }).catch(() => render());
  } else if(t === 'scores' && TC_CLS){
    // 🏆 점수 관리 — 공개 토글 + 모든 수행평가 점수 한번에 로드
    SC_TC_ASMT = SC_TC_ASMT || 'bigdata';
    SC_SAVING_SNUM = null;
    SC_LOADING = true;
    render();   // 즉시 탭 전환 + "불러오는 중" 표시 (학생 '내 점수'와 동일 패턴)
    const cid = TC_CLS.id;
    Promise.all([
      loadAsmtPublished(cid),
      loadAsmtReasonsPublished(cid),
      loadAllAsmtScores(cid),                 // PET병(legacy)
      loadAllAsmtScoresExt(cid, 'bigdata'),
      loadAllAsmtScoresExt(cid, 'aicode'),
    ]).then(([pub, rpub, pet, big, ai]) => {
      SC_PUBLISHED[cid] = pub;
      SC_REASONS_PUB[cid] = rpub;
      ASMT_ALL_SCORES = pet || {};
      SC_BIGDATA_SCORES = big || {};
      SC_AICODE_SCORES = ai || {};
      SC_LOADING = false;
      if(TC_TAB === 'scores') render();   // 아직 점수 탭일 때만 갱신
    }).catch(err => {
      console.error('[점수관리] 로드 실패:', err);
      SC_LOADING = false;
      if(TC_TAB === 'scores') render();
    });
  } else if(t === 'coderead' && TC_CLS){
    CR_VIEW = 'list';
    CR_SEL = null;
    CR_EDITING = null;
    CR_CLOZE_ANSWERS = null;
    CR_BUG_SEL = null;
    loadCodeReadings(TC_CLS.id).then(async () => {
      // 선생님 목록에서 통과 인원 표시용으로 모든 학생 진도 로드
      CR_PROGRESS = {};
      for(const r of CR_READINGS){
        const all = await loadAllCodeReadingProgress(TC_CLS.id, r.id);
        CR_PROGRESS[r.id] = all || {};
      }
      render();
    });
  } else if(t === 'unit' && TC_CLS){
    // 📚 단원 구성 — 폼 닫고 콘텐츠 최신화
    UC_EDIT = null; UC_DRAFT = null;
    loadUnitContent(TC_CLS.id).then(render);
  } else {
    render();
  }
}

// ── 공지 관리 ──
function vTcNotice(){
  const editId = window._ncEditId || null;
  const editData = editId ? NOTICES.find(n => n.id === editId) : null;

  const form = `<div class="section">
    <div class="sec-title">${editData ? '📢 공지 수정' : '📢 공지 등록'}</div>
    ${editData ? `<div class="box-warn" style="margin-bottom:10px">수정 중: <b>${esc(editData.title)}</b></div>` : ''}
    <div class="form">
      <div class="field"><label>제목</label><input id="nc-title" type="text" placeholder="공지 제목" value="${editData ? esc(editData.title) : ''}"/></div>
      <div class="field"><label>내용</label><textarea id="nc-content" placeholder="공지 내용을 입력하세요">${editData ? esc(editData.content) : ''}</textarea></div>
      <div class="form-row">
        <div class="field"><label>첨부파일 ${editData ? '(교체 시에만 선택)' : '(선택, 여러 개 가능)'}</label><input id="nc-file" type="file" multiple accept="image/*,*/*"/></div>
        <div class="field" style="flex:0 0 auto;display:flex;align-items:flex-end">
          <label style="display:flex;align-items:center;gap:5px;cursor:pointer;font-size:12px;color:var(--text2);font-weight:500;text-transform:none;letter-spacing:0">
            <input type="checkbox" id="nc-pin" style="width:auto" ${editData?.isPinned ? 'checked' : ''}/> 📌 상단 고정
          </label>
        </div>
      </div>
      ${!editData ? multiClassPicker('nc', TC_CLS?.id) : ''}
      <div class="prog-wrap" id="nc-prog">
        <div class="prog-label">업로드 중... <span id="nc-pct">0%</span></div>
        <div class="prog-bar"><div class="prog-fill" id="nc-pfill" style="width:0%"></div></div>
      </div>
      <div id="nc-err" class="err"></div>
      <div style="display:flex;gap:7px">
        <button id="nc-submit" class="btn-p" data-edit-id="${editData?.id || ''}">${editData ? '수정 완료' : '공지 등록'}</button>
        ${editData ? `<button onclick="window._ncEditId=null;setTC('notice')" class="btn-sm">취소</button>` : ''}
      </div>
    </div>
  </div>`;

  const list = !NOTICES.length ? emptyBox('📢','공지가 없습니다.') : NOTICES.map(n => noticeCard(n, true)).join('');
  return form + `<div class="sec-title" style="margin-top:4px">등록된 공지</div>` + list;
}

// ── 수업 관리 ──
function vTcAssign(){
  const editId = window._acEditId || null;
  const editData = editId ? ASSIGNMENTS.find(a => a.id === editId) : null;

  const todayStr = new Date().toISOString().slice(0, 10);
  const form = `<div class="section">
    <div class="sec-title">${editData ? '📖 수업 수정' : '📖 수업 등록'}</div>
    ${editData ? `<div class="box-warn" style="margin-bottom:10px">수정 중: <b>${esc(editData.title)}</b></div>` : ''}
    <div class="form">
      <div class="field"><label>제목</label><input id="ac-title" type="text" placeholder="예: 3단원 - 반복문" value="${editData ? esc(editData.title) : ''}"/></div>
      <div class="field"><label>설명</label><textarea id="ac-desc" placeholder="수업 내용 또는 과제 설명 (선택)">${editData ? esc(editData.description || '') : ''}</textarea></div>
      <div class="field"><label>단원 <span style="font-weight:400;color:var(--text3);text-transform:none;letter-spacing:0">(정보반 학생 메뉴 분류용 · 미지정이면 모든 단원에 표시)</span></label>
        <select id="ac-unit">
          <option value="">— 단원 미지정 —</option>
          ${assignUnits().map(u => `<option value="${u.key}" ${editData?.unit === u.key ? 'selected' : ''}>${u.roman}. ${u.label}</option>`).join('')}
        </select>
      </div>
      <div class="form-row">
        <div class="field"><label>📅 수업 날짜</label><input id="ac-class-date" type="date" value="${editData?.classDate || todayStr}"/></div>
        <div class="field"><label>과제 마감일 (선택)</label><input id="ac-due" type="date" value="${editData?.dueDate || ''}"/></div>
      </div>
      <div class="field"><label>첨부파일 ${editData ? '(교체 시에만 선택)' : '(선택, 여러 개 가능)'}</label><input id="ac-file" type="file" multiple/></div>
      ${!editData ? multiClassPicker('ac', TC_CLS?.id) : ''}
      <div class="prog-wrap" id="ac-prog">
        <div class="prog-label">업로드 중... <span id="ac-pct">0%</span></div>
        <div class="prog-bar"><div class="prog-fill" id="ac-pfill" style="width:0%"></div></div>
      </div>
      <div id="ac-err" class="err"></div>
      <div style="display:flex;gap:7px">
        <button id="ac-submit" class="btn-p" data-edit-id="${editData?.id || ''}">${editData ? '수정 완료' : '수업 등록'}</button>
        ${editData ? `<button onclick="window._acEditId=null;setTC('assign')" class="btn-sm">취소</button>` : ''}
      </div>
    </div>
  </div>`;

  const list = !ASSIGNMENTS.length ? emptyBox('📖','등록된 수업이 없습니다.') : `<div class="pl-grid">` + ASSIGNMENTS.map(a => {
    const subCount = SUBMISSIONS[a.id] ? Object.keys(SUBMISSIONS[a.id]).length : 0;
    const total = STUDENTS.length;
    const pct = total ? Math.round(subCount / total * 100) : 0;
    const aFiles = a.files && a.files.length > 1 ? a.files : a.fileName ? [{name: a.fileName, url: a.fileUrl}] : [];
    const fileChip = aFiles.length ? `<span style="font-size:11px;color:var(--text3)">📎 ${aFiles.length}개 파일</span>` : '';
    const classDateStr = a.classDate ? `📅 ${fmtDay(a.classDate)}` : '';
    const u = a.unit && assignUnit(a.unit);
    const unitChip = u
      ? `<span class="chip chip-blue" style="font-size:10px">${u.roman}. ${esc(u.label)}</span>`
      : `<span class="chip chip-gray" style="font-size:10px">단원 미지정</span>`;
    const dlLocked = !!a.studentDownloadLocked;
    const lockChip = aFiles.length
      ? `<button class="btn-xs ${dlLocked ? 'btn-warn' : ''}" data-action="toggle-dl-lock" data-aid="${a.id}" title="${dlLocked ? '학생이 첨부 파일을 다운로드할 수 없음 (클릭하여 해제)' : '학생이 첨부 파일을 다운로드할 수 있음 (클릭하여 잠금)'}">${dlLocked ? '🔒 학생 잠금' : '🔓 학생 허용'}</button>`
      : '';
    return `<div class="list-row">
      <div class="row-icon">📖</div>
      <div class="row-info">
        <div class="row-title">${esc(a.title)} ${unitChip}${dlLocked ? ' <span class="chip chip-red" style="font-size:10px">🔒 학생 다운로드 잠금</span>' : ''}</div>
        <div class="row-meta">${classDateStr}${a.dueDate ? ` · 마감: ${fmtDay(a.dueDate)}` : ''}${subCount ? ` · ${subCount}/${total}명 제출` : ''} ${fileChip}</div>
        <div class="sbar"><div class="sbar-fill" style="width:${pct}%"></div></div>
      </div>
      <div class="row-right">
        ${a.dueDate ? dday(a.dueDate) : ''}
        ${aFiles.length ? `<button class="btn-xs btn-ok" data-action="dl-assign-files" data-aid="${a.id}">📥 파일</button>` : ''}
        ${lockChip}
        <button class="btn-sm btn-p" data-action="view-status" data-aid="${a.id}">현황</button>
        <button class="btn-xs" data-action="edit-assign" data-aid="${a.id}">✏️</button>
        <button class="btn-xs btn-danger" data-action="del-assign" data-aid="${a.id}" data-atitle="${esc(a.title)}">삭제</button>
      </div>
    </div>`;
  }).join('') + `</div>`;

  return form + `<div class="sec-title" style="margin-top:4px">등록된 수업</div>` + list;
}

// ── 제출 현황 테이블 (과제별) ──
function vStatusTable(aid){
  const a = ASSIGNMENTS.find(x => x.id === aid);
  if(!a) return '';
  const subs = SUBMISSIONS[aid] || {};
  const subArr = Object.entries(subs).map(([num, v]) => ({num, ...v}));

  const rows = STUDENTS.map(st => {
    const sub = subs[st.number];
    return `<tr>
      <td>${esc(st.number)}</td>
      <td>${esc(st.name)}</td>
      <td>${sub ? `<span class="cell-ok">✓ 제출</span>` : `<span class="cell-no">-</span>`}</td>
      <td style="font-size:11px">${sub ? fmtDt(sub.uploadedAt) : '-'}</td>
      <td>${sub ? (()=>{
        const sf = sub.files && sub.files.length ? sub.files : [{name: sub.fileName, url: sub.url}];
        return sf.map(f => `<button class="btn-xs btn-p" style="margin:1px" data-action="dl-sub-file" data-url="${esc(f.url)}" data-name="${esc(f.name)}">${esc(f.name || '').slice(0,12)}${f.name?.length > 12 ? '…' : ''}</button>`).join('');
      })() : `<span class="cell-no">-</span>`}</td>
      <td style="font-size:12px;color:var(--text2);max-width:160px;word-break:break-word">${sub && sub.memo ? esc(sub.memo) : '-'}</td>
      ${sub?.resubCount ? `<td style="font-size:11px;color:var(--text3)">재제출 ${sub.resubCount}회</td>` : '<td>-</td>'}
    </tr>`;
  }).join('');

  const submittedSubs = subArr.filter(s => s.url);
  return `<div class="section">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">
      <div class="sec-title" style="margin:0">📊 ${esc(a.title)} — 제출 현황</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${submittedSubs.length ? `<button class="btn-ok btn-sm" id="zip-btn" data-aid="${aid}" title="학번_이름_수업제목 형식으로 일괄 ZIP 다운로드">📦 일괄 다운로드 (${submittedSubs.length}명)</button>` : ''}
        <button class="btn-sm" data-action="close-status" data-aid="${aid}">✕ 닫기</button>
      </div>
    </div>
    <div style="font-size:13px;color:var(--text2);margin-bottom:10px">
      ${submittedSubs.length}명 제출 / ${STUDENTS.length}명 전체
      (${STUDENTS.length ? Math.round(submittedSubs.length / STUDENTS.length * 100) : 0}%)
    </div>
    <div class="tbl-wrap">
      <table class="tbl">
        <thead><tr><th>학번</th><th>이름</th><th>제출</th><th>제출일시</th><th>파일</th><th>메모</th><th>재제출</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="7" style="text-align:center;color:var(--text3)">학생이 없습니다</td></tr>'}</tbody>
      </table>
    </div>
  </div>`;
}

// ── 궁금증 게시판 (선생님: 실명 열람 + 답변) ──
function vTcBoard(){
  if(!POSTS.length) return emptyBox('❓','학생이 올린 궁금증이 없습니다.');
  const waiting = POSTS.filter(p => !(p.answer && p.answer.length)).length;
  return `<div class="box-ok">🔓 학생들이 남긴 궁금증이에요. 학생끼리는 서로 볼 수 없고 <b>선생님만</b> 봐요 (작성자 <b>실명</b> 표시). ${waiting ? `<b>답변 대기 ${waiting}건</b> — 궁금증을 눌러 답변을 달아주세요.` : '모든 궁금증에 답변했어요. 👍'}</div>`
    + `<div class="pl-grid">` + POSTS.map(p => {
      const hasFile = p.fileName && p.fileName.length;
      const answered = p.answer && p.answer.length;
      return `<div class="list-row click" data-action="pick-post" data-pid="${p.id}">
        <div class="row-icon">${answered ? '💬' : '❓'}</div>
        <div class="row-info">
          <div class="row-title">${esc(p.title)}${hasFile ? ' 📎' : ''}</div>
          <div class="row-meta">${esc(p.authorName)} (${esc(p.authorId)}) · ${fmtDt(p.uploadedAt)}</div>
        </div>
        <div class="row-right">
          ${answered ? `<span class="chip chip-green">✓ 답변완료</span>` : `<span class="chip chip-gray">답변대기</span>`}
        </div>
      </div>`;
    }).join('') + `</div>`;
}

// ── 출결 관리 ──
function vTcAttend(){
  const isInfo = TC_CLS?.type === 'info';
  const classDays = TC_CLS?.classDays || [];
  const dayNames = ['일','월','화','수','목','금','토'];

  // 정보반: 선택된 날짜가 수업 요일인지 확인
  const selDay = new Date(AT_DATE + 'T00:00:00').getDay();
  const isClassDay = !isInfo || classDays.includes(selDay);

  const cntAbs  = STUDENTS.filter(s => ATTENDANCE[s.number]?.status === '결석').length;
  const cntLate = isInfo ? 0 : STUDENTS.filter(s => ATTENDANCE[s.number]?.status === '지각').length;
  const cntOk   = STUDENTS.length - cntAbs - cntLate;

  const rows = !STUDENTS.length
    ? emptyBox('👥','등록된 학생이 없습니다. 학생관리 탭에서 먼저 추가하세요.')
    : !isClassDay
    ? emptyBox('📅',`${dayNames[selDay]}요일은 수업이 없는 날입니다. (수업 요일: ${classDays.map(d => dayNames[d]).join(', ')})`)
    : STUDENTS.map(st => {
        const rec = ATTENDANCE[st.number] || {};
        const status = rec.status || '출석';
        const reason = rec.reason || '';
        if(isInfo){
          return buildAtRowInfo(st, status, reason);
        } else {
          const needReason = status === '지각' || status === '결석';
          const reasons = ['질병','인정','미인정'];
          return buildAtRow2(st, status, reason, needReason, reasons);
        }
      }).join('');

  const classDayInfo = isInfo
    ? `<div class="box-info" style="margin-bottom:12px">수업 요일: <b>${classDays.map(d => dayNames[d]).join(', ')}</b> · 기본값은 <b>출석</b>입니다. 결석인 학생만 체크하세요.</div>`
    : `<div class="box-info" style="margin-bottom:12px">기본값은 <b>출석</b>입니다. 지각·결석인 학생만 체크하세요.</div>`;

  return `
    <div class="at-date-bar">
      <div class="at-day-nav">
        ${isInfo ? `<button class="btn-sm" data-action="at-prev-class-day">◀</button>` : `<button class="btn-sm" data-action="at-prev-day">◀</button>`}
        ${isInfo ? `<button class="btn-sm" data-action="at-next-class-day">▶</button>` : `<button class="btn-sm" data-action="at-next-day">▶</button>`}
      </div>
      <input type="date" id="at-date-input" value="${AT_DATE}" style="flex:1;min-width:130px"/>
      <span style="font-size:13px;color:var(--text2);font-weight:600">${dayNames[selDay]}요일</span>
      <button class="btn-p btn-sm" data-action="at-go-today">오늘</button>
      <button class="btn-ok btn-sm" data-action="at-export">📋 내보내기</button>
    </div>
    ${classDayInfo}
    <div class="at-summary">
      <div class="at-stat ok"><div class="at-stat-num">${cntOk}</div><div class="at-stat-label">출석</div></div>
      ${!isInfo ? `<div class="at-stat warn"><div class="at-stat-num">${cntLate}</div><div class="at-stat-label">지각</div></div>` : ''}
      <div class="at-stat bad"><div class="at-stat-num">${cntAbs}</div><div class="at-stat-label">결석</div></div>
    </div>
    <div id="at-rows">${rows}</div>`;
}

// 출결 행 렌더링 헬퍼
function buildAtRow2(st, status, reason, needReason, reasons){
  const isLate = status === '지각', isAbs = status === '결석';
  return `<div class="at-row" id="atr-${st.number}">
    <div class="at-row-info">
      <div class="at-row-num">${esc(st.number)}</div>
      <div class="at-row-name">${esc(st.name)}</div>
    </div>
    <div class="at-btns">
      <button class="at-btn${isLate ? ' sel-지각' : ''}"
        data-action="at-set" data-num="${st.number}" data-status="${isLate ? '출석' : '지각'}">
        ${isLate ? '↩ 지각 취소' : '⏰ 지각'}
      </button>
      <button class="at-btn${isAbs ? ' sel-결석' : ''}"
        data-action="at-set" data-num="${st.number}" data-status="${isAbs ? '출석' : '결석'}">
        ${isAbs ? '↩ 결석 취소' : '✗ 결석'}
      </button>
      ${needReason ? `<div class="at-reason">
        ${reasons.map(r => `<button class="at-rbtn${reason === r ? ' sel' : ''}"
          data-action="at-reason" data-num="${st.number}" data-reason="${r}">${r}</button>`).join('')}
      </div>` : ''}
    </div>
    <div style="flex-shrink:0">
      ${status === '출석' ? `<span class="at-chip-ok">출석</span>`
        : status === '지각' ? `<span class="at-chip-late">지각${reason ? ' (' + reason + ')' : ''}</span>`
        : `<span class="at-chip-abs">결석${reason ? ' (' + reason + ')' : ''}</span>`}
    </div>
  </div>`;
}

// 정보반 출결 행 (출석/결석 토글 + 사유 입력)
function buildAtRowInfo(st, status, reason){
  const isAbs = status === '결석';
  return `<div class="at-row" id="atr-${st.number}">
    <div class="at-row-info">
      <div class="at-row-num">${esc(st.number)}</div>
      <div class="at-row-name">${esc(st.name)}</div>
    </div>
    <div class="at-btns">
      <button class="at-btn${isAbs ? ' sel-결석' : ''}"
        data-action="at-set" data-num="${st.number}" data-status="${isAbs ? '출석' : '결석'}">
        ${isAbs ? '↩ 출석으로' : '✗ 결석'}
      </button>
      ${isAbs ? `<input type="text" class="at-reason-input" placeholder="사유 (선택)"
        value="${esc(reason)}" data-action="at-reason-input" data-num="${st.number}"
        style="font-size:12px;padding:4px 8px;border:1px solid var(--border);border-radius:var(--r-sm);width:140px"/>` : ''}
    </div>
    <div style="flex-shrink:0">
      ${isAbs ? `<span class="at-chip-abs">결석${reason ? ' (' + esc(reason) + ')' : ''}</span>`
              : `<span class="at-chip-ok">출석</span>`}
    </div>
  </div>`;
}

// 출결 행 단일 갱신용 헬퍼
function buildAtRow(st){
  const isInfo = TC_CLS?.type === 'info';
  const rec = ATTENDANCE[st.number] || {};
  const status = rec.status || '출석';
  const reason = rec.reason || '';
  if(isInfo) return buildAtRowInfo(st, status, reason);
  const needReason = status === '지각' || status === '결석';
  const reasons = ['질병','인정','미인정'];
  return buildAtRow2(st, status, reason, needReason, reasons);
}

// 출결 요약 카드만 갱신
function updateAtSummary(){
  const isInfo = TC_CLS?.type === 'info';
  const abs  = STUDENTS.filter(s => ATTENDANCE[s.number]?.status === '결석').length;
  const late = isInfo ? 0 : STUDENTS.filter(s => ATTENDANCE[s.number]?.status === '지각').length;
  const ok   = STUDENTS.length - abs - late;
  const none = STUDENTS.length - STUDENTS.filter(s => ATTENDANCE[s.number]?.status).length;

  document.querySelectorAll('.at-stat').forEach(el => {
    if(el.classList.contains('ok'))   el.querySelector('.at-stat-num').textContent = ok;
    if(el.classList.contains('warn')) el.querySelector('.at-stat-num').textContent = late;
    if(el.classList.contains('bad'))  el.querySelector('.at-stat-num').textContent = abs;
  });

  const warn = document.querySelector('.at-none-warn');
  if(warn) warn.remove();
}

// 출결 내보내기 (클립보드)
function atExport(){
  const dateStr = AT_DATE.replace(/-/g, '/');
  let lines = [`[출결] ${TC_CLS?.label} ${dateStr}`, ''];
  const groups = {출석: [], 지각: [], 결석: [], 미체크: []};
  STUDENTS.forEach(st => {
    const rec = ATTENDANCE[st.number] || {};
    const s = rec.status || '미체크';
    const label = s === '미체크' ? `${st.name}(${st.number})`
      : s === '출석' ? `${st.name}(${st.number})`
      : `${st.name}(${st.number})${rec.reason ? ' [' + rec.reason + ']' : ''}`;
    groups[s].push(label);
  });
  if(groups['출석'].length)  lines.push(`✓ 출석(${groups['출석'].length}명): ` + groups['출석'].join(', '));
  if(groups['지각'].length)  lines.push(`⏰ 지각(${groups['지각'].length}명): ` + groups['지각'].join(', '));
  if(groups['결석'].length)  lines.push(`✗ 결석(${groups['결석'].length}명): ` + groups['결석'].join(', '));
  if(groups['미체크'].length) lines.push(`? 미체크(${groups['미체크'].length}명): ` + groups['미체크'].join(', '));
  const text = lines.join('\n');
  navigator.clipboard.writeText(text).then(() => {
    toast('📋 클립보드에 복사됐습니다!', 'ok');
  }).catch(() => toast('클립보드 복사 실패', 'err'));
}

// ── 비밀번호 초기화 요청 (진로 독서 사이트에서 학생이 보냄) — 여섯 반 것을 한 곳에 ──
function pwReqBox(){
  const items = CLASSES.flatMap(c => Object.entries(PW_REQS[c.id] || {}).map(([num, r]) => ({ c, num, r })));
  if(!items.length) return '';
  return `<div class="box-warn">
    <b>🔑 비밀번호 초기화 요청 ${items.length}건</b>
    ${items.map(({ c, num, r }) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px">
      <span>${esc(c.short)} · ${esc(num)} ${esc(r.name || '')} <span style="opacity:.7">${fmtDt(r.at)}</span></span>
      <span><button class="btn-xs" data-action="pwreq-reset" data-cid="${esc(c.id)}" data-snum="${esc(num)}" data-sname="${esc(r.name || '')}">학번으로 초기화</button>
        <button class="btn-xs" data-action="pwreq-drop" data-cid="${esc(c.id)}" data-snum="${esc(num)}">요청 지우기</button></span></div>`).join('')}
  </div>`;
}

// ── 학생 관리 ──
function vTcStudents(){
  const addForm = `<div class="section">
    <div class="sec-title">👤 학생 추가</div>
    <div class="tabs" style="margin-bottom:12px">
      <button class="tab active" id="add-tab-1" onclick="document.getElementById('add-one').style.display='block';document.getElementById('add-bulk').style.display='none';this.className='tab active';document.getElementById('add-tab-2').className='tab'">개별 추가</button>
      <button class="tab" id="add-tab-2" onclick="document.getElementById('add-bulk').style.display='block';document.getElementById('add-one').style.display='none';this.className='tab active';document.getElementById('add-tab-1').className='tab'">일괄 추가</button>
    </div>
    <div id="add-one" class="form">
      <div class="form-row">
        <div class="field"><label>학번</label><input id="st-num" type="text" placeholder="예: 20101" autocomplete="off"/></div>
        <div class="field"><label>이름</label><input id="st-name" type="text" placeholder="홍길동"/></div>
      </div>
      <div class="box-info" style="margin:0">초기 비밀번호는 <b>학번</b>으로 자동 설정됩니다.</div>
      <div id="sa-err" class="err"></div>
      <button id="sa-btn" class="btn-p btn-sm">추가</button>
    </div>
    <div id="add-bulk" class="form" style="display:none">
      <div class="field"><label>일괄 입력 (학번,이름 — 한 줄에 하나씩)</label>
        <textarea id="bulk-input" placeholder="20101,홍길동&#10;20102,김철수&#10;20103,이영희" style="min-height:120px;font-family:monospace;font-size:13px"></textarea></div>
      <div id="bulk-err" class="err"></div>
      <button id="bulk-btn" class="btn-p btn-sm">일괄 추가</button>
    </div>
  </div>`;

  const list = !STUDENTS.length ? emptyBox('👥','등록된 학생이 없습니다.') : `
    <div class="tbl-wrap">
      <table class="tbl">
        <thead><tr><th>학번</th><th>이름</th><th>비밀번호</th><th>관리</th></tr></thead>
        <tbody>${STUDENTS.map(s => `<tr>
          <td style="font-weight:600">${esc(s.number)}</td>
          <td>${esc(s.name)}</td>
          <td><span class="chip ${s.isFirstLogin ? 'chip-orange' : 'chip-green'}">${s.isFirstLogin ? '변경 필요' : '변경완료'}</span>${PW_REQS[TC_CLS?.id]?.[s.number] ? ' <span class="chip chip-red">초기화 요청</span>' : ''}</td>
          <td><button class="btn-xs" data-action="reset-st-pw" data-snum="${esc(s.number)}" data-sname="${esc(s.name)}">비번초기화</button>
              <button class="btn-xs btn-danger" data-action="del-student" data-snum="${esc(s.number)}" data-sname="${esc(s.name)}">삭제</button></td>
        </tr>`).join('')}</tbody>
      </table>
    </div>`;

  return addForm + `<div class="sec-title" style="margin-bottom:10px">등록된 학생 (${STUDENTS.length}명)</div>` + list;
}

// ── 파일 공유 ──
function vTcFiles(){
  const form = `<div class="section">
    <div class="sec-title">📁 파일 공유하기</div>
    <div class="box-info">이 반 학생들이 로그인 없이 다운로드할 수 있습니다. 여러 파일을 한 번에 선택할 수 있습니다. (파일당 최대 50MB)</div>
    <div class="form">
      <div class="field"><label>묶음 제목 (선택)</label><input id="tf-title" type="text" placeholder="예: 4월 2주차 수업 자료"/></div>
      <div class="field"><label>설명 (선택)</label><textarea id="tf-desc" placeholder="파일에 대한 설명을 입력하세요" style="min-height:60px"></textarea></div>
      <div class="field"><label>파일 선택 (여러 개 가능)</label><input id="tf-file" type="file" multiple/></div>
      <div id="tf-file-list" style="display:none;font-size:12px;color:var(--text2);margin-top:4px"></div>
      <div class="prog-wrap" id="tf-prog">
        <div class="prog-label">업로드 중... <span id="tf-pct">0%</span> <span id="tf-cur"></span></div>
        <div class="prog-bar"><div class="prog-fill" id="tf-pfill" style="width:0%"></div></div>
      </div>
      <div id="tf-err" class="err"></div>
      <button id="tf-upload" class="btn-p btn-sm">공유하기</button>
    </div>
  </div>`;

  if(!TC_FILES.length) return form + emptyBox('📁','공유한 파일이 없습니다.');

  const groups = groupFiles(TC_FILES);
  const allFilesForZip = TC_FILES.filter(f => f.url);
  const groupHtml = Object.entries(groups).map(([gid, g]) => `
    <div class="section" style="margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:8px">
        <div>
          ${g.title ? `<div style="font-size:14px;font-weight:700">${esc(g.title)}</div>` : ''}
          ${g.desc ? `<div style="font-size:12px;color:var(--text2);margin-top:2px">${esc(g.desc)}</div>` : ''}
          <div style="font-size:11px;color:var(--text3);margin-top:3px">${fmtDt(g.uploadedAt)} · ${g.files.length}개 파일</div>
        </div>
        ${g.files.length > 1 ? `<button class="btn-xs btn-ok" data-action="dl-group-zip" data-gid="${gid}">📦 전체 다운</button>` : ''}
      </div>
      ${g.files.map(f => fileCardHtml(f, {canDelete: true})).join('')}
    </div>`).join('');

  const totalZipBtn = allFilesForZip.length > 1
    ? `<button class="btn-ok btn-sm" data-action="dl-all-tc-zip" style="margin-bottom:12px">📦 전체 파일 ZIP 다운로드 (${allFilesForZip.length}개)</button>` : '';

  return form + totalZipBtn + groupHtml;
}

// ── 설정 ──
function vTcSettings(){
  return `
    <div class="section" style="max-width:360px">
      <div class="sec-title">🔐 선생님 비밀번호 변경</div>
      <div class="form">
        <div class="field"><label>현재 비밀번호</label><input id="cp-cur" type="password" autocomplete="current-password"/></div>
        <div class="field"><label>새 비밀번호 (4자 이상)</label><input id="cp-new" type="password" autocomplete="new-password"/></div>
        <div class="field"><label>새 비밀번호 확인</label><input id="cp-con" type="password" autocomplete="new-password"/></div>
        <div id="cp-msg" style="font-size:13px;min-height:16px"></div>
        <button id="cp-btn" class="btn-p btn-sm" style="margin-top:4px">비밀번호 변경</button>
      </div>
    </div>
    <div class="section" style="max-width:360px">
      <div class="sec-title">♻️ 기존 게시물 복구</div>
      <div class="box-warn">이전 버전 게시물을 반별로 이동합니다.</div>
      <div id="mig-body"><button class="btn-sm" id="mig-load-btn">복구할 게시물 불러오기</button></div>
    </div>`;
}
