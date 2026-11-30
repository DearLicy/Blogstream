import { Skeleton } from "@/components/ui/skeleton"

const ratios = [
  1.28, 0.82, 1.08, 0.74, 1.35, 0.94, 1.18, 0.88, 1.04, 1.3, 0.8, 1.14,
]

export function FeedSkeleton() {
  return (
    <div
      className="grid grid-cols-2 gap-3 min-[1032px]:grid-cols-4 min-[1348px]:grid-cols-5 min-[1348px]:gap-8 md:grid-cols-3 md:gap-6"
      aria-busy="true"
      aria-label="正在加载 RSS"
    >
      {ratios.map((ratio, index) => (
        <div key={index}>
          <Skeleton
            className="w-full rounded-[12px] bg-[#ededed] min-[1348px]:rounded-[16px]"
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
