import { siteEnglishName, siteName } from "@/data/site"

export function Brand({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="flex h-8 shrink-0 items-center rounded-[10px] bg-[var(--accent)] px-3 text-[14px] font-semibold tracking-[0.08em] text-white shadow-[0_4px_12px_rgba(217,45,58,.18)]">
        {siteName}
      </div>
    )
  }

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-[var(--accent)] text-[18px] font-semibold text-white shadow-[0_5px_14px_rgba(217,45,58,.2)]">
        {siteName[0]}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[17px] font-semibold tracking-[-0.03em] text-[#202020]">
          {siteName}
        </span>
        <span className="mt-0.5 block truncate text-[8px] font-medium tracking-[0.14em] text-[#666]">
          {siteEnglishName}
        </span>
      </span>
    </div>
  )
}
