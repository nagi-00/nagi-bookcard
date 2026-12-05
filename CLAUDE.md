# nagi-bookcard

독서 기록 카드 메이커. Vite + Vanilla JS(프레임워크 없음). 카카오 책 검색 API로 책을
검색하고, 표지/별점/메모/날짜를 담은 카드를 만들어 PNG로 내보낸다.

## 작업 방식 (중요)

- **로컬에서 개발**한다. 완성된 코드만 GitHub에 올리고, GitHub Pages로 배포한다.
- 새 작업을 받으면: 코드 수정 → `npm run build`로 검증 → 커밋. 사용자가 명시적으로
  요청할 때만 push/PR/배포를 한다.

## 명령어

| 목적            | 명령                | 비고                                              |
| --------------- | ------------------- | ------------------------------------------------- |
| 개발 서버       | `npm run dev`       | **반드시 `/nagi-bookcard/` 경로로 접속** (아래 참고) |
| 프로덕션 빌드   | `npm run build`     | `dist/`에 출력. 변경 후 항상 이걸로 검증           |
| 빌드 미리보기   | `npm run preview`   |                                                   |
| 테스트          | `npm test`          | vitest. 현재 4건 실패는 기존 이슈(아래 참고)       |
| 수동 배포       | `npm run deploy`    | 로컬에서 `gh-pages` 브랜치로 직접 push             |

## 배포 (GitHub Pages)

두 가지 경로가 있고 **둘 다 결과는 `gh-pages` 브랜치 → Pages**다.

1. **자동**: `main` 브랜치에 push되면 `.github/workflows/deploy.yml`이
   `npm ci && npm run build` 후 `gh-pages`로 publish.
   - ⚠️ `npm ci`는 `package-lock.json`이 `package.json`과 정확히 일치해야 통과한다.
     의존성을 바꿨다면 **반드시 `npm install`로 lock을 갱신해 함께 커밋**할 것.
     (lock 불일치로 과거 모든 배포가 조용히 실패한 적 있음.)
2. **수동**: 로컬에서 `npm run deploy` (main 머지 없이 바로 배포).

배포 URL: https://nagi-00.github.io/nagi-bookcard/

## ⚠️ 자주 막히는 지점

- **`base` 경로**: `vite.config.js`에 `base: '/nagi-bookcard/'`가 설정돼 있다.
  dev 서버는 `http://localhost:5173/nagi-bookcard/`로 접속해야 한다.
  `localhost:5173/`만 치면 302 리다이렉트되어 "페이지가 안 열린다"고 느낄 수 있다.
  이 설정은 Pages 경로와 맞추기 위한 것이니 바꾸지 말 것.

## 구조

```
index.html              진입점
vite.config.js          base: '/nagi-bookcard/', vitest(jsdom) 설정
src/
  main.js               입력 패널 HTML 생성 + 모든 이벤트 바인딩 (가장 큰 파일)
  state.js              중앙 상태: setState / subscribe 패턴
  modules/
    card.js             카드 렌더링 + 표지 드래그(initCoverDrag) + 카드 드래그
    photoEditor.js      업로드 이미지 편집기: 원본 비율 표시 + 사각형 크롭(자유/1:1) + 회전/반전
    cropExport.js       내보내기용 크롭 오버레이 (card-scene 위)
    export.js           html-to-image로 PNG 내보내기 / 클립보드 복사
    search.js           카카오 책 검색 (bookshelves-server 프록시 경유) + 표지 프록시 헬퍼
    colorSystem.js      표지에서 색 추출 → CSS 변수 적용
    util.js             escapeHTML 등
  styles/
    main.css            전역 + 패널 + 사진 편집기 UI
    card.css            카드(.card-*) 시각 디자인, 레이어 z-index
```

### 핵심 규칙

- **상태 변경은 `setState()`를 통해서만.** 구독자(`subscribe`)가 자동 리렌더한다.
- **z-index 레이어링**: 표지 이미지는 **항상 카드보다 아래**여야 한다.
  카드 래퍼 = z-index 3, 표지/오버레이 UI = z-index 2. 이 순서를 깨지 말 것.
- **카드 모양은 "folder"가 아니라 "card"**다. 클래스/변수명 모두 `card-*`를 쓴다.
- PNG는 JPEG로도 내보낼 수 있는데, **JPEG는 알파가 없어 투명 영역이 검게 나온다.**
  편집기/캔버스의 투명 배경에 주의 (배경을 `#F8F6F2`로 채워 처리하고 있음).

## 테스트 현황

`npm test` 시 4건 실패(`state`, `colorSystem`)는 **기존 테스트-구현 시그니처
불일치**로, 검색 API 이전 작업과 무관하다. `search.js` 테스트는 통과한다.
（고치려면 테스트와 구현 중 어느 쪽을 정본으로 볼지 먼저 확인할 것.）

## 책 검색 API (2026-12 카카오로 이전)

알라딘 OpenAPI가 2026-10-30 종료되어 `bookshelves-server`(Render)가 카카오 책
검색 API를 프록시한다. 브라우저에는 카카오 REST API 키를 `localStorage["nagi_kakao_key"]`
에 두거나, 비워 두고 서버 환경변수(`KAKAO_REST_KEY`) 키를 쓴다.

- 검색 결과의 `cover`는 카카오 CDN 원본 주소라 CORS 헤더가 없다. 카드에 넣을 때는
  반드시 `proxiedCover()`로 `/api/img`를 거친 URL을 써야 PNG 내보내기에서 표지가 빠지지 않는다.
- 서버가 잠든(Render 무료 플랜) 동안에는 첫 검색·첫 표지 로딩이 느릴 수 있다.
