# OTT 제공처 찾기

영화·TV 시리즈 제목을 검색하고, **선택한 국가** 기준으로 TMDB에 등록된 **구독(스트리밍)·대여·구매** 제공처를 확인하는 웹앱입니다.

## 사전 준비

1. [The Movie Database](https://www.themoviedb.org/) 계정을 만듭니다.
2. [API 설정](https://www.themoviedb.org/settings/api)에서 **API Key (v3)** 를 발급받습니다.

## 로컬 실행

프로젝트 디렉터리(`ott-lookup`)에서:

```bash
npm install
```

`.env.example`을 복사해 `.env.local`을 만들고 API 키를 넣습니다.

```bash
copy .env.example .env.local
```

`.env.local` 내용:

```env
TMDB_API_KEY=여기에_v3_API_키
```

개발 서버 실행:

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 을 엽니다.

## 출처·약관

- 이 앱은 **TMDB API**를 사용합니다. [TMDB API 약관](https://www.themoviedb.org/documentation/api)을 준수해야 합니다.
- Watch Providers(OTT) 데이터는 **JustWatch**에서 제공됩니다. 화면 하단에 안내 문구가 표시됩니다.
- 정보는 참고용이며, 실제 시청 가능 여부는 각 OTT 서비스에서 확인하세요.

## 기술 스택

- Next.js (App Router), TypeScript, Tailwind CSS
- 서버 Route Handler로 TMDB를 호출해 `TMDB_API_KEY`가 브라우저에 노출되지 않습니다.

## 개발 참고

- 프로젝트 경로에 한글 등 비 ASCII 문자가 포함된 환경에서는 Turbopack 빌드가 실패할 수 있어, `npm run dev` / `npm run build`는 **`--webpack`** 을 사용하도록 설정되어 있습니다.

## 프로젝트 위치

워크스페이스 폴더 이름에 제약이 있어 앱은 하위 폴더 **`ott-lookup`** 에 생성되어 있습니다.
