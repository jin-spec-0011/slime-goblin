# Android 출시 (TWA)

GitHub Pages의 PWA(`https://jin-spec-0011.github.io/slime-goblin/`)를 크롬 엔진으로 전체화면 실행하는 **Trusted Web Activity** 앱.
게임 업데이트는 지금처럼 `main` push → Pages 배포만 하면 앱에도 즉시 반영된다 (스토어 재심사 불필요).
스토어 재업로드는 **Android 쪽 설정(아이콘·이름·패키지 설정)을 바꿀 때만** 필요.

| 항목 | 값 |
|---|---|
| 패키지 ID | `io.github.jinspec0011.slimedefense` (출시 후 변경 불가) |
| 시작 URL | `/slime-goblin/index.html` |
| versionCode | `src/main.js` APP_VERSION 자동 변환 × 10 + 빌드 보정 (v2.76.0 → 20760000). 같은 게임 버전으로 다시 올려야 하면 `android/build-rev.txt`의 숫자(0~9)를 올린다 |
| minSdk / targetSdk | 24 / 36 (targetSdk: 2026-08 이후 신규 앱 요건 · minSdk 24: Play 자동 보호 사용 조건, Android 7.0+) |
| 프로젝트 | `android/` (Bubblewrap 생성, `android/twa-manifest.json`) |
| 빌드 | `.github/workflows/android.yml` |
| 개인정보처리방침 | `https://jin-spec-0011.github.io/slime-goblin/privacy.html` |

## 1. 업로드 키 만들기 (최초 1회)
1. 저장소 Settings → Secrets and variables → Actions → New repository secret
   - 이름 `ANDROID_KEYSTORE_PASSWORD`, 값: 24자 이상 무작위 문자열 (비밀번호 관리자에 따로 보관)
2. Actions → **Android build** → Run workflow → task = `keystore`
3. 실행 결과 Summary의 **업로드 키 SHA-256** 기록. `android/upload-keystore.jks.enc`가 자동 커밋된다
   (AES-256 암호화. 비밀번호 없이는 쓸 수 없음).

## 2. 빌드
- `android/**` 또는 `src/main.js` 변경 push 시 자동, 또는 Run workflow → task = `build`
- 결과: 실행 화면 하단 **Artifacts** → `android-버전.zip`
  - `slime-defense-X.Y.Z.aab` : Play Console 업로드용
  - `slime-defense-X.Y.Z.apk` : 폰 직접 설치용
  - `assetlinks.json` : 업로드 키 지문이 들어간 도메인 인증 파일
- 키가 없으면 `-debug.apk`만 생성 (설치 테스트용, 주소창 표시됨)

## 3. 도메인 인증 (주소창 숨기기)
TWA는 `https://jin-spec-0011.github.io/.well-known/assetlinks.json`(도메인 루트)을 확인한다.
프로젝트 페이지(`/slime-goblin/`) 안에 두면 인식되지 않으므로 **`jin-spec-0011.github.io` 사용자 사이트 저장소**가 필요하다.
1. 새 공개 저장소 `jin-spec-0011.github.io` 생성 → Settings → Pages 활성화
2. 루트에 `.nojekyll`(빈 파일)과 `.well-known/assetlinks.json` 추가
3. `sha256_cert_fingerprints`에 지문 2개를 넣는다
   - 업로드 키 지문 (1단계 Summary)
   - **앱 서명 키 지문**: Play Console → 앱 → 테스트 및 출시 → 설정 → 앱 서명 (첫 AAB 업로드 후 생김)
4. 확인: `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://jin-spec-0011.github.io&relation=delegate_permission/common.handle_all_urls`

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "io.github.jinspec0011.slimedefense",
    "sha256_cert_fingerprints": ["업로드키:SHA256", "앱서명키:SHA256"]
  }
}]
```

## 4. Play Console 등록
1. 개발자 계정 (USD 25, 1회). 2023-11 이후 개인 계정은 **비공개 테스트 12명 이상 · 14일 연속** 후 프로덕션 신청 가능
2. 앱 만들기 → 게임 / 무료 → 내부 테스트 트랙에 AAB 업로드 (Play 앱 서명 사용)
3. 스토어 등록정보: 아이콘 512×512 (`android/store_icon.png`), 그래픽 이미지 1024×500, 휴대전화 스크린샷 2장 이상
4. 앱 콘텐츠: 개인정보처리방침 URL, 광고 없음, 콘텐츠 등급 설문, 타깃 연령(만 13세 이상 권장), **데이터 보안**(닉네임·사용자 ID·게임 기록 수집, 전송 중 암호화, 삭제 요청 가능), **계정 삭제 URL**
5. 비공개 테스트 12명 · 14일 → 프로덕션 출시 신청

## 출시 후 운영
- 게임 수정: 기존대로 `main` push (앱 자동 반영)
- 앱 재업로드가 필요한 경우: `android/` 설정 변경 시. APP_VERSION을 올리거나 `android/build-rev.txt`를 올려야 versionCode가 증가한다 (스토어는 같은 코드를 거부하며, 거부된 업로드도 코드를 소모할 수 있다)
