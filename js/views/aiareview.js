/* ═══════════════════════════════════════
   views/aiareview.js — 학습지 「고쳐 쓰기」 화면

   예전에 쓴 학습지를 다시 열어 보완할 때 쓰는 학생 화면입니다 (2026-12-01).
   표 대신 칸마다 이름을 위에 두고, 무엇을 썼고 무엇이 비었는지 보여 줍니다.
     · 맨 위 — 몇 칸 중 몇 칸 썼는지, 묶음마다 빈칸이 몇 개인지
     · 비어 있는 칸은 노란 점선 · 새로 쓴 칸 「새로 썼음」 · 고친 칸 「고쳤음」
     · 「꼭 쓰기」 칸이 비어 있어도 제출은 됩니다. 제출할 때 한 번 더 묻기만 합니다
   답은 예전과 같은 자리 · 같은 모양(answers[문항][행][열])으로 저장하므로
   선생님 화면 · CSV · 포트폴리오는 그대로입니다.

   AIA_REVIEW 에 적은 학습지만 이 화면으로 열립니다. 나머지는 예전 표 화면 그대로.
   처음 열었을 때의 답을 submissions/…/{학번}/base 에 한 번 남깁니다 (baseAt 이 그 시각).
   그 뒤로는 base 와 견주어 「비어 있음 · 새로 썼음 · 고쳤음」 을 정합니다.
═══════════════════════════════════════ */

const AIA_REVIEW = {
  // 관심 진로 분야 기사 탐구 (1학기 활동 보완)
  actCareerArticle01: {
    must: { ai: [[2, 1]], learned: [[0, 1], [1, 1]], change: [[0, 0], [0, 1]] },   // 꼭 쓰기 — [행, 열]
    optCols: { articles: [2] },                                                    // 기사 2 는 안 써도 됨 (빈칸으로 세지 않음)
    optNote: { articles: '기사는 한 편만 써도 됩니다. 기사 2 의 빈칸은 비어 있는 칸으로 세지 않습니다.' },
    sideBySide: ['learned'],
  },
};

function aiaReviewCfg(act){ return act ? (AIA_REVIEW[act.id] || null) : null; }

const _arTxt = v => String(v == null ? '' : v).trim();
const _arGet = (ans, f) => _arTxt(f.plain ? ans?.[f.fid] : ans?.[f.fid]?.[f.r]?.[f.c]);

/* 학습지의 묶음과 칸 — 표 문항은 칸 하나하나로, 글 문항은 칸 하나로 풉니다 */
function _arSections(act){
  const cfg = aiaReviewCfg(act) || {};
  const has = (list, r, c) => (list || []).some(x => x[0] === r && x[1] === c);
  let no = 0;
  return (act.questions || []).filter(q => q.type !== 'note').map(q => {
    const sec = { q, no: ++no, fields: [], kind: 'other' };
    if(q.type === 'table'){
      const cols = q.cols || [], fixed = q.fixed || [];
      const opt = (cfg.optCols || {})[q.id] || [];
      if(fixed.length){
        sec.kind = cols.length > 2 ? 'groups' : 'rows';
        for(let c = 1; c < cols.length; c++) fixed.forEach((label, r) => sec.fields.push({
          fid: q.id, r, c, label, group: cols.length > 2 ? cols[c] : '', lines: (q.rowLines && q.rowLines[r]) || q.cellLines || 1,
          must: has((cfg.must || {})[q.id], r, c), opt: opt.includes(c) }));
      } else {
        sec.kind = 'pair';
        const rows = Math.max(1, q.extra || 0);
        for(let r = 0; r < rows; r++) cols.forEach((label, c) => sec.fields.push({
          fid: q.id, r, c, label, group: '', lines: q.cellLines || 3,
          must: has((cfg.must || {})[q.id], r, c), opt: opt.includes(c) }));
      }
    } else if(!q.type || q.type === 'text'){
      sec.kind = 'rows';
      sec.fields.push({ fid: q.id, plain: true, label: '', group: '', lines: q.rows || 3, must: false, opt: false });
    }
    return sec;
  });
}

// 칸의 상태 — empty(비어 있음) · opt(안 써도 되는 빈칸) · new(새로 썼음) · edited(고쳤음) · kept(그대로)
function _arStatus(f){
  const now = _arGet(AIA_ANSWERS, f), was = _arGet(AIA_BASE || {}, f);
  if(!now) return f.opt ? 'opt' : 'empty';
  if(!was) return 'new';
  return now !== was ? 'edited' : 'kept';
}
const _arKey = f => f.plain ? f.fid : `${f.fid}|${f.r}|${f.c}`;
const AR_TAG = { empty: '비어 있음', new: '새로 썼음', edited: '고쳤음', opt: '', kept: '' };

function _arCount(fields){
  const st = fields.map(f => [f, _arStatus(f)]);
  const counted = st.filter(([f]) => !f.opt);
  return { total: counted.length, done: counted.filter(([, s]) => s !== 'empty').length,
           empty: counted.filter(([, s]) => s === 'empty').length,
           must: st.filter(([f, s]) => f.must && (s === 'empty' || s === 'opt')).length };
}
function _arChip(n){
  if(!n.empty) return '<span class="ar-ok">다 썼음</span>';
  const rest = n.empty - n.must;
  return (n.must ? `<span class="ar-chip ar-must">꼭 쓰기 ${n.must}</span>` : '') + (rest ? `<span class="ar-chip ar-blank">빈칸 ${rest}</span>` : '');
}

// 제출할 때 묻기 — 비어 있는 「꼭 쓰기」 칸의 이름들
function aiaReviewMissing(act){
  if(!aiaReviewCfg(act)) return [];
  return _arSections(act).flatMap(s => s.fields.filter(f => f.must && !_arGet(AIA_ANSWERS, f)).map(f => `${s.q.text} — ${f.label}`));
}

function _arField(f){
  const st = _arStatus(f), v = f.plain ? (AIA_ANSWERS[f.fid] || '') : (AIA_ANSWERS[f.fid]?.[f.r]?.[f.c] || '');
  const attrs = f.plain ? `data-action="aia-input" data-fid="${esc(f.fid)}"`
    : `data-action="aia-cell" data-fid="${esc(f.fid)}" data-r="${f.r}" data-c="${f.c}"`;
  const ph = f.opt ? '쓰지 않아도 됩니다.' : '비어 있는 칸입니다. 여기에 씁니다.';
  return `<label class="ar-f ar-st-${st}" data-ark="${esc(_arKey(f))}">
    <span class="ar-lab">${esc(f.label)}${f.must ? '<span class="ar-chip ar-must">꼭 쓰기</span>' : ''}<span class="ar-chip ar-tag ar-t-${st}">${AR_TAG[st]}</span></span>
    <textarea class="ar-ta" rows="${f.lines}" placeholder="${ph}" ${attrs}>${esc(v)}</textarea>
  </label>`;
}

function _arSection(sec, cfg){
  const q = sec.q;
  if(sec.kind === 'other') return _aiaQuestion(q, sec.no);       // 보기 고르기 · 책 고르기는 예전 모양 그대로
  let body;
  if(sec.kind === 'groups'){
    const groups = [...new Set(sec.fields.map(f => f.group))];
    body = `<div class="ar-groups">${groups.map(g => { const fs = sec.fields.filter(f => f.group === g);
      return `<div class="ar-group"><div class="ar-group-t">${esc(g)}${fs[0].opt ? '<span class="ar-chip ar-opt">선택</span>' : ''}</div>${fs.map(_arField).join('')}</div>`; }).join('')}</div>`;
  } else if(sec.kind === 'pair'){
    const rows = [...new Set(sec.fields.map(f => f.r))];
    body = rows.map(r => `<div class="ar-pair">${sec.fields.filter(f => f.r === r).map(_arField).join('<span class="ar-arrow" aria-hidden="true">→</span>')}</div>`).join('');
  } else {
    body = `<div class="${(cfg.sideBySide || []).includes(q.id) ? 'ar-two' : 'ar-rows'}">${sec.fields.map(_arField).join('')}</div>`;
  }
  const note = (cfg.optNote || {})[q.id];
  return `<section class="ar-sec" id="ar-s${sec.no}">
    <div class="ar-sec-h"><span class="ar-no">${sec.no}</span><h2>${esc(q.text)}</h2><span class="ar-sec-st" data-arsec="${sec.no}">${_arChip(_arCount(sec.fields))}</span></div>
    ${q.desc ? `<p class="ar-desc">${esc(q.desc)}</p>` : ''}${note ? `<p class="ar-desc ar-strong">${esc(note)}</p>` : ''}
    ${_aiaImg(q)}${body}
  </section>`;
}

function _arSummary(secs){
  const n = _arCount(secs.flatMap(s => s.fields));
  const pct = n.total ? Math.round(n.done / n.total * 100) : 0;
  return `<div class="ar-sum-top"><b>${n.total}칸 중 ${n.done}칸 썼습니다</b>
      <span>${n.empty ? `<span class="ar-chip ar-blank">비어 있는 칸 ${n.empty}</span>` : '<span class="ar-ok">빈칸 없음</span>'}${n.must ? `<span class="ar-chip ar-must">꼭 쓰기 ${n.must}칸 남음</span>` : ''}</span></div>
    <div class="ar-bar" role="img" aria-label="${n.total}칸 중 ${n.done}칸 작성"><i style="width:${pct}%"></i></div>
    <div class="ar-nav">${secs.filter(s => s.fields.length).map(s => `<button type="button" class="ar-nav-b" data-action="ar-go" data-to="ar-s${s.no}">
      <span>${s.no}. ${esc(s.q.text)}</span><span>${_arChip(_arCount(s.fields))}</span></button>`).join('')}</div>
    <p class="ar-sum-note">노란 칸은 비어 있는 칸입니다. 줄을 누르면 그 자리로 갑니다.</p>`;
}
function _arFootCount(secs){
  const n = _arCount(secs.flatMap(s => s.fields));
  return n.empty ? `비어 있는 칸 ${n.empty}${n.must ? ` <span class="ar-must-t">꼭 쓰기 ${n.must}칸 남음</span>` : ''}` : '빈칸 없이 다 썼습니다';
}

function _vStAiaReview(){
  const act = AIA_SEL, cfg = aiaReviewCfg(act), secs = _arSections(act);
  const submitted = !!AIA_SUB?.submittedAt;
  const status = submitted ? `<span class="rep-chip done">제출 완료 · ${fmtDt(AIA_SUB.submittedAt)}</span>` : `<span class="rep-chip">아직 제출하지 않음</span>`;
  setTimeout(_arGrowAll, 0);                                     // 그린 뒤 — 글 칸을 쓴 만큼 늘림
  return `<button class="rep-back" data-action="aia-back">← 학습지 목록</button>
    <div class="rep ar">
      <div class="rep-head">
        <div class="rep-kicker">${esc(act.subtitle || '학습지')}</div>
        <div class="rep-title">${esc(act.title)}</div>
        ${act.intro ? `<div class="rep-intro">${esc(act.intro)}</div>` : ''}
        <div class="rep-status">${status}${submitted ? '<span class="rep-hint">고쳐서 다시 제출할 수 있어요</span>' : ''}</div>
      </div>
      <div class="ar-sum" data-arsum>${_arSummary(secs)}</div>
      ${secs.map(s => _arSection(s, cfg)).join('')}
      <div class="rep-foot ar-foot">
        <div class="ar-foot-t"><b data-arfoot>${_arFootCount(secs)}</b>
          <small>${AIA_SAVING ? '저장 중…' : '쓰는 대로 저장됩니다. 「꼭 쓰기」 칸이 비어 있어도 제출은 됩니다.'}</small></div>
        <button class="ar-btn ar-ghost" data-action="aia-save" ${AIA_SAVING ? 'disabled' : ''}>임시 저장</button>
        <button class="ar-btn" data-action="aia-submit" ${AIA_SAVING ? 'disabled' : ''}>${submitted ? '다시 제출' : '제출하기'}</button>
      </div>
    </div>`;
}

/* 쓰는 동안 — 화면을 다시 그리지 않고 표시만 바꿉니다 (다시 그리면 쓰던 칸에서 커서가 빠집니다) */
function aiaReviewRefresh(){
  const root = document.querySelector('.rep.ar');
  if(!root || !AIA_SEL || !aiaReviewCfg(AIA_SEL)) return;
  const secs = _arSections(AIA_SEL);
  secs.forEach(s => {
    s.fields.forEach(f => {
      const el = root.querySelector(`[data-ark="${CSS.escape(_arKey(f))}"]`); if(!el) return;
      const st = _arStatus(f);
      el.className = `ar-f ar-st-${st}`;
      const tag = el.querySelector('.ar-chip.ar-tag'); if(tag){ tag.className = `ar-chip ar-tag ar-t-${st}`; tag.textContent = AR_TAG[st]; }
    });
    const chip = root.querySelector(`[data-arsec="${s.no}"]`); if(chip) chip.innerHTML = _arChip(_arCount(s.fields));
  });
  const sum = root.querySelector('[data-arsum]'); if(sum) sum.innerHTML = _arSummary(secs);
  const foot = root.querySelector('[data-arfoot]'); if(foot) foot.innerHTML = _arFootCount(secs);
}

function _arGrow(ta){ ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 2) + 'px'; }
function _arGrowAll(){ document.querySelectorAll('.rep.ar .ar-ta').forEach(_arGrow); }

document.addEventListener('input', e => {
  if(!e.target.classList || !e.target.classList.contains('ar-ta')) return;
  _arGrow(e.target);
  setTimeout(aiaReviewRefresh, 0);                               // 답을 적어 넣는 처리(events/aiactivity.js)가 끝난 뒤에
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-action="ar-go"]');
  if(b) document.getElementById(b.dataset.to)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* 처음 열었을 때의 답을 기준으로 남깁니다 — 이미 남긴 적이 있으면 그것을 씁니다 */
async function aiaReviewBase(cid, act, num, sub){
  if(!aiaReviewCfg(act)){ AIA_BASE = null; return; }
  if(sub?.baseAt){ AIA_BASE = sub.base || {}; return; }
  if(!sub){ AIA_BASE = {}; return; }                             // 쓴 적이 없는 학생 — 남길 기준이 없습니다 (기록도 만들지 않음)
  AIA_BASE = JSON.parse(JSON.stringify(sub?.answers || {}));
  try {
    await db.ref(`aiactivity/submissions/${cid}/${act.id}/${num}`).update({ base: AIA_BASE, baseAt: new Date().toISOString() });
  } catch(err){ console.warn('[학습지] 기준 답 저장 실패:', err.message || err); }
}
