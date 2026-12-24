# quiz_online — 이론퀴즈 HTML · GitHub Pages 배포

## 이 레포의 역할
- 이론퀴즈 **HTML 파일** 보관 (평면 구조)
- **GitHub Pages**로 `shchoi83.github.io/quiz_online/` 에 배포
- 학생이 브라우저에서 바로 푼다

## 규칙 원본은 이 레포에 없다
- 모든 규칙(하드윈, taxonomy, naming, operations, schools)은 **옆 레포 `quiz_DB/rules/`** 에 있다.
- 이 레포는 HTML 생성·수정 요령만 담는다. 규칙 원본을 복사해 두지 않는다.
- 규칙이 어디에 있는지는 Claude 메모리의 **규칙 지도(`rules-map.md`)**가 관리한다. 사용자가 기억하지 않아도 Claude 가 지도를 보고 처리한다.

## 작업 시작 전
1. `git pull` 로 최신 받기
2. 필요한 규칙은 `../quiz_DB/rules/` 에서 확인
   - 템플릿 · 파일명 규칙은 아래 요약과 상세는 `quiz_DB/rules/operations.yaml` 참조
   - 분류 체계는 `quiz_DB/rules/taxonomy_*.yaml` · `keyword.json`

## 작업 후
1. `git add` + `git commit -m "<수정 내용>"` + `git push`
2. 배포는 GitHub Pages 가 자동 반영 (수동 배포 불필요)
3. 큰 결정은 노션 작업 색인의 "과거 작업 기록"에 한 줄 추가

## 피드 응시 구조 (2026-12-24부터, PHY 적용)
- 학생은 개인 피드에서 퀴즈를 연다. 이름·학교·전화번호를 입력하지 않고 피드 토큰으로 응시자를 안다.
- **응시 화면은 `quiz.html` 하나**. 주소: `quiz.html?q=<quiz_id>#t=<토큰>` (토큰 없이 열면 기록 없이 풀기만 된다)
- **문항**: `data/<quiz_id>.json`, 그림: `img/<quiz_id>/`, 목록: `data/index.json` (피드가 퀴즈 이름을 여기서 읽는다)
- **quiz_id**: `과목-대-중-섹션`, 회차가 나뉘면 `-T1`, `-T2`. 예: `PHY-1-1-1`, `PHY-3-1-2-T2`
- **수업에 내기**: 관리 앱 "수업 후 입력"의 온라인 퀴즈 칸에서 회차마다 고른다. academy_db `lessons.quiz_sections` 에 quiz_id가 쉼표로 저장된다. 수업 날짜가 된 뒤부터 그 반 학생만 열 수 있다.
- **서버**: `../physicsatoz_feed` 의 `Quiz.js`. 점수는 academy_db 의 과목 탭에 한 번 응시할 때마다 한 줄씩 쌓인다. 통과 기준은 90%, 최고점 기준.
- **관리자 모드**: 관리 앱 퀴즈 목록의 '미리보기'로 연다(관리자 로그인만). 수업 지정과 상관없이 열리고 정답·해설을 한 번에 본다. 점수는 이름 '관리자', token `ADMIN` 으로 저장되고 화면에서 지울 수 있다. 출입증은 6시간짜리이며 해시만 academy_db 개발자 메타데이터(`quiz_admin_tickets`)에 있다. 점수를 집계할 때 token `ADMIN` 줄은 뺀다.
- 색과 글꼴은 학생 피드(`students/s/index.html`)와 같은 값을 쓴다.
- `phy-quiz-*.html` 은 옛 주소를 새 화면으로 넘기는 파일이다. 옛 HTML 원본은 Git 히스토리에 있다.
- **수식**: `data/*.json` 안에서 `$...$` LaTeX로 적는다(여기는 유니코드 아래첨자 규칙의 예외). 글자로 적힌 수식은 `node tools/texify.js <quiz_id>` 로 바꾼다. `--list` 를 붙이면 미리 보기만 한다. 대문자 물리량은 파일 안의 `CAPS` 에 퀴즈마다 적는다. 단위뿐인 값(`5 N`)은 글자로 둔다.
- 긴 식은 `quiz.html` 의 `mathText` 가 등호나 +, − 앞에서 줄을 바꾼다.
- PHY 문항은 2026-12-24에 전부 풀어 보고 `data/*.json` 에서 직접 고쳤다. **PHY를 `extract_quiz.js` 로 다시 뽑으면 고친 내용이 사라진다.**
- **전기 모의A·B(2-3-1, 2-3-2)는 온라인 퀴즈에 두지 않는다**(2026-12-24 사용자 지시로 삭제). Git 히스토리에서 되살리거나 다시 뽑지 않는다.
- 다른 과목을 옮길 때: `node tools/extract_quiz.js <옛 HTML 폴더> mec` (옛 HTML을 덮어쓰므로 먼저 다른 폴더에 복사)

## 옛 HTML 템플릿 규칙 (아직 옮기지 않은 MEC·SCH 퀴즈만)
- **기준 템플릿 파일**: `mec-quiz-3_1_1_shm.html`
- **CSS/JS 변경 금지**: 모든 HTML 이 같은 CSS/JS 를 쓴다. 템플릿 일관성을 CSS 해시 · JS 해시로 검증 가능.
- **파일명 규칙**: `{과목소문자}-quiz-{대}_{중}_{섹}_{en_slug}.html`
  - 예: `mec-quiz-1_1_1_newton2d.html`
- **회차 분할**: `_test01.html`, `_test02.html`
  - 섹션명은 "빛의 굴절 · 1차" / "빛의 굴절 · 2차"
- **섹션마다 바꾸는 6곳**:
  1. `<title>`
  2. `<h1>`
  3. breadcrumb `<p>`
  4. 문항 수 표시
  5. `metaProgress` 분모
  6. `QUIZ_META` 객체
- **그림**: `_fig.png` 만 사용 (`_q.png` 사용 금지). base64 로 HTML 안에 삽입
- **수식**: MathJax 로 렌더링

## 빌드 스크립트
- `balance_answers.py` — 정답 분포 균등화
- `push.py` — 파일 관리

## 점수 저장 (옛 템플릿)
- **Google Sheets** 웹앱(`GS_ENDPOINT`)으로만 저장한다. Airtable 코드는 2026-12-15 에 모든 HTML 에서 제거했다.
- 저장 확인용 페이지: `test-quiz-sheets.html`
- **점수 필드**: 이름, 학교, 날짜, 섹션명, 총점, 총문항수, 풀이시간
- **남은 마이그레이션 작업 5가지**: 노션 작업 색인의 "진행 중인 작업" 참조

## 관련 외부 참조
- **노션 작업 색인**: https://app.notion.com/p/physicsatoz/436d74557e218066928ae143cb5f3d19
- **관련 레포**: `quiz_DB` (CSV · 규칙 원본)
- **배포 사이트**: https://shchoi83.github.io/quiz_online/
