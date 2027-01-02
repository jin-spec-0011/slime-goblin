# 프로덕션 접근 신청서 초안 · 테스트 기록 (Element Slime Defense)

> 작성일 2026-12-27 · 신청 예정일 2027-01-04 (비공개 테스트 14일 종료 다음 날)
> **[kim 확인]** 표시는 kim만 아는 사실이라 직접 채우거나 확인해야 한다. 사실과 다른 내용은 적지 않는다 (Play 정책 위반 시 반려).
> 이 문서에는 비밀번호, 테스터 이메일, 개인정보를 적지 않는다. Play 콘솔 질문 문구는 화면과 다를 수 있으므로 신청 화면을 열어 대조한다.

## 1. 테스트 운영 요약 (사실 기록)

| 항목 | 내용 |
|---|---|
| 앱 | Element Slime Defense (`io.github.jinspec0011.slimedefense`) |
| 트랙 | 비공개 테스트, 구글 그룹 관리 방식 |
| 배포 버전 | 2.76.0 (versionCode 20760001), 12/9 제출 |
| 테스트 시작 | 2026-12-21 (옵트인 12명 달성일, 14일 카운트 시작) |
| 14일 종료 | 2027-01-03 |
| 옵트인 테스터 수 | 12/21 12명 → 12/27 35명 |
| 모집 경로 (12/27 kim 확인) | 지인 7명 + 외부 테스트 참여 서비스 2곳 (closedtesting12.com, betaflow). 35명 중 지인 7명, 외부 서비스 28명 (12/27 kim 확인) |
| 피드백 수집 (12/28 kim 확인) | 지인 테스터가 개발자에게 **직접 구두로 전달**. 문서 기록 없음 |

주의: 외부 서비스 테스터가 포함된 사실은 숨기지 않고 답한다. 서비스 테스터는 사용 빈도가 낮을 수 있어, 참여도 답변은 실제로 확인한 지표(접속 기록 등)로만 쓴다.

## 2. 신청서 답변 초안

Play 콘솔이 묻는 항목은 크게 세 묶음이다 (프로덕션 신청 화면의 실제 문구와 대조).

### 2.1 테스터 모집 · 참여

**질문 (예상)**: 비공개 테스트에서 테스터를 어떻게 모집했나요?

**답변 (한국어)**
> 구글 그룹으로 테스터를 관리했습니다. 지인 7명에게는 앱 설명과 참여 방법(그룹 가입, 옵트인 링크, 설치)을 정리한 모집 공지를 보냈고, 부족한 인원은 외부 비공개 테스트 참여 서비스(closedtesting12.com, betaflow)로 보완했습니다. 12/21에 옵트인 12명을 넘겼고 12/27 기준 35명(지인 7명, 서비스 28명)이 참여 중입니다.

**Answer (English)**
> I managed testers through a Google Group. I sent a recruiting notice (app description and join steps: group membership, opt-in link, install) to 7 acquaintances and filled the remaining slots with external closed-testing services (closedtesting12.com and betaflow). The test passed 12 opted-in testers on Dec 21 and had 35 as of Dec 27 (7 acquaintances and 28 from the services).

### 2.2 테스트 참여도와 피드백

**질문 (예상)**: 테스터의 참여도(사용 빈도, 피드백)를 설명해 주세요.

**답변 (한국어)**
> 로그인한 계정 기준으로 14일(12/14~12/27) 동안 하루 평균 약 5명(4~8명)이 플레이했고, 누적 플레이는 약 100시간, 주간 레이드 도전은 97회였습니다. 테스트 구간(12/21~12/27)에도 하루 4~5명이 계속 접속했습니다. 이들은 챕터, 레이드, 시즌 순위 등 핵심 기능을 반복 사용했습니다. 나머지 옵트인 테스터는 설치를 유지했으며, 게스트로 플레이한 경우는 서버 기록에 잡히지 않습니다. 이 수치는 게임 운영자 화면의 로그인 플레이어 집계 기준입니다. **[kim 확인: 1/3에 12/21~1/3 구간 수치로 갱신]**

**Answer (English)**
> Based on logged-in accounts, an average of about 5 players (range 4 to 8) played each day over 14 days (Dec 14 to Dec 27), with about 100 hours of total play and 97 weekly raid attempts. During the test window (Dec 21 to Dec 27), 4 to 5 players were active every day, repeatedly using the core features: chapters, raids and season rankings. The other opted-in testers kept the app installed; guest play is not recorded on the server. These figures come from the game's admin dashboard, which counts logged-in players only. **[kim: refresh with Dec 21 to Jan 3 numbers on Jan 3]**

### 2.3 피드백에 따른 수정

**질문 (예상)**: 테스트 중 어떤 개선을 했고 프로덕션 준비는 어떻게 했나요?

**답변 (한국어)**
> 테스트 기간 동안 지인 테스터가 직접 말로 전달한 피드백을 받아 기존 화면과 기능을 수정·변경했고, 새 콘텐츠와 기능 추가는 개발자가 기획했습니다. 폴드와 짧은 화면에서 아래 버튼이 잘리는 문제를 고쳤고(v2.164.0), 앱으로 복귀할 때 전장이 줄어드는 문제를 고쳤습니다(v2.169.1). 주간 레이드 정산에서 시즌 마지막 주 출석 보상 누락을 고쳤고, 정산 로그인 방식을 전용 키로 바꿨습니다. 메가 강화 효과 소급 지급과 보상 표시 오류도 바로잡았습니다. 스토어 스크린샷은 만료된 이벤트가 보이는 이전 이미지를 현재 화면 기준으로 새로 촬영했고, 개인정보처리방침, 계정 삭제 기능, 데이터 보안 선언, 콘텐츠 등급은 모두 완료했습니다. 수정·변경은 테스터 피드백, 신규 콘텐츠는 개발자 기획으로 구분해 수정 기록에 정리했습니다.

**Answer (English)**
> During the test I focused on screen compatibility, stability and convenience features, Existing screens and features were fixed or changed based on feedback that my acquaintance testers gave me in person, while new content and features were planned by me as the developer. I fixed bottom buttons being clipped on foldable and short screens (v2.164.0), the battlefield shrinking after returning to the app (v2.169.1), a missing last-week attendance reward in weekly raid settlement, and the settlement login method (now a dedicated key). I also corrected reward display issues and granted missing mega-upgrade effects retroactively. I retook the store screenshots from the current UI because the old ones showed an expired event. The privacy policy, in-app account deletion, data safety form and content rating are complete.

### 2.4 앱 소개 · 프로덕션 준비 (예상 질문)

| 질문 | 답변 초안 |
|---|---|
| 앱 설명 | 원소 슬라임을 조합해 고블린을 막는 타워 디펜스 게임. 챕터, 주간 레이드, 시즌 순위, 도감 수집이 있습니다 |
| 앱의 가치 | 짧은 세션에서 조합과 성장을 즐기고, 주간 레이드와 순위로 장기 목표를 줍니다 |
| 예상 설치 수 | 출시 첫 달 약 20명 (12/28 kim 확인). 현재 테스트 인원과 지인 중심의 소규모 출시를 전제로 한 보수적 추정입니다. 마케팅 목적의 별도 광고(유료 홍보)는 계획하지 않았습니다. |
| 수익화 계획 | 출시 시점에는 결제와 광고가 없습니다. 출시 이후 사용자 규모를 보고 기간제 배속권과 보상형 광고 도입을 검토하며, 도입 전에 Play 콘솔 선언(결제, 광고 포함 여부, 데이터 보안)과 개인정보처리방침을 갱신합니다 |
| 개선 계획 | 자동 모드 개편, 시즌 콘텐츠, 성능 점검 |

## 3. 테스트 기간 수정 기록

main 브랜치 커밋 기준 (12/21 이후). kim 확인(12/28) 분류 기준: **수정·변경은 테스터 피드백, 새 콘텐츠 생성·추가는 개발자 기획**. 피드백은 구두 전달이라 서면 근거가 없다.

| 날짜 | 버전 | 내용 | 분류 | 출처 |
|---|---|---|---|---|
| 12/23 | v2.164.0 | 폴드 · 짧은 화면에서 아래 버튼 잘림 수정, 넓은 화면 좌우 배치 | 화면 대응 | 지인 테스터 피드백 |
| 12/24 | v2.166.2 | 받지 못한 메가 강화 효과 소급 지급 | 보상 정정 | 지인 테스터 피드백 |
| 12/24 | v2.166.1 | 메가 강화 성공 시 슬라임 효과 +2% 복구 | 버그 수정 | 지인 테스터 피드백 |
| 12/25 | v2.169.1 | 앱 복귀 때 전장이 축소되던 문제 수정 | 버그 수정 | 지인 테스터 피드백 |
| 12/25 | (raid) | 시즌 마지막 주 출석 보상 누락 수정 | 보상 정정 | 지인 테스터 피드백 |
| 12/25 | (raid) | 주간 정산이 전용 키로 로그인, 로그인 거부 원문을 로그에 출력 | 안정성 | 지인 테스터 피드백 |
| 12/26 | v2.187.1 | 레이드 화면의 시즌 출석 보상 안내를 실제 기준으로 수정 | 표시 오류 | 지인 테스터 피드백 |
| 12/26 | (raid) | 정산: 예약 6회, 마감까지 대기, 놓친 주 자동 지급 | 안정성 | 지인 테스터 피드백 |
| 12/23 | v2.163.0 | 랭킹 플레이어 카드, 표시용 닉네임 변경, 계정 화면 덱 관리 | 신규 기능 | 개발자 기획 |
| 12/24 | v2.167.0 | 연구 화면을 메가, 특성, 육성, 속성 4개로 분리 | 화면 개선 | 지인 테스터 피드백 |
| 12/24 | v2.168.0 | 연구에서 슬라임 바로 고르기, 도감 등급 정렬과 조회 | 편의 개선 | 지인 테스터 피드백 |
| 12/26 | v2.186.0 | 즐겨찾기 편집 창 | 신규 기능 | 개발자 기획 |

테스트 운영 중 확인한 사항

| 날짜 | 내용 | 조치 |
|---|---|---|
| 12/10~12/13 | 일부 테스터가 설치 링크에서 "앱을 사용할 수 없음" 표시 | 구글 그룹 반영 지연, 계정 불일치로 확인. 모집 공지에 링크, 계정, 반영 대기 안내를 추가 |
| 12/12 | 스토어 스크린샷이 만료된 이벤트와 잘린 화면을 포함 | 현재 UI 기준 새 5장 촬영 (업로드는 kim) |

## 4. 신청 전 점검 (1/3까지)

1. 옵트인 테스터 수가 14일 내내 12명 이상이었는지 일별 기록을 확인한다.
2. 운영자 화면에서 12/21~1/3 구간의 일별 플레이 인원, 총 플레이 시간, 레이드 도전 수를 뽑아 2.2의 숫자를 갱신한다. 옵트인 수(Play 콘솔)와 참여도(게임 로그)는 출처를 구분해 적는다.
3. Play 콘솔 신청 화면의 질문 문구와 이 문서를 대조하고, **[kim 확인]** 항목을 모두 채운다.
4. "Play Games 서비스 추가"(12/9)가 데이터 보안 선언과 맞는지 확인한다.
5. 스토어 등록정보의 새 스크린샷 업로드와 게시 개요의 검토 대기 변경 여부를 확인한다.
6. 신청 후 답변 이력을 보관한다 (심사 거절 시 재신청에 필요).
