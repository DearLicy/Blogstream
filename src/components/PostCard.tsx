import { useState } from "react"
import { ArrowUpRight, Bookmark, Heart, ImageOff } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { Post } from "@/data/posts"
import { clampText, coverAspect, gradientFor } from "@/lib/visual"

type PostCardProps = {
  post: Post
  onOpen: (post: Post) => void
  saved?: boolean
}

function TextCover({
  post,
  loading = false,
}: {
  post: Post
  loading?: boolean
}) {
  return (
    <div
      className="absolute inset-0 flex flex-col justify-between p-[13%] text-[#3f3434]"
      aria-hidden="true"
    >
      <span className="font-serif text-[34px] leading-none opacity-35">“</span>
      <p className="line-clamp-5 text-[14px] leading-[1.65] font-medium tracking-[-0.015em] md:text-[15px]">
        {clampText(post.excerpt, 86)}
      </p>
      <span className="flex items-center gap-1.5 text-[10px] font-medium opacity-55">
        <ImageOff className="size-3" />
        {loading ? "正在载入封面" : `文字封面 · ${post.source}`}
      </span>
    </div>
  )
}

export function PostCard({ post, onOpen, saved = false }: PostCardProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const showImage = Boolean(post.cover) && !imageFailed
  const aspect = coverAspect(post)

  return (
    <button
      type="button"
      onClick={() => onOpen(post)}
      className="group block w-full text-left outline-none"
      aria-haspopup="dialog"
    >
      <div
        className="relative overflow-hidden rounded-[12px] bg-[#f4f4f4] lg:rounded-[16px]"
        style={{
          aspectRatio: `1 / ${aspect}`,
          background: gradientFor(post),
        }}
      >
        {showImage ? (
          <>
            <TextCover post={post} loading={!imageLoaded} />
            <img
              src={post.cover?.url}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className={`relative h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.018] ${imageLoaded ? "opacity-100" : "opacity-0"}`}
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageFailed(true)}
            />
          </>
        ) : (
          <TextCover post={post} />
        )}
        {post.heat >= 99 && (
          <span className="absolute top-3 left-3 rounded-full bg-black/55 px-2 py-1 text-[10px] font-medium text-white backdrop-blur">
            精选
          </span>
        )}
        {saved && (
          <span className="absolute top-2.5 right-2.5 grid size-7 place-items-center rounded-full bg-black/55 text-white backdrop-blur">
            <Bookmark className="size-3.5" fill="currentColor" />
          </span>
        )}
        <span className="pointer-events-none absolute right-2.5 bottom-2.5 flex translate-y-1 items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[10px] font-medium text-white opacity-0 backdrop-blur transition duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          查看详情
          <ArrowUpRight className="size-3" />
        </span>
      </div>
      <div className="px-3 py-3">
        <h2 className="mb-2 line-clamp-2 text-[14px] leading-[1.4] font-medium tracking-[-0.01em] text-[#333]">
          {post.title}
        </h2>
        <div className="flex min-w-0 items-center text-[12px] leading-[1.15] text-black/80">
          <Avatar className="mr-1.5 size-5 shrink-0 rounded-full border border-black/[0.06]">
            <AvatarFallback className="bg-[#f3f3f3] text-[9px] font-medium text-[#666]">
              {post.authorInitial}
            </AvatarFallback>
          </Avatar>
          <span className="min-w-0 truncate">{post.source}</span>
          <span
            className="ml-auto flex shrink-0 items-center gap-1 pl-3 tabular-nums"
            aria-label={`推荐指数 ${post.heat}`}
          >
            <Heart className="size-4" strokeWidth={1.6} />
            {post.heat}
          </span>
        </div>
      </div>
    </button>
  )
}
