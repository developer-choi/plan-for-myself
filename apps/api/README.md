# apps/api

웹·앱이 함께 사용하는 NestJS API 서버.

## 배포 (Vercel)

Vercel 프로젝트 `plan-for-myself-api`(Root Directory `apps/api`)가 이 서버를 Vercel Functions 하나로 배포한다. 빌드·함수·cron 설정은 `vercel.json`이 정한다.

- `master`에 푸시하면 Production 배포가 돌아 `https://plan-for-myself-api.vercel.app`에 연결된다. 다른 브랜치는 푸시마다 Preview 배포가 돌고, Preview 주소는 Vercel 로그인을 거쳐야 열린다
- 빌드는 `yarn build`(tsdown)로 `dist/`에 번들을 만들고, 함수 `api/index.mjs`가 `dist/vercel.mjs`를 그대로 내보낸다. 모든 경로가 이 함수로 간다
- 번들을 만든 뒤 `dist/vercel.mjs`를 한 번 실행해 서버가 초기화되는지 본다. 환경변수가 빠졌거나 값이 틀리면 빌드가 실패해 이전 배포가 계속 돈다. 마이그레이션보다 먼저 확인하므로 켜지지 않는 배포는 DB도 바꾸지 않는다
- Vercel의 NestJS 기본 빌드는 사용하지 않는다(`framework: null`). 파일마다 따로 변환해 확장자 없는 ESM import와 TS 원본인 shared 패키지를 읽지 못한다
- Preview 배포를 Production으로 올릴 때는 배포 목록의 Promote to Production을 쓴다. Production 환경변수로 다시 빌드한다

### 환경변수

| 항목                           | 값                                                     |
| ------------------------------ | ------------------------------------------------------ |
| `ENABLE_EXPERIMENTAL_COREPACK` | `1`. 없으면 Yarn 1로 설치하다 실패한다                 |
| `POSTGRES_URL` 등 `POSTGRES_*` | Neon 연동이 넣는다. Production과 Preview가 같은 값이다 |
| `SENTRY_DSN`                   | 웹과 같은 프로젝트의 DSN                               |
| `AUTH_SECRET`                  | 웹과 다른 새 값                                        |
| `AUTH_GOOGLE_ID`               | 웹과 같은 값                                           |
| `CORS_ORIGINS`                 | 운영·QA·검증 중인 웹 Preview의 출처                    |
| `CRON_SECRET`                  | 16자 이상. Vercel Cron이 요청에 실어 보낸다            |

- 서버가 새로 요구하는 변수는 머지 전에 넣는다. 값이 없으면 새 배포의 빌드가 실패한다
- Preview는 Production과 같은 DB를 사용하고, 마이그레이션은 Production 빌드에서만 돈다. 테이블을 바꾸는 브랜치의 Preview는 바뀌기 전 테이블에 연결된다
- `AUTH_SECRET`은 이 서버가 앱 토큰을 서명·검증하는 키로, 웹과 다른 32바이트 이상 값이다
- `CORS_ORIGINS`는 쉼표로 구분한 출처 목록이고, 각 출처는 브라우저가 보내는 `Origin` 헤더와 글자까지 같아야 한다. 끝 슬래시·경로·대문자·기본 포트 표기가 있으면 서버가 뜨지 않는다. 웹 Preview는 배포마다 바뀌는 주소 대신 브랜치 고정 별칭(`…-git-<브랜치>-….vercel.app`)을 넣는다
- `SENTRY_ENABLED=true`인데 `SENTRY_DSN`·`SENTRY_ENVIRONMENT`가 없으면 서버가 뜨지 않는다

### 탈퇴 계정 파기 cron

`vercel.json`의 `crons`가 매일 UTC 19시(KST 4시)에 `GET /api/cron/purge-deleted-users`를 호출한다.

Vercel Cron은 Production 배포에만 돌고, `Authorization: Bearer <CRON_SECRET>`을 싣는다. `CRON_SECRET`이 없거나 다르면 401이다.

손으로 돌릴 때는 프로젝트의 Schedules → Cron Jobs에서 그 줄의 메뉴를 열어 Run을 누른다.

### 로컬에서 Sentry 켜기

`instrument.ts`가 `ConfigModule`보다 먼저 실행되어 `.env.local`의 `SENTRY_*`를 읽지 못하므로, 셸 환경변수로 넣는다. 아래는 Git Bash 기준이다.

```bash
yarn workspace api build
SENTRY_ENABLED=true SENTRY_DSN=<DSN> SENTRY_ENVIRONMENT=api-local yarn workspace api start
```

## DB 마이그레이션

테이블 구조는 `src/db/schema.ts`가 원본이고, `yarn workspace api db:generate`가 `src/db/migrations/`에 SQL을 만든다. 테스트·로컬 PGlite에는 서버가 뜰 때 적용된다.

운영 Neon에는 Vercel Production 빌드가 번들을 만든 뒤 `dist/migrate.mjs`로 적용한다(`vercel.json`의 `buildCommand`). master에 머지하면 운영에 적용되므로 손으로 돌리지 않는다.

- 마이그레이션이 실패하면 빌드가 실패해 새 배포가 올라가지 않고 이전 배포가 계속 돈다. 실패한 마이그레이션은 트랜잭션째 되돌려져 기록도 남지 않으므로, 고친 커밋을 다시 배포하면 된다
- 마이그레이션은 `POSTGRES_URL`로 접속한다
- 마이그레이션은 이전 배포가 아직 요청을 받는 동안 돈다. 그래서 칸·테이블을 지우거나 이름을 바꾸는 변경은 PR 두 개로 나눈다. 먼저 코드가 그 칸을 사용하지 않게 하는 PR을 머지하고, 그 배포가 끝난 뒤 지우는 마이그레이션 PR을 머지한다. 한 번에 넣으면 이전 배포의 쿼리가 `column does not exist`로 실패한다
- 배포 없이 손으로 적용할 때(로컬 서버를 dev DB에 붙여 확인할 때 등)는 `yarn workspace api db:migrate`를 쓴다. `POSTGRES_URL_NON_POOLING`(pooled 아닌 직접 연결 주소)에 적용한다
- 이미 테이블이 있던 Neon DB는 처음 한 번, 그 테이블을 만든 `0000`·`0001`을 적용된 것으로 기록(베이스라인)한 뒤 돌린다. 기록 없이 돌리면 `0000`부터 다시 적용하려다 이미 있는 테이블에 막혀 실패한다(`db:migrate`는 에러 문구 없이 exit 1로 멈춘다)
- 베이스라인은 아래 SQL로 넣는다. drizzle은 가장 늦은 `created_at` 하나로 적용 여부를 정하므로(hash는 보지 않는다) `0001`의 값은 `meta/_journal.json`의 `when`과 같아야 한다. `0002`부터는 기록하지 않는다. hash는 drizzle이 직접 적용할 때 남기는 값과 같은 SQL 파일의 sha256이다

```sql
CREATE SCHEMA IF NOT EXISTS drizzle;
CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint);
INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES
  ('d2659302ffaec1353d94cc2a3d34039b31a5183d3f39dcb89a608fe9a6e8130f', 1794198826102),
  ('6dd3cf1e5ec1a1b804851e715ddc92fa962504156e649f923471ce5d1fdddeac', 1794287306566);
```

## dev 시드

Neon `dev` branch에 화면 확인용 공부 기록을 넣는다. 한 사용자(google_sub)의 기록을 전부 지우고 시나리오 기록으로 바꾼다. 사용자가 없으면 만든다.

```bash
yarn workspace api db:seed <시나리오> <google_sub>
```

- `POSTGRES_URL_NON_POOLING`(`.env.local`)에 연결하고, 접속한 DB가 Neon `dev` branch가 아니면 쓰기 전에 멈춘다. 로컬 PGlite에는 넣지 못한다
- 시나리오(`streak`·`large`·`fail-compare` 등)는 `src/db/seed/scenario.ts`에 있다. 인자 없이 돌리면 사용법 오류에 시나리오 목록이 나온다
