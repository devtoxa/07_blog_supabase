'use server'
import { createClerkSupabaseClient } from '../lib/supabase/server'
import { auth } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';


const  BUCKET_NAME = 'blog-images'
//1. 게시글 작성(create)
export async function createPost(formData:FormData) {
  const {userId} =  await auth();

  const title = formData.get('title') as string
  const content = formData.get('content') as string
  const imageFile = formData.get('image') as File | null

  if(!title.trim() || !content.trim()) {
    throw new Error('제목과 내용을 모두 입력해주세요.');
  }

  const supabase = createClerkSupabaseClient();
  let imageUrl : string | null = null
  //이미지가 첨부된 경우 Storage 업로드
  if(imageFile && imageFile.size > 0){
    const fileExt = imageFile.name.split('.').pop();
    const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`

    const {error : uploadError} 
       = await supabase.storage.from(BUCKET_NAME).upload(filePath, imageFile)
    if(uploadError)   {
       throw new Error(`이미지 업로드 실패: ${uploadError.message}`);
    }

    const {data : urlData} 
         = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath)
    imageUrl = urlData. publicUrl
  }

  //글저장
  const {error : insertError} = await supabase.from('posts').insert({
    title,
    content,
    image_url : imageUrl,
    user_id : userId
  }) 
  if(insertError){
    throw new Error(`게시글 저장 실패: ${insertError.message}`);
  }
  revalidatePath('/blog')
}

//2. 게시글 수정(Update) - 본인 글만
export async function updatePost(formData: FormData) {
  const { userId } = await auth();
  if (!userId) throw new Error('로그인이 필요합니다.');

  const id = formData.get('id') as string
  const title = ((formData.get('title') as string) ?? '').trim()
  const content = ((formData.get('content') as string) ?? '').trim()

  if (!id || !title || !content) {
    throw new Error('제목과 내용을 모두 입력해주세요.');
  }

  const supabase = createClerkSupabaseClient()
  const { data, error } = await supabase
      .from('posts')
      .update({ title, content })
      .eq('id', id)
      .eq('user_id', userId) // 남의 글 수정 방지 (RLS와 이중 방어)
      .select('id')

  if (error) {
    throw new Error(`게시글 수정 실패: ${error.message}`);
  }
  if (!data || data.length === 0) {
    throw new Error('수정 권한이 없거나 게시글을 찾을 수 없습니다.');
  }

  revalidatePath('/blog')
}

//3. 게시글 삭제(Delete) - 본인 글만
export async function deletePost(formData: FormData) {
  const { userId } = await auth();
  if (!userId) throw new Error('로그인이 필요합니다.');

  const id = formData.get('id') as string
  if (!id) throw new Error('삭제할 게시글을 찾을 수 없습니다.');

  const supabase = createClerkSupabaseClient()
  const { data, error } = await supabase
      .from('posts')
      .delete()
      .eq('id', id)
      .eq('user_id', userId) // 남의 글 삭제 방지 (RLS와 이중 방어)
      .select('image_url')

  if (error) {
    throw new Error(`게시글 삭제 실패: ${error.message}`);
  }
  if (!data || data.length === 0) {
    throw new Error('삭제 권한이 없거나 게시글을 찾을 수 없습니다.');
  }

  // 첨부 이미지도 함께 삭제 (삭제한 행에서 읽은 값만 사용)
  const imageUrl = data[0]?.image_url as string | null
  if (imageUrl) {
    const marker = `/object/public/${BUCKET_NAME}/`
    const idx = imageUrl.indexOf(marker)
    if (idx >= 0) {
      const path = decodeURIComponent(imageUrl.slice(idx + marker.length))
      const { error: removeError } = await supabase.storage.from(BUCKET_NAME).remove([path])
      if (removeError) {
        console.error('이미지 삭제 실패:', removeError.message)
      }
    }
  }

  revalidatePath('/blog')
}