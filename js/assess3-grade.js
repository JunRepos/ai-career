/* ═══════════════════════════════════════
   assess3-grade.js — ✅ 3차 수행평가 채점 (인공지능 기초 · 15점)

   (2026-12-02 선생님 — 「3차 수행평가 채점란에 학생들에게 기본 점수를 부여할 수 있는 버튼을
    만들어주고, 모든 학생 대상으로 유하게 채점해줘」)

   채점 기준은 js/assess3-data.js 그대로입니다 — 문항마다 5점에서 감점 기준 셋 중
   해당하는 것마다 1점씩 빼서 5 · 4 · 3 · 2점. 세 문항 합 15점.
   기본점수(A3.base) — 6점: 백지 답안 · 자발적 미참여 · 장기 질병 결석 / 5점: 장기 미인정 결석.

   DB aiactivity/submissions/{반}/assess3grade/{학번} =
     { ai:{1,2,3}   처음 매긴 점수 (채점 스크립트 · by)
       why:{1,2,3}  그 사유
       check        판단이 필요한 것
       s:{1,2,3}    선생님이 고친 점수 — 처음 점수는 덮어쓰지 않습니다
       base         5 | 6 — 기본점수로 처리한 학생 (문항 점수 대신 이 값이 합계)
       note, state:''|wip|done, at, by }
   (1차 · 2차와 같은 자리 · 같은 방식 — aiactivity/submissions 아래만 열려 있습니다)
   ⚠ 학생 화면은 이 자리를 읽지 않지만 DB 규칙이 열려 있어 주소를 아는 사람은 읽습니다 (HANDOFF 「보안」).
═══════════════════════════════════════ */

let A3_GRADE = null;          // { 학번: 위 모양 } — null 이면 아직 못 읽음
let A3_G_WATCH = null;

function _a3gRef(cid, snum){ return db.ref(`aiactivity/submissions/${cid}/assess3grade${snum ? '/' + snum : ''}`); }
function a3GradeStart(cid){
  a3GradeStop();
  const ref = _a3gRef(cid);
  const fn = s => {
    A3_GRADE = s.val() || {};
    if(VIEW === 'teacher' && TC_TAB === 'assess3' && TC_CLS?.id === cid) a3gRerender();
  };
  ref.on('value', fn, () => { A3_GRADE = {}; });
  A3_G_WATCH = { ref, fn };
}
function a3GradeStop(){
  if(A3_G_WATCH){ A3_G_WATCH.ref.off('value', A3_G_WATCH.fn); A3_G_WATCH = null; }
  A3_GRADE = null;
}
/* 메모를 적는 중이면 다시 그리지 않습니다 — 적던 글이 날아갑니다 */
function a3gRerender(){
  const a = document.activeElement;
  if(a && (a.id === 'a3g-note' || (a.dataset && a.dataset.a3gWhy))) return;
  render(); if(typeof a3Grow === 'function') a3Grow();
}

function a3gOf(snum){ return (A3_GRADE || {})[snum] || null; }
function _a3gAt(x, i){
  if(Array.isArray(x)) return x[i] == null ? null : x[i];
  if(x && typeof x === 'object') return x[i] != null ? x[i] : (x[String(i)] != null ? x[String(i)] : null);
  return null;
}
/* 문항 점수 — 선생님이 고친 값 > 처음 값 */
function a3gPick(g, i){
  if(!g) return null;
  const s = _a3gAt(g.s, i);
  return s != null ? s : _a3gAt(g.ai, i);
}
function a3gTotal(g){
  if(!g) return null;
  if(g.base === 5 || g.base === 6) return g.base;
  let t = 0;
  for(let i = 1; i <= A3.items.length; i++){ const v = a3gPick(g, i); if(v == null) return null; t += v; }
  return t;
}
function a3gState(g){ return (g && g.state) || ''; }
const A3G_STATE_TXT = { '': '○ 미검토', wip: '◐ 검토 중', done: '✔ 확정' };

/* 채점에서 빼는 학생 — 전학 (2026-11-17 선생님 「송민찬 전학갔어 이제 빼」) */
const A3G_SKIP = { 'ai-2D': ['20322'] };
function a3gSkip(snum){ return ((A3G_SKIP[TC_CLS?.id] || []).indexOf(String(snum)) >= 0); }

/* 기본점수 단추가 필요한 학생 — 답안을 한 칸도 안 썼고 아직 점수가 없음 */
function a3gNoShow(snum){
  if(A3_GRADE === null || A3_ALL === null || !/^\d+$/.test(String(snum)) || a3gSkip(snum)) return false;
  const doc = (A3_ALL || {})[snum];
  return !(doc && _a3Filled(doc.answers)) && a3gTotal(a3gOf(snum)) == null;
}
function a3gNoShowNums(){
  return [...STUDENTS].filter(s => a3gNoShow(s.number)).map(s => s.number);
}

/* ── 명단 칸 ── */
function a3gListCell(snum){
  if(A3_GRADE === null) return '<td class="n a1-dim">…</td>';
  if(a3gSkip(snum)) return '<td class="n a1-dim">전학</td>';
  const g = a3gOf(snum), t = a3gTotal(g), st = a3gState(g);
  const dot = `<span class="a3g-dot ${st}" title="${A3G_STATE_TXT[st]}"></span>`;
  if(t == null){
    return `<td class="n">${a3gNoShow(snum)
      ? `<button class="btn-xs" data-action="a3g-base" data-snum="${esc(snum)}" data-pt="6">기본점수 6</button>`
      : '<span class="a1-dim">–</span>'}</td>`;
  }
  return `<td class="n">${dot}<b>${t}</b>${g.base ? ` <span class="a1-dim">기본</span>` : ''}</td>`;
}
function a3gListHead(){
  const n = a3gNoShowNums().length;
  return n ? `<button class="btn-sm" data-action="a3g-base-all" data-pt="6"
    title="답안을 한 칸도 쓰지 않은 학생 — 백지 · 자발적 미참여 · 장기 질병 결석">답안 없는 ${n}명 기본점수 6점</button>` : '';
}

/* 앞 학생 / 다음 학생 — 학번 순 (전학 · 확인용 계정 빼고) */
function a3gNums(){
  return [...STUDENTS].map(s => String(s.number)).filter(n => /^\d+$/.test(n) && !a3gSkip(n)).sort();
}
function a3gNav(snum){
  const list = a3gNums(), at = list.indexOf(String(snum));
  return `<div style="display:flex;gap:4px;margin-left:auto;align-items:center">
    <span class="a1-dim">${at < 0 ? '' : (at + 1) + ' / ' + list.length}</span>
    <button class="btn-sm" data-action="a3g-step" data-d="-1" ${at <= 0 ? 'disabled' : ''}>← 앞 학생</button>
    <button class="btn-sm" data-action="a3g-step" data-d="1" ${at < 0 || at >= list.length - 1 ? 'disabled' : ''}>다음 학생 →</button>
  </div>`;
}

/* ── 학생 한 명 — 채점 칸 ── */
/* 문제 하나 밑에 붙는 채점 칸 (2026-12-02 선생님 — 「문제 답 밑에 내가 확인할 수 있도록 해줘.
   지금은 제일 밑에 모두 모여있으니까 확인하기가 불편해」). 감점 기준은 바로 위 문항에 있어 다시 적지 않습니다. */
let A3G_INLINE = null;        // 선생님 화면에서 답안지를 그리는 동안만 학번이 들어 있습니다 (views/assess3.js 의 _a3Q 가 씀)
function a3gItem(snum, i){
  if(A3_GRADE === null) return '<div class="a2g-card a2g-none">⏳ 채점을 불러오는 중…</div>';
  const g = a3gOf(snum) || {};
  const it = A3.items[i - 1];
  const base = g.base === 5 || g.base === 6;
  const cur = a3gPick(g, i), ai = _a3gAt(g.ai, i), sv = _a3gAt(g.s, i);
  const changed = sv != null && ai != null && sv !== ai;
  const orig = String(_a3gAt(g.why, i) || '').trim();
  const wv = _a3gAt(g.w, i), fixed = wv != null && String(wv).trim() !== orig;
  const w = fixed ? String(wv) : orig;
  return `<div class="a2g-card a3g-inline"><div class="a2g-item${changed ? ' changed' : ''}${base ? ' a3g-off' : ''}">
      <div class="a2g-top">
        <span class="a2g-name">✅ ${esc(it.no)}번 채점 <span class="a1-dim">/ ${it.pt}${base ? ' · 기본점수로 처리함' : ''}</span></span>
        <span class="a2g-btns">${[5, 4, 3, 2].map(v =>
          `<button class="a2g-b${cur === v ? ' on' : ''}" data-action="a3g-score" data-i="${i}" data-v="${v}" ${base ? 'disabled' : ''}>${v}</button>`).join('')}</span>
        ${changed ? `<span class="a2g-was">처음 <s>${ai}점</s> → <b>${cur}점으로 고침</b>
          <button class="btn-xs" data-action="a3g-score" data-i="${i}" data-v="ai">↺ 처음 점수로</button></span>` : ''}
      </div>
      <div class="a3g-why">
        <div class="a3g-why-h"><b>채점 사유</b>
          <span>${fixed ? '<b style="color:#00703C">— 고침</b>' : '— 눌러서 고칠 수 있습니다'}</span>
          ${fixed ? `<button class="btn-xs" data-action="a3g-w-reset" data-i="${i}">↺ 처음 글로</button>` : ''}</div>
        <textarea class="a3g-why-t${fixed ? ' fixed' : ''}" data-a3g-why="${i}" rows="2" placeholder="감점한 까닭을 적습니다">${esc(w)}</textarea>
        ${fixed ? `<div class="a3g-orig"><b>처음 적은 사유</b> — ${orig ? esc(orig) : '(없었음)'}</div>` : ''}
      </div>
    </div></div>`;
}

/* 맨 위 — 합계 · 검토 상태 · 기본점수 · 확인할 것 */
function a3gTop(snum){
  if(A3_GRADE === null) return '<div class="ml-sub-explain">⏳ 채점을 불러오는 중…</div>';
  const g = a3gOf(snum) || {};
  const t = a3gTotal(g), st = a3gState(g);
  const base = g.base === 5 || g.base === 6;
  const per = A3.items.map((it, k) => { const v = a3gPick(g, k + 1); return `${esc(it.no)}번 <b>${v == null ? '–' : v}</b>`; }).join(' · ');
  const chk = String(g.check || '').trim();
  return `<div class="a2g-sum">
      <div class="a2g-sum-n"><span>합계</span><b>${t == null ? '–' : t}</b><small>/ ${A3.total}${base ? ' · 기본점수' : ''}</small></div>
      <span class="a1-dim">${per}</span>
      <button class="a2g-state ${st}" data-action="a3g-state" title="누를 때마다 미검토 → 검토 중 → 확정">${A3G_STATE_TXT[st]}</button>
      ${base
        ? `<span class="a1-dim">기본점수 ${g.base}점으로 처리함</span>
           <button class="btn-xs" data-action="a3g-base-undo">↺ 기본점수 취소</button>`
        : `<button class="btn-xs" data-action="a3g-base" data-snum="${esc(snum)}" data-pt="6"
             title="백지 답안 · 자발적 미참여 · 장기 질병 결석">기본점수 6점</button>
           <button class="btn-xs" data-action="a3g-base" data-snum="${esc(snum)}" data-pt="5">장기 미인정 결석 5점</button>`}
    </div>
    ${chk ? `<div class="a2g-fl" style="margin:6px 0"><span class="a2g-lab">⚑ 확인 필요</span>${esc(chk)}</div>` : ''}`;
}

/* 맨 아래 — 선생님 메모 */
function a3gBottom(snum){
  if(A3_GRADE === null) return '';
  const g = a3gOf(snum) || {};
  return `<div class="a2-q-head">📝 선생님 메모</div>
    <textarea class="a2g-note" id="a3g-note" placeholder="이 학생 채점에 대한 메모 — 칸을 벗어나면 저장됩니다">${esc(g.note || '')}</textarea>`;
}

/* ── 단추 ── */
document.addEventListener('click', async e => {
  const el = e.target.closest && e.target.closest('[data-action]');
  if(!el) return;
  const act = el.dataset.action;
  if(act.indexOf('a3g-') !== 0 || !TC_CLS || !IS_TC) return;
  const cid = TC_CLS.id;
  const save = (snum, up) => _a3gRef(cid, snum).update({ ...up, at: new Date().toISOString() })
    .catch(err => toast('저장하지 못했습니다 — ' + (err.message || err), 'err'));

  if(act === 'a3g-score'){
    const snum = A3_TC_SNUM, i = el.dataset.i, g = a3gOf(snum) || {};
    const ai = _a3gAt(g.ai, i), v = el.dataset.v;
    const nv = v === 'ai' ? null : Number(v);
    if(nv !== null && a3gPick(g, i) === nv) return;
    const up = {};
    up['s/' + i] = (nv === null || nv === ai) ? null : nv;   // 처음 점수와 같으면 고친 표시를 지웁니다
    if(!g.state) up.state = 'wip';
    await save(snum, up);
    return;
  }
  if(act === 'a3g-step'){
    const list = a3gNums(), to = list.indexOf(String(A3_TC_SNUM)) + Number(el.dataset.d || 0);
    if(to < 0 || to >= list.length) return;
    A3_TC_SNUM = list[to]; render(); if(typeof a3Grow === 'function') a3Grow();
    window.scrollTo({ top: 0 });
    return;
  }
  if(act === 'a3g-w-reset'){
    await save(A3_TC_SNUM, { ['w/' + el.dataset.i]: null });
    toast('처음 적은 사유로 되돌렸습니다', 'ok');
    return;
  }
  if(act === 'a3g-state'){
    const snum = A3_TC_SNUM, g = a3gOf(snum) || {};
    const nx = { '': 'wip', wip: 'done', done: '' }[a3gState(g)];
    await save(snum, { state: nx });
    return;
  }
  if(act === 'a3g-base' || act === 'a3g-base-all'){
    const pt = Number(el.dataset.pt) === 5 ? 5 : 6;
    const nums = act === 'a3g-base' ? [el.dataset.snum] : a3gNoShowNums();
    if(!nums.length) return;
    const names = nums.map(n => (STUDENTS.find(x => x.number === n)?.name || n));
    const why = pt === 5 ? '장기 미인정 결석' : '백지 답안 · 자발적 미참여 · 장기 질병 결석';
    const had = nums.filter(n => a3gTotal(a3gOf(n)) != null);
    if(!confirm(`${nums.length}명을 기본점수 ${pt}점(${why})으로 처리할까요?\n\n${names.join(', ')}`
      + (had.length ? `\n\n⚠ ${had.length}명은 이미 점수가 있습니다. 문항 점수는 남겨 두고 합계만 기본점수로 바뀝니다.` : ''))) return;
    const at = new Date().toISOString(), up = {};
    for(const n of nums){ up[`${n}/base`] = pt; up[`${n}/at`] = at; }
    try {
      await _a3gRef(cid).update(up);
      toast(`${nums.length}명을 기본점수 ${pt}점으로 처리했습니다`, 'ok');
    } catch(err){ toast('저장하지 못했습니다 — ' + (err.message || err), 'err'); }
    return;
  }
  if(act === 'a3g-base-undo'){
    const snum = A3_TC_SNUM;
    if(!confirm('기본점수 처리를 취소할까요? 문항 점수가 있으면 그 합계로 돌아갑니다.')) return;
    await save(snum, { base: null });
    return;
  }
});

/* 메모 · 채점 사유 — 칸을 벗어나면 저장 */
document.addEventListener('change', e => {
  const el = e.target;
  if(el && el.dataset && el.dataset.a3gWhy && TC_CLS && A3_TC_SNUM){
    const i = el.dataset.a3gWhy, g = a3gOf(A3_TC_SNUM) || {};
    const orig = String(_a3gAt(g.why, i) || '').trim(), v = el.value.trim();
    const up = { at: new Date().toISOString() };
    up['w/' + i] = v === orig ? null : v;   // 처음 글과 같으면 고친 표시를 지웁니다
    _a3gRef(TC_CLS.id, A3_TC_SNUM).update(up)
      .then(() => toast('채점 사유를 고쳤습니다', 'ok'))
      .catch(err => toast('저장하지 못했습니다 — ' + (err.message || err), 'err'));
    return;
  }
  if(!el || el.id !== 'a3g-note' || !TC_CLS || !A3_TC_SNUM) return;
  _a3gRef(TC_CLS.id, A3_TC_SNUM).update({ note: el.value, at: new Date().toISOString() })
    .then(() => toast('메모를 저장했습니다', 'ok'))
    .catch(err => toast('저장하지 못했습니다 — ' + (err.message || err), 'err'));
});

(function _a3gCss(){
  if(typeof document === 'undefined' || document.getElementById('a3g-css')) return;
  const st = document.createElement('style'); st.id = 'a3g-css';
  st.textContent = `
.a2g-card.a3g-inline{margin:10px 0 4px}
.a2g-item.a3g-off{opacity:.55}
.a3g-why{margin-top:8px}
.a3g-why-h{display:flex;align-items:baseline;gap:6px;font-size:12.5px;color:var(--text3)}
.a3g-why-h b{color:var(--text2)} .a3g-why-h .btn-xs{margin-left:auto}
.a3g-why-t{width:100%;margin-top:4px;font:inherit;font-size:13.5px;line-height:1.65;padding:8px 10px;border-radius:7px;border:1px solid var(--border2);background:var(--surface);color:var(--text);field-sizing:content;min-height:2.6em;resize:vertical;box-sizing:border-box}
.a3g-why-t.fixed{border-color:#00703C}
.a3g-orig{margin-top:4px;font-size:12.5px;color:var(--text3);line-height:1.6;white-space:pre-wrap}
.a3g-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;border:1px solid var(--border2)}
.a3g-dot.wip{background:#d9a400;border-color:#d9a400}
.a3g-dot.done{background:#00703C;border-color:#00703C}`;
  document.head.appendChild(st);
})();
