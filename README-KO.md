# 소곤소곤 — Letter Lamb

양 캐릭터가 있는 비밀 방명록 웹앱 소스입니다. 아이디·비밀번호·닉네임으로 가입하고 생성된 고유 링크를 공유하면 방문자는 가입 없이 쪽지를 작성할 수 있습니다. 쪽지 목록은 로그인한 방명록 주인만 조회하며 날짜 제한이 없습니다.

## 개발 환경

- Node.js 22.13 이상 (npm 포함)
- React / TypeScript / Vinext
- Cloudflare Workers / D1 (개발 환경은 로컬 SQLite)
- IntelliJ IDEA 또는 다른 Node.js 프로젝트를 지원하는 IDE

이 프로젝트에는 Java, Spring Boot, Maven, Gradle이 사용되지 않습니다.

## IntelliJ IDEA에서 실행하기 (Windows)

1. ZIP 파일을 압축 해제합니다.
2. IntelliJ IDEA의 **File > Open**에서 압축을 푼 `letter-lamb` 폴더(바로 하위에 package.json이 있는 폴더)를 선택합니다.
3. Node.js 설치 여부를 확인합니다. IntelliJ 하단의 Terminal에서 아래 명령을 순서대로 실행합니다.

```powershell
node -v
npm -v
npm ci
npm run build
```

4. 최초 1회, 로컬 데이터베이스의 테이블을 생성합니다.

```powershell
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_brief_human_torch.sql
```

5. 빌드된 앱을 실행합니다.

```powershell
npm run start
```

6. 터미널에 표시되는 로컬 주소(보통 http://127.0.0.1:8787)를 브라우저에서 열고 회원가입 / 쪽지 보내기를 테스트하세요. 종료할 때 Ctrl+C를 누릅니다. 브라우저에서 로그인 안 될 때는 localhost로 접속해 보세요.

개발하면서 자동 반영을 원할 때는 서버를 종료한 후 `npm run dev`를 사용합니다(터미널에 출력되는 주소로 접속). 로컬 데이터베이스는 `.wrangler/state`에 저장됩니다. 로컬에서 가입한 계정과 쪽지는 현재 공개 웹사이트의 운영 데이터와 분리됩니다.

## 주요 코드

| 경로 | 내용 |
| --- | --- |
| app/page.tsx | 가입·로그인·내 방명록·공개 쪽지 작성 화면 |
| app/globals.css | 반응형 디자인 |
| app/api/letters/route.ts | 가입·로그인·세션·공개 링크·쪽지 서버 API |
| app/layout.tsx | 사이트 메타데이터 |
| db/schema.ts | 테이블 정의 |
| drizzle/ | DB 스키마 마이그레이션 |
| public/letter-lamb.webp | 아기 양 캐릭터 |
| public/lamb-icon.png | 양 아이콘 |
| tests/api-test.mjs | 서버 권한·인증·쪽지 기능 테스트 |

`node tests/api-test.mjs`로 독립적인 메모리 DB 테스트를 실행할 수 있습니다. Node.js SQLite 모듈을 사용합니다.

## Git repository

추천 이름: `letter-lamb`

ZIP에는 소스와 로컬 실행에 필요한 구성 및 마이그레이션만 들어 있으며, 기존 운영 DB 데이터·세션·비밀번호·Git 접속 토큰은 포함되지 않습니다.
GitHub에서 새 레포지토리를 만든 뒤 압축을 푼 폴더에서 새 Git 저장소를 초기화하면 됩니다. 운영 배포에는 별도 호스팅과 D1 데이터베이스 연결이 필요합니다. 소스 ZIP을 실행하는 것만으로 기존 공개 사이트가 변경되지는 않습니다.
