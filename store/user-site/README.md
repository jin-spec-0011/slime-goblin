# jin-spec-0011.github.io (사용자 사이트) 배포용 파일

Android 앱(TWA)의 주소창을 없애는 도메인 확인 파일입니다. **저장소 `jin-spec-0011/jin-spec-0011.github.io`(공개)의 루트**에 아래 파일을 그대로 올립니다.

| 파일 | 역할 |
|---|---|
| `.well-known/assetlinks.json` | 앱 서명 키(Play)와 업로드 키 지문을 모두 허용 |
| `.nojekyll` | GitHub Pages가 `.well-known` 폴더를 무시하지 않게 함 (필수) |
| `index.html` | 사이트 루트 안내 (없어도 되지만 404 방지) |

게시 후 확인: `https://jin-spec-0011.github.io/.well-known/assetlinks.json` 이 로그인 없이 열리고 JSON이 보이면 정상.
