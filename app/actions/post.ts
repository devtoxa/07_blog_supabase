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

//2 게시글 수정(Update)



//3.게시글 삭제(Delete)