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

## HTML 템플릿 규칙 (하드윈)
- **기준 템플릿 파일**: `phy-quiz-3_2_1_energy-level.html`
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
- `patch_to_sheets_v1.1.py --apply` — HTML 일괄 패치 (자동 백업)
- `push.py` — 파일 관리

## 점수 저장 (마이그레이션 중)
- **이전**: Airtable (`appmCOjqp5xIJuPqt` 등) — 2026-07 무료 플랜 한도 도달
- **현재**: Google Drive + Google Sheets
- **점수 필드**: 이름, 학교, 날짜, 섹션명, 총점, 총문항수, 풀이시간
- **남은 마이그레이션 작업 5가지**: 노션 작업 색인의 "진행 중인 작업" 참조

## 관련 외부 참조
- **노션 작업 색인**: https://app.notion.com/p/physicsatoz/436d74557e218066928ae143cb5f3d19
- **관련 레포**: `quiz_DB` (CSV · 규칙 원본)
- **배포 사이트**: https://shchoi83.github.io/quiz_online/
