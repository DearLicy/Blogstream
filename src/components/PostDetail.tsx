import { useEffect, useState } from "react"
import { Clock3, ExternalLink, Globe2, ImageOff, Share2, X } from "lucide-react"
import type { Post } from "@/data/posts"
import { Button } from "@/components/ui/button"
import { SourceAvatar } from "@/components/SourceAvatar"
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
  onClose: () => void
  onSelectRelated: (post: Post) => void
  related: Post[]
  onSelectTag: (tag: string) => void
  onSelectCategory: (category: string) => void
}

export function PostDetail({
  post,
  onClose,
  onSelectRelated,
  related,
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
            className="post-detail-media relative min-h-0 overflow-hidden"
            style={{ background: gradientFor(post) }}
          >
            {showImage ? (
              <img
                src={post.cover?.url}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div
                className="absolute inset-0 flex flex-col justify-between p-[9%] text-[#463737]"
                aria-hidden="true"
              >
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
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/20 to-transparent" />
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
              <SourceAvatar
                name={post.source}
                icon={post.sourceIcon}
                sourceUrl={sourceUrl}
                className="size-10 border border-black/[0.06] text-[12px]"
              />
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
            </div>

            <ScrollArea className="min-h-0 flex-1">
              <div className="detail-reveal px-5 pt-5 pb-7 md:px-7 md:pt-6">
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

                <section
                  className="mt-5 rounded-[16px] bg-[#f7f7f7] p-4"
                  aria-label="关于作者"
                >
                  <div className="flex items-center gap-3">
                    <SourceAvatar
                      name={post.source}
                      icon={post.sourceIcon}
                      sourceUrl={sourceUrl}
                      className="size-11 border border-black/[0.06] text-[13px]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-[#333]">
                        {post.source}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#666]">
                        {[kindLabel || "独立博客", directories.join(" · ")]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <a
                      href={sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`访问 ${post.source}`}
                      className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-[#666] shadow-[0_1px_4px_rgba(0,0,0,.04)] transition hover:text-[#222]"
                    >
                      <Globe2 className="size-4" />
                    </a>
                  </div>
                  <p className="mt-3 text-[12px] leading-[1.7] text-[#666]">
                    这篇文章来自 {articleHost}。想读完整内容，或看看作者近期的其他文章，可以前往原作者博客。
                  </p>
                  <div className="mt-3 flex gap-2">
                    <a
                      href={sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#e7e7e7] bg-white text-[12px] text-[#555] transition hover:border-[#d9d9d9] hover:text-[#222]"
                    >
                      访问博客
                      <ExternalLink className="size-3" />
                    </a>
                    <a
                      href={post.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#d92d3a] text-[12px] font-medium text-white transition hover:bg-[#b82431]"
                    >
                      阅读原文
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                  <p className="mt-3 text-[10px] leading-[1.6] text-[#666]">
                    内容版权归原作者所有
                  </p>
                </section>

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
                          <span
                            className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-[10px] text-[14px] font-semibold text-[#5d4d4d]/45"
                            style={{ background: gradientFor(item) }}
                            aria-hidden="true"
                          >
                            {item.title[0]}
                            {item.cover && (
                              <img
                                src={item.cover.url}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="absolute inset-0 h-full w-full object-cover"
                                onError={(event) => {
                                  event.currentTarget.style.display = "none"
                                }}
                              />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="line-clamp-2 block text-[12px] leading-[1.45] font-medium text-[#444]">
                              {item.title}
                            </span>
                            <span className="mt-1 block text-[10px] text-[#666]">
                              {item.source} ·{" "}
                              {relativeTimeFrom(item.publishedAt, item.time)}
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
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="grid size-10 shrink-0 place-items-center rounded-full border border-[#ececec] text-[#666] transition hover:text-[#222]"
                  aria-label="访问作者博客"
                >
                  <Globe2 className="size-4" />
                </a>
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
                  className="ml-auto inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#d92d3a] px-4 text-[12px] font-medium text-white transition hover:bg-[#b82431] md:max-w-[230px]"
                >
                  阅读原文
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
