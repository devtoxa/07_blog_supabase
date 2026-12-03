import { createClient } from '@supabase/supabase-js'

export type Post = {
  id: number
  title: string
  content: string
  image_url: string | null
  user_id: string
  created_at: string
}

// 게시글 목록 조회(Read) - 누구나 볼 수 있는 공개 데이터라 anon 키 사용
export async function getPosts(): Promise<Post[]> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  )

  const { data, error } = await supabase
    .from('posts')
    .select('id, title, content, image_url, user_id, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`게시글 조회 실패: ${error.message}`)
  }

  return data ?? []
}
