import { Skeleton } from "@/components/ui/skeleton"

const ratios = [
  1.28, 0.82, 1.08, 0.74, 1.35, 0.94, 1.18, 0.88, 1.04, 1.3, 0.8, 1.14, 0.72,
  1.22, 0.9, 1.32, 0.78, 1.1, 0.96, 1.16, 0.84, 1.26, 0.7, 1.2,
]

export function FeedSkeleton() {
  return (
    <div
      className="feed-skeleton-grid"
      aria-busy="true"
      aria-label="正在加载内容"
    >
      {ratios.map((ratio, index) => (
        <div key={index}>
          <Skeleton
            className="w-full rounded-[12px] bg-[#ededed] lg:rounded-[16px]"
            style={{ aspectRatio: `1 / ${ratio}` }}
          />
          <Skeleton className="mt-3 h-4 w-[88%] bg-[#ededed] md:mt-4" />
          <Skeleton className="mt-2 h-4 w-[62%] bg-[#ededed]" />
          <div className="mt-3 flex items-center gap-1.5">
            <Skeleton className="size-5 rounded-full bg-[#ededed]" />
            <Skeleton className="h-3 w-20 bg-[#ededed]" />
            <Skeleton className="ml-auto h-3 w-8 bg-[#ededed]" />
          </div>
        </div>
      ))}
    </div>
  )
}
