import { Bookmark, Compass, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { RailKey } from './SideRail'

type EmptyStateProps = {
  view: RailKey
  search: string
  filtered?: boolean
  following?: boolean
  onDiscover: () => void
}

export function EmptyState({ view, search, filtered = false, following = false, onDiscover }: EmptyStateProps) {
  const title = search
    ? '没有找到相关内容'
    : filtered
      ? '没有符合筛选条件的内容'
      : following
        ? '还没有关注来源'
        : view === 'saved'
        ? '还没有收藏'
        : '这里还没有内容'
  const Icon = search ? SearchX : view === 'saved' ? Bookmark : Compass

  return (
    <div className="grid min-h-[46vh] place-items-center px-4 text-center">
      <div>
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#f6f6f6] text-[#666]">
          <Icon className="size-5" />
        </span>
        <h2 className="mt-4 text-[15px] font-medium text-[#333]">{title}</h2>
        <p className="mt-1 text-[12px] text-[#666]">
          {search ? '换个关键词试试' : filtered ? '试试关闭部分筛选条件' : following ? '打开文章详情，关注喜欢的博客' : view === 'saved' ? '在详情里点收藏，文章会留在这里' : '稍后再来看看'}
        </p>
        {search && (
          <Button variant="ghost" className="mt-3 rounded-full text-[#c92a37]" onClick={onDiscover}>
            返回发现
          </Button>
        )}
      </div>
    </div>
  )
}
