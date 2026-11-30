import { useEffect, useState } from 'react'
import { ArrowUpRight, Bookmark, Clock3, Info, Rss, Sparkles } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { PostCard } from './PostCard'
import type { Post } from '@/data/posts'
import { gradientFor, relativeTimeFrom } from '@/lib/visual'

type ProfileViewProps = {
  savedPosts: Post[]
  historyPosts: Post[]
  sourceCount: number
  onOpen: (post: Post) => void
  onGoDiscover: () => void
  onGoAbout: () => void
  onClearHistory: () => void
  followingSources: Array<{ key: string; name: string }>
  onToggleFollow: (sourceKey: string) => void
}

export function ProfileView({
  savedPosts,
  historyPosts,
  sourceCount,
  onOpen,
  onGoDiscover,
  onGoAbout,
  onClearHistory,
  followingSources,
  onToggleFollow,
}: ProfileViewProps) {
  const [, setMinuteTick] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => setMinuteTick((tick) => tick + 1), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const stats = [
    { label: '收藏', value: savedPosts.length, icon: Bookmark },
    { label: '浏览', value: historyPosts.length, icon: Clock3 },
    { label: '来源', value: sourceCount, icon: Rss },
  ]

  return (
    <div className="mx-auto w-full max-w-[860px] px-4 py-7 md:px-7 md:py-10">
      <section className="flex items-center gap-4">
        <Avatar className="size-16 rounded-[20px] md:size-20">
          <AvatarFallback className="bg-[#fff0f0] text-[24px] font-semibold text-[#c92a37] md:text-[30px]">
            我
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[23px] font-semibold tracking-[-0.04em] text-[#222] md:text-[28px]">我的</h1>
            <span className="rounded-full bg-[#f5f5f5] px-2 py-1 text-[10px] text-[#666]">本地</span>
          </div>
          <p className="mt-1 text-[12px] leading-[1.7] text-[#666] md:text-[13px]">
            收藏、浏览和阅读偏好只保存在这台浏览器。
          </p>
        </div>
      </section>

      <section className="mt-6 grid grid-cols-3 gap-2 rounded-[18px] border border-[#f0f0f0] bg-[#fafafa] p-3 md:gap-3 md:p-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-[13px] bg-white px-3 py-3 text-center md:py-4">
            <Icon className="mx-auto size-4 text-[#666]" strokeWidth={1.7} />
            <div className="mt-2 text-[18px] font-semibold tabular-nums text-[#333]">{value}</div>
            <div className="mt-0.5 text-[10px] text-[#666]">{label}</div>
          </div>
        ))}
      </section>

      {followingSources.length > 0 && (
        <section className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-medium text-[#555]">关注来源</h2>
            <span className="text-[10px] text-[#666]">{followingSources.length} 个</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {followingSources.map((source) => (
              <button
                key={source.key}
                type="button"
                onClick={() => onToggleFollow(source.key)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#ffe0e0] bg-[#fff7f7] px-3 py-1.5 text-[11px] text-[#c92a37] transition hover:bg-[#fff0f0]"
                title={`取消关注 ${source.name}`}
              >
                {source.name}
                <span className="text-[13px] leading-none text-[#b84b50]">×</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-[15px] font-medium text-[#333]">我的收藏</h2>
            <p className="mt-1 text-[11px] text-[#666]">在详情里点收藏，文章会留在这里</p>
          </div>
          {savedPosts.length > 0 && (
            <button type="button" onClick={onGoDiscover} className="text-[11px] text-[#c92a37]">
              继续发现
            </button>
          )}
        </div>
        {savedPosts.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
            {savedPosts.slice(0, 6).map((post) => (
              <PostCard key={post.id} post={post} onOpen={onOpen} saved />
            ))}
          </div>
        ) : (
          <div className="mt-4 flex items-center justify-between rounded-[16px] border border-dashed border-[#e8e8e8] px-4 py-5">
            <div>
              <p className="text-[12px] text-[#666]">还没有收藏</p>
              <p className="mt-1 text-[10px] text-[#666]">从详情页收藏感兴趣的文章</p>
            </div>
            <Button variant="ghost" size="sm" className="rounded-full text-[11px] text-[#c92a37]" onClick={onGoDiscover}>
              去发现
            </Button>
          </div>
        )}
      </section>

      <section className="mt-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-medium text-[#333]">最近浏览</h2>
            <p className="mt-1 text-[11px] text-[#666]">最多保留最近 100 篇</p>
          </div>
          {historyPosts.length > 0 && (
            <button type="button" onClick={onClearHistory} className="text-[10px] text-[#666] transition hover:text-[#c92a37]">
              清空
            </button>
          )}
        </div>
        {historyPosts.length > 0 ? (
          <div className="mt-3 divide-y divide-[#f3f3f3] rounded-[16px] border border-[#f0f0f0] bg-white px-3">
            {historyPosts.slice(0, 6).map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpen(post)}
                className="flex w-full items-center gap-3 py-3 text-left transition hover:opacity-75"
              >
                <span
                  className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[11px] bg-[#f4f4f4]"
                  style={{ background: post.cover ? undefined : gradientFor(post) }}
                >
                  {post.cover && <img src={post.cover.url} alt="" className="h-full w-full object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 block text-[12px] font-medium leading-[1.45] text-[#444]">{post.title}</span>
                  <span className="mt-1 flex items-center gap-1 text-[10px] text-[#666]">
                    <Clock3 className="size-3" />
                    {post.source} · {relativeTimeFrom(post.publishedAt, post.time)}
                  </span>
                </span>
                <ArrowUpRight className="size-3.5 shrink-0 text-[#666]" />
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-3 rounded-[16px] border border-dashed border-[#e8e8e8] px-4 py-5">
            <Sparkles className="size-4 text-[#666]" />
            <p className="text-[11px] text-[#666]">打开一篇文章后，会在这里留下浏览记录</p>
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={onGoAbout}
        className="mt-8 inline-flex items-center gap-2 rounded-full border border-[#ebebeb] px-4 py-2 text-[11px] text-[#666] transition hover:bg-[#fafafa] hover:text-[#333]"
      >
        <Info className="size-3.5" />
        关于博流
      </button>
    </div>
  )
}
