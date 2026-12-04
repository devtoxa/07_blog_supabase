<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## 프로젝트 컨텍스트 (사람이 관리)

Clerk 로그인 + Supabase(Postgres/Storage)로 만든 블로그 게시판 예제. 자세한 설명은 `README.md`.

### 실행 / 검증

```bash
npm run dev                  # http://localhost:3000
npx tsc --noEmit             # 타입 검사 (필수)
```

- 동작 확인: `/` → `/blog` → 로그인 → 글 작성(이미지 포함) → 목록 확인 → 본인 글 수정/삭제
- dev 로그: `.next/dev/logs/next-development.log`

### 구조 규칙

- App Router Server Component 우선. 클라이언트 상호작용이 필요할 때만 `use client` (예: `app/blog/delete-button.tsx`)
- 쓰기 작업은 `app/actions/post.ts`의 server action (`'use server'`)에 둔다
- Supabase 접근은 `app/lib/supabase/`로 모은다
  - 쓰기/인증 필요: `createClerkSupabaseClient()` (Clerk 토큰 첨부)
  - 공개 읽기: `getPosts()` (anon publishable key)
- 스타일은 Tailwind 유틸리티 클래스 사용, 전역 스타일은 `app/globals.css`

### 보안 규칙 (중요)

- `.env.local`을 읽어서 내용을 출력·복사·커밋하지 말 것. 키가 필요하면 `.env.example`의 플레이스홀더를 안내
- service role key(`SUPABASE_SECRET_KEY`)를 클라이언트 컴포넌트나 브라우저 코드에 넣지 말 것
- RLS를 우회하는 방식(service role로 CRUD)을 기본 구현으로 쓰지 말 것
- 수정/삭제는 항상 `.eq('user_id', userId)` + RLS 정책으로 이중 방어
- 로그·에러 메시지에 토큰/JWT 원문을 남기지 말 것

### Supabase 규칙

- 정책(POLICY)보다 **GRANT가 먼저**다. `permission denied for table`은 대부분 GRANT 누락
- Clerk 사용자 판별은 `auth.uid()`가 아니라 `auth.jwt() ->> 'sub'`
- Clerk 세션 토큰에 `role: "authenticated"` claim이 없으면 요청이 `anon`으로 처리된다
- `blog-images` 버킷은 Public, 업로드 경로는 `<user_id>/<file>`
- 글 삭제 시 `storage.objects` 객체도 함께 삭제

### Next.js 16 규칙

- 미들웨어는 `middleware.ts`가 아니라 `proxy.ts`
- `cacheComponents`가 켜져 있으므로 `cookies()`/`auth()`를 읽는 컴포넌트는 `<Suspense>`로 감싸거나 페이지에 `export const instant = false`
- `images.remotePatterns`의 Supabase 호스트는 `*.supabase.co` (`.com` 아님), `pathname` 앞 공백 금지
- 새 API/규칙은 추측하지 말고 `node_modules/next/dist/docs/`를 먼저 읽는다
