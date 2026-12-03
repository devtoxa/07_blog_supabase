import React, { useState } from 'react'

export interface Post {
  id : string,
  title : string,
  content : string,
  image_url : string | null,
  user_id : string,
  create_at : string
}

export default function PostCard({post,currentUserId}
                          : {post :Post, currentUserId:string | null}) {
  const [isPending, setIsPending] = useState(false);                          
  return (
    <article>
      <div>
        <h2>{post.title}</h2>
      </div>

    </article>  
  )
}
