import { useMemo, useState } from "react"

type SourceAvatarProps = {
  name: string
  icon?: string
  sourceUrl?: string
  className?: string
  imageClassName?: string
}

function initialFor(name: string) {
  return [...name.trim()][0] || "博"
}

function hueFor(value: string) {
  let hash = 0
  for (const char of value) hash = (hash * 31 + char.codePointAt(0)!) % 360
  return hash
}

export function SourceAvatar({
  name,
  icon,
  sourceUrl,
  className = "",
  imageClassName = "",
}: SourceAvatarProps) {
  const candidates = useMemo(() => {
    const values: string[] = []
    if (icon && /^https?:\/\//.test(icon)) values.push(icon)
    if (sourceUrl) {
      try {
        const url = new URL(sourceUrl)
        const favicon = new URL("/favicon.ico", url).toString()
        if (!values.includes(favicon)) values.push(favicon)
        const hostedIcon = `https://icons.duckduckgo.com/ip3/${url.hostname}.ico`
        if (!values.includes(hostedIcon)) values.push(hostedIcon)
      } catch {
        // An invalid homepage leaves only the generated initial.
      }
    }
    return values
  }, [icon, sourceUrl])
  const [index, setIndex] = useState(0)


  const src = candidates[index]
  const hue = hueFor(name)

  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f3f3f3] text-[#666] ${className}`}
      style={{ backgroundColor: `hsl(${hue} 38% 90%)`, color: `hsl(${hue} 28% 34%)` }}
      aria-hidden="true"
    >
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className={`h-full w-full bg-white object-cover ${imageClassName}`}
          onError={() => setIndex((current) => current + 1)}
        />
      ) : (
        <span className="text-[0.85em] font-semibold">{initialFor(name)}</span>
      )}
    </span>
  )
}
