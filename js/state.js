/* ═══════════════════════════════════════
   state.js — 전역 상태 변수

   앱의 현재 상태를 추적하는 변수들입니다.
   어떤 화면을 보고 있는지, 누가 로그인했는지 등을
   모든 파일에서 공유합니다.
═══════════════════════════════════════ */

// 현재 화면
let VIEW = 'home';

// 선택된 과목 — 첫 화면에서 고른 과목 key ('career' | 'ai'). 반 선택 화면의 대상.
let SEL_SUBJECT = null;

// 선택된 반 / 선생님 활성 반
let SEL_CLS = null;   // 학생이 선택한 반 객체
let TC_CLS  = null;   // 선생님이 관리중인 반 객체

// 로그인 상태
let IS_TC       = false; // 선생님 로그인 여부
let FIRST_SETUP = false; // 선생님 최초 비밀번호 설정
let ST_USER     = null;  // { number, name, classId } — 로그인한 학생
let FORCE_PW    = false; // 최초 로그인 비밀번호 변경 필요

// 탭 상태
let ST_TAB = 'dashboard'; // 학생 대시보드 현재 탭
let TC_TAB = 'notice'; // 선생님 대시보드 현재 탭
let TC_PF_SNUM = null; // 🗂️ 포트폴리오에서 보고 있는 학생 학번 (null=명단)
let ST_NAV_COLLAPSED = false; // 학생 좌측 사이드바 접힘(사용자 토글) — 노트북은 자동 접힘
let TC_NAV_COLLAPSED = false; // 선생님 좌측 사이드바 접힘(사용자 토글)
let ST_PRACTICE_SUB = 'oj';   // 통합 '문제풀이' 탭 하위: 'oj' | 'quiz'
let ST_ME_SUB       = 'status'; // 통합 '나' 탭 하위: 'status'(현황) | 'score'(점수)
let ASMT_MODE       = 'real'; // 수행평가 탭 모드: 'real'(실제 응시) | 'guide'(연습)

// 📚 단원 콘텐츠 (단원별 수업자료/실습 = 선생님이 구성하는 항목 리스트)
//   저장: aiactivity/submissions/{cid}/unitContent/{unitKey}/{section}/{itemId} (규칙 재게시 불필요)
//   항목 type: 'file'(업로드) | 'link'(URL) | 'text'(글) | 'app'(앱연결, Phase B)
let UNIT_CONTENT  = {};        // 현재 반: { [unitKey]: { material:[item], practice:[item] } }
let ST_UNIT_SEC   = 'material'; // 학생: 단원 안 하위탭 'material'(수업자료) | 'practice'(실습)
// 선생님 단원 구성 화면 상태
let UC_TC_UNIT    = 'computing'; // 편집 중 단원 key
let UC_TC_SEC     = 'material';  // 편집 중 섹션
let UC_EDIT       = null;        // 편집 중 항목 id, 'new'=새 항목 폼, null=폼 닫힘
let UC_DRAFT      = null;        // 작성 중 항목 { type, title, desc, url, body, _files? } — 유형 전환 시 입력 보존
let UC_SAVING     = false;       // 저장 중
let UNIT_GAME     = null;        // 학생: 단원에서 연 실습 게임 id (null 이면 게임 화면 아님)
let UNIT_RETURN   = null;        // 앱연결로 단원에서 기능 진입 시 { unitKey, section } — '← 단원으로' 복귀용

// 데이터 캐시 (Firebase에서 로드한 데이터)
let NOTICES     = [];
let ASSIGNMENTS = [];
let POSTS       = [];
let TC_FILES    = [];
let STUDENTS    = [];
let PW_REQS     = {};   // 비밀번호 초기화 요청 {반id: {학번: {at, name}}} — 학생이 진로 독서 사이트에서 보냄 (firebase.js loadPwReqs)
let SUBMISSIONS = {};
let POST_COUNTS = {};

// 상세보기 대상
let SEL_POST    = null;
let SEL_ASSIGN  = null;
let POST_UNLOCKED = false;

// 출결 관련
let ATTENDANCE    = {};    // { [학번]: {status, reason, updatedAt} }
let AT_DATE       = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
let AT_MONTH_DATA = {};    // { [날짜]: { [학번]: record } }

// OJ (Online Judge) 관련
let OJ_PROBLEMS       = [];    // 현재 반의 문제 목록
let OJ_SEL_PROB       = null;  // 선택된 문제 객체
let OJ_CODE           = '';    // 에디터에 작성 중인 코드
let OJ_RUN_RESULTS    = null;  // "코드 실행" 결과 (공개 TC만)
let OJ_SUBMIT_RESULTS = null;  // "제출 후 채점" 결과 (전체 TC)
let OJ_RUNNING        = false; // Pyodide 실행 중 여부
let OJ_SUBMISSIONS    = {};    // { [problemId]: { [studentNum]: submission } }
let OJ_CUSTOM_STDIN   = '';    // 커스텀 입력 텍스트
let OJ_CUSTOM_OUTPUT  = null;  // 커스텀 실행 결과 {output, error, success}
let OJ_RESULT_TAB     = 'exec'; // 결과 탭: 'exec' | 'test'

// 노트북(Colab 스타일) 관련
let NOTEBOOKS       = [];    // 현재 반의 노트북 목록
let SEL_NOTEBOOK    = null;  // 선택된 노트북 객체
let NB_CELLS        = [];    // 학생 작업용 셀 배열 (SEL_NOTEBOOK.cells 복사본)
let NB_CELL_OUTPUTS = {};    // { [cellId]: {output, error, images, execCount} }
let NB_EXEC_COUNT   = 0;     // 실행 카운터 (전역)
let NB_SELECTED     = null;  // 선택된 셀 id
let NB_EDITING_MD   = null;  // 편집 중인 마크다운 셀 id
let NB_VIEWING_STUDENT = null; // 선생님이 특정 학생 진도 보기 중 (학번)
let NB_PROGRESS_MAP    = {};   // { [학번]: {cells, updatedAt} } — 로드된 학생 진도 캐시
let NB_SHOW_PROGRESS   = false; // 학생 진도 패널 표시 여부
let NB_COLLAPSED_OUTPUTS = {}; // { [cellId]: true } — 출력 접힘 상태
/* 📂 묶음 접힘 — { [제목 셀 id]: true } (2026-11-03 선생님 —
   「문제 별로 ### 이렇게 하는데 코랩처럼 범주별로 묶을 수 있잖아」).
   제목 셀을 접으면 **다음 같은 급 이상 제목 앞까지**를 숨깁니다.
   노트북에 저장하지 않고 **기기에만** 남깁니다 (localStorage) — 학생이
   접어 둔 것이 다른 학생이나 선생님 화면까지 따라가면 안 됩니다. */
let NB_FOLDED = {};
let NB_SIDEBAR_OPEN    = true; // 좌측 사이드바(목차) 열림 여부
let NB_OPEN_MENU       = null; // 현재 열린 메뉴바 메뉴 id ('file'|'edit'|...|null)
let NB_GUIDE_OPEN      = false; // 오른쪽 가이드북 칸 열림 여부 (2026-10-23)
let NB_GUIDE_ANCHOR    = '';    // 가이드북에서 펴 보일 자리 (nb-blocks.js 의 guide)

// 진도 계획
let CURRICULUM = null; // {startDate, endDate, classDays, topics, sessions, updatedAt}
let CUR_VIEW_CLS = 'info-2A';  // 사이드바에서 선택된 반
let CUR_SETTINGS_OPEN = null;  // 학기 설정 펼침 상태 (null=자동)

// 코드 읽기 (Code Reading) — 학생이 코드를 읽고 해석하는 메뉴
let CR_READINGS    = [];     // 현재 반의 코드 읽기 문제 목록
let CR_SEL         = null;   // 선택된 문제 객체
let CR_VIEW        = 'list'; // 'list' | 'solve' | 'edit' (선생님은 'edit' 사용)
let CR_PROGRESS    = {};     // { [readingId]: { [studentNum]: progress } } — 선생님: 모든 학생 / 학생: 본인 것만
let CR_STEP_IDX    = 0;      // 트레이스 문제에서 현재 단계
let CR_ANSWER      = '';     // 학생이 입력 중인 답
let CR_LAST_RESULT = null;   // {pass, correct, given, expected, msg} — 직전 채점 결과
let CR_EDITING     = null;   // 선생님: 편집 중인 문제 (null=신규)
let CR_ANALYZING   = false;  // 선생님: 자동 분석 진행 중 여부
let CR_CLOZE_ANSWERS = null; // 학생: 빈칸 채우기 풀이 중인 답안 배열
let CR_BUG_SEL     = null;   // 학생: 버그 찾기에서 현재 선택한 줄 번호 (1-based)
let CR_CT          = { blanks:{}, run:null, test:null, running:false, stdin:'' }; // 학생: 코드완성(codetest) 풀이 상태

// 📝 수행평가 (Assessment) — PET병 챌린지 2단계 (정의는 assessment-data.js ASMT_DEF)
let ASMT_ACTIVE   = {};        // { [classId]: bool } — 학생 탭 노출용 캐시
// 학생 측
let ASMT_VIEW     = 'exam';    // 학생: 'closed'|'exam'|'done'
let ASMT_STAGE    = 1;         // 학생 현재 단계 1|2 (2로 가면 1 잠금)
let ASMT_SUB      = null;      // 학생 본인 제출 { stage, a[], b{}, blanks{}, submittedAt }
let ASMT_ANS      = { a: '', b: {}, blanks: {} }; // 작성 중 답안 (a: 서술 텍스트, blanks: { bid:{v, gaveUp} })
let ASMT_RUN      = null;      // 자유 실행 결과 { success, output, error }
let ASMT_RUNNING  = false;     // 실행/테스트 진행 중
let ASMT_TEST     = null;      // 테스트 결과 [{ input, expected, output, pass, error }]
// 선생님 측
let ASMT_TC_VIEW  = 'manage';  // 선생님: 'manage'|'student'
let ASMT_ALL_SUBS = {};        // { [학번]: submission }
let ASMT_ALL_SCORES = {};      // { [학번]: { a,b,c,d, comment, scoredAt } }
let ASMT_TC_SEL_SNUM = null;   // 선생님: 보고 있는 학생 학번

// 📖 수행평가 안내(연습) — 정의는 assessment-data.js ASMT_GUIDE_DEF. 제출·채점 없음(로컬 연습).
let AG_ACTIVE  = {};           // { [classId]: bool } — 선생님이 켜야 학생 안내 탭 노출
let AG_STAGE   = 1;
let AG_ANS     = { a: '', b: {}, blanks: {} };
let AG_RUN     = null;
let AG_TEST    = null;
let AG_RUNNING = false;
let AG_STDIN   = '';

// 채점 항목 (PDF 배점) — 선생님 수동 입력
const ASMT_RUBRIC = [
  { id: 'a', label: 'A. 문제 분석·추상화', max: 5 },
  { id: 'b', label: 'B. 자료형 확인', max: 5 },
  { id: 'c', label: 'C. 코드 구현(빈칸)', max: 12 },
  { id: 'd', label: 'D. 입력값별 출력', max: 3 },
];

// 🏆 점수 관리 (선생님) — 빅데이터/PET병/AI 통합 점수표
let SC_TC_ASMT       = 'bigdata';   // 현재 선택된 수행평가 탭 ('bigdata'|'petbottle'|'aicode'|'overview')
let SC_PUBLISHED     = {};          // { [cid]: { bigdata:bool, petbottle:bool, aicode:bool } } 캐시 — 점수 공개
let SC_REASONS_PUB   = {};          // { [cid]: { bigdata:bool, petbottle:bool, aicode:bool } } 캐시 — 영역별 사유 공개
let SC_BIGDATA_SCORES = {};         // { [학번]: { prob,data,viz,insight, reasons:{key:str}, comment, scoredAt } } — 현재 반의 빅데이터 점수
let SC_AICODE_SCORES  = {};         // { [학번]: {...} } — AI 점수 (구체화 시)
let SC_SAVING_SNUM    = null;       // 저장 중인 학번 (UI 잠금용)
let SC_LOADING        = false;      // 🏆 점수 관리 데이터 로딩 중 (true면 "불러오는 중" 표시)
let SC_EXPAND_SNUM    = null;       // 사유 입력 행 펼침 학번 (null=모두 접힘, 한 번에 하나만)
let SC_EXPAND_ASMT    = null;       // 펼친 수행평가 ID (탭 바뀌면 자연스레 접힘)

// 📊 학생: 내 수행평가 점수
let MY_SCORES        = null;        // { bigdata:..., petbottle:..., aicode:... } — 본인 점수 모음 (null=아직 로드 안 함)
let MY_SCORES_PUB    = null;        // { bigdata:bool, petbottle:bool, aicode:bool } — 점수 공개 상태
let MY_REASONS_PUB   = null;        // { bigdata:bool, petbottle:bool, aicode:bool } — 영역별 사유 공개 상태

// 🤖 AI 코딩 (자유 실습 메뉴) — 수행평가와 분리된 독립 기능
// 백엔드: Cloudflare Worker (Gemini). 선생님이 on/off 토글로 노출 제어.
let AIC_ACTIVE       = {};      // { [classId]: bool } 캐시
let AIC_VIEW         = 'entry'; // 학생: 'entry'|'brief'|'chat'|'reflect' / 선생님: 'manage'|'student'
let AIC_BRIEF        = null;    // 학생 설계 브리프 {problem, why, connect, io, ctrl}
let AIC_BRIEF_EDITING= false;   // 채팅 도중 설계 수정 모드 (대화·코드 유지)
let AIC_RUNS_LOG     = [];      // 실행 기록 [{ts, ok, err}] — 시행착오 타임라인 (세특 근거)
let AIC_REFLECT      = null;    // 마무리 성찰 {name, intro, hard, learned, next, ts}
let AIC_DONE         = false;   // 완성 선언 여부
let AIC_CHAL_USED    = false;   // 확장 도전 카드 사용 여부
let AIC_MESSAGES     = [];      // 채팅 메시지 [{role, content, ts}]
let AIC_CODE         = '';      // AI가 만든 현재 코드
let AIC_TURN_COUNT   = 0;       // 학생 메시지 누적
let AIC_LOADING      = false;   // AI 응답 대기 중
let AIC_SAVE_TIMER   = null;    // 세션 저장 debounce
let AIC_RUN_STDIN    = '';      // 코드 실행 입력값
let AIC_RUN_RESULT   = null;    // 코드 실행 결과 {output, error, success}
let AIC_RUNNING      = false;   // Pyodide 실행 중
let AIC_ALL_SESSIONS = {};      // 선생님: { [학번]: session }
let AIC_TC_SEL_SNUM  = null;    // 선생님: 보고 있는 학생 학번
const AIC_TURN_LIMIT = 40;      // 학생당 최대 메시지 수
const AIC_WORKER_URL = 'https://informatics-ai.chlwns1023.workers.dev';

// 🤖 기계학습 체험 (지도/비지도/강화) — 정의는 ml-data.js, 엔진은 ml-engine.js
let ML_ACTIVE         = {};         // { [classId]: bool } 메뉴 노출 캐시
let ML_TAB            = 'supervised'; // 하위 탭: supervised|unsupervised|reinforce|linreg|dtree
// 상위 그룹(유형/모델)별 마지막으로 본 하위 탭 기억
let ML_GROUP_LAST     = { type: 'supervised', model: 'linreg' };
// 지도학습 상태 (학생 주도 흐름)
let ML_SUP_PHASE      = 'pick';     // 'pick'|'label'|'test'|'done'
let ML_SUP_DATASET    = null;       // ML_DATASETS의 하나
let ML_SUP_POOL       = null;       // 학습 풀 { samples, classes, def } — 라벨링 대상
let ML_SUP_TEST_POOL  = null;       // 별도 테스트 풀 (다른 seed)
// 학생이 정의한 클래스: [{ id, name, editing }]
let ML_SUP_CLASSES    = [];
let ML_SUP_ACTIVE_CLS = null;       // 현재 라벨링용으로 선택된 클래스 id
// 라벨링 결과: { [sampleIdx]: classId }
let ML_SUP_LABELS     = {};
let ML_SUP_TRAINED    = false;
// 테스트 단계: 학생이 캔버스에 직접 그림 → 모델이 맞춤
let ML_SUP_DRAW_STROKES = [];       // [{ color, size, points:[[x,y],...] }] - 그린 획들
let ML_SUP_DRAW_COLOR   = '#e23b3b';// 현재 펜 색
let ML_SUP_DRAW_SIZE    = 16;       // 펜 굵기
let ML_SUP_DRAW_PRED    = null;     // 마지막 예측 { classId, label, probs }
// 비지도학습 상태
let ML_UN_PHASE       = 'pick';     // 'pick'|'run'
let ML_UN_DATASET     = null;
let ML_UN_DATA        = null;       // { samples, classes, def }
let ML_UN_PTS         = null;       // [[x,y], ...] — PCA 2D 좌표 (samples 순서)
let ML_UN_BOUNDS      = null;       // { minX, maxX, minY, maxY } — 정규화용
let ML_UN_2D          = null;       // K-Means용 샘플 [{ vec:[x,y], classId }]
let ML_UN_KMEANS      = null;       // ml-engine state (2D)
let ML_UN_K           = 3;          // 그룹 수 (3 고정)
let ML_UN_REVEAL      = false;
let ML_UN_AUTO_TIMER  = null;

// 🤖 강화학습 — 선생님이 편집하는 설명 텍스트
let ML_RL_DESC        = {};         // { [classId]: string }

// 📈 선형회귀 실습 (단순회귀) — 학생이 직접 선 긋고 기계가 학습하는 과정 체험
let ML_LR_DATASET   = null;       // ML_LR_DATASETS 중 하나
let ML_LR_STAGE     = 'draw';     // 'draw'|'learn'|'optimal'|'mse'
let ML_LR_HANDLES   = null;       // { yL, yR } — 직선 양 끝(xMin/xMax)의 데이터 y값. 학생이 드래그
let ML_LR_USER_PRED = '';         // 학생이 손으로 적은 예측값(문자열)
let ML_LR_GD        = null;       // 경사하강법 stepper 상태 (ml-engine)
let ML_LR_AUTO      = null;       // 자동 학습 setInterval id
let ML_LR_FIT       = null;       // 최소제곱 정답선 { a, b, mse }
let ML_LR_PROBE_X   = '';         // 최적선 단계에서 임의 x 입력(문자열)
let ML_LR_RESID_FOR = 'opt';      // MSE 단계 잔차 표시 대상 'opt'|'mine'

// 🌳 결정 트리 실습 (2D 평면 칸 나누기) — 표정 데이터, 특징으로 영역 분류 후 모델과 비교
let ML_DT_INIT      = false;      // 기본값 초기화 여부
let ML_DT_STAGE     = 'observe';  // 'observe'|'cut1'|'cut2'|'compare' (단계별 안내)
let ML_DT_FX        = 'mouth';    // X축 특징 key
let ML_DT_FY        = 'brow';     // Y축 특징 key
let ML_DT_VCUTS     = [];         // 세로 칸막이 x값들 (특징 공간)
let ML_DT_HCUTS     = [];         // 가로 칸막이 y값들
let ML_DT_REGIONLAB = {};         // { "ci_cj": classId } 칸별 라벨
let ML_DT_REVEAL    = false;      // 모델(자동 트리) 비교 공개
let ML_DT_TREE      = null;       // 모델 결정 트리
let ML_DT_DRAG      = null;       // 드래그 중 칸막이 { axis:'v'|'h', idx }

// 📊 로지스틱 회귀 (공부시간 → 합격/불합격, 시그모이드)
let ML_LG_STAGE     = 'line';     // 'line'(직선의 한계) | 'curve'(S자 학습) | 'predict'(예측·분류)
let ML_LG_GD        = null;       // 로지스틱 경사하강 stepper
let ML_LG_AUTO      = null;       // 학습 자동재생 timer
let ML_LG_PROBE     = '';         // 예측용 x 입력(문자열)

// 👥 kNN (위조지폐 — 새 점 + k 이웃 투표)
let ML_KN_NEW       = null;       // 새 데이터 점 { x, y } (드래그)
let ML_KN_K         = 3;          // 이웃 수
let ML_KN_DRAG      = false;      // ★ 드래그 중

// 🎯 k-평균 (모델 버전 — PPT 단계: 임의중심→배정→이동→반복)
let ML_KM_STATE     = null;       // mlKMeans state
let ML_KM_AUTO      = null;       // 자동재생 timer
let ML_KM_K         = 3;          // 군집 수 (학생이 선택)
let ML_KM_PREV      = null;       // 이동 전 중심점 좌표(정규화) — 궤적 표시
let ML_KM_PREVA     = null;       // 배정 전 군집 배열 — 새로 바뀐 점 강조

// 🧩 AI 프로젝트 매니저 (5차시 문제 해결) — 정의는 ml-project-data.js, 저장은 aiactivity 노드 재사용
let MLP_SEL        = null;   // 선택된 시나리오 (학생 풀이 중)
let MLP_STEP       = 1;      // 1 문제정의 · 2 캔버스(조립·학습·평가) · 5 성찰
let MLP_ANSWERS    = {};     // 저장 기록 { goalPick, featPick, need, needWhy, modelWhy, runsLog, finalModelKey, finalAcc, reflect… }
let MLP_SUB        = null;   // 학생 본인 제출 캐시
let MLP_SAVING     = null;   // null|'save'|'submit'
let MLP_SAVE_TIMER = null;   // 자동저장 debounce
let MLP_LOADING    = false;  // 본인 기록 로딩 중
// 실행(전이) 상태 — 저장 안 함, 재계산. 시드 고정 split 로 모델 비교를 공정하게.
let MLP_SPLIT      = null;   // { train, test, poolSize? }
let MLP_RESULT     = null;   // 마지막 학습 결과 (분류: { modelType, trainAcc, testAcc, model })
let MLP_COMPARE    = {};     // { [modelKey]: { trainAcc, testAcc } } 비교표 누적
let MLP_REG        = null;   // 회귀 결과 (mlRegressionEval)
let MLP_CLU        = null;   // 군집 결과 (mlClusterEval)
// ① 문제 정의(브리핑) 진행 — goalTry: 오답 시도 기록(세특 재료)
let MLP_GOAL_TRIES = [];     // 골랐던 goal 옵션 id들
// 🧩 캔버스(오렌지3식 조립) 상태
let MLP_CV         = null;   // { placed:{}, edges:[], hyper:{depth,k}, axes:{x,y} } — placed[id]=true
let MLP_PANEL      = null;   // 열린 위젯 패널 id ('data'|'split'|'tree'|'logistic'|'knn'|'linreg'|'kmeans'|'score'|'predict'|'groups')
let MLP_LINK       = null;   // 연결 모드: 출발 위젯 id
let MLP_ANIM       = null;   // 학습/평가 애니 상태 { mk, timer, ... }
let MLP_PRED       = null;   // 예측 보기 결과 { model, list:[{row,pred,ok}], wrong:[...], acc }
let MLP_FIT        = {};     // 학습 완료된 모델 객체 { tree:node, logistic:stepper, knn:{stats,k}, linreg:{a,b,...} }
let MLP_MISMATCH   = null;   // 유형 불일치 실험 결과 { mk, info } — 안 맞는 유형 모델을 학습시켰을 때
// 선생님: 학생 기록 열람
let MLP_TC_SEL     = null;   // 보고 있는 시나리오
let MLP_TC_VIEW    = 'list'; // 'list'|'student'
let MLP_TC_SNUM    = null;   // 보고 있는 학번
let MLP_ALL_SUBS   = {};     // { [학번]: submission }

// 📝 ML 수행평가 (디지털 활동지) — 정의는 ml-assessment-data.js
let MLA_ACTIVE     = {};     // { [classId]: bool } 응시(노출) 토글 캐시
let MLA_CONFIG     = {};     // { [classId]: { intro?, q?:{q1head..}, situations?:{s1:{title,scene}}, rubric?:{q1:{p5..p2}}, updatedAt } } 교사 편집본
let MLA_ANSWERS    = {};     // 학생 응답 { sitId, mineProblem, pickReason, q1_a, q1_b, q1_ml(=나의문제), q2_pick, q2_type, q2_model, q2_why, q3_input, q3_output, q3_effect, startedAt }
let MLA_SUB        = null;   // 내 제출 캐시
let MLA_SAVING     = null;   // null|'save'|'submit'
let MLA_SAVE_TIMER = null;   // 자동저장 debounce
let MLA_LOADING    = false;  // 내 기록 로딩 중
// 선생님: 응시 관리·채점·편집
let MLA_TC_VIEW    = 'list'; // 'list'|'student'|'edit'
let MLA_TC_SNUM    = null;   // 보고 있는 학번
let MLA_ALL_SUBS   = {};     // { [학번]: submission }
let MLA_TC_SCORES  = {};     // { [학번]: {q1,q2,q3} } 채점 캐시
let MLA_TC_SAVING  = null;   // 저장 중 학번
let MLA_EDIT_DRAFT = null;   // 편집 중 config 작업본
let MLA_EDIT_SAVING= false;  // config 저장 중

// AI 학습지 (인공지능 단원) — 정의는 aiactivity-data.js
let AIA_ACTIVE      = {};       // { [classId]: bool } 메뉴 노출 캐시
let AIA_VIEW        = 'list';   // 'list'|'do' (학생) / 'list'|'tcStudent' (선생님)
let AIA_SEL         = null;     // 선택된 활동 객체 (학생: 풀이 중 / 선생님: 보고 있는 활동)
let AIA_ANSWERS     = {};       // 학생: 작성 중 답안 { [fieldId]: value }
let AIA_SUB         = null;     // 학생: 본인 제출 캐시 { answers, updatedAt }
let AIA_BASE        = null;     // 학생: 「고쳐 쓰기」 화면의 기준 답 — 처음 열었을 때의 answers (views/aiareview.js)
let AIA_SAVE_TIMER  = null;     // 학생: 자동 저장 debounce
let AIA_SAVING      = false;    // 저장 중 표시
/* 🖥️ 수업자료 슬라이드 — 선생님 화면을 학생과 같이 보기
   차시마다 자료를 하나씩 올려두고(SLIDE_DECKS), 그중 '이번 시간에 볼 것'
   하나를 골라 엽니다(SLIDE_LIVE.deckId → SLIDE_DECK). */
let SLIDE_DECKS  = [];     // [{ id, title, updatedAt, images:[...] }] — 올려둔 수업자료 전부
let SLIDE_DECK   = null;   // 지금 열어둔 자료 하나 (SLIDE_DECKS 중 하나를 가리킴)
let SLIDE_LIVE   = null;   // { on, page, deckId } — 무슨 자료를 몇 장까지 같이 보는 중인지
let SLIDE_TC_SEL = null;   // 선생님: 목록에서 열어본 자료 id (null 이면 목록 화면)
/* 학생: 단원 구성에서 연 수업자료 id.
   null 이면 '이번 시간 자료'(선생님을 따라가는 것)를 봅니다.
   값이 있으면 그 자료를 혼자 봅니다 — 메모는 자료별로 저장되므로 수업 때 쓴 필기가 그대로 보입니다. */
let SLIDE_VIEW_DECK = null;
let SLIDE_WATCH  = null;   // 실시간 구독 핸들 (정리용)
let SLIDE_FOLLOW = true;   // 학생: 선생님을 따라갈지 (혼자 앞뒤로 보면 false)
let SLIDE_MYPAGE = 0;      // 학생: 혼자 보는 중일 때의 페이지
let SLIDE_UPLOADING = false;
let SLIDE_NOTES  = {};     // 학생: { 슬라이드번호: '메모' } — 내 메모
let SLIDE_NOTE_TIMER = null;
let SLIDE_NOTE_SAVED = null;  // 마지막 저장 시각 표시용
let SLIDE_NOTE_ALL = {};   // 선생님: { 학번: { 페이지: 메모 } }
let SLIDE_SHOW_ALL = false;// 학생: '내 메모 모아보기' 펼침
let SLIDE_TC_MEMO  = {};   // 선생님: { 페이지: '이 장에서 할 말' } — 발표자 보기 대본
let SLIDE_TC_NOTES = false;// 선생님: 이 장 메모 펼침

let AIA_HIDDEN      = {};       // { [학습지id]: true } — 이 반에서 안 쓰는 기본 학습지
let AIA_OPEN        = {};       // { [학습지id]: true } — 학생에게 열어둔 학습지 (반별)
let AIA_EDIT        = null;     // 선생님: 만들기·수정 중인 학습지 id ('new'=신규, null=목록)
let AIA_DRAFT       = null;     // 작성 중 학습지 { title, subtitle, intro, questions[] }
let AIA_TC_SEL_SNUM = null;     // 선생님: 보고 있는 학생 학번
let AIA_ALL_SUBS    = {};       // 선생님: { [학번]: submission } 전체 답안 캐시

// ── 세션 저장/복원 (새로고침 시 로그인 유지) ──
function saveSession(){
  const data = { VIEW, IS_TC, ST_USER, FORCE_PW, ST_TAB, TC_TAB, OJ_CODE, OJ_CUSTOM_STDIN, SEL_SUBJECT };
  if(SEL_CLS) data.SEL_CLS_ID = SEL_CLS.id;
  if(TC_CLS)  data.TC_CLS_ID  = TC_CLS.id;
  sessionStorage.setItem('session', JSON.stringify(data));
}

function clearSession(){
  sessionStorage.removeItem('session');
}

function restoreSession(){
  const raw = sessionStorage.getItem('session');
  if(!raw) return false;
  try {
    const s = JSON.parse(raw);
    VIEW     = s.VIEW     || 'home';
    IS_TC    = s.IS_TC    || false;
    ST_USER  = s.ST_USER  || null;
    FORCE_PW = s.FORCE_PW || false;
    ST_TAB   = s.ST_TAB   || 'dashboard';
    TC_TAB   = s.TC_TAB   || 'notice';
    OJ_CODE  = s.OJ_CODE || '';
    OJ_CUSTOM_STDIN = s.OJ_CUSTOM_STDIN || '';
    SEL_SUBJECT = s.SEL_SUBJECT || null;
    if(s.SEL_CLS_ID) SEL_CLS = classById(s.SEL_CLS_ID);
    if(s.TC_CLS_ID)  TC_CLS  = classById(s.TC_CLS_ID);
    return true;
  } catch(e){ return false; }
}
