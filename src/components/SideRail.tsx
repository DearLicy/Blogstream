import {
  Bookmark,
  Clock3,
  Compass,
  Info,
  Layers3,
  Plus,
  UserRound,
} from "lucide-react"
import { cn } from "cn"
import { Brand } from "./Brand"

export type RailKey =
  "discover" | "latest" | "categories" | "saved" | "profile" | "about"

const items = [
  { key: "discover", label: "发现", icon: Compass },
  { key: "latest", label: "最新", icon: Clock3 },
  { key: "categories", label: "分类", icon: Layers3 },
  { key: "saved", label: "收藏", icon: Bookmark },
  { key: "profile", label: "我的", icon: UserRound },
] as const

type SideRailProps = {
  active: RailKey
  onChange: (key: RailKey) => void
  onOpenSubmit: () => void
}

export function SideRail({ active, onChange, onOpenSubmit }: SideRailProps) {
  return (
    <aside className="fixed top-0 bottom-0 left-0 z-30 hidden w-[164px] flex-col bg-[#fafafa] px-3 pt-8 lg:flex xl:px-4">
      <div className="mb-[49px] pl-4">
        <Brand />
      </div>
      <nav className="flex w-full flex-col gap-2">
        {items.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            className={cn(
              "flex h-12 w-full items-center gap-3 rounded-full px-4 text-[16px] text-black/60 transition-colors",
              active === key
                ? "bg-black/[0.03] font-semibold text-[#333]"
                : "hover:bg-black/[0.025] hover:text-[#333]"
            )}
          >
            <Icon className="size-6" strokeWidth={active === key ? 2 : 1.7} />
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={onOpenSubmit}
          className="flex h-12 w-full items-center gap-3 rounded-full px-4 text-left text-[16px] text-black/60 transition-colors hover:bg-black/[0.025] hover:text-[#333]"
          aria-label="投稿 RSS"
        >
          <Plus className="size-6" strokeWidth={1.7} />
          投稿
        </button>
      </nav>
      <div className="mt-auto mb-5 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => onChange("about")}
          className="flex h-10 items-center gap-3 rounded-full px-4 text-[13px] text-black/60 transition hover:bg-black/[0.025] hover:text-[#555]"
        >
          <Info className="size-5" strokeWidth={1.7} />
          关于
        </button>
        <p className="px-3 pt-2 text-[10px] leading-[1.6] text-[#666]">
          RSS 只保存元数据
          <br />
          图片来自原作者
        </p>
      </div>
    </aside>
  )
}
