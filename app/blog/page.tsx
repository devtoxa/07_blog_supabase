
import { Show, SignInButton, SignOutButton, UserButton } from '@clerk/nextjs'
import { auth } from '@clerk/nextjs/server'
import Image from 'next/image'
import React from 'react'
import { createPost, deletePost, updatePost } from '../actions/post'
import { getPosts } from '../lib/supabase/posts'
import { DeleteButton } from './delete-button'

export const instant = false;
export default async function BlogPage() {
  const posts = await getPosts()
  const { userId } = await auth()

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10">
      <header className="mb-8 flex items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">블로그 게시판</h1>
          <p className="mt-1 text-sm text-slate-500">
            Clerk로 로그인하고 Supabase에 글을 남겨보세요.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Show when="signed-out">
            <SignInButton mode='modal'>
              <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700">
                로그인하고 글쓰기
              </button>
            </SignInButton>
          </Show>
          <Show when="signed-in">
            <SignOutButton redirectUrl="/">
              <button className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100">
                로그아웃
              </button>
            </SignOutButton>
            <UserButton />
          </Show>
        </div>
      </header>

      {/* 로그인 사용자 전용 글 작성 폼(Create) */}
      <Show when="signed-in" >
        <form
          action={createPost}
          className="mb-10 space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-base font-semibold text-slate-900">새 게시글 작성</h2>
          <input
                type='text'
                name='title'
                placeholder='제목을 입력하세요'
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" />
          <textarea
                name='content'
                placeholder='내용을 입력하세요'
                rows={4}
                required
                className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"/>
          <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                  type='file'
                  name='image'
                  accept='image/*'
                  className="text-sm text-slate-500 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"/>
              <button
                  type='submit'
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700">
                  등록하기
              </button>
          </div>
        </form>
      </Show>

      {/* 게시글 목록(Read) */}
      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            게시글 <span className="ml-1 text-slate-400">{posts.length}</span>
          </h2>
        </div>

        {posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/50 px-6 py-14 text-center">
            <p className="text-sm text-slate-500">아직 게시글이 없습니다.</p>
            <p className="mt-1 text-xs text-slate-400">첫 번째 글을 남겨보세요.</p>
          </div>
        ) : (
          <ul className="space-y-4">
            {posts.map((post) => {
              const isOwner = !!userId && post.user_id === userId
              return (
              <li
                key={post.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
              >
                <article className="space-y-3 p-6">
                  <header className="flex items-baseline justify-between gap-4">
                    <h3 className="text-base font-semibold text-slate-900">{post.title}</h3>
                    <time className="shrink-0 text-xs text-slate-400">
                      {new Date(post.created_at).toLocaleString('ko-KR', {
                        timeZone: 'Asia/Seoul',
                      })}
                    </time>
                  </header>

                  {post.image_url && (
                    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-100">
                      <Image
                        src={post.image_url}
                        alt={post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 768px"
                        className="object-cover"
                      />
                    </div>
                  )}

                  <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                    {post.content}
                  </p>

                  {/* 작성자 본인에게만 수정/삭제 노출 (실제 권한은 RLS가 강제) */}
                  {isOwner && (
                    <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                      <details className="group">
                        <summary className="cursor-pointer list-none rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50">
                          수정
                        </summary>
                        <form action={updatePost} className="mt-3 space-y-2">
                          <input type="hidden" name="id" value={post.id} />
                          <input
                            type="text"
                            name="title"
                            defaultValue={post.title}
                            required
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                          />
                          <textarea
                            name="content"
                            defaultValue={post.content}
                            rows={4}
                            required
                            className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-700"
                          >
                            저장
                          </button>
                        </form>
                      </details>

                      <form action={deletePost}>
                        <input type="hidden" name="id" value={post.id} />
                        <DeleteButton />
                      </form>
                    </div>
                  )}
                </article>
              </li>
              )
            })}
          </ul>
        )}
      </section>

    </main>
  )
}
