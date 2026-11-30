import { useEffect, useState } from "react"
import {
  Bookmark,
  Clock3,
  ExternalLink,
  ImageOff,
  MessageCircle,
  Rss,
  Share2,
  X,
} from "lucide-react"
import { cn } from "cn"
import type { Post } from "@/data/posts"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { gradientFor, relativeTimeFrom } from "@/lib/visual"

type PostDetailProps = {
  post: Post
  saved: boolean
  onToggleSave: (id: string) => void
  onClose: () => void
  onSelectRelated: (post: Post) => void
  related: Post[]
  following: boolean
  onToggleFollow: (sourceKey: string) => void
  onSelectTag: (tag: string) => void
  onSelectCategory: (category: string) => void
}

export function PostDetail({
  post,
  saved,
  onToggleSave,
  onClose,
  onSelectRelated,
  related,
  following,
  onToggleFollow,
  onSelectTag,
  onSelectCategory,
}: PostDetailProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const [shared, setShared] = useState(false)
  const [, setMinuteTick] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(
      () => setMinuteTick((tick) => tick + 1),
      60_000
    )
    return () => window.clearInterval(timer)
  }, [])
  const showImage = Boolean(post.cover) && !imageFailed
  const articleHost = new URL(post.url).hostname.replace(/^www\./, "")
  const sourceUrl = post.sourceUrl || new URL(post.url).origin
  const kindLabel =
    {
      news: "资讯",
      newsletter: "周刊",
      podcast: "播客",
      video: "视频",
      forum: "论坛",
      other: "订阅",
    }[post.sourceKind || ""] || ""
  const directoryLabels: Record<string, string> = {
    travellings: "开往",
    independent: "中文独立博客列表",
    config: "自选订阅",
  }
  const directories = (post.directories || [])
    .map((key) => directoryLabels[key])
    .filter(Boolean)
  async function share() {
    const shareData = {
      title: post.title,
      text: post.excerpt,
      url: post.url,
    }
    try {
      if (navigator.share) {
        await navigator.share(shareData)
      } else {
        await navigator.clipboard.writeText(post.url)
        setShared(true)
        window.setTimeout(() => setShared(false), 1600)
      }
    } catch {
      // The user cancelled the native share sheet.
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="post-dialog"
        aria-describedby={undefined}
      >
        <button
          type="button"
          className="post-detail-close"
          onClick={onClose}
          aria-label="返回"
        >
          <X className="size-[18px]" strokeWidth={2} />
        </button>
        <div className="post-detail-shell">
          <div
            className="post-detail-media relative min-h-0 overflow-hidden bg-[#f4f4f4]"
            style={{ background: showImage ? undefined : gradientFor(post) }}
          >
            {showImage ? (
              <img
                src={post.cover?.url}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col justify-between p-[9%] text-[#463737]">
                <span className="font-serif text-[64px] leading-none opacity-25">
                  “
                </span>
                <p className="line-clamp-[12] max-w-[720px] text-[22px] leading-[1.65] font-medium tracking-[-0.03em] md:text-[28px]">
                  {post.excerpt}
                </p>
                <div className="flex items-center gap-2 text-[12px] font-medium opacity-50">
                  <ImageOff className="size-4" />
                  文字封面 · {post.source}
                </div>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/20 to-transparent" />
            <button
              type="button"
              onClick={() => onSelectCategory(post.category)}
              className="absolute bottom-5 left-5 rounded-full bg-black/45 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur transition hover:bg-black/60"
            >
              {post.category}
            </button>
          </div>

          <div className="post-detail-info flex min-h-0 flex-col bg-white">
            <div className="flex shrink-0 items-center gap-3 border-b border-[#f2f2f2] px-5 py-4 md:px-7">
              <Avatar className="size-10 rounded-full border border-black/[0.06]">
                <AvatarFallback className="bg-[#f2f2f2] text-[12px] font-medium text-[#666]">
                  {post.authorInitial}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="truncate text-[16px] leading-[1.25] text-black/80">
                    {post.source}
                  </div>
                  {kindLabel && (
                    <span className="shrink-0 rounded-full bg-[#fff0f0] px-2 py-0.5 text-[10px] font-medium text-[#c92a37]">
                      {kindLabel}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[12px] text-[#666]">
                  <span className="truncate">{post.author}</span>
                  <span className="text-[#c4c4c4]">·</span>
                  <Clock3 className="size-3 shrink-0" />
                  {relativeTimeFrom(post.publishedAt, post.time)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleFollow(post.sourceKey)}
                className={cn(
                  "ml-auto h-8 shrink-0 rounded-full border px-4 text-[13px] font-medium transition",
                  following
                    ? "border-[#e5e5e5] bg-white text-[#666] hover:border-[#d6d6d6]"
                    : "border-[#e33b47] bg-white text-[#d92d3a] hover:bg-[#fff5f5]"
                )}
                aria-pressed={following}
              >
                {following ? "已关注" : "关注"}
              </button>
            </div>

            <ScrollArea className="min-h-0 flex-1">
              <div className="px-5 pt-5 pb-7 md:px-7 md:pt-6">
                <DialogTitle className="mb-2 text-left text-[18px] leading-[1.4] font-semibold text-[#333]">
                  {post.title}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  {post.excerpt}
                </DialogDescription>
                <p className="mt-3 text-[15px] leading-[1.75] whitespace-pre-wrap text-[#444]">
                  {post.excerpt}
                </p>

                <div className="mt-3 flex flex-wrap gap-x-2 gap-y-1">
                  {post.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onSelectTag(tag)}
                      className="text-[14px] leading-6 text-[#13386c] transition hover:underline"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>

                <div className="mt-5 rounded-[14px] border border-[#f0f0f0] p-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-[#f7f7f7] text-[#888]">
                      <Rss className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-medium text-[#3b3b3b]">
                        来自 {post.source}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-[#666]">
                        {post.author} · {articleHost}
                      </p>
                      {directories.length > 0 && (
                        <p className="mt-1 text-[10px] text-[#666]">
                          收录于 {directories.join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#e9e9e9] bg-white px-3 py-1.5 text-[11px] text-[#666] transition hover:border-[#ddd] hover:text-[#222]"
                    >
                      博客主页
                      <ExternalLink className="size-3" />
                    </a>
                    <a
                      href={post.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#e9e9e9] bg-white px-3 py-1.5 text-[11px] text-[#666] transition hover:border-[#ddd] hover:text-[#222]"
                    >
                      去原文讨论
                      <MessageCircle className="size-3" />
                    </a>
                  </div>
                  <p className="mt-3 text-[10px] leading-[1.6] text-[#666]">
                    本站不保存原文和评论，完整内容与互动留在原作者网站。
                  </p>
                </div>

                {related.length > 0 && (
                  <div className="mt-7 border-t border-[#f2f2f2] pt-5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-[12px] font-medium text-[#444]">
                        更多阅读
                      </h2>
                      <span className="text-[10px] text-[#666]">继续发现</span>
                    </div>
                    <div className="mt-3 space-y-2">
                      {related.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectRelated(item)}
                          className="flex w-full items-center gap-3 rounded-[12px] p-1.5 text-left transition hover:bg-[#f8f8f8]"
                        >
                          <span className="relative size-12 shrink-0 overflow-hidden rounded-[10px] bg-[#f1f1f1]">
                            {item.cover && (
                              <img
                                src={item.cover.url}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="line-clamp-2 block text-[12px] leading-[1.45] font-medium text-[#444]">
                              {item.title}
                            </span>
                            <span className="mt-1 block text-[10px] text-[#666]">
                              {item.source} · {item.time}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="shrink-0 border-t border-[#f2f2f2] bg-white px-5 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))] md:px-7">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => onToggleSave(post.id)}
                  className={cn(
                    "size-10 rounded-full border-[#ececec] text-[#666] shadow-none",
                    saved && "border-[#ffd6d6] bg-[#fff3f3] text-[#c92a37]"
                  )}
                  aria-label={saved ? "取消收藏" : "收藏"}
                >
                  <Bookmark className={cn("size-4", saved && "fill-current")} />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => void share()}
                  className="size-10 rounded-full border-[#ececec] text-[#666] shadow-none"
                  aria-label="分享"
                >
                  <Share2 className="size-4" />
                </Button>
                <a
                  href={post.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#d92d3a] px-4 text-[12px] font-medium text-white transition hover:bg-[#b82431] md:max-w-[210px]"
                >
                  打开原文
                  <ExternalLink className="size-3.5" />
                </a>
              </div>
              {shared && (
                <p className="mt-2 text-center text-[10px] text-[#c92a37]">
                  链接已复制
                </p>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
