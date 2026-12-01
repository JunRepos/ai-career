# -*- coding: utf-8 -*-
"""verify/ai-words.py — **내가 지어낸 말투**를 걸러 냅니다 (2026-11-01 선생님)

왜 — 「값을 들어」 를 2026-10-21 에 지적받아 `docs/course-map.md` 폐기 목록에 적어
두고도 11일 뒤에 또 썼습니다. 까닭은 셋이었습니다.

  ① 금지 목록이 **문서의 산문**이라 돌아가는 검사가 아니었습니다.
  ② 유일한 검사 `deck-words.py` 는 **PPT 만** 봤습니다 (`Ⅱ-0*.pptx`).
     학습지 · 채점 기준 · 노트북 · 가이드북은 한 번도 검사된 적이 없습니다.
  ③ 「값을 들어」 는 **평가계획서 원문에 있는 글자**입니다. 표 칸에 맞추려고 그
     문장을 줄이면 가장 가까운 줄임말이 바로 그것입니다 — 지어낸 게 아니라
     인용문에서 떼어 온 것이고, 떼는 순간 제 말이 됩니다.

그래서 금지 목록을 **코드로** 옮기고, 보는 자리를 **학생에게 나가는 산출물 전부**로
넓혔습니다. 이제 제 주의력이 아니라 이 파일이 잡습니다.

  python verify/ai-words.py              # 산출물 전부
  python verify/ai-words.py assess2      # 이름에 assess2 가 든 것만
  python verify/ai-words.py --list       # 금지 목록만 봅니다

⚠ **생성기(verify/*.py)가 아니라 산출물을 봅니다.** 주석에 적힌 말까지 잡으면
  「이 말을 쓰지 말자」 고 적어 둔 주석이 걸립니다.
"""
import glob
import io
import json
import os
import re
import sys

sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# ── 쓰지 않는 말 — {말: (대신 쓸 것, 까닭)} ──────────────────────
# 올리기 전에 `python verify/term-count.py "<말>"` 로 교과서 횟수를 세어 봅니다.
# 교과서에 있으면 금지하지 않습니다. 0회라도 **널리 쓰는 표준어면** OK 로 내립니다.
BAN = {
    # ── 평가계획서 원문에서 떼어 온 것 (2026-10-21 · 11-01 두 번 걸림) ──
    '값을 들어': ('값으로', '교과서 0회 · 「값으로」 는 30회. 평가계획서 원문'
                '「그 근거를 데이터에서 확인한 값을 들어 제시함」 안에서만 그대로 둡니다'),
    '숫자를 들어': ('값으로', '교과서 0회. 위와 같은 말'),
    '수를 들어': ('값으로', '교과서 0회. 위와 같은 말'),

    # ── 은유 · 수식어 (CLAUDE.md 5-1) ──
    '손에 붙': ('하는 일 그대로', '2026-09-28 「너무 추상적이고 AI틱해」'),
    '내 것으로': ('하는 일 그대로', '2026-09-28 같은 지적'),
    '감각을 기르': ('하는 일 그대로', '2026-09-28 같은 지적'),
    '가르는 물음': ('묻는 것', 'CLAUDE.md 5-1 에 금지로 적힌 말'),
    '든든한': ('', 'CLAUDE.md 5-1 수식어 금지'),
    '강력한': ('', 'CLAUDE.md 5-1 수식어 금지'),
    '똑똑한': ('', 'CLAUDE.md 5-1 수식어 금지'),
    '한층 더': ('', 'CLAUDE.md 5-1 수식어 금지'),
    '길잡이': ('', '교과서 0회 · 은유'),
    '디딤돌': ('', '교과서 0회 · 은유'),
    '나침반': ('', '교과서 0회 · 은유'),
    '첫걸음': ('', '교과서 0회 · 은유'),
    '밑거름': ('', '교과서 0회 · 은유'),
    '치트키': ('', '교과서 0회 · 은유'),

    # ── 말바꿈 (CLAUDE.md 5 — 군더더기) ──
    '한마디로': ('', '교과서 0회. 같은 말을 두 번 합니다'),
    '말하자면': ('', '교과서 0회. 같은 말을 두 번 합니다'),
    '쉽게 말해': ('', '교과서 0회. 같은 말을 두 번 합니다'),
    '다시 말해': ('', '교과서 0회. 같은 말을 두 번 합니다'),
    # 「정리하면」 은 교과서 책 73쪽에 있습니다 — 금지하지 않습니다 (2026-11-01 세어 봄)
    '요약하면': ('', '교과서 0회. 같은 말을 두 번 합니다'),

    # ── 비어 있는 말 ──
    '라 할 수 있': ('이다', '교과서 0회. 단정하지 않으려는 군말'),
    # ⚠ 「에 있어」(번역 말투)는 **넣지 않습니다.** 「몸에 있어야」 · 「베이스에 있어도」 ·
    #   「있을 수 있어서」 처럼 멀쩡한 있다+어미와 겉모양이 같아, 돌려 보니 걸린 것이
    #   전부 오탐이었습니다 (2026-11-01). 우는 양치기가 되면 이 검사를 또 무시하게 됩니다.
    # ⚠ 「바로 그」 · 「바로 이것」 도 뺐습니다 — 교과서에 0회지만 사람들이 쓰는 말입니다.
    #   이 목록의 잣대는 **「교과서에 없다」 가 아니라 「현실에서 안 쓴다」** 입니다.
    # ⚠ 「중요한 것은」 · 「효과적으로」 도 넣지 않습니다. 교과서에는 0회지만
    #   **현실에서 쓰는 말**입니다. 선생님 지적은 「현실에서 안 쓰는 말투」 였지
    #   「교과서에 없는 말 전부」 가 아닙니다 (2026-11-01).
}

# 0회지만 **널리 쓰는 말이라 그냥 씁니다** — 까닭을 함께 적습니다 (CLAUDE.md 5-1 ②)
OK = {
    '눈여겨': '표준국어대사전 표제어 「눈여겨보다」. 상황 카드의 「눈여겨볼 클래스」',
    '눈에 띄': '표준국어대사전 표제어 「눈에 띄다」',
}

# ── 그대로 두는 글 — 평가계획서 · 교과서 **원문** ──────────────
# 원문은 글자를 바꾸면 안 됩니다 (CLAUDE.md 0-2 · 18). 이 문장 안에서는 통과시킵니다.
# ⚠ **조각이 아니라 문장 하나만** 면제합니다. 「데이터에서 확인한 값을 들어」 를
#   조각으로 면제해 두었더니, 제가 학생에게 거는 말에 그대로 갖다 써도 검사를
#   통과했습니다 — 애초에 이 말이 퍼진 경로가 그것입니다 (2026-11-01).
QUOTE = [
    '그 근거를 데이터에서 확인한 값을 들어 제시함',
]

# 보는 자리 — **학생·선생님에게 나가는 산출물**. 생성기 소스는 보지 않습니다.
PATS = [
    'tools/samples/*.worksheet.html',
    'tools/samples/*.pdf',          # 끝내 나가는 것은 PDF 입니다 — 태그가 없어 가장 정확합니다
    'tools/samples/*.deck.json',
    'tools/samples/*.md',
    'tools/samples/*.ipynb',   # 노트북도 봅니다 (CLAUDE.md 20-2 · 2026-11-02)
    'tools/samples/guidebook*.html',
    'tools/samples/assess2-all.html',   # 전체 보기 (교사용) — 2026-11-02
    'guide/index.html',
    'reg-lab.html',                     # 회귀 다시 보기 실습 — 2026-11-09
    'hidden-layer.html',                # 딥러닝 ② 은닉층 실습 — 2026-11-30
]
# guidebook.pdf 는 **선생님이 메모 13개를 적어 두신 9월판**입니다 (CLAUDE.md 21).
#   고칠 수 없는 파일이라 검사에서 뺍니다. 지금 쓰는 것은 guidebook2 입니다.
SKIPNAME = ('README.md', 'guidebook.pdf')


def strip_tags(s):
    s = re.sub(r'<(script|style)[^>]*>.*?</\1>', ' ', s, flags=re.S)
    return re.sub(r'<[^>]+>', ' ', s)


def text_of(path):
    if path.endswith('.pdf'):
        import fitz
        return ''.join(pg.get_text() for pg in fitz.open(path))
    raw = io.open(path, encoding='utf-8').read()
    if path.endswith('.ipynb'):
        # 글 셀과 코드 셀의 source 만 모읍니다 — 출력과 metadata 는 안 봅니다
        try:
            nb = json.loads(raw)
        except Exception:
            return raw
        out = []
        for c in nb.get('cells', []):
            src = c.get('source')
            out.append(''.join(src) if isinstance(src, list) else (src or ''))
        return chr(10).join(out)
    if path.endswith('.deck.json'):
        try:
            return json.dumps(json.loads(raw), ensure_ascii=False)
        except Exception:
            return raw
    if path.endswith('.html'):
        return strip_tags(raw)
    return raw


def masked(t):
    """원문 인용은 지워 두고 셉니다 — 원문은 고치면 안 됩니다."""
    for q in QUOTE:
        t = t.replace(q, ' ')
    return t


def line_of(t, i):
    return t.count('\n', 0, i) + 1


def main(argv):
    only = [a for a in argv if not a.startswith('-')]
    if '--list' in argv:
        print('쓰지 않는 말 %d개\n' % len(BAN))
        for w in sorted(BAN):
            alt, why = BAN[w]
            print('  %-10s → %-12s %s' % (w, alt or '(빼기)', why))
        print('\n0회지만 그냥 쓰는 말 %d개' % len(OK))
        for w in sorted(OK):
            print('  %-10s %s' % (w, OK[w]))
        return 0

    files = []
    for p in PATS:
        files += sorted(glob.glob(os.path.join(ROOT, *p.split('/'))))
    files = [f for f in files if os.path.basename(f) not in SKIPNAME]
    if only:
        files = [f for f in files if any(o in os.path.basename(f) for o in only)]

    print('=' * 70)
    print('지어낸 말투 검사 · 산출물 %d개 · 금지 %d개' % (len(files), len(BAN)))
    print('=' * 70)

    bad = 0
    for f in files:
        try:
            t = masked(text_of(f))
        except Exception as e:
            print('  ⚠ %s — 못 읽었습니다 (%s)' % (os.path.basename(f), e))
            continue
        found = []
        for w in sorted(BAN):
            for m in re.finditer(re.escape(w), t):
                s = max(0, m.start() - 26)
                ctx = ' '.join(t[s:m.end() + 26].split())
                found.append((w, line_of(t, m.start()), ctx))
        if found:
            bad += len(found)
            print('\n  ✖ %s — %d곳' % (os.path.relpath(f, ROOT), len(found)))
            for w, ln, ctx in found[:12]:
                alt = BAN[w][0]
                print('      %-9s → %-10s  …%s…' % (w, alt or '(빼기)', ctx))
            if len(found) > 12:
                print('      … %d곳 더' % (len(found) - 12))

    print()
    if bad:
        print('✖ %d곳. 생성기를 고쳐 다시 뽑으십시오.' % bad)
        print('  까닭과 대신 쓸 말 —  python verify/ai-words.py --list')
        return 1
    print('✔ 걸린 것 없음')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
