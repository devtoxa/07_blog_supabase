'use client'

export function DeleteButton() {
  return (
    <button
      type="submit"
      onClick={(event) => {
        if (!window.confirm('이 게시글을 삭제할까요?')) {
          event.preventDefault()
        }
      }}
      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
    >
      삭제
    </button>
  )
}
