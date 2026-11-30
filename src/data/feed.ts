import { useEffect, useMemo, useState } from "react"
import { posts as mockPosts, type Category, type Post } from "./posts"

export type FeedMeta = {
  generatedAt: string | null
  sourceCount: number
  count: number
  blogCount: number
  feedCount: number
  directoryCount: number
  checkedFeeds: number
  failedFeeds: number
  directories: { key: string; name: string; blogCount: number }[]
  fallback: boolean
  failedSources: string[]
  staleSources: string[]
}

type FeedPayload = {
  generated_at?: string
  source_count?: number
  failed_sources?: unknown
  stale_sources?: unknown
  blog_count?: unknown
  feed_count?: unknown
  directory_count?: unknown
  checked_feeds?: unknown
  failed_feeds?: unknown
  directories?: unknown
  posts?: unknown
}

const validCategories = new Set<Category>([
  "推荐",
  "生活",
  "技术",
  "产品",
  "旅行",
  "阅读",
])

function normalizePost(value: unknown): Post | null {
  if (!value || typeof value !== "object") return null
  const item = value as Record<string, unknown>
  if (
    typeof item.id !== "string" ||
    typeof item.title !== "string" ||
    typeof item.url !== "string"
  )
    return null
  if (!/^https?:\/\//.test(item.url)) return null

  const category = validCategories.has(item.category as Category)
    ? (item.category as Category)
    : "生活"
  const rawCover =
    item.cover && typeof item.cover === "object"
      ? (item.cover as Record<string, unknown>)
      : null
  const cover =
    rawCover &&
    typeof rawCover.url === "string" &&
    /^https?:\/\//.test(rawCover.url)
      ? {
          url: rawCover.url,
          width: Number(rawCover.width) || 1200,
          height: Number(rawCover.height) || 900,
        }
      : undefined

  return {
    id: item.id,
    title: item.title,
    excerpt: typeof item.excerpt === "string" ? item.excerpt : "",
    url: item.url,
    source: typeof item.source === "string" ? item.source : "未知来源",
    sourceKey: typeof item.sourceKey === "string" ? item.sourceKey : "unknown",
    sourceUrl:
      typeof item.sourceUrl === "string" && /^https?:\/\//.test(item.sourceUrl)
        ? item.sourceUrl
        : undefined,
    sourceKind:
      typeof item.sourceKind === "string" ? item.sourceKind : undefined,
    sourceIcon:
      typeof item.sourceIcon === "string" &&
      /^https?:\/\//.test(item.sourceIcon)
        ? item.sourceIcon
        : typeof item.sourceUrl === "string" &&
            /^https?:\/\//.test(item.sourceUrl)
          ? new URL("/favicon.ico", item.sourceUrl).toString()
          : undefined,
    directories: Array.isArray(item.directories)
      ? item.directories.filter(
          (directory): directory is string => typeof directory === "string"
        )
      : [],
    author: typeof item.author === "string" ? item.author : "佚名",
    authorInitial:
      typeof item.authorInitial === "string" ? item.authorInitial : "佚",
    time: typeof item.time === "string" ? item.time : "时间未知",
    publishedAt: typeof item.publishedAt === "number" ? item.publishedAt : 0,
    category,
    tags: Array.isArray(item.tags)
      ? item.tags
          .filter((tag): tag is string => typeof tag === "string")
          .slice(0, 4)
      : [],
    cover,
    heat: typeof item.heat === "number" ? item.heat : 60,
  }
}

export function useFeed() {
  const [posts, setPosts] = useState<Post[]>([])
  const [meta, setMeta] = useState<FeedMeta>({
    generatedAt: null,
    sourceCount: 0,
    count: 0,
    blogCount: 0,
    feedCount: 0,
    directoryCount: 0,
    checkedFeeds: 0,
    failedFeeds: 0,
    directories: [],
    fallback: false,
    failedSources: [],
    staleSources: [],
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    fetch(`${import.meta.env.BASE_URL}data/latest.json`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return (await response.json()) as FeedPayload
      })
      .then((payload) => {
        if (!active) return
        const normalized = Array.isArray(payload.posts)
          ? payload.posts
              .map(normalizePost)
              .filter((post): post is Post => Boolean(post))
          : []
        if (!normalized.length) throw new Error("empty feed")
        setPosts(normalized)
        setMeta({
          generatedAt:
            typeof payload.generated_at === "string"
              ? payload.generated_at
              : null,
          sourceCount:
            typeof payload.source_count === "number" ? payload.source_count : 0,
          count: normalized.length,
          blogCount:
            typeof payload.blog_count === "number" ? payload.blog_count : 0,
          feedCount:
            typeof payload.feed_count === "number" ? payload.feed_count : 0,
          directoryCount:
            typeof payload.directory_count === "number"
              ? payload.directory_count
              : 0,
          checkedFeeds:
            typeof payload.checked_feeds === "number"
              ? payload.checked_feeds
              : 0,
          failedFeeds:
            typeof payload.failed_feeds === "number" ? payload.failed_feeds : 0,
          directories: Array.isArray(payload.directories)
            ? payload.directories
                .filter(
                  (directory): directory is Record<string, unknown> =>
                    Boolean(directory) && typeof directory === "object"
                )
                .map((directory) => ({
                  key:
                    typeof directory.key === "string"
                      ? directory.key
                      : "unknown",
                  name:
                    typeof directory.name === "string"
                      ? directory.name
                      : "博客目录",
                  blogCount:
                    typeof directory.blogCount === "number"
                      ? directory.blogCount
                      : 0,
                }))
            : [],
          fallback: false,
          failedSources: Array.isArray(payload.failed_sources)
            ? payload.failed_sources.filter(
                (source): source is string => typeof source === "string"
              )
            : [],
          staleSources: Array.isArray(payload.stale_sources)
            ? payload.stale_sources.filter(
                (source): source is string => typeof source === "string"
              )
            : [],
        })
      })
      .catch((error: unknown) => {
        if (
          !active ||
          (error instanceof DOMException && error.name === "AbortError")
        )
          return
        setPosts(mockPosts)
        setMeta((current) => ({
          ...current,
          fallback: true,
          count: mockPosts.length,
          failedSources: [],
          staleSources: [],
        }))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const feedLabel = useMemo(() => {
    if (meta.fallback) return "演示数据"
    const time = meta.generatedAt
      ? new Intl.DateTimeFormat("zh-CN", {
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(meta.generatedAt))
      : ""
    return `${meta.count} 篇 · 来自 ${meta.sourceCount} 个博客${time ? ` · ${time} 更新` : ""}`
  }, [meta])

  return { posts, meta, loading, feedLabel }
}
