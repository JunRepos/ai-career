# -*- coding: utf-8 -*-
"""기계학습 캔버스의 주제별 연습용 데이터 생성기 (2026-12-29)

    python verify/canvas-data.py        → data/topic/*.csv, js/canvas-datasets.js

1차 수행평가에서 학생들이 고른 주제를 묶어, 묶음마다 표 데이터를 하나씩 만듭니다.
**값은 모두 이 파일이 만들어 낸 것이고 실제 측정값이 아닙니다.** (화면에도 「연습용 데이터」라고 적습니다)
데이터마다 넣어 둔 것:
  · 목표 변수와 관계가 있는 속성 여러 개, 관계가 없는 속성 한두 개 (핵심 속성을 고르게 하려고)
  · 결측치 몇 칸, 이상치 두세 개 (전처리를 하게 하려고)
  · 첫 열은 목표 변수로 쓸 열, 둘째 열은 번호(메타)
끝에 scikit-learn 으로 결정 트리·k-최근접 이웃·선형 회귀를 돌려 너무 쉽거나 너무 어렵지 않은지 봅니다.
"""
import json, os, sys
import numpy as np, pandas as pd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'topic')
N = 240


def z(a):
    a = np.asarray(a, float)
    return (a - a.mean()) / (a.std() or 1)


def by_score(score, labels, shares):
    """점수가 낮은 쪽부터 shares 비율대로 labels 를 붙인다"""
    cuts = np.quantile(score, np.cumsum(shares)[:-1])
    return np.array(labels)[np.searchsorted(cuts, score)]


def ids(prefix, n=N):
    return [f'{prefix}-{i + 1:03d}' for i in range(n)]


def miss(df, r, cols, k=4):
    for c in cols:
        df.loc[r.choice(len(df), k, replace=False), c] = np.nan


def clip(a, lo, hi, d=1):
    return np.round(np.clip(a, lo, hi), d)


DS = []


def dataset(id, name, target, kind, topics, group=None):
    def wrap(fn):
        DS.append(dict(id=id, name=name, target=target, kind=kind, topics=topics, fn=fn))
        return fn
    return wrap


# ───────────── 분류 ─────────────
@dataset('battery', '전기차 배터리 점검', '배터리 상태', '분류', '전기차 배터리 화재')
def _(r):
    temp = r.normal(33, 6, N); dv = r.gamma(3, 9, N); cur = r.normal(60, 22, N); soc = r.uniform(10, 100, N); cyc = r.uniform(20, 1500, N); out = r.normal(18, 9, N)
    s = 1.4 * z(temp) + 1.1 * z(dv) + 0.25 * z(cyc) + r.normal(0, 0.3, N)
    df = pd.DataFrame({'배터리 상태': by_score(s, ['정상', '주의', '위험'], [.6, .25, .15]), '점검 번호': ids('B'),
        '셀 최고 온도(℃)': clip(temp, 15, 70), '셀 전압 편차(mV)': clip(dv, 2, 120, 0), '충전 전류(A)': clip(cur, 5, 150, 0), '충전량(%)': clip(soc, 5, 100, 0),
        '누적 충전 횟수(회)': clip(cyc, 0, 1600, 0), '외기 온도(℃)': clip(out, -10, 38), '차량 색': r.choice(['흰색', '검정', '회색', '파랑'], N)})
    df.loc[[17, 121], '셀 최고 온도(℃)'] = [250.0, -40.0]        # 센서 오류
    miss(df, r, ['셀 전압 편차(mV)', '충전 전류(A)']); return df


@dataset('sinkhole', '도로 지반 조사', '지반 상태', '분류', '싱크홀, 도로 밑 빈 공간')
def _(r):
    age = r.uniform(2, 45, N); water = r.normal(0, 0.3, N); rain = r.gamma(2, 45, N); sink = r.gamma(2, 3, N); traffic = r.normal(18, 7, N); dig = r.choice(['없음', '있음'], N, p=[.7, .3])
    s = 1.3 * z(sink) + 1.0 * z(age) + 0.6 * (dig == '있음') + 0.2 * z(-water) + r.normal(0, 0.3, N)
    df = pd.DataFrame({'지반 상태': by_score(s, ['안전', '주의', '위험'], [.55, .3, .15]), '조사 지점': ids('S'),
        '하수관 사용 연수(년)': clip(age, 1, 50, 0), '지하수위 변화(m)': clip(water, -2, 2, 2), '최근 30일 강수량(mm)': clip(rain, 0, 400, 0), '지표 침하량(mm)': clip(sink, 0, 30),
        '하루 교통량(천 대)': clip(traffic, 2, 45), '인근 굴착 공사': dig, '조사 요일': r.choice(['월', '화', '수', '목', '금'], N)})
    df.loc[[40, 155], '지표 침하량(mm)'] = [180.0, 95.0]
    miss(df, r, ['지하수위 변화(m)', '최근 30일 강수량(mm)']); return df


@dataset('alone', '1인 가구 생활 반응', '안부 확인', '분류', '고독사, 독거노인 돌봄')
def _(r):
    power = r.normal(6.5, 2.2, N); water = r.normal(160, 60, N); door = r.poisson(4, N); phone = r.normal(95, 50, N); move = r.normal(140, 60, N); age = r.integers(55, 92, N)
    s = -0.9 * z(move) - 0.7 * z(water) - 0.6 * z(door) - 0.45 * z(power) - 0.3 * z(phone) + r.normal(0, 0.3, N)
    df = pd.DataFrame({'안부 확인': by_score(s, ['이상 없음', '확인 필요'], [.72, .28]), '가구 번호': ids('H'),
        '하루 전력 사용량(kWh)': clip(power, 0.5, 14), '하루 수도 사용량(L)': clip(water, 0, 350, 0), '현관문 열림(회)': door, '휴대전화 사용(분)': clip(phone, 0, 300, 0),
        '움직임 감지(회)': clip(move, 0, 330, 0), '나이(세)': age, '거주 층': r.integers(1, 16, N)})
    df.loc[[63, 170], '하루 수도 사용량(L)'] = [2900, 3100]        # 누수
    miss(df, r, ['휴대전화 사용(분)', '움직임 감지(회)']); return df


@dataset('triage', '응급 환자 분류', '중증도', '분류', '응급실 이송, 원격 의료, 간호 업무')
def _(r):
    pulse = r.normal(92, 20, N); sbp = r.normal(122, 24, N); temp = r.normal(37.2, 0.9, N); spo2 = 100 - r.gamma(2, 2, N); rr = r.normal(19, 5, N); age = r.integers(8, 90, N)
    s = 1.3 * z(-spo2) + 1.0 * z(rr) + 0.5 * z(pulse) + 0.2 * z(age) + r.normal(0, 0.3, N)
    df = pd.DataFrame({'중증도': by_score(s, ['경증', '중등증', '중증'], [.5, .32, .18]), '접수 번호': ids('E'),
        '맥박(회/분)': clip(pulse, 40, 170, 0), '수축기 혈압(mmHg)': clip(sbp, 60, 210, 0), '체온(℃)': clip(temp, 35, 41), '산소포화도(%)': clip(spo2, 78, 100, 0),
        '호흡수(회/분)': clip(rr, 8, 40, 0), '나이(세)': age, '도착 수단': r.choice(['구급차', '자가용', '도보'], N, p=[.45, .4, .15])})
    df.loc[[9, 88], '체온(℃)'] = [3.7, 366.0]                     # 입력 실수
    miss(df, r, ['산소포화도(%)', '호흡수(회/분)']); return df


@dataset('heat', '폭염 야외 작업 기록', '온열질환 위험', '분류', '폭염, 농업인 온열질환, 가축 폐사')
def _(r):
    t = r.normal(32, 3.2, N); hum = r.normal(62, 14, N); wind = r.gamma(2, 1.2, N); sun = r.normal(650, 180, N); hours = r.uniform(1, 9, N); age = r.integers(25, 82, N); rest = r.poisson(2.5, N)
    s = 1.4 * z(t) + 0.9 * z(hours) + 0.5 * z(hum) + 0.2 * z(age) + r.normal(0, 0.3, N)
    df = pd.DataFrame({'온열질환 위험': by_score(s, ['낮음', '보통', '높음'], [.45, .35, .2]), '기록 번호': ids('W'),
        '기온(℃)': clip(t, 24, 41), '습도(%)': clip(hum, 20, 98, 0), '풍속(m/s)': clip(wind, 0, 9), '일사량(W/㎡)': clip(sun, 100, 1050, 0), '작업 시간(시간)': clip(hours, 0.5, 10),
        '나이(세)': age, '휴식 횟수(회)': rest, '작업 종류': r.choice(['밭일', '하우스', '축사', '과수원'], N)})
    df.loc[[31, 140], '기온(℃)'] = [320.0, 3.3]
    miss(df, r, ['습도(%)', '일사량(W/㎡)']); return df


@dataset('phishing', '의심 통화 기록', '판정', '분류', '보이스피싱')
def _(r):
    y = r.random(N) < .3
    kind = np.where(y, r.choice(['인터넷전화', '해외', '휴대전화'], N, p=[.5, .3, .2]), r.choice(['인터넷전화', '해외', '휴대전화'], N, p=[.12, .05, .83]))
    words = np.where(y, r.poisson(7, N), r.poisson(1.6, N)); hist = np.where(y, r.poisson(0.3, N), r.poisson(5, N)); dur = np.where(y, r.normal(540, 240, N), r.normal(210, 190, N))
    urge = np.where(y, r.poisson(4, N), r.poisson(0.8, N)); hour = r.integers(8, 22, N)
    flip = r.random(N) < .07; lab = np.where(y ^ flip, '보이스피싱', '정상')
    df = pd.DataFrame({'판정': lab, '통화 번호': ids('C'), '발신 번호 유형': kind, '통화 시간(초)': clip(dur, 10, 1800, 0), '금융 관련 낱말(개)': words, '재촉하는 표현(회)': urge,
        '이전 통화 이력(회)': hist, '발신 시각(시)': hour, '수신자 통신사': r.choice(['가', '나', '다'], N)})
    df.loc[[55, 101], '통화 시간(초)'] = [86400, 72000]
    miss(df, r, ['금융 관련 낱말(개)', '이전 통화 이력(회)']); return df


@dataset('macro', '공연 예매 접속 기록', '접속 유형', '분류', '암표, 매크로 예매')
def _(r):
    y = r.random(N) < .28
    gap = np.where(y, r.normal(0.12, 0.05, N), r.normal(1.3, 0.6, N)); sd = np.where(y, r.normal(0.02, 0.012, N), r.normal(0.6, 0.3, N)); tries = np.where(y, r.poisson(22, N), r.poisson(4, N))
    pay = np.where(y, r.normal(14, 6, N), r.normal(75, 35, N)); acc = np.where(y, r.poisson(5, N) + 1, r.poisson(0.3, N) + 1); flip = r.random(N) < .06
    df = pd.DataFrame({'접속 유형': np.where(y ^ flip, '매크로', '일반'), '접속 번호': ids('T'), '클릭 간격 평균(초)': clip(gap, 0.02, 5, 2), '클릭 간격 표준편차(초)': clip(sd, 0.001, 2.5, 3),
        '예매 시도(회)': tries, '결제까지 걸린 시간(초)': clip(pay, 3, 300, 0), '같은 IP의 계정 수(개)': acc, '접속 기기': r.choice(['PC', '모바일'], N, p=[.6, .4]), '회원 가입 기간(개월)': r.integers(1, 120, N)})
    df.loc[[77, 160], '결제까지 걸린 시간(초)'] = [9999, 7200]
    miss(df, r, ['클릭 간격 표준편차(초)', '예매 시도(회)']); return df


@dataset('site', '웹사이트 조사', '판정', '분류', '불법 웹툰 사이트, 도박 광고, 표절')
def _(r):
    y = r.random(N) < .35
    age = np.where(y, r.gamma(1.5, 2, N), r.gamma(3, 18, N)); ads = np.where(y, r.poisson(14, N), r.poisson(4, N)); change = np.where(y, r.poisson(5, N), r.poisson(0.3, N))
    abroad = np.where(y, r.choice(['예', '아니오'], N, p=[.8, .2]), r.choice(['예', '아니오'], N, p=[.25, .75])); report = np.where(y, r.poisson(9, N), r.poisson(1, N)); visit = r.gamma(2, 40, N)
    flip = r.random(N) < .07
    df = pd.DataFrame({'판정': np.where(y ^ flip, '불법', '정상'), '사이트 번호': ids('U'), '도메인 사용 기간(개월)': clip(age, 0, 200, 0), '광고 배너(개)': ads, '주소 변경(회)': change,
        '해외 서버': abroad, '신고 건수(건)': report, '하루 방문자(천 명)': clip(visit, 1, 400), '글자 색': r.choice(['밝음', '어두움'], N)})
    df.loc[[23, 144], '하루 방문자(천 명)'] = [52000, 31000]
    miss(df, r, ['도메인 사용 기간(개월)', '신고 건수(건)']); return df


@dataset('fakevideo', '영상 판독 기록', '판정', '분류', '딥페이크, 재난 가짜 뉴스·영상')
def _(r):
    y = r.random(N) < .4
    blink = np.where(y, r.normal(7, 4, N), r.normal(16, 5, N)); lip = np.where(y, r.normal(95, 40, N), r.normal(35, 20, N)); edge = np.where(y, r.normal(0.55, 0.18, N), r.normal(0.25, 0.12, N))
    acct = np.where(y, r.gamma(1.5, 4, N), r.gamma(3, 14, N)); share = np.where(y, r.gamma(3, 60, N), r.gamma(2, 30, N)); res = r.choice([480, 720, 1080], N)
    flip = r.random(N) < .08
    df = pd.DataFrame({'판정': np.where(y ^ flip, '조작', '실제'), '영상 번호': ids('V'), '눈 깜박임(회/분)': clip(blink, 0, 35, 0), '입 모양과 소리의 어긋남(ms)': clip(lip, 0, 250, 0),
        '얼굴 경계 흐림(0~1)': clip(edge, 0, 1, 2), '게시 계정 가입 기간(개월)': clip(acct, 0, 150, 0), '1시간 공유(회)': clip(share, 0, 900, 0), '해상도(p)': res, '영상 길이(초)': r.integers(8, 180, N)})
    df.loc[[5, 111], '1시간 공유(회)'] = [48000, 39000]
    miss(df, r, ['눈 깜박임(회/분)', '얼굴 경계 흐림(0~1)']); return df


@dataset('foul', '농구 접촉 장면', '판정', '분류', '농구 심판, 축구 심판 오심')
def _(r):
    force = r.gamma(3, 60, N); part = r.choice(['팔', '몸통', '다리', '손'], N, p=[.35, .3, .15, .2]); foot = r.choice(['자리 잡음', '움직이는 중'], N, p=[.45, .55]); dist = r.gamma(2, 0.5, N)
    speed = r.normal(4.2, 1.4, N); shoot = r.choice(['슛 동작', '드리블', '패스'], N, p=[.35, .45, .2])
    s = 0.9 * z(force) + 0.8 * (foot == '움직이는 중') + 0.5 * (part == '팔') + 0.4 * (shoot == '슛 동작') + 0.4 * z(dist) + r.normal(0, 0.3, N)
    df = pd.DataFrame({'판정': by_score(s, ['정상', '파울'], [.58, .42]), '장면 번호': ids('F'), '접촉 세기(N)': clip(force, 10, 700, 0), '접촉 부위': part, '수비자 발': foot,
        '공과의 거리(m)': clip(dist, 0, 4, 2), '공격자 속도(m/s)': clip(speed, 0.5, 9), '공격자 동작': shoot, '쿼터': r.integers(1, 5, N)})
    df.loc[[90, 133], '공격자 속도(m/s)'] = [88.0, 60.0]
    miss(df, r, ['접촉 세기(N)', '공과의 거리(m)']); return df


@dataset('pedal', '가속 페달 입력 기록', '판정', '분류', '페달 오조작, 보행자와 전동 킥보드 충돌')
def _(r):
    y = r.random(N) < .25
    rate = np.where(y, r.normal(260, 70, N), r.normal(90, 50, N)); obst = np.where(y, r.gamma(2, 2.5, N), r.gamma(3, 12, N)); speed = np.where(y, r.gamma(2, 4, N), r.normal(42, 22, N))
    gear = np.where(y, r.choice(['D', 'R'], N, p=[.55, .45]), r.choice(['D', 'R'], N, p=[.9, .1])); depth = np.where(y, r.normal(88, 10, N), r.normal(38, 20, N)); age = r.integers(21, 85, N)
    flip = r.random(N) < .06
    df = pd.DataFrame({'판정': np.where(y ^ flip, '오조작', '정상'), '기록 번호': ids('P'), '페달 밟는 속도(%/초)': clip(rate, 5, 500, 0), '페달 깊이(%)': clip(depth, 2, 100, 0),
        '앞 장애물까지 거리(m)': clip(obst, 0.3, 120), '차량 속도(km/h)': clip(speed, 0, 130, 0), '기어': gear, '운전자 나이(세)': age, '날씨': r.choice(['맑음', '흐림', '비'], N, p=[.6, .25, .15])})
    df.loc[[12, 166], '차량 속도(km/h)'] = [999, 880]
    miss(df, r, ['앞 장애물까지 거리(m)', '페달 깊이(%)']); return df


def profile(r, labels, shares, means, sds):
    lab = r.choice(labels, N, p=shares); cols = []
    for j in range(len(sds)):
        m = np.array([means[l][j] for l in lab]); cols.append(r.normal(m, sds[j]))
    return lab, cols


@dataset('face', '얼굴 표정 측정', '감정', '분류', '표정 읽기, 의사소통 돕기')
def _(r):
    lab, c = profile(r, ['기쁨', '슬픔', '화남', '놀람'], [.3, .25, .22, .23],
        {'기쁨': [7.5, 5.0, 5.5, 3.5, 2.0], '슬픔': [2.5, 4.0, 4.0, 2.0, 4.0], '화남': [3.0, 2.5, 5.0, 3.0, 7.5], '놀람': [4.5, 8.0, 8.0, 7.5, 2.5]}, [1.5, 1.4, 1.3, 1.6, 1.5])
    df = pd.DataFrame({'감정': lab, '사진 번호': ids('M'), '입꼬리 올라감(0~10)': clip(c[0], 0, 10), '눈썹 높이(0~10)': clip(c[1], 0, 10), '눈 뜬 정도(0~10)': clip(c[2], 0, 10),
        '입 벌림(0~10)': clip(c[3], 0, 10), '미간 주름(0~10)': clip(c[4], 0, 10), '사진 밝기(0~10)': clip(r.normal(5.5, 1.8, N), 0, 10), '안경': r.choice(['씀', '안 씀'], N, p=[.35, .65])})
    df.loc[[44, 150], '눈썹 높이(0~10)'] = [99.0, 75.0]
    miss(df, r, ['입 벌림(0~10)', '미간 주름(0~10)']); return df


@dataset('waste', '건설 폐기물 선별', '종류', '분류', '건축 폐기물 선별')
def _(r):
    lab, c = profile(r, ['콘크리트', '목재', '금속', '플라스틱'], [.35, .25, .18, .22],
        {'콘크리트': [2.3, 22, 3.5, 30], '목재': [0.65, 30, 2.2, 22], '금속': [6.8, 72, 4.0, 14], '플라스틱': [1.05, 48, 1.4, 16]}, [0.45, 9, 1.2, 8])
    mag = np.where(lab == '금속', r.choice(['붙음', '안 붙음'], N, p=[.7, .3]), r.choice(['붙음', '안 붙음'], N, p=[.03, .97]))
    df = pd.DataFrame({'종류': lab, '조각 번호': ids('K'), '밀도(g/㎤)': clip(c[0], 0.2, 9, 2), '표면 반사율(%)': clip(c[1], 2, 98, 0), '무게(kg)': clip(c[2], 0.1, 12), '길이(cm)': clip(c[3], 3, 80, 0),
        '자석': mag, '색 밝기(0~10)': clip(r.normal(5, 2, N), 0, 10), '컨베이어 줄': r.choice(['1번', '2번', '3번'], N)})
    df.loc[[70, 181], '무게(kg)'] = [640.0, 510.0]
    miss(df, r, ['밀도(g/㎤)', '표면 반사율(%)']); return df


@dataset('food', '급식 식재료 보관 기록', '식중독 위험', '분류', '식중독')
def _(r):
    temp = r.gamma(2.2, 4.5, N); hours = r.gamma(2, 3.5, N); hum = r.normal(60, 15, N); kind = r.choice(['육류', '어패류', '채소', '달걀', '유제품'], N); heat = r.choice(['가열함', '가열 안 함'], N, p=[.6, .4])
    wash = r.poisson(2.2, N)
    s = 0.9 * z(temp) + 0.8 * z(hours) + 0.7 * (heat == '가열 안 함') + 0.5 * np.isin(kind, ['어패류', '육류']) + 0.3 * z(hum) - 0.3 * z(wash) + r.normal(0, 0.3, N)
    df = pd.DataFrame({'식중독 위험': by_score(s, ['낮음', '높음'], [.68, .32]), '기록 번호': ids('G'), '보관 온도(℃)': clip(temp, -2, 38), '조리 후 지난 시간(시간)': clip(hours, 0, 30),
        '습도(%)': clip(hum, 20, 98, 0), '식재료': kind, '가열': heat, '손 씻기(회)': wash, '납품 업체': r.choice(['가', '나', '다', '라'], N)})
    df.loc[[36, 129], '보관 온도(℃)'] = [-180.0, 210.0]
    miss(df, r, ['조리 후 지난 시간(시간)', '습도(%)']); return df


@dataset('server', '서버 상태 기록', '상태', '분류', 'IT 서비스 장애')
def _(r):
    cpu = r.normal(55, 20, N); mem = r.normal(62, 17, N); resp = r.gamma(2.5, 90, N); err = r.poisson(6, N) + (r.random(N) < .2) * r.poisson(40, N); users = r.gamma(3, 900, N); disk = r.uniform(20, 97, N)
    s = 0.8 * z(resp) + 0.8 * z(err) + 0.6 * z(cpu) + 0.5 * z(mem) + 0.25 * z(disk) + r.normal(0, 0.3, N)
    df = pd.DataFrame({'상태': by_score(s, ['정상', '장애 직전'], [.75, .25]), '기록 번호': ids('R'), 'CPU 사용률(%)': clip(cpu, 3, 100, 0), '메모리 사용률(%)': clip(mem, 10, 100, 0),
        '응답 시간(ms)': clip(resp, 20, 1500, 0), '오류 기록(건)': err, '동시 접속자(명)': clip(users, 50, 12000, 0), '디스크 사용률(%)': clip(disk, 5, 99, 0), '서버실': r.choice(['A', 'B', 'C'], N)})
    df.loc[[58, 173], '응답 시간(ms)'] = [99999, 60000]
    miss(df, r, ['메모리 사용률(%)', '오류 기록(건)']); return df


@dataset('drug', '신약 후보 물질', '효과', '분류', '신약 후보 물질 찾기')
def _(r):
    mw = r.normal(380, 110, N); hb = r.poisson(4, N); logp = r.normal(2.6, 1.5, N); rot = r.poisson(5, N); psa = r.normal(85, 35, N); ring = r.poisson(2.6, N)
    s = -0.8 * z(np.abs(mw - 350)) - 0.7 * z(np.abs(logp - 2.5)) - 0.6 * z(psa) - 0.4 * z(rot) + 0.4 * z(ring) + r.normal(0, 0.3, N)
    df = pd.DataFrame({'효과': by_score(s, ['없음', '있음'], [.7, .3]), '물질 번호': ids('D'), '분자량': clip(mw, 120, 800, 0), '수소 결합 수(개)': hb, '기름에 녹는 정도': clip(logp, -2, 7, 2),
        '회전하는 결합(개)': rot, '극성 표면적(Å²)': clip(psa, 10, 220, 0), '고리 구조(개)': ring, '실험 날짜 요일': r.choice(['월', '화', '수', '목', '금'], N)})
    df.loc[[81, 119], '분자량'] = [38000, 25000]
    miss(df, r, ['기름에 녹는 정도', '극성 표면적(Å²)']); return df


# ───────────── 회귀 ─────────────
@dataset('leftover', '학교 급식 잔반', '잔반량(kg)', '회귀', '급식 잔반')
def _(r):
    n = r.normal(760, 60, N); temp = r.normal(17, 9, N); day = r.choice(['월', '화', '수', '목', '금'], N); menu = r.choice(['육류', '생선', '면', '채소', '튀김'], N, p=[.3, .15, .2, .15, .2])
    like = np.array([{'육류': 7.6, '생선': 4.6, '면': 7.2, '채소': 3.9, '튀김': 8.2}[m] for m in menu]) + r.normal(0, 0.9, N); event = r.choice(['없음', '있음'], N, p=[.85, .15])
    y = 150 - 11 * like + 0.06 * (n - 760) + 0.5 * (temp - 17) + 9 * (day == '금') - 14 * (event == '있음') + r.normal(0, 7, N)
    df = pd.DataFrame({'잔반량(kg)': clip(y, 5, 220), '급식 날짜 번호': ids('L'), '급식 인원(명)': clip(n, 500, 950, 0), '기온(℃)': clip(temp, -8, 36), '요일': day, '주메뉴': menu,
        '메뉴 선호도(0~10)': clip(like, 0, 10), '학교 행사': event, '조리사 수(명)': r.integers(6, 10, N)})
    df.loc[[19, 137], '잔반량(kg)'] = [980.0, 0.0]
    miss(df, r, ['메뉴 선호도(0~10)', '기온(℃)']); return df


@dataset('store', '편의점 도시락 판매', '판매량(개)', '회귀', '소매점 재고 관리와 발주량')
def _(r):
    temp = r.normal(16, 10, N); rain = r.choice(['안 옴', '옴'], N, p=[.72, .28]); day = r.choice(['평일', '주말'], N, p=[.7, .3]); sale = r.choice(['없음', '있음'], N, p=[.75, .25]); price = r.choice([4500, 4900, 5500, 5900], N)
    people = r.normal(3200, 700, N); stock = r.integers(30, 90, N)
    y = 42 + 0.011 * (people - 3200) - 9 * (rain == '옴') - 8 * (day == '주말') + 13 * (sale == '있음') - 0.006 * (price - 5000) + 0.25 * (temp - 16) + r.normal(0, 4.5, N)
    df = pd.DataFrame({'판매량(개)': clip(y, 3, 110, 0), '날짜 번호': ids('N'), '기온(℃)': clip(temp, -10, 36), '비': rain, '요일': day, '할인 행사': sale, '가격(원)': price,
        '하루 유동 인구(명)': clip(people, 900, 6000, 0), '진열 위치': r.choice(['위 칸', '가운데 칸', '아래 칸'], N)})
    df.loc[[66, 158], '하루 유동 인구(명)'] = [320000, 280000]
    miss(df, r, ['기온(℃)', '하루 유동 인구(명)']); return df


@dataset('power', '데이터센터 전력 사용', '전력 사용량(MWh)', '회귀', '인공지능 데이터센터 전력')
def _(r):
    req = r.gamma(4, 55, N); gpu = r.normal(62, 18, N); out = r.normal(17, 10, N); srv = r.integers(800, 1400, N); hour = r.integers(0, 24, N); cool = r.choice(['공기', '물'], N, p=[.6, .4])
    y = 20 + 0.045 * req + 0.22 * gpu + 0.18 * np.maximum(out - 10, 0) + 0.012 * (srv - 1100) - 3.5 * (cool == '물') + r.normal(0, 2.2, N)
    df = pd.DataFrame({'전력 사용량(MWh)': clip(y, 8, 90), '기록 번호': ids('Q'), '인공지능 요청(만 건)': clip(req, 10, 900, 0), 'GPU 사용률(%)': clip(gpu, 5, 100, 0), '바깥 기온(℃)': clip(out, -12, 38),
        '가동 서버(대)': srv, '시각(시)': hour, '냉각 방식': cool, '건물 층수': r.choice([3, 4, 5], N)})
    df.loc[[28, 149], 'GPU 사용률(%)'] = [950, 870]
    miss(df, r, ['인공지능 요청(만 건)', '바깥 기온(℃)']); return df


@dataset('ship', '선박 운항 기록', '연료 소비량(t)', '회귀', '선박 항로와 연료')
def _(r):
    dist = r.normal(900, 260, N); speed = r.normal(15.5, 2.4, N); wave = r.gamma(2, 0.9, N); wind = r.gamma(2.5, 3, N); cargo = r.normal(42, 11, N); typ = r.choice(['컨테이너선', '벌크선', '유조선'], N, p=[.45, .3, .25])
    y = 0.042 * dist * (speed / 15.5) ** 2 + 2.4 * wave + 0.35 * wind + 0.3 * (cargo - 42) + 4 * (typ == '유조선') + r.normal(0, 3.2, N)
    df = pd.DataFrame({'연료 소비량(t)': clip(y, 5, 140), '운항 번호': ids('J'), '항해 거리(km)': clip(dist, 250, 1700, 0), '평균 속도(노트)': clip(speed, 9, 23), '파도 높이(m)': clip(wave, 0.1, 7),
        '풍속(m/s)': clip(wind, 0, 25), '화물 무게(천 t)': clip(cargo, 10, 80), '선박 종류': typ, '선장 경력(년)': r.integers(3, 35, N)})
    df.loc[[47, 162], '평균 속도(노트)'] = [155.0, 140.0]
    miss(df, r, ['파도 높이(m)', '화물 무게(천 t)']); return df


@dataset('player', '농구 선수 경기 기록', '경기당 득점(점)', '회귀', '농구 선수 능력 측정, 선수 관리')
def _(r):
    mins = r.normal(22, 8, N); fg = r.normal(45, 6, N); three = r.normal(33, 7, N); shots = 0.42 * mins + r.normal(0, 2.2, N); reb = r.gamma(3, 1.3, N); ast = r.gamma(2, 1.2, N); h = r.normal(193, 8, N)
    pos = r.choice(['가드', '포워드', '센터'], N, p=[.4, .4, .2])
    y = 0.9 * shots * fg / 45 * 1.05 + 0.08 * (three - 33) + 0.25 * ast + r.normal(0, 1.4, N)
    df = pd.DataFrame({'경기당 득점(점)': clip(y, 0, 35), '선수 번호': ids('A'), '출전 시간(분)': clip(mins, 3, 40), '슛 시도(회)': clip(shots, 0.5, 24), '야투 성공률(%)': clip(fg, 25, 65),
        '3점슛 성공률(%)': clip(three, 10, 55), '리바운드(개)': clip(reb, 0, 15), '어시스트(개)': clip(ast, 0, 12), '키(cm)': clip(h, 172, 215, 0), '포지션': pos, '등번호': r.integers(0, 60, N)})
    df.loc[[14, 177], '출전 시간(분)'] = [400.0, 380.0]
    miss(df, r, ['야투 성공률(%)', '리바운드(개)']); return df


# ───────────── 만들기와 살펴보기 ─────────────
def tidy(df):
    """이상치로 넣은 행을 뺀다 (수치형 열에서 중앙값보다 사분위 범위의 6배 넘게 떨어진 값)"""
    keep = np.ones(len(df), bool)
    for c in df.columns[2:].tolist() + [df.columns[0]]:
        if pd.api.types.is_numeric_dtype(df[c]):
            q1, q2, q3 = df[c].quantile([.25, .5, .75]); w = (q3 - q1) or 1
            keep &= ~((df[c] - q2).abs() > 6 * w).fillna(False).to_numpy()
    return df[keep]


def check(d, df):
    """결측치는 평균/최빈값으로 채우고 범주형은 0/1 열로 바꿔 5겹 교차 검증. 그대로일 때와 이상치를 뺀 뒤를 함께 본다"""
    from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
    from sklearn.neighbors import KNeighborsClassifier
    from sklearn.linear_model import LinearRegression
    from sklearn.model_selection import cross_val_score
    from sklearn.preprocessing import MinMaxScaler
    from sklearn.pipeline import make_pipeline

    def run(df):
        y = df.iloc[:, 0]; X = df.iloc[:, 2:].copy()
        for c in X.columns:
            X[c] = X[c].fillna(X[c].mean() if pd.api.types.is_numeric_dtype(X[c]) else X[c].mode()[0])
        X = pd.get_dummies(X).astype(float)
        if d['kind'] == '분류':
            return [y.value_counts(normalize=True).max(), cross_val_score(DecisionTreeClassifier(min_samples_leaf=2, min_samples_split=5, random_state=0), X, y, cv=5).mean(),
                    cross_val_score(make_pipeline(MinMaxScaler(), KNeighborsClassifier(5)), X, y, cv=5).mean(), cross_val_score(KNeighborsClassifier(5), X, y, cv=5).mean()]
        return [cross_val_score(LinearRegression(), X, y, cv=5, scoring='r2').mean(), cross_val_score(DecisionTreeRegressor(max_depth=5, min_samples_leaf=2, random_state=0), X, y, cv=5, scoring='r2').mean()]
    t = tidy(df); a, b = run(df), run(t)
    names = ['가장 많은 범주', '트리', 'kNN(정규화)', 'kNN'] if d['kind'] == '분류' else ['선형 회귀 R2', '트리 R2']
    return f'뺀 행 {len(df) - len(t)} | ' + ' | '.join(f'{n} {x:.2f}→{y:.2f}' for n, x, y in zip(names, a, b)), b


def main():
    os.makedirs(OUT, exist_ok=True); man = []
    for i, d in enumerate(DS):
        df = d['fn'](np.random.default_rng(2026 + i * 7))
        assert len(df) == N and df.columns[0] == d['target'], d['id']
        df.to_csv(os.path.join(OUT, d['id'] + '.csv'), index=False, encoding='utf-8', lineterminator='\n')
        note, _ = check(d, df)
        feats = [c for c in df.columns[2:]]
        print(f"{d['id']:10s} {d['kind']} 열 {len(df.columns)} 결측치 {int(df.isna().sum().sum())} | {note}")
        man.append(dict(id='t-' + d['id'], file=f"data/topic/{d['id']}.csv", name=d['name'], kind=d['kind'], target=d['target'], topics=d['topics'],
                        desc=f"목표 변수: {d['target']} ({d['kind']})"))
    js = ('/* 기계학습 캔버스의 주제별 연습용 데이터 목록 — verify/canvas-data.py 가 만듭니다. 손으로 고치지 않습니다.\n'
          '   값은 모두 만들어 낸 것이고 실제 측정값이 아닙니다. */\n'
          'const CANVAS_TOPIC_DATA = ' + json.dumps(man, ensure_ascii=False, indent=1) + ';\n')
    open(os.path.join(ROOT, 'js', 'canvas-datasets.js'), 'w', encoding='utf-8', newline='\n').write(js)
    print(f'\n{len(DS)}개 → data/topic/, js/canvas-datasets.js')


if __name__ == '__main__':
    main()
