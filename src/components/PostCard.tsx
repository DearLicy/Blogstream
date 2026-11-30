import { useState } from "react"
import { ArrowUpRight, Clock3, ImageOff } from "lucide-react"
import { SourceAvatar } from "@/components/SourceAvatar"
import type { Post } from "@/data/posts"
import {
  clampText,
  coverAspect,
  gradientFor,
  relativeTimeFrom,
} from "@/lib/visual"

type PostCardProps = {
  post: Post
  onOpen: (post: Post) => void
  index?: number
}

function TextCover({ post }: { post: Post }) {
  return (
    <div
      className="absolute inset-0 flex flex-col justify-between p-[13%] text-[#3f3434]"
      aria-hidden="true"
    >
      <span className="font-serif text-[34px] leading-none opacity-35">“</span>
      <p className="line-clamp-5 text-[14px] leading-[1.65] font-medium tracking-[-0.015em] lg:text-[15px]">
        {clampText(post.excerpt, 86)}
      </p>
      <span className="flex items-center gap-1.5 text-[10px] font-medium opacity-55">
        <ImageOff className="size-3" />
        文字封面 · {post.source}
      </span>
    </div>
  )
}

export function PostCard({ post, onOpen, index = 0 }: PostCardProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const showImage = Boolean(post.cover) && !imageFailed
  const aspect = coverAspect(post)

  return (
    <button
      type="button"
      onClick={() => onOpen(post)}
      className="card-enter group block w-full text-left outline-none"
      style={{ animationDelay: `${Math.min(index * 28, 224)}ms` }}
      aria-haspopup="dialog"
    >
      <div
        className="relative overflow-hidden rounded-[12px] bg-[#f4f4f4] shadow-[0_1px_2px_rgba(0,0,0,.025)] transition-shadow duration-300 group-hover:shadow-[0_12px_28px_rgba(0,0,0,.09)] lg:rounded-[16px]"
        style={{
          aspectRatio: `1 / ${aspect}`,
          background: gradientFor(post),
        }}
      >
        {showImage ? (
          <>
            <TextCover post={post} />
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
        <span className="pointer-events-none absolute right-2.5 bottom-2.5 flex translate-y-1 items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[10px] font-medium text-white opacity-0 backdrop-blur transition duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          打开文章
          <ArrowUpRight className="size-3" />
        </span>
      </div>
      <div className="px-3 py-3">
        <h2 className="mb-2 line-clamp-2 text-[14px] leading-[1.4] font-medium tracking-[-0.01em] text-[#333]">
          {post.title}
        </h2>
        <div className="flex min-w-0 items-center text-[12px] leading-[1.15] text-black/65">
          <SourceAvatar
            name={post.source}
            icon={post.sourceIcon}
            sourceUrl={post.sourceUrl || post.url}
            className="mr-1.5 size-5 border border-black/[0.06] text-[9px]"
          />
          <span className="min-w-0 truncate">{post.source}</span>
          <span className="ml-auto flex shrink-0 items-center gap-1 pl-3 tabular-nums">
            <Clock3 className="size-3.5" strokeWidth={1.6} />
            {relativeTimeFrom(post.publishedAt, post.time)}
          </span>
        </div>
      </div>
    </button>
  )
}
