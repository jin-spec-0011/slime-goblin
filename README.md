# Element Slime Defense (챕터 1 MVP)

원소 슬라임 함정 디펜스 PWA. Vanilla JS + Canvas 2D, 외부 라이브러리 없음.

## 실행
```bash
python3 -m http.server 8080   # http://localhost:8080
```
ES Module과 Service Worker 때문에 `file://`로는 실행되지 않습니다.

## 구조
| 파일 | 역할 |
|---|---|
| `src/data.js` | 모든 밸런스 수치 (원소, 족보, 고블린, 라운드 편성) |
| `src/engine.js` | 헤드리스 게임 엔진 (틱, 함정, 전투, 합성, 자동 조합, 무한의 탑) |
| `src/meta.js` | 성장 시스템 (골드·원소 결정·현자의 돌, 강화, 속성 연구, 덱, 환생, 오프라인 보상) |
| `src/main.js` | Canvas 렌더링, 터치·드래그 입력, HUD |
| `sw.js` | 오프라인 캐시 (배포 시 `VERSION` 올릴 것) |
| `tools/test.mjs` | 규칙 단위 테스트 |
| `tools/sim.mjs` | 밸런스 시뮬레이터. 기본값 = **x3 배속, 사람 30APM** (`node tools/sim.mjs 30 [strong\|weak] [챕터] [--speed=3] [--apm=30]`, `--apm=0` 무제한, `--debug` 시간초과 판 출력) |
| `tools/tune.mjs` | 챕터별 목표 승률에 맞는 체력 배율 자동 탐색 |
| `tools/ogre_check.mjs` | 오우거 세기 측정: Lv5 슬라임 N마리 대비 처치율·부순 슬라임 수 |
| `tools/tune_adapt.mjs` | 적응형 난이도 강도(ADAPT_ALPHA) 보정: 기준보다 강화가 높은 경우의 승률 측정 |
| `tools/tune_prog.mjs` | 성장형 튜닝: '챕터 N은 강화 L레벨에서 승률 50%'가 되도록 배율 탐색 |
| `tools/progress.mjs` | 성장 시뮬레이터: 자동 모드로 판을 돌리며 강화·연구하는 방치형 플레이어 (`node tools/progress.mjs 30`) |
| `tools/gen_slimes.py` | 슬라임 픽셀아트 생성기 (원소·조합·비밀 족보) |
| `tools/catalog.html` | 캐릭터 도감 (게임 데이터를 읽어 표시) |

## 배포
GitHub 저장소 Settings → Pages → Source를 **GitHub Actions**로 설정한 뒤 `main`에 push.

## 온라인 랭킹 (v2.3.0)

- 닉네임 + 비밀번호 계정, 무한의 탑 TOP 100 랭킹. Firebase Auth·Realtime Database를 SDK 없이 REST로 호출 (`src/online.js`)
- 진행 데이터(골드·강화·덱)는 기존처럼 기기 localStorage에만 저장. 클라우드에는 닉네임·탑 최고 층만 저장
- 보안 규칙: `database.rules.json` → Firebase 콘솔 > Realtime Database > 규칙 탭에 붙여넣고 게시
- 관리: 부적절한 닉네임·기록은 콘솔에서 `ranking/{uid}`, `nicknames/{닉네임}` 삭제, Authentication에서 계정 삭제

## 쿠폰 · 관리자 페이지 (v2.4.0)

- 관리자 페이지: `admin.html` (게임 안에 링크 없음). 게임 계정으로 로그인
- 관리자 지정: Firebase 콘솔 > Realtime Database > 데이터 > `admins/{uid}` = `true` (불리언). uid는 관리자 페이지에서 로그인하면 표시
- 쿠폰: `codes/{CODE}` (골드·결정·현자의 돌, 사용 횟수, 만료일). 플레이어는 홈 > 🎁 쿠폰에서 입력, 계정당 1회 (`redeemed/{uid}/{CODE}`)
- 업데이트 노트: `src/notes.js` 맨 앞에 새 버전을 추가하면 홈 📢 버튼과 첫 실행 팝업에 표시

## 적응형 난이도 (v2.5.0, 챕터 전용)

- 챕터마다 기준 강화 레벨 `PLAN_LV`(src/meta.js). 기준 레벨에서 목표 승률 약 37.5% (자동 모드)
- 전투력 = 공격 x 덱 속성 연구 평균 x sqrt(체력) x sqrt(지급 속도) x sqrt(거점 체력)
- 전투력이 기준보다 높으면 고블린 체력 x 비율^(ADAPT_ALPHA + ADAPT_CURVE x ln 비율), 공격·골드 보상은 그 제곱근. 기준보다 낮으면 변화 없음
- 무한의 탑은 적용하지 않음 (랭킹 공정성)

## 클라우드 저장 (v2.27.0)

- 홈 > ☁ 클라우드 저장: 진행 데이터(`esd.profile.v1`, 챕터 기록, 비밀 족보, 일시정지 저장본)를 `saves/{uid}`에 백업·복원. 로그인 필요
- 저장 형식: `{ v:1, data:"<JSON 문자열>", at(서버 시각), ver, sum }`, data 최대 200,000자 (`src/online.js` `CLOUD_MAX`와 규칙 동일)
- 한 번 저장·불러오기 한 기기는 `esd.cloudLink`로 연결되어 5분마다 자동 백업. 다른 기기가 더 나중에 저장했으면 자동 백업을 멈추고 사용자 선택
- 배포 전 `database.rules.json`의 `saves` 규칙을 Firebase 콘솔에 게시해야 동작 (미게시 시 "권한이 없습니다")
