# 블로그 게시판 — Next.js 16 · Clerk · Supabase

Clerk로 로그인하고, Supabase(Postgres + Storage)에 글과 이미지를 저장하는 예제 블로그입니다.
글 작성/조회/수정/삭제와 이미지 업로드를 다루고, **RLS로 본인 글만 수정·삭제**되도록 구성했습니다.

![홈 화면](docs/screenshots/01-home.jpeg)

## 기능

- Clerk 로그인 / 로그아웃 (모달 로그인, `UserButton`)
- 글 작성: 제목, 내용, 이미지 업로드
- 글 목록: 최신순, 비로그인 방문자도 조회 가능
- 글 수정 / 삭제: **작성자 본인만** (UI 숨김 + 서버 액션 조건 + RLS 3중 방어)
- 글 삭제 시 Storage에 올린 이미지도 함께 삭제

## 기술 스택

| 구분 | 사용 |
| --- | --- |
| 프레임워크 | Next.js 16.5 (App Router, Turbopack, `cacheComponents`) |
| UI | React 19, Tailwind CSS 4 |
| 인증 | Clerk 7 (`@clerk/nextjs`) |
| DB / Storage | Supabase (`@supabase/supabase-js`) |
| 언어 | TypeScript |

## 프로젝트 구조

```
app/
  layout.tsx                 # ClerkProvider, 전역 스타일
  page.tsx                   # 랜딩 페이지
  blog/
    page.tsx                 # 목록 + 작성 폼 + 수정/삭제 UI
    delete-button.tsx        # 삭제 확인 버튼 (client)
  sign-in/[[...sign-in]]/    # Clerk 로그인
  sign-up/[[...sign-up]]/    # Clerk 회원가입
  actions/post.ts            # createPost / updatePost / deletePost (server actions)
  lib/supabase/
    server.ts                # Clerk 토큰을 붙인 Supabase 클라이언트
    posts.ts                 # getPosts() 목록 조회 (anon)
proxy.ts                     # Clerk 미들웨어 (Next 16의 proxy)
```

## 시작하기

```bash
npm install
cp .env.example .env.local   # 값을 채워 넣기
npm run dev
```

`http://localhost:3000` → `게시판으로 이동` → 로그인 후 글 작성.

### 환경 변수

`.env.example` 참고. 실제 키가 담긴 `.env.local`은 **절대 커밋하지 마세요**(`.gitignore`에 포함).

`NEXT_PUBLIC_` 접두사 값은 브라우저에 노출되는 공개 값입니다. `CLERK_SECRET_KEY`, `SUPABASE_SECRET_KEY` 같은 secret은 서버에서만 사용합니다.

## Supabase 준비

### 1. 테이블

```sql
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  image_url text,
  user_id text not null,        -- Clerk의 sub (user_xxx)
  created_at timestamptz not null default now()
);
```

### 2. 권한(GRANT) — 정책보다 먼저

RLS 정책을 아무리 잘 만들어도, role에 테이블 권한이 없으면 `permission denied for table posts`가 납니다.

```sql
grant usage on schema public to anon, authenticated, service_role;
grant select on public.posts to anon;
grant select, insert, update, delete on public.posts to authenticated;
grant all on public.posts to service_role;
```

### 3. RLS 정책

Clerk를 쓰므로 `auth.uid()` 대신 JWT의 `sub`를 사용합니다.

```sql
alter table public.posts enable row level security;

-- 읽기: 공개 게시판
create policy "posts_select_all" on public.posts
  for select to anon, authenticated using (true);

-- 작성/수정/삭제: 본인 글만
create policy "posts_insert_own" on public.posts
  for insert to authenticated
  with check ((auth.jwt() ->> 'sub') = user_id);

create policy "posts_update_own" on public.posts
  for update to authenticated
  using ((auth.jwt() ->> 'sub') = user_id)
  with check ((auth.jwt() ->> 'sub') = user_id);

create policy "posts_delete_own" on public.posts
  for delete to authenticated
  using ((auth.jwt() ->> 'sub') = user_id);
```

### 4. Storage

버킷 `blog-images`를 만들고 **Public bucket**으로 설정합니다(목록에서 공개 URL로 이미지를 바로 표시하므로).

```sql
-- 읽기
create policy "blog_images_read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'blog-images');

-- 업로드: 본인 폴더(user_id/...)에만
create policy "blog_images_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'blog-images'
    and (storage.foldername(name))[1] = (auth.jwt() ->> 'sub')
  );

-- 삭제: 본인 폴더만
create policy "blog_images_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'blog-images'
    and (storage.foldername(name))[1] = (auth.jwt() ->> 'sub')
  );
```

## Clerk 준비

1. Supabase → Authentication → **Third-party auth**에 Clerk 등록 (issuer = Clerk 도메인)
2. Clerk → Sessions → **Customize session token**에 아래 claim 추가

```json
{ "role": "authenticated" }
```

> 이 claim이 없으면 Supabase는 요청을 `anon`으로 처리합니다. Clerk 로그인은 정상인데 `permission denied` / `violates row-level security policy`가 계속 나면 이걸 먼저 확인하세요.

## Next.js 16 관련 포인트

- **`proxy.ts`**: Next 16에서 `middleware.ts` 대신 사용합니다.
- **`cacheComponents` + 쿠키 읽기**: 인증 상태를 읽는 컴포넌트를 `<Suspense>`로 감싸거나, 페이지에 `export const instant = false`를 선언해야 "Blocking Route" 경고가 사라집니다.
- **`images.remotePatterns`**: Supabase 도메인은 `.supabase.co`입니다. `pathname`에 불필요한 공백이 들어가면 매칭되지 않습니다.

```ts
images: {
  remotePatterns: [
    {
      protocol: "https",
      hostname: "<PROJECT_REF>.supabase.co",
      pathname: "/storage/v1/object/public/**",
    },
  ],
}
```

## 트러블슈팅

| 증상 | 원인 | 해결 |
| --- | --- | --- |
| `Blocking Route` 경고 | 인증(`cookies()`)을 읽는 컴포넌트가 Suspense 밖 | `<Suspense>`로 감싸거나 `instant = false` |
| `permission denied for table posts` | role에 GRANT 없음 / role이 `anon` | GRANT 실행, Clerk 토큰에 `role: authenticated` |
| `new row violates row-level security policy` | 정책 없음 또는 role 불일치 | 해당 테이블/버킷 정책 추가 |
| `Bucket not found` | 버킷이 private이거나 이름 오타 | 버킷을 Public으로, 이름 `blog-images` 확인 |
| 이미지가 깨져 보임 | 버킷 private | Public bucket 설정 |
| `_next/image` 400 | `remotePatterns` 도메인/경로 오타 | `.supabase.co`, 경로 앞 공백 제거 |

## 보안 체크리스트

- `.env.local` 커밋 금지, secret 키는 서버 전용
- 테이블·버킷 모두 RLS 활성화, 수정/삭제는 `sub = user_id` 조건
- Storage는 파일 크기·MIME 타입 제한 권장 (예: 5MB, `image/*`)
- 글 삭제 시 Storage 객체도 정리해 고아 파일 방지
