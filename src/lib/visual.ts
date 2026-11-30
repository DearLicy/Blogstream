import type { Post } from '@/data/posts'

export const gradients = [
  'linear-gradient(145deg, #ffe8df 0%, #ffd7d8 46%, #f5c6cf 100%)',
  'linear-gradient(145deg, #e7f0e2 0%, #d4e8dc 48%, #b7d8cf 100%)',
  'linear-gradient(145deg, #e7eefb 0%, #d5e2fb 48%, #c6d0f5 100%)',
  'linear-gradient(145deg, #f8ead7 0%, #f2d7b7 48%, #ebc7a6 100%)',
  'linear-gradient(145deg, #f2e6f6 0%, #e5d0ed 48%, #d7bce4 100%)',
  'linear-gradient(145deg, #e4f3f5 0%, #cbe7e9 48%, #b5d9df 100%)',
]

export function gradientFor(post: Pick<Post, 'sourceKey' | 'id'>) {
  const seed = `${post.sourceKey}${post.id}`
  const index = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0) % gradients.length
  return gradients[index]
}

export function coverAspect(post: Post) {
  if (!post.cover) return 0.84
  return Math.min(1.38, Math.max(0.64, post.cover.height / post.cover.width))
}

export function clampText(text: string, length: number) {
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text
}


export function relativeTimeFrom(timestamp?: number, fallback = '') {
  if (!timestamp) return fallback
  const seconds = Math.max(0, Date.now() / 1000 - timestamp)
  if (seconds < 60) return '刚刚'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} 分钟前`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} 小时前`
  if (seconds < 7 * 86400) return `${Math.floor(seconds / 86400)} 天前`
  return new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric' }).format(timestamp * 1000)
}
