import { Bookmark, Clock3, Home, Plus, UserRound } from "lucide-react"
import { cn } from "cn"
import type { RailKey } from "./SideRail"

type MobileNavProps = {
  active: RailKey
  onChange: (key: RailKey) => void
  onOpenSubmit: () => void
}

const leftItems = [
  { key: "discover", label: "首页", icon: Home },
  { key: "latest", label: "最新", icon: Clock3 },
] as const

export function MobileNav({ active, onChange, onOpenSubmit }: MobileNavProps) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex h-[48px] items-center justify-around border-t border-[#f2f2f2] bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      {leftItems.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          className={cn(
            "flex h-[46px] flex-1 flex-col items-center justify-center gap-0.5",
            active === key ? "text-[#333]" : "text-[#909090]"
          )}
          aria-label={label}
          aria-current={active === key ? "page" : undefined}
        >
          <Icon className="size-6" strokeWidth={active === key ? 2.15 : 1.65} />
          <span className="hidden text-[9px] leading-none md:block">
            {label}
          </span>
        </button>
      ))}

      <button
        type="button"
        onClick={onOpenSubmit}
        className="flex h-[46px] flex-1 items-center justify-center"
        aria-label="投稿 RSS"
      >
        <span className="grid size-8 place-items-center rounded-[9px] bg-[#d92d3a] text-white shadow-[0_4px_12px_rgba(217,45,58,.22)]">
          <Plus className="size-5" strokeWidth={2} />
        </span>
        <span className="hidden text-[9px] leading-none md:block">投稿</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("saved")}
        className={cn(
          "flex h-[46px] flex-1 flex-col items-center justify-center gap-0.5",
          active === "saved" ? "text-[#333]" : "text-[#909090]"
        )}
        aria-label="收藏"
        aria-current={active === "saved" ? "page" : undefined}
      >
        <Bookmark
          className="size-6"
          strokeWidth={active === "saved" ? 2.15 : 1.65}
        />
        <span className="hidden text-[9px] leading-none md:block">收藏</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("profile")}
        className={cn(
          "flex h-[46px] flex-1 flex-col items-center justify-center gap-0.5",
          active === "profile" ? "text-[#333]" : "text-[#909090]"
        )}
        aria-label="我的"
        aria-current={active === "profile" ? "page" : undefined}
      >
        <UserRound
          className="size-6"
          strokeWidth={active === "profile" ? 2.15 : 1.65}
        />
        <span className="hidden text-[9px] leading-none md:block">我的</span>
      </button>
    </nav>
  )
}
