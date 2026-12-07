/* ═══════════════════════════════════════
   slide-ink.js — ✏️ 수업자료 필기 (2026-12-03)

   선생님(12/3) — 「수업 자료에 타블렛으로 필기하면 애들한테 그대로 보이게」 · 태블릿 · 펜 타블렛 둘 다 씀.

   · 선생님 화면(수업자료 → 연 자료)과 🔳 발표 모드에서 ✏️ 필기를 켜고 씁니다.
     학생 화면 · 학생 전체 화면에 **쓰는 동안 그대로** 그려집니다 (학생은 보기만).
   · 펜(아이패드 · 갤럭시탭 펜, 와콤 같은 펜 타블렛)과 마우스로 씁니다.
     펜을 한 번이라도 쓰면 그 뒤로 손가락 · 손바닥 닿는 것은 무시합니다.
   · 필기는 **장마다** 남습니다. 지우려면 「이 장 지우기」.

   저장  slides/{반}/ink/{자료id}/{장}/{획id} = { c 색, w 굵기(그림 너비의 1/1000), a 투명도(형광펜),
                                               p "x,y,압력 x,y,압력 …" (x · y 는 0~10000), t }
   (slides/{반} 아래라 규칙을 다시 배포하지 않습니다.)

   슬라이드 그림에 data-ink-page · data-ink-deck 를 달면 그 위에 캔버스를 얹습니다 (views/slides.js).
═══════════════════════════════════════ */

const INK_COLORS = [ { c: '#E53935', n: '빨강' }, { c: '#1E63D6', n: '파랑' }, { c: '#1C1C1C', n: '검정' } ];
const INK_SIZES  = [ { w: 2.5, n: '가늘게' }, { w: 5, n: '보통' }, { w: 10, n: '굵게' } ];
const INK_HL     = { c: '#FFD400', w: 24, a: 0.4 };

let INK_TOOL  = null;               // null(끔) | 'pen' | 'hl' | 'erase'
let INK_COLOR = INK_COLORS[0].c;
let INK_SIZE  = INK_SIZES[1].w;
let INK_PEN_SEEN = false;           // 펜을 쓴 기기 — 그 뒤 손가락 터치는 무시
let INK_DRAW  = null;               // 쓰는 중인 획
const INK_DATA = {};                // { 경로: { 획id: 획 } }
const INK_SUBS = {};                // { 경로: { ref, fn } }
const INK_MINE = [];                // 이 기기에서 그린 획 [경로, id] — 되돌리기

function _inkCid(){ return IS_TC ? (TC_CLS && TC_CLS.id) : ((ST_USER && ST_USER.classId) || (SEL_CLS && SEL_CLS.id)); }
function _inkPath(deck, page){
  const cid = _inkCid();
  if(!cid || !deck || page == null || page === '') return null;
  return `slides/${cid}/ink/${String(deck).replace(/[.#$\[\]\/]/g, '_')}/${page}`;
}

/* ── 그림 위에 캔버스 얹기 ── */
let _inkQueued = false;
function inkMount(){
  if(_inkQueued) return;
  _inkQueued = true;
  // requestAnimationFrame 은 뒤에 가려진 창에서 멈춰서 setTimeout 으로
  setTimeout(() => { _inkQueued = false; _inkMountNow(); }, 20);
}
function _inkMountNow(){
  if(typeof db === 'undefined') return;
  const need = new Set();
  document.querySelectorAll('img[data-ink-page]').forEach(img => {
    const path = _inkPath(img.dataset.inkDeck, img.dataset.inkPage);
    let cv = img.nextElementSibling;
    if(!cv || !cv.classList || !cv.classList.contains('ink-cv')){
      cv = document.createElement('canvas');
      cv.className = 'ink-cv';
      cv.addEventListener('pointerdown', _inkDown);
      img.insertAdjacentElement('afterend', cv);
      if(!img.complete) img.addEventListener('load', inkMount, { once: true });
    }
    cv.dataset.path = path || '';
    cv._img = img;
    if(path) need.add(path);
    _inkPlace(img, cv);
  });
  // 캔버스만 남고 그림이 바뀐 것 (발표 모드에서 실습 장으로 넘어감)
  document.querySelectorAll('canvas.ink-cv').forEach(cv => {
    const img = cv.previousElementSibling;
    if(!img || !img.dataset || img.dataset.inkPage == null) cv.remove();
  });
  for(const p of need) _inkSub(p);
  for(const p of Object.keys(INK_SUBS)) if(!need.has(p) && !(INK_DRAW && INK_DRAW.path === p)) _inkUnsub(p);
  _inkModeClass();
  _inkRedrawAll();
}
function _inkPlace(img, cv){
  const par = img.parentElement;
  if(!par) return;
  if(getComputedStyle(par).position === 'static') par.style.position = 'relative';
  const ir = img.getBoundingClientRect(), pr = par.getBoundingClientRect();
  const nw = img.naturalWidth, nh = img.naturalHeight;
  if(!nw || !nh || !ir.width || !ir.height || getComputedStyle(img).display === 'none'){ cv.style.display = 'none'; return; }
  // object-fit: contain — 상자 안에서 그림이 실제로 차지하는 자리
  const s = Math.min(ir.width / nw, ir.height / nh), w = nw * s, h = nh * s;
  const left = ir.left - pr.left - par.clientLeft + par.scrollLeft + (ir.width - w) / 2;
  const top  = ir.top  - pr.top  - par.clientTop  + par.scrollTop  + (ir.height - h) / 2;
  const dpr = window.devicePixelRatio || 1;
  Object.assign(cv.style, { display: '', left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px' });
  const W = Math.round(w * dpr), H = Math.round(h * dpr);
  if(cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
  cv._w = w; cv._h = h; cv._dpr = dpr;
}

/* ── DB 구독 ── */
function _inkSub(path){
  if(INK_SUBS[path]) return;
  const ref = db.ref(path);
  const fn = s => {
    const v = s.val() || {};
    if(INK_DRAW && INK_DRAW.path === path && !INK_DRAW.erase) v[INK_DRAW.id] = INK_DRAW.stroke;   // 쓰는 중인 획은 내 것으로
    INK_DATA[path] = v;
    _inkRedraw(path);
  };
  ref.on('value', fn, err => console.warn('[필기] 불러오기 실패:', err && err.message));
  INK_SUBS[path] = { ref, fn };
}
function _inkUnsub(path){
  const s = INK_SUBS[path];
  if(s) s.ref.off('value', s.fn);
  delete INK_SUBS[path];
  delete INK_DATA[path];
}

/* ── 그리기 ── */
function _inkPts(p){
  const out = [];
  String(p || '').split(' ').forEach(t => {
    const a = t.split(',');
    if(a.length >= 2) out.push([+a[0] / 10000, +a[1] / 10000, a[2] ? +a[2] : 5]);
  });
  return out;
}
function _inkDrawStroke(ctx, st, w, h){
  const pts = _inkPts(st.p);
  if(!pts.length) return;
  const base = (+st.w || 5) / 1000 * w;
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = st.c || '#E53935';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if(st.a){ ctx.globalAlpha = +st.a; ctx.globalCompositeOperation = 'multiply'; }
  if(pts.length === 1){
    ctx.beginPath(); ctx.arc(pts[0][0] * w, pts[0][1] * h, base / 2, 0, Math.PI * 2); ctx.fill();
  } else if(st.a || pts.every(q => q[2] === pts[0][2])){
    // 굵기가 한결같으면 한 번에 (형광펜은 겹친 데가 진해지지 않게)
    ctx.lineWidth = st.a ? base : base * (0.35 + pts[0][2] / 7.7);
    ctx.beginPath(); ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
    for(let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * w, pts[i][1] * h);
    ctx.stroke();
  } else {
    for(let i = 1; i < pts.length; i++){
      ctx.lineWidth = base * (0.35 + (pts[i - 1][2] + pts[i][2]) / 2 / 7.7);
      ctx.beginPath(); ctx.moveTo(pts[i - 1][0] * w, pts[i - 1][1] * h); ctx.lineTo(pts[i][0] * w, pts[i][1] * h); ctx.stroke();
    }
  }
  ctx.restore();
}
function _inkPaint(cv){
  const ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  const data = INK_DATA[cv.dataset.path];
  if(!data || !cv._w) return;
  ctx.setTransform(cv._dpr, 0, 0, cv._dpr, 0, 0);
  // 형광펜을 먼저 깔고 펜 글씨를 위에
  const list = Object.keys(data).sort().map(k => data[k]).filter(Boolean);
  list.filter(s => s.a).forEach(s => _inkDrawStroke(ctx, s, cv._w, cv._h));
  list.filter(s => !s.a).forEach(s => _inkDrawStroke(ctx, s, cv._w, cv._h));
}
function _inkRedraw(path){ document.querySelectorAll('canvas.ink-cv').forEach(cv => { if(cv.dataset.path === path) _inkPaint(cv); }); }
function _inkRedrawAll(){ document.querySelectorAll('canvas.ink-cv').forEach(_inkPaint); }

/* ── 선생님 — 펜 입력 ── */
function _inkXY(e, rect){
  const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
  const pr = (e.pointerType === 'mouse' || !e.pressure) ? 5 : Math.max(1, Math.min(10, Math.round(e.pressure * 10)));
  return [x, y, pr];
}
function _inkDown(e){
  if(!IS_TC || !INK_TOOL) return;
  if(e.pointerType === 'pen') INK_PEN_SEEN = true;
  if(e.pointerType === 'touch' && INK_PEN_SEEN) return;          // 손바닥
  if(e.pointerType === 'mouse' && e.button !== 0) return;
  const cv = e.currentTarget, path = cv.dataset.path;
  if(!path) return;
  e.preventDefault();
  const rect = cv.getBoundingClientRect();
  if(INK_TOOL === 'erase'){
    INK_DRAW = { erase: true, path, rect, pid: e.pointerId, w: rect.width, h: rect.height };
    _inkEraseAt(_inkXY(e, rect));
  } else {
    const hl = INK_TOOL === 'hl';
    const id = db.ref(path).push().key;
    const stroke = hl ? { c: INK_HL.c, w: INK_HL.w, a: INK_HL.a, p: '' } : { c: INK_COLOR, w: INK_SIZE, p: '' };
    INK_DRAW = { path, id, rect, pid: e.pointerId, stroke, pts: [], timer: null };
    _inkAdd(_inkXY(e, rect));
  }
  window.addEventListener('pointermove', _inkMove, { passive: false });
  window.addEventListener('pointerup', _inkUp);
  window.addEventListener('pointercancel', _inkUp);
}
function _inkMove(e){
  const d = INK_DRAW;
  if(!d || e.pointerId !== d.pid) return;
  e.preventDefault();
  const evs = (e.getCoalescedEvents && e.getCoalescedEvents().length) ? e.getCoalescedEvents() : [e];
  for(const ev of evs){
    const q = _inkXY(ev, d.rect);
    if(d.erase) _inkEraseAt(q); else _inkAdd(q);
  }
}
function _inkAdd(q){
  const d = INK_DRAW, last = d.pts[d.pts.length - 1];
  // 너무 촘촘한 점은 버립니다 (그림 너비의 0.15%)
  if(last && Math.hypot(q[0] - last[0], (q[1] - last[1]) * (d.rect.height / d.rect.width)) < 0.0015) return;
  d.pts.push(q);
  d.stroke.p = d.pts.map(t => Math.round(t[0] * 10000) + ',' + Math.round(t[1] * 10000) + ',' + t[2]).join(' ');
  (INK_DATA[d.path] = INK_DATA[d.path] || {})[d.id] = d.stroke;
  _inkRedrawSoon(d.path);
  if(!d.timer) d.timer = setTimeout(() => { d.timer = null; _inkSave(d); }, 70);   // 쓰는 동안 학생 화면에도
}
let _inkRaf = {};
function _inkRedrawSoon(path){
  if(_inkRaf[path]) return;
  _inkRaf[path] = requestAnimationFrame(() => { _inkRaf[path] = 0; _inkRedraw(path); });
}
function _inkSave(d){
  if(!d.stroke.p) return Promise.resolve();
  return db.ref(d.path + '/' + d.id).set({ ...d.stroke, t: Date.now() })
    .catch(err => toast('필기를 저장하지 못했습니다 — ' + (err.message || err), 'err'));
}
function _inkUp(e){
  const d = INK_DRAW;
  if(!d || (e && e.pointerId !== d.pid)) return;
  window.removeEventListener('pointermove', _inkMove);
  window.removeEventListener('pointerup', _inkUp);
  window.removeEventListener('pointercancel', _inkUp);
  INK_DRAW = null;
  if(d.erase) return;
  clearTimeout(d.timer);
  _inkSave(d);
  INK_MINE.push([d.path, d.id]);
}
function _inkEraseAt(q){
  const d = INK_DRAW, data = INK_DATA[d.path] || {};
  const tol = 14 / d.w;                       // 화면에서 14px 안쪽
  const ratio = d.h / d.w;
  for(const [id, st] of Object.entries(data)){
    if(!st) continue;
    const r = tol + (+st.w || 5) / 2000;
    const pts = _inkPts(st.p);
    if(pts.some(p => Math.hypot(p[0] - q[0], (p[1] - q[1]) * ratio) < r)){
      delete data[id];
      db.ref(d.path + '/' + id).remove();
      _inkRedrawSoon(d.path);
    }
  }
}

/* ── 선생님 — 도구 막대 ── */
// 지금 선생님이 쓰는 장 — 발표 모드가 떠 있으면 그것, 아니면 수업자료 화면
function _inkTcPath(){
  const img = (typeof PRESENT_ON !== 'undefined' && PRESENT_ON && document.querySelector('#pv-img[data-ink-page]'))
    || document.querySelector('.sl-stage.tc img[data-ink-page]');
  return img ? _inkPath(img.dataset.inkDeck, img.dataset.inkPage) : null;
}
function inkBarInner(){
  const on = !!INK_TOOL;
  let h = `<button class="ink-b ink-main${on ? ' on' : ''}" data-action="ink-toggle" title="필기 켜기 · 끄기 (발표 모드에서는 P)">✏️ ${on ? '필기 끄기' : '필기'}</button>`;
  if(!on) return h;
  h += INK_COLORS.map(x => `<button class="ink-b ink-sw${INK_TOOL === 'pen' && INK_COLOR === x.c ? ' on' : ''}" data-action="ink-color" data-c="${x.c}" title="${x.n}"><i style="background:${x.c}"></i></button>`).join('');
  h += INK_SIZES.map(x => `<button class="ink-b ink-sz${INK_SIZE === x.w ? ' on' : ''}" data-action="ink-size" data-w="${x.w}" title="${x.n}"><i style="width:${4 + x.w * 1.1}px;height:${4 + x.w * 1.1}px"></i></button>`).join('');
  h += `<button class="ink-b${INK_TOOL === 'hl' ? ' on' : ''}" data-action="ink-hl" title="형광펜">🖍️</button>`;
  h += `<button class="ink-b${INK_TOOL === 'erase' ? ' on' : ''}" data-action="ink-erase" title="지우개 — 지나가는 획을 지웁니다">🧽</button>`;
  h += `<button class="ink-b" data-action="ink-undo" title="되돌리기 (Ctrl+Z)">↶</button>`;
  h += `<button class="ink-b ink-clear" data-action="ink-clear" title="이 장의 필기를 모두 지웁니다">🗑️ 이 장 지우기</button>`;
  return h;
}
// 이름에 ink- 를 붙입니다 — 'pv' 그대로 쓰면 발표 모드의 .pv(화면 전체를 덮는 상자)와 겹칩니다
function inkToolbar(where){ return `<div class="ink-bar ink-${where || 'tc'}" data-where="${where || ''}">${inkBarInner()}</div>`; }
function _inkModeClass(){
  const live = IS_TC && !!INK_TOOL;
  document.querySelectorAll('canvas.ink-cv').forEach(cv => {
    cv.classList.toggle('live', live);
    cv.classList.toggle('erase', live && INK_TOOL === 'erase');
  });
}
function inkSync(){
  document.querySelectorAll('.ink-bar').forEach(b => { b.innerHTML = inkBarInner(); });
  _inkModeClass();
}
function _inkUndo(){
  while(INK_MINE.length){
    const [path, id] = INK_MINE.pop();
    if(INK_DATA[path] && INK_DATA[path][id]){
      delete INK_DATA[path][id]; _inkRedraw(path);
      db.ref(path + '/' + id).remove();
      return;
    }
  }
  toast('되돌릴 필기가 없습니다');
}

document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-action^="ink-"]');
  if(!el || !IS_TC) return;
  const act = el.dataset.action;
  if(act === 'ink-toggle') INK_TOOL = INK_TOOL ? null : 'pen';
  else if(act === 'ink-color'){ INK_TOOL = 'pen'; INK_COLOR = el.dataset.c; }
  else if(act === 'ink-size'){ INK_SIZE = +el.dataset.w; if(INK_TOOL !== 'pen') INK_TOOL = 'pen'; }
  else if(act === 'ink-hl') INK_TOOL = 'hl';
  else if(act === 'ink-erase') INK_TOOL = 'erase';
  else if(act === 'ink-undo'){ _inkUndo(); return; }
  else if(act === 'ink-clear'){
    const path = _inkTcPath();
    if(!path) return;
    if(!Object.keys(INK_DATA[path] || {}).length){ toast('이 장에는 필기가 없습니다'); return; }
    if(!confirm('이 장의 필기를 모두 지울까요?\n학생 화면에서도 지워집니다.')) return;
    INK_DATA[path] = {}; _inkRedraw(path);
    db.ref(path).remove().then(() => toast('이 장의 필기를 지웠습니다', 'ok'))
      .catch(err => toast('지우지 못했습니다 — ' + (err.message || err), 'err'));
    return;
  }
  inkSync();
});

// 발표 모드 P — 필기 켜고 끄기 · Ctrl+Z — 되돌리기
document.addEventListener('keydown', e => {
  if(!IS_TC) return;
  const t = e.target;
  if(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  if(typeof PRESENT_ON !== 'undefined' && PRESENT_ON && (e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey){
    e.preventDefault(); INK_TOOL = INK_TOOL ? null : 'pen'; inkSync(); return;
  }
  if(INK_TOOL && (e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')){ e.preventDefault(); _inkUndo(); }
});

/* 화면이 다시 그려지면(render) · 크기가 바뀌면 캔버스를 다시 맞춥니다 */
new MutationObserver(muts => {
  for(const m of muts){
    if(m.target && m.target.tagName === 'CANVAS') continue;        // 캔버스를 맞추며 생긴 변화는 넘김 (되풀이 방지)
    if(m.type === 'attributes' || [...m.addedNodes].some(n => n.nodeType === 1 && n.tagName !== 'CANVAS')){ inkMount(); return; }
  }
}).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'data-ink-page', 'style', 'class'] });
window.addEventListener('resize', inkMount);
document.addEventListener('fullscreenchange', () => setTimeout(inkMount, 60));

(function _inkCss(){
  if(document.getElementById('ink-css')) return;
  const st = document.createElement('style'); st.id = 'ink-css';
  st.textContent = `
canvas.ink-cv{position:absolute;pointer-events:none;touch-action:auto}
canvas.ink-cv.live{pointer-events:auto;touch-action:none;z-index:1;cursor:crosshair;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
canvas.ink-cv.live.erase{cursor:cell}
.ink-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 8px}
.ink-b{font:inherit;font-size:13.5px;font-weight:700;min-height:34px;min-width:34px;padding:4px 10px;border-radius:9px;
  border:1px solid var(--border2,#d6dbd8);background:var(--surface,#fff);color:var(--text,#1c1c1c);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px}
.ink-b.on{border-color:#00703C;box-shadow:inset 0 0 0 2px #00703C}
.ink-b.ink-main.on{background:#00703C;color:#fff}
.ink-sw i{width:18px;height:18px;border-radius:50%;display:block}
.ink-sz i{border-radius:50%;background:currentColor;display:block}
.ink-bar.ink-pv{position:absolute;right:14px;top:50%;transform:translateY(-50%);z-index:6;flex-direction:column;flex-wrap:nowrap;margin:0;
  padding:8px;border-radius:14px;background:rgba(24,24,26,.82);border:1px solid rgba(255,255,255,.14)}
.ink-bar.ink-pv .ink-b{background:rgba(255,255,255,.10);border-color:transparent;color:#F2F2F4;min-width:42px;min-height:42px;padding:4px}
.ink-bar.ink-pv .ink-b.on{box-shadow:inset 0 0 0 2px #FFC83D}
.ink-bar.ink-pv .ink-b.ink-main.on{background:#00703C}
.ink-bar.ink-pv .ink-clear{font-size:0} .ink-bar.ink-pv .ink-clear::before{content:'🗑️';font-size:15px}
.ink-bar.ink-pv .ink-main{font-size:0} .ink-bar.ink-pv .ink-main::before{content:'✏️';font-size:17px}`;
  document.head.appendChild(st);
})();
