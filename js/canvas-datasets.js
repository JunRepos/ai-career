/* 기계학습 캔버스의 주제별 연습용 데이터 목록 — verify/canvas-data.py 가 만듭니다. 손으로 고치지 않습니다.
   값은 모두 만들어 낸 것이고 실제 측정값이 아닙니다. */
const CANVAS_TOPIC_DATA = [
 {
  "id": "t-battery",
  "file": "data/topic/battery.csv",
  "name": "전기차 배터리 점검",
  "kind": "분류",
  "target": "배터리 상태",
  "topics": "전기차 배터리 화재",
  "desc": "목표 변수: 배터리 상태 (분류)"
 },
 {
  "id": "t-sinkhole",
  "file": "data/topic/sinkhole.csv",
  "name": "도로 지반 조사",
  "kind": "분류",
  "target": "지반 상태",
  "topics": "싱크홀, 도로 밑 빈 공간",
  "desc": "목표 변수: 지반 상태 (분류)"
 },
 {
  "id": "t-alone",
  "file": "data/topic/alone.csv",
  "name": "1인 가구 생활 반응",
  "kind": "분류",
  "target": "안부 확인",
  "topics": "고독사, 독거노인 돌봄",
  "desc": "목표 변수: 안부 확인 (분류)"
 },
 {
  "id": "t-triage",
  "file": "data/topic/triage.csv",
  "name": "응급 환자 분류",
  "kind": "분류",
  "target": "중증도",
  "topics": "응급실 이송, 원격 의료, 간호 업무",
  "desc": "목표 변수: 중증도 (분류)"
 },
 {
  "id": "t-heat",
  "file": "data/topic/heat.csv",
  "name": "폭염 야외 작업 기록",
  "kind": "분류",
  "target": "온열질환 위험",
  "topics": "폭염, 농업인 온열질환, 가축 폐사",
  "desc": "목표 변수: 온열질환 위험 (분류)"
 },
 {
  "id": "t-phishing",
  "file": "data/topic/phishing.csv",
  "name": "의심 통화 기록",
  "kind": "분류",
  "target": "판정",
  "topics": "보이스피싱",
  "desc": "목표 변수: 판정 (분류)"
 },
 {
  "id": "t-macro",
  "file": "data/topic/macro.csv",
  "name": "공연 예매 접속 기록",
  "kind": "분류",
  "target": "접속 유형",
  "topics": "암표, 매크로 예매",
  "desc": "목표 변수: 접속 유형 (분류)"
 },
 {
  "id": "t-site",
  "file": "data/topic/site.csv",
  "name": "웹사이트 조사",
  "kind": "분류",
  "target": "판정",
  "topics": "불법 웹툰 사이트, 도박 광고, 표절",
  "desc": "목표 변수: 판정 (분류)"
 },
 {
  "id": "t-fakevideo",
  "file": "data/topic/fakevideo.csv",
  "name": "영상 판독 기록",
  "kind": "분류",
  "target": "판정",
  "topics": "딥페이크, 재난 가짜 뉴스·영상",
  "desc": "목표 변수: 판정 (분류)"
 },
 {
  "id": "t-foul",
  "file": "data/topic/foul.csv",
  "name": "농구 접촉 장면",
  "kind": "분류",
  "target": "판정",
  "topics": "농구 심판, 축구 심판 오심",
  "desc": "목표 변수: 판정 (분류)"
 },
 {
  "id": "t-pedal",
  "file": "data/topic/pedal.csv",
  "name": "가속 페달 입력 기록",
  "kind": "분류",
  "target": "판정",
  "topics": "페달 오조작, 보행자와 전동 킥보드 충돌",
  "desc": "목표 변수: 판정 (분류)"
 },
 {
  "id": "t-face",
  "file": "data/topic/face.csv",
  "name": "얼굴 표정 측정",
  "kind": "분류",
  "target": "감정",
  "topics": "표정 읽기, 의사소통 돕기",
  "desc": "목표 변수: 감정 (분류)"
 },
 {
  "id": "t-waste",
  "file": "data/topic/waste.csv",
  "name": "건설 폐기물 선별",
  "kind": "분류",
  "target": "종류",
  "topics": "건축 폐기물 선별",
  "desc": "목표 변수: 종류 (분류)"
 },
 {
  "id": "t-food",
  "file": "data/topic/food.csv",
  "name": "급식 식재료 보관 기록",
  "kind": "분류",
  "target": "식중독 위험",
  "topics": "식중독",
  "desc": "목표 변수: 식중독 위험 (분류)"
 },
 {
  "id": "t-server",
  "file": "data/topic/server.csv",
  "name": "서버 상태 기록",
  "kind": "분류",
  "target": "상태",
  "topics": "IT 서비스 장애",
  "desc": "목표 변수: 상태 (분류)"
 },
 {
  "id": "t-drug",
  "file": "data/topic/drug.csv",
  "name": "신약 후보 물질",
  "kind": "분류",
  "target": "효과",
  "topics": "신약 후보 물질 찾기",
  "desc": "목표 변수: 효과 (분류)"
 },
 {
  "id": "t-leftover",
  "file": "data/topic/leftover.csv",
  "name": "학교 급식 잔반",
  "kind": "회귀",
  "target": "잔반량(kg)",
  "topics": "급식 잔반",
  "desc": "목표 변수: 잔반량(kg) (회귀)"
 },
 {
  "id": "t-store",
  "file": "data/topic/store.csv",
  "name": "편의점 도시락 판매",
  "kind": "회귀",
  "target": "판매량(개)",
  "topics": "소매점 재고 관리와 발주량",
  "desc": "목표 변수: 판매량(개) (회귀)"
 },
 {
  "id": "t-power",
  "file": "data/topic/power.csv",
  "name": "데이터센터 전력 사용",
  "kind": "회귀",
  "target": "전력 사용량(MWh)",
  "topics": "인공지능 데이터센터 전력",
  "desc": "목표 변수: 전력 사용량(MWh) (회귀)"
 },
 {
  "id": "t-ship",
  "file": "data/topic/ship.csv",
  "name": "선박 운항 기록",
  "kind": "회귀",
  "target": "연료 소비량(t)",
  "topics": "선박 항로와 연료",
  "desc": "목표 변수: 연료 소비량(t) (회귀)"
 },
 {
  "id": "t-player",
  "file": "data/topic/player.csv",
  "name": "농구 선수 경기 기록",
  "kind": "회귀",
  "target": "경기당 득점(점)",
  "topics": "농구 선수 능력 측정, 선수 관리",
  "desc": "목표 변수: 경기당 득점(점) (회귀)"
 }
];
