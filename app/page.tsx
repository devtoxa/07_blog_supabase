import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center px-5 text-center">
      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
        Next.js 16 · Clerk · Supabase
      </span>

      <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900">
        블로그 게시판
      </h1>

      <p className="mt-4 max-w-md text-sm leading-6 text-slate-500">
        Clerk로 로그인하고 Supabase에 글과 이미지를 저장하는 예제입니다.
      </p>

      <Link
        href="/blog"
        className="mt-8 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
      >
        게시판으로 이동
      </Link>
    </main>
  );
}
