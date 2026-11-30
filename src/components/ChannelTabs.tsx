import { SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { categories, type Category } from "@/data/posts"
import { cn } from "cn"

export type FeedFilters = {
  withCover: boolean
  longExcerpt: boolean
}

type ChannelTabsProps = {
  value: Category
  onChange: (value: Category) => void
  filters: FeedFilters
  onFiltersChange: (filters: FeedFilters) => void
}

export function ChannelTabs({
  value,
  onChange,
  filters,
  onFiltersChange,
}: ChannelTabsProps) {
  const activeFilters = Number(filters.withCover) + Number(filters.longExcerpt)

  return (
    <div className="relative flex h-16 w-full min-w-0 items-start justify-center">
      <nav
        aria-label="内容分类"
        className="flex h-16 w-full max-w-[768px] min-w-0 items-start justify-start gap-8 overflow-x-auto pt-2 pr-10 pl-4 md:pr-0"
      >
        {categories.map((category) => {
          const active = value === category
          return (
            <button
              key={category}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(category)}
              className={cn(
                "relative flex h-12 flex-none items-start text-[14px] leading-[1.4] transition-colors",
                active
                  ? "font-semibold text-[#333]"
                  : "font-normal text-black/60 hover:text-[#333]"
              )}
            >
              {category}
              {active && (
                <span className="absolute top-5 left-0 h-[2px] w-8 rounded-full bg-[#d92d3a]" />
              )}
            </button>
          )
        })}
      </nav>

      <div className="absolute top-4 right-0">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="relative h-8 shrink-0 rounded-full px-2 text-[11px] text-[#666] shadow-none hover:bg-[#f6f6f6] hover:text-[#333]"
              aria-label="筛选"
            >
              <SlidersHorizontal className="size-3.5" />
              <span className="hidden sm:inline">筛选</span>
              {activeFilters > 0 && (
                <span className="absolute top-1 right-0 size-1.5 rounded-full bg-[#d92d3a]" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-44 rounded-[14px] p-1.5"
          >
            <DropdownMenuLabel className="px-2 py-1.5 text-[11px] text-[#666]">
              内容筛选
            </DropdownMenuLabel>
            <DropdownMenuCheckboxItem
              checked={filters.withCover}
              onCheckedChange={(checked) =>
                onFiltersChange({ ...filters, withCover: checked === true })
              }
              className="rounded-[9px] text-[12px]"
            >
              只看有封面
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={filters.longExcerpt}
              onCheckedChange={(checked) =>
                onFiltersChange({ ...filters, longExcerpt: checked === true })
              }
              className="rounded-[9px] text-[12px]"
            >
              只看长摘要
            </DropdownMenuCheckboxItem>
            {activeFilters > 0 && (
              <>
                <DropdownMenuSeparator />
                <button
                  type="button"
                  className="w-full rounded-[9px] px-2 py-1.5 text-left text-[11px] text-[#c92a37] hover:bg-[#fff5f5]"
                  onClick={() =>
                    onFiltersChange({ withCover: false, longExcerpt: false })
                  }
                >
                  清除筛选
                </button>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
