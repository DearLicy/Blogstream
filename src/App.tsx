import { lazy, Suspense, useEffect, useMemo, useState } from "react"
import { Search } from "lucide-react"
import { AppHeader } from "@/components/AppHeader"
const AboutPanel = lazy(() =>
  import("@/components/AboutPanel").then((module) => ({
    default: module.AboutPanel,
  }))
)
import { ChannelTabs, type FeedFilters } from "@/components/ChannelTabs"
import { EmptyState } from "@/components/EmptyState"
import { FeedSkeleton } from "@/components/FeedSkeleton"
import { MasonryFeed } from "@/components/MasonryFeed"
import { MobileNav } from "@/components/MobileNav"
const PostDetail = lazy(() =>
  import("@/components/PostDetail").then((module) => ({
    default: module.PostDetail,
  }))
)
const CategoryView = lazy(() =>
  import("@/components/CategoryView").then((module) => ({
    default: module.CategoryView,
  }))
)
import { SideRail, type RailKey } from "@/components/SideRail"
import { useFeed } from "@/data/feed"
import { categories, type Category, type Post } from "@/data/posts"
import { issueUrl } from "@/data/site"

const railKeys: RailKey[] = ["discover", "latest", "categories", "about"]

function readActiveView(): RailKey {
  if (typeof window === "undefined") return "discover"
  const value = new URL(window.location.href).searchParams.get("view")
  return railKeys.includes(value as RailKey) ? (value as RailKey) : "discover"
}

function readCategory(): Category {
  if (typeof window === "undefined") return "推荐"
  const value = new URL(window.location.href).searchParams.get("tab")
  return categories.includes(value as Category) ? (value as Category) : "推荐"
}

function readFilters(): FeedFilters {
  if (typeof window === "undefined")
    return { withCover: false, longExcerpt: false }
  const params = new URL(window.location.href).searchParams
  return {
    withCover: params.get("cover") === "1",
    longExcerpt: params.get("long") === "1",
  }
}

function readQuery(): string {
  if (typeof window === "undefined") return ""
  return new URL(window.location.href).searchParams.get("q") ?? ""
}

function LazyFallback() {
  return (
    <div className="grid min-h-[52vh] place-items-center px-4">
      <span
        className="size-5 animate-spin rounded-full border-2 border-[#e8e8e8] border-t-[#d92d3a]"
        aria-label="加载中"
      />
    </div>
  )
}

function DetailFallback() {
  return (
    <div
      className="fixed inset-0 z-40 grid place-items-center bg-black/10"
      role="status"
      aria-label="正在打开文章"
    >
      <span className="size-6 animate-spin rounded-full border-2 border-white/40 border-t-white" />
    </div>
  )
}

export default function App() {
  const [activeView, setActiveView] = useState<RailKey>(readActiveView)
  const [category, setCategory] = useState<Category>(readCategory)
  const [query, setQuery] = useState(readQuery)
  const [filters, setFilters] = useState<FeedFilters>(readFilters)
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    typeof window === "undefined"
      ? null
      : new URL(window.location.href).searchParams.get("p")
  )
  const { posts: feedPosts, feedLabel, loading, meta } = useFeed()
  const selected = useMemo(
    () =>
      selectedId
        ? (feedPosts.find((post) => post.id === selectedId) ?? null)
        : null,
    [feedPosts, selectedId]
  )

  useEffect(() => {
    const url = new URL(window.location.href)
    if (activeView === "discover" && category === "推荐") {
      url.searchParams.delete("view")
      url.searchParams.delete("tab")
    } else if (activeView === "discover") {
      url.searchParams.delete("view")
      url.searchParams.set("tab", category)
    } else {
      url.searchParams.set("view", activeView)
      if (activeView === "categories") url.searchParams.set("tab", category)
      else url.searchParams.delete("tab")
    }
    window.history.replaceState(window.history.state, "", url)
  }, [activeView, category])

  useEffect(() => {
    const url = new URL(window.location.href)
    if (filters.withCover) url.searchParams.set("cover", "1")
    else url.searchParams.delete("cover")
    if (filters.longExcerpt) url.searchParams.set("long", "1")
    else url.searchParams.delete("long")
    window.history.replaceState(window.history.state, "", url)
  }, [filters])

  useEffect(() => {
    const url = new URL(window.location.href)
    if (query.trim()) url.searchParams.set("q", query)
    else url.searchParams.delete("q")
    window.history.replaceState(window.history.state, "", url)
  }, [query])

  useEffect(() => {
    function onPopState() {
      const url = new URL(window.location.href)
      setSelectedId(url.searchParams.get("p"))
      setQuery(url.searchParams.get("q") ?? "")
      const view = url.searchParams.get("view")
      setActiveView(
        railKeys.includes(view as RailKey) ? (view as RailKey) : "discover"
      )
      const tab = url.searchParams.get("tab")
      setCategory(
        categories.includes(tab as Category) ? (tab as Category) : "推荐"
      )
      setFilters({
        withCover: url.searchParams.get("cover") === "1",
        longExcerpt: url.searchParams.get("long") === "1",
      })
    }

    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [activeView, category, query, filters])

  function openPost(post: Post, replace = false) {
    setSelectedId(post.id)
    const url = new URL(window.location.href)
    url.searchParams.set("p", post.id)
    const state = { ...(window.history.state || {}), blogstreamDetail: true }
    if (replace) window.history.replaceState(state, "", url)
    else window.history.pushState(state, "", url)
  }

  function closePost() {
    const url = new URL(window.location.href)
    url.searchParams.delete("p")
    if (window.history.state?.blogstreamDetail) {
      window.history.back()
      return
    }
    window.history.replaceState(window.history.state, "", url)
    setSelectedId(null)
  }

  const unavailableSources = useMemo(
    () => [...new Set([...meta.failedSources, ...meta.staleSources])],
    [meta.failedSources, meta.staleSources]
  )

  const visiblePosts = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    let result = feedPosts.filter((post) => {
      if (filters.withCover && !post.cover) return false
      if (filters.longExcerpt && [...post.excerpt].length < 80) return false
      if (!needle) return category === "推荐" || post.category === category
      return [post.title, post.excerpt, post.source, post.author, ...post.tags]
        .join(" ")
        .toLocaleLowerCase()
        .includes(needle)
    })

    if (activeView === "latest") {
      result = [...result].sort(
        (a, b) =>
          (b.publishedAt ?? 0) - (a.publishedAt ?? 0) ||
          a.title.localeCompare(b.title)
      )
    }
    return result
  }, [activeView, category, feedPosts, filters, query])

  function pushView(next: RailKey, nextCategory: Category) {
    const url = new URL(window.location.href)
    if (next === "discover" && nextCategory === "推荐") {
      url.searchParams.delete("view")
      url.searchParams.delete("tab")
    } else if (next === "discover") {
      url.searchParams.delete("view")
      url.searchParams.set("tab", nextCategory)
    } else {
      url.searchParams.set("view", next)
      if (next === "categories") url.searchParams.set("tab", nextCategory)
      else url.searchParams.delete("tab")
    }
    window.history.pushState(
      { ...(window.history.state || {}), blogstreamView: true },
      "",
      url
    )
  }

  function browseTag(tag: string) {
    const url = new URL(window.location.href)
    url.searchParams.delete("p")
    url.searchParams.set("q", tag)
    const state = { ...(window.history.state || {}) }
    delete state.blogstreamDetail
    window.history.replaceState(state, "", url)
    setSelectedId(null)
    setActiveView("discover")
    setCategory("推荐")
    setQuery(tag)
  }

  function browseCategory(next: Category) {
    const url = new URL(window.location.href)
    url.searchParams.delete("p")
    url.searchParams.delete("q")
    url.searchParams.delete("view")
    url.searchParams.set("tab", next)
    const state = { ...(window.history.state || {}) }
    delete state.blogstreamDetail
    window.history.replaceState(state, "", url)
    setSelectedId(null)
    setActiveView("discover")
    setCategory(next)
    setQuery("")
  }

  function changeView(next: RailKey) {
    if (next === activeView) {
      setQuery("")
      if (next === "discover" || next === "latest") setCategory("推荐")
      window.scrollTo({ top: 0 })
      return
    }
    const nextCategory: Category =
      next === "discover" || next === "latest" ? "推荐" : category
    pushView(next, nextCategory)
    setActiveView(next)
    setQuery("")
    setCategory(nextCategory)
  }

  function openSubmit() {
    window.open(issueUrl("rss-submission.yml"), "_blank", "noopener,noreferrer")
  }

  function openFeedback() {
    window.open(issueUrl("feedback.yml"), "_blank", "noopener,noreferrer")
  }

  const related = selected
    ? feedPosts
        .filter(
          (post) =>
            post.id !== selected.id &&
            (post.category === selected.category ||
              post.source === selected.source)
        )
        .slice(0, 3)
    : []

  const showTabs = activeView !== "about" && !query
  const title = query
    ? `搜索「${query.trim()}」 · ${visiblePosts.length} 篇`
    : activeView === "latest"
      ? "最新收录"
      : ""

  return (
    <div className="min-h-dvh bg-white text-[#202020]">
      <a
        href="#main-content"
        className="sr-only fixed top-3 left-3 z-[100] rounded-full bg-[#d92d3a] px-4 py-2 text-[12px] font-medium text-white focus:not-sr-only"
      >
        跳到主要内容
      </a>
      <AppHeader
        query={query}
        onQueryChange={setQuery}
        onOpenFeedback={openFeedback}
        onOpenAbout={() => changeView("about")}
      />
      <SideRail
        active={activeView}
        onChange={changeView}
        onOpenSubmit={openSubmit}
      />

      <main
        id="main-content"
        className="min-h-dvh bg-white pt-[72px] pb-[72px] lg:ml-[164px] lg:pt-[154px] lg:pr-6 lg:pb-10 lg:pl-6 xl:pr-8 xl:pl-8"
      >
        <h1 className="sr-only">博流 · 发现独立博客</h1>
        <Suspense fallback={<LazyFallback />}>
          {activeView === "about" ? (
            <AboutPanel status={meta} />
          ) : activeView === "categories" ? (
            <CategoryView
              posts={feedPosts}
              onSelect={(next) => {
                pushView("discover", next)
                setActiveView("discover")
                setQuery("")
                setCategory(next)
              }}
            />
          ) : (
            <div className="w-full px-3 md:px-6 lg:px-0">
              <div className="feed-toolbar sticky top-[72px] z-20 -mx-3 flex min-h-16 shrink-0 items-center bg-white/95 px-3 backdrop-blur-xl md:-mx-6 md:px-6 lg:top-[122px] lg:mx-0 lg:px-0">
                {showTabs ? (
                  <ChannelTabs
                    value={category}
                    onChange={(next) => {
                      pushView("discover", next)
                      setActiveView("discover")
                      setCategory(next)
                    }}
                    filters={filters}
                    onFiltersChange={setFilters}
                  />
                ) : (
                  <div className="flex h-16 w-full items-center justify-between border-b border-[#f4f4f4]">
                    <div className="flex min-w-0 items-center gap-2">
                      {query && (
                        <Search className="size-4 shrink-0 text-[#666]" />
                      )}
                      <h1 className="truncate text-[14px] font-medium text-[#333] md:text-[15px]">
                        {title}
                      </h1>
                    </div>
                    {query && (
                      <button
                        type="button"
                        className="shrink-0 text-[11px] text-[#c92a37]"
                        onClick={() => setQuery("")}
                      >
                        清除
                      </button>
                    )}
                  </div>
                )}
              </div>

              {!loading && meta.fallback && (
                <div className="mb-2 flex items-center gap-2 rounded-[10px] bg-[#fff7e8] px-3 py-2 text-[11px] text-[#a56a16]">
                  <span className="size-1.5 rounded-full bg-[#d9982d]" />
                  暂时无法获取最新内容，正在显示示例文章
                </div>
              )}

              {!loading && !meta.fallback && unavailableSources.length > 0 && (
                <div className="mb-2 flex items-center gap-2 rounded-[10px] bg-[#fff7e8] px-3 py-2 text-[11px] text-[#a56a16]">
                  <span className="size-1.5 rounded-full bg-[#d9982d]" />
                  {unavailableSources.join("、")} 暂时没有更新
                </div>
              )}

              <div>
                {loading ? (
                  <FeedSkeleton />
                ) : visiblePosts.length ? (
                  <MasonryFeed
                    key={`${activeView}-${category}-${query}-${filters.withCover}-${filters.longExcerpt}`}
                    posts={visiblePosts}
                    onOpen={openPost}
                    query={query}
                    meta={loading ? "正在加载内容…" : feedLabel}
                  />
                ) : (
                  <EmptyState
                    view={activeView}
                    search={query}
                    filtered={filters.withCover || filters.longExcerpt}
                    onDiscover={() => {
                      setQuery("")
                      setActiveView("discover")
                      setCategory("推荐")
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </Suspense>
      </main>

      <MobileNav
        active={activeView}
        onChange={changeView}
        onOpenSubmit={openSubmit}
      />
      <Suspense fallback={<DetailFallback />}>
        {selected && (
          <PostDetail
            key={selected.id}
            post={selected}
            onClose={closePost}
            onSelectRelated={(post) => openPost(post, true)}
            related={related}
            onSelectTag={browseTag}
            onSelectCategory={(category) =>
              browseCategory(category as Category)
            }
          />
        )}
      </Suspense>
      <div className="sr-only" aria-live="polite">
        {visiblePosts.length} 篇文章
      </div>
    </div>
  )
}
