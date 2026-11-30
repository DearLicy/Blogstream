import { useEffect, useMemo, useRef, useState } from "react"
import { SearchX } from "lucide-react"
import type { Post } from "@/data/posts"
import { PostCard } from "./PostCard"

const BATCH_SIZE = 24

type MasonryFeedProps = {
  posts: Post[]
  onOpen: (post: Post) => void
  query?: string
  meta?: string
}

function columnCountFor(width: number, gap: number) {
  if (width < 560) return 2
  const targetCardWidth = 220
  return Math.max(
    2,
    Math.min(9, Math.round((width + gap) / (targetCardWidth + gap)))
  )
}

function estimatedHeight(post: Post, columnWidth: number) {
  const ratio = post.cover
    ? Math.min(1.38, Math.max(0.64, post.cover.height / post.cover.width))
    : 0.82
  return columnWidth * ratio + 84
}

export function MasonryFeed({
  posts,
  onOpen,
  query = "",
  meta,
}: MasonryFeedProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width))
    )
    observer.observe(root)
    setWidth(Math.floor(root.getBoundingClientRect().width))
    return () => observer.disconnect()
  }, [])

  const gap = width < 560 ? 12 : width < 1200 ? 24 : 32
  const visiblePosts = posts.slice(0, visibleCount)
  const hasMore = visiblePosts.length < posts.length

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisibleCount((count) => Math.min(count + BATCH_SIZE, posts.length))
        }
      },
      { rootMargin: "0px" }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [posts.length])

  const columns = useMemo(() => {
    const count = columnCountFor(width, gap)
    const columnWidth = width > 0 ? (width - gap * (count - 1)) / count : 230
    const result: Post[][] = Array.from({ length: count }, () => [])
    const heights = Array.from({ length: count }, () => 0)

    for (const post of visiblePosts) {
      let shortest = 0
      for (let index = 1; index < heights.length; index += 1) {
        if (heights[index] < heights[shortest]) shortest = index
      }
      result[shortest].push(post)
      heights[shortest] += estimatedHeight(post, columnWidth) + gap
    }
    return result
  }, [visiblePosts, width, gap])

  if (posts.length === 0) {
    return (
      <div className="grid min-h-[42vh] place-items-center px-4 text-center">
        <div>
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#f6f6f6] text-[#666]">
            <SearchX className="size-5" />
          </span>
          <h2 className="mt-4 text-[15px] font-medium text-[#333]">
            没有找到相关内容
          </h2>
          <p className="mt-1 text-[12px] text-[#666]">
            {query ? `换个关键词试试，或者看看「发现」` : "这里还没有内容"}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div ref={rootRef} className="w-full">
      <div className="flex items-start" style={{ gap }}>
        {columns.map((column, index) => (
          <div
            key={index}
            className="flex min-w-0 flex-1 flex-col"
            style={{ gap }}
          >
            {column.map((post, postIndex) => (
              <PostCard
                key={post.id}
                post={post}
                onOpen={onOpen}
                index={postIndex}
              />
            ))}
          </div>
        ))}
      </div>
      <div
        ref={sentinelRef}
        className="flex flex-col items-center justify-center gap-1.5 pt-12 pb-20 text-[11px] text-[#666]"
      >
        {hasMore ? (
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] text-[#666] transition hover:bg-[#f7f7f7] hover:text-[#555]"
            onClick={() =>
              setVisibleCount((count) =>
                Math.min(count + BATCH_SIZE, posts.length)
              )
            }
          >
            <span className="size-3 animate-spin rounded-full border border-[#d5d5d5] border-t-[#ff4d4f]" />
            正在加载更多
          </button>
        ) : (
          <>
            <span>— 已经到底啦 —</span>
            {meta && <span className="text-[10px] text-[#666]">{meta}</span>}
          </>
        )}
      </div>
    </div>
  )
}
