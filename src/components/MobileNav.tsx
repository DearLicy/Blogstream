import { Clock3, Home, Layers3, Plus } from "lucide-react"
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
  { key: "categories", label: "分类", icon: Layers3 },
] as const

export function MobileNav({ active, onChange, onOpenSubmit }: MobileNavProps) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex h-[57px] items-center justify-around border-t border-[#f2f2f2] bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      {leftItems.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          className={cn(
            "flex h-[55px] flex-1 flex-col items-center justify-center gap-0.5 transition-colors",
            active === key ? "text-[#333]" : "text-[#737373]"
          )}
          aria-label={label}
          aria-current={active === key ? "page" : undefined}
        >
          <Icon className="size-6" strokeWidth={active === key ? 2.15 : 1.65} />
          <span className="block text-[9px] leading-none">
            {label}
          </span>
        </button>
      ))}

      <button
        type="button"
        onClick={onOpenSubmit}
        className="flex h-[55px] flex-1 flex-col items-center justify-center gap-0.5"
        aria-label="推荐博客"
      >
        <span className="grid size-8 place-items-center rounded-[9px] bg-[#d92d3a] text-white shadow-[0_4px_12px_rgba(217,45,58,.22)] transition-transform duration-200 active:scale-95">
          <Plus className="size-5" strokeWidth={2} />
        </span>
        <span className="block text-[9px] leading-none">推荐</span>
      </button>
    </nav>
  )
}
