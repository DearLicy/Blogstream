import { ArrowUpRight, Layers3 } from 'lucide-react'
import type { Category, Post } from '@/data/posts'
import { gradientFor } from '@/lib/visual'

type CategoryViewProps = {
  posts: Post[]
  onSelect: (category: Category) => void
}

const descriptions: Record<string, string> = {
  生活: '日常、家居、美食和那些值得记录的片刻',
  技术: '编程、工具、AI 和互联网技术观察',
  产品: '产品设计、用户体验、增长与商业思考',
  旅行: '路线、城市、山海，以及在路上的见闻',
  阅读: '书、文章、周刊和慢下来之后的思考',
}

const browseCategories = ['生活', '技术', '产品', '旅行', '阅读'] as const

const cardThemes = {
  生活: { sourceKey: 'life', id: '生活' },
  技术: { sourceKey: 'tech', id: '技术' },
  产品: { sourceKey: 'product', id: '产品' },
  旅行: { sourceKey: 'travel', id: '旅行' },
  阅读: { sourceKey: 'read', id: '阅读' },
} as const

export function CategoryView({ posts, onSelect }: CategoryViewProps) {
  const categories = browseCategories
  const counts = categories.map((category) => ({
    category,
    count: posts.filter((post) => post.category === category).length,
  }))

  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-7 md:px-7 md:py-10">
      <div className="flex items-center gap-2 text-[#666]">
        <Layers3 className="size-4" />
        <span className="text-[11px]">分类浏览</span>
      </div>
      <h1 className="mt-3 text-[28px] font-semibold tracking-[-0.05em] text-[#222] md:text-[36px]">今天想读点什么？</h1>
      <p className="mt-2 max-w-[520px] text-[13px] leading-[1.8] text-[#666] md:text-[14px]">
        按主题进入独立博客的文章流，分类来自文章内容和作者标签。
      </p>

      <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-5">
        {counts.map(({ category, count }) => (
          <button
            key={category}
            type="button"
            onClick={() => onSelect(category)}
            className="group relative min-h-[190px] overflow-hidden rounded-[20px] p-5 text-left transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,.08)] md:min-h-[230px] md:p-6"
            style={{ background: gradientFor(cardThemes[category]) }}
          >
            <span className="absolute -right-4 -bottom-8 font-serif text-[120px] leading-none text-[#3f3434]/10">
              {category[0]}
            </span>
            <span className="relative flex items-center justify-between text-[12px] font-medium text-[#4c3e3e]/70">
              {count} 篇
              <ArrowUpRight className="size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
            <span className="relative mt-3 block text-[24px] font-semibold tracking-[-0.04em] text-[#3b3030]">{category}</span>
            <span className="relative mt-2 block text-[11px] leading-[1.7] text-[#5b4b4b]/75">{descriptions[category]}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
