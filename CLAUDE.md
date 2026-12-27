# 에이전트 운영 지침 (Element Slime Defense)

이 저장소에서 작업하는 AI 에이전트가 세션 시작 때 읽는 문서다.
`main`에 있는 파일은 GitHub Pages로 그대로 공개되므로 개인정보와 비밀값을 적지 않는다.

## 1. 답변 방식
- 한국어. 첫 문장에 결론과 수치. 인사말·서론 생략.
- 2개 이상 비교는 표, 절차는 번호 목록.
- 코드는 생략 없이 실행 가능한 상태로 작성 (예외 처리, 입력 검증, 모바일 PWA 호환).
- 배포·설정·일정 안내 끝에는 실패 방지 체크리스트 3가지.
- 이 저장소와 다른 주제의 요청은 답변 끝에 새 세션 분리를 권장하고, 새 세션용 프롬프트를 코드 블록으로 제공.

## 2. 프로젝트
- 원소 슬라임 디펜스 PWA. Vanilla JS + Canvas 2D, 외부 라이브러리 없음.
- 백엔드: Firebase Auth · Realtime Database (REST, `src/online.js`). 규칙: `database.rules.json`.
- 배포: `main` push → `.github/workflows/pages.yml` (테스트·시뮬레이션 통과 시 배포).
- Android: TWA (`android/`, `docs/ANDROID.md`).
- 정산: `raid-season.yml` (토~일), `tower-season.yml` (월 05:30 KST).
- 구조와 도구는 `README.md` 참고 (README의 "챕터 1 MVP" 설명은 현재 게임보다 오래됨).

## 3. 릴리스 절차
1. 수정.
2. 버전 올리기: `src/main.js`의 `APP_VERSION`, `sw.js`의 `VERSION`. 새 파일은 `sw.js`의 `ASSETS`에 추가.
3. `src/notes.js` 맨 앞에 업데이트 노트 추가. 지난 노트는 고치지 않고 `off` / `fix`로 표시. 운영자 전용 내용은 `admin: true`.
4. `node tools/test.mjs` 전부 통과, `node tools/sim.mjs 20` 정상 종료.
5. UI 변경은 폭 320px·390px에서 화면 확인.
6. 배포 후 Actions 결과 확인.

## 4. 승인 없이 하지 않는 것
- `main` push(= 실서비스 배포). 현재 세션에서 요청받은 경우만.
- PR 생성.
- 정산의 실제 지급 실행 (`dry` 해제), 실서비스 DB 쓰기, 보안 규칙 게시.
- 상품 가격 변경, 플레이어에게 보이는 공지·보상 기준 변경.
- 업로드 키 재생성, `android/` 패키지 ID 변경.

## 5. 일정과 미결 항목 (2026-12-27 기준, 처리되면 갱신)
| 항목 | 상태 |
|---|---|
| 시즌 3 시작 | 2027-01-18 05:00 KST. 맛보기는 같은 시각 자동 종료 |
| 시즌 3 홈 공지 | 운영자가 직접 등록 (등록 여부 미확인) |
| 시즌 3 맛보기 화면 | 실기기 확인 안 됨 |
| Android 출시 | Play Console 원화 최소 가격 단위 확인 필요 |
| 원소 밸런스 (F·O 버프) | 2026-12-12 제안, 답변 대기. 이후 게임이 바뀌어 적용 전 재측정 필요 |
