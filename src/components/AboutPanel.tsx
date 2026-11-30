import { ArrowUpRight, Code2 as Github, Rss, Sparkles } from "lucide-react"
import type { FeedMeta } from "@/data/feed"
import { repositoryUrl } from "@/data/site"

type AboutPanelProps = {
  status: FeedMeta
}

export function AboutPanel({ status }: AboutPanelProps) {
  const updated = status.generatedAt
    ? new Intl.DateTimeFormat("zh-CN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(status.generatedAt))
    : "尚未生成"

  return (
    <div className="mx-auto max-w-[760px] px-2 py-8 md:py-14">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff0f0] px-3 py-1.5 text-[11px] font-medium text-[#c92a37]">
        <Sparkles className="size-3.5" />
        关于博流
      </span>
      <h1 className="mt-5 max-w-[620px] text-[30px] leading-[1.2] font-semibold tracking-[-0.055em] text-[#202020] md:text-[42px]">
        一个不替你决定的
        <br />
        独立博客发现流。
      </h1>
      <p className="mt-5 max-w-[580px] text-[14px] leading-[1.9] text-[#666] md:text-[15px]">
        从
        {status.directories.length
          ? ` ${status.directories.map((directory) => directory.name).join("、")} `
          : "博客目录"}
        同步独立博客，再沿着每篇博客自己的 RSS
        读取标题、摘要和封面地址。喜欢就打开原文，原作者的页面、排版和评论都留在原站。
      </p>
      {status.directories.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {status.directories.map((directory) => (
            <span
              key={directory.key}
              className="rounded-full border border-[#f0f0f0] bg-[#fafafa] px-2.5 py-1 text-[10px] text-[#666]"
            >
              {directory.name} · {directory.blogCount} 个博客
            </span>
          ))}
        </div>
      )}
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <div className="rounded-[18px] border border-[#f0f0f0] p-4">
          <Rss className="size-5 text-[#c92a37]" />
          <h2 className="mt-3 text-[14px] font-medium text-[#333]">
            目录 + RSS
          </h2>
          <p className="mt-1.5 text-[12px] leading-[1.7] text-[#666]">
            从博客目录出发，读取各站自己的 RSS；不下载图片，不复制原文。
          </p>
        </div>
        <div className="rounded-[18px] border border-[#f0f0f0] p-4">
          <Github className="size-5 text-[#333]" />
          <h2 className="mt-3 text-[14px] font-medium text-[#333]">
            GitHub 自动流
          </h2>
          <p className="mt-1.5 text-[12px] leading-[1.7] text-[#666]">
            投稿、校验、抓取和发布都交给 Issues 与 Actions。
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-[18px] border border-[#f0f0f0] p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[14px] font-medium text-[#333]">数据状态</h2>
          <span
            className={
              status.fallback
                ? "rounded-full bg-[#fff7e8] px-2 py-1 text-[10px] text-[#a56a16]"
                : "rounded-full bg-[#eef8ed] px-2 py-1 text-[10px] text-[#3f7a3c]"
            }
          >
            {status.fallback ? "演示数据" : "RSS 快照"}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <div className="rounded-[12px] bg-[#fafafa] px-2 py-2.5">
            <div className="text-[16px] font-semibold text-[#333] tabular-nums">
              {status.count}
            </div>
            <div className="mt-0.5 text-[10px] text-[#666]">文章</div>
          </div>
          <div className="rounded-[12px] bg-[#fafafa] px-2 py-2.5">
            <div className="text-[16px] font-semibold text-[#333] tabular-nums">
              {status.sourceCount}
            </div>
            <div className="mt-0.5 text-[10px] text-[#666]">来源</div>
          </div>
          <div className="rounded-[12px] bg-[#fafafa] px-2 py-2.5">
            <div className="text-[16px] font-semibold text-[#333] tabular-nums">
              {status.blogCount}
            </div>
            <div className="mt-0.5 text-[10px] text-[#666]">目录博客</div>
          </div>
          <div className="rounded-[12px] bg-[#fafafa] px-2 py-2.5">
            <div className="text-[16px] font-semibold text-[#333] tabular-nums">
              {status.feedCount}
            </div>
            <div className="mt-0.5 text-[10px] text-[#666]">已发现 RSS</div>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-[#666]">
          <span>本轮检查 {status.checkedFeeds} 个 RSS</span>
          <span>
            {status.failedFeeds > 0
              ? `${status.failedFeeds} 个暂时失败`
              : "本轮全部正常"}
          </span>
        </div>
        <p className="mt-2 px-1 text-[10px] text-[#666]">快照更新：{updated}</p>
        {status.staleSources.length > 0 && (
          <p className="mt-3 text-[10px] leading-[1.6] text-[#a56a16]">
            沿用上次快照：{status.staleSources.join("、")}
          </p>
        )}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <a
          href={repositoryUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#222] px-4 text-[12px] font-medium text-white transition hover:bg-black"
        >
          查看 GitHub 项目
          <ArrowUpRight className="size-3.5" />
        </a>
        <a
          href={`${repositoryUrl}/issues/new/choose`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-[#ebebeb] px-4 text-[12px] font-medium text-[#555] transition hover:bg-[#fafafa]"
        >
          投稿 RSS
          <ArrowUpRight className="size-3.5" />
        </a>
      </div>
    </div>
  )
}
