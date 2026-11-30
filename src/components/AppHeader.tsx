import { useEffect, useState } from "react"
import { Menu, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Brand } from "./Brand"

type AppHeaderProps = {
  query: string
  onQueryChange: (value: string) => void
  onOpenFeedback: () => void
  onOpenAbout: () => void
}

export function AppHeader({
  query,
  onQueryChange,
  onOpenFeedback,
  onOpenAbout,
}: AppHeaderProps) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        !document.querySelector('[data-slot="dialog-content"]')
      ) {
        setMobileSearchOpen(false)
        setMenuOpen(false)
        return
      }
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, [contenteditable="true"]')) return
      if (document.querySelector('[data-slot="dialog-content"]')) return
      const shortcut =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k"
      if (!shortcut && event.key !== "/") return
      event.preventDefault()
      if (window.matchMedia("(min-width: 1024px)").matches) {
        document.getElementById("desktop-search")?.focus()
      } else if (window.matchMedia("(min-width: 768px)").matches) {
        document.getElementById("tablet-search")?.focus()
      } else {
        setMobileSearchOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  useEffect(() => {
    if (!mobileSearchOpen) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [mobileSearchOpen])

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 right-0 left-[164px] z-20 hidden h-[122px] bg-white/95 backdrop-blur-xl lg:block"
      />
      <header className="fixed inset-x-0 top-0 z-40 flex h-[72px] items-center justify-between bg-white/95 px-4 backdrop-blur-xl md:pl-6 lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <Brand compact />
        </div>
        <div className="absolute left-1/2 hidden h-10 w-[472px] max-w-[calc(100%_-_280px)] -translate-x-1/2 items-center rounded-full bg-black/[0.03] px-3 md:flex lg:hidden">
          <Search className="mr-2 size-4 shrink-0 text-[#666]" />
          <Input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="搜索文章或博客"
            aria-label="搜索文章或博客"
            id="tablet-search"
            className="h-full flex-1 rounded-none border-0 bg-transparent px-0 text-[14px] shadow-none placeholder:text-[#666] focus-visible:ring-0"
          />
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="inline-flex size-10 rounded-full text-[#444] md:hidden"
            onClick={() => setMobileSearchOpen(true)}
            aria-label="搜索"
          >
            <Search className="size-6" strokeWidth={1.8} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-10 rounded-full text-[#444]"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="更多"
            aria-expanded={menuOpen}
            aria-controls="mobile-more-menu"
            aria-haspopup="menu"
          >
            <Menu className="size-6" strokeWidth={1.8} />
          </Button>
        </div>
      </header>

      <div
        role="search"
        aria-label="站内搜索"
        className="pointer-events-none fixed top-16 right-0 left-[164px] z-30 hidden justify-center lg:flex"
      >
        <div className="pointer-events-auto flex h-[58px] w-full max-w-[920px] items-center rounded-full bg-black/[0.03] px-4 transition-colors focus-within:bg-black/[0.045]">
          <Search
            className="mr-3 size-[18px] shrink-0 text-[#666]"
            strokeWidth={1.8}
          />
          <Input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="搜索文章、博客或话题"
            aria-label="搜索文章、博客或话题"
            id="desktop-search"
            className="h-full flex-1 rounded-none border-0 bg-transparent px-0 text-[15px] text-[#333] shadow-none placeholder:text-[#666] focus-visible:ring-0"
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              className="grid size-7 place-items-center rounded-full text-[#666] transition hover:bg-[#f5f5f5] hover:text-[#333]"
              aria-label="清空搜索"
            >
              <X className="size-4" />
            </button>
          ) : (
            <span className="hidden rounded-full bg-white px-3 py-1.5 text-[11px] text-[#666] shadow-[0_1px_4px_rgba(0,0,0,.04)] lg:inline">
              搜索
            </span>
          )}
        </div>
      </div>

      {mobileSearchOpen && (
        <div className="fixed inset-0 z-[60] bg-white px-4 pt-3 lg:hidden">
          <div className="flex h-12 items-center gap-2">
            <div className="flex h-11 min-w-0 flex-1 items-center rounded-full bg-[#f5f5f5] px-4">
              <Search className="mr-2 size-4 shrink-0 text-[#888]" />
              <Input
                autoFocus
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                placeholder="搜索文章或博客"
                id="mobile-search"
                className="h-full rounded-none border-0 bg-transparent p-0 text-[14px] shadow-none focus-visible:ring-0"
              />
            </div>
            <button
              type="button"
              className="shrink-0 px-2 text-[13px] text-[#666]"
              onClick={() => setMobileSearchOpen(false)}
            >
              取消
            </button>
          </div>
          <p className="mt-8 text-center text-[12px] text-[#666]">
            搜索标题、博客名称或标签
          </p>
        </div>
      )}

      {menuOpen && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="关闭更多菜单"
          className="fixed inset-0 z-[55] cursor-default bg-transparent"
          onClick={() => setMenuOpen(false)}
        />
      )}
      {menuOpen && (
        <div
          id="mobile-more-menu"
          className="fixed top-[64px] right-3 z-[60] w-40 overflow-hidden rounded-[14px] border border-[#eee] bg-white p-1.5 shadow-[0_12px_30px_rgba(0,0,0,.12)] lg:hidden"
        >
          <button
            type="button"
            className="block w-full rounded-[10px] px-3 py-2.5 text-left text-[13px] text-[#333] hover:bg-[#f7f7f7]"
            onClick={() => {
              setMenuOpen(false)
              onOpenFeedback()
            }}
          >
            反馈问题
          </button>
          <button
            type="button"
            className="block w-full rounded-[10px] px-3 py-2.5 text-left text-[13px] text-[#333] hover:bg-[#f7f7f7]"
            onClick={() => {
              setMenuOpen(false)
              onOpenAbout()
            }}
          >
            关于博流
          </button>
        </div>
      )}
    </>
  )
}
