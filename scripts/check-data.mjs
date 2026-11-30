import { readFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const data = JSON.parse(
  await readFile(resolve(root, "public/data/latest.json"), "utf8")
)
const config = JSON.parse(await readFile(resolve(root, "sources.json"), "utf8"))
const catalog = JSON.parse(
  await readFile(resolve(root, "data/blog-catalog.json"), "utf8")
)
const categories = new Set([
  "推荐",
  "生活",
  "技术",
  "产品",
  "旅行",
  "阅读",
])
const errors = []

if (!Array.isArray(data.posts) || data.posts.length === 0) {
  errors.push("latest.json 没有文章")
}
if (!Array.isArray(config.directories) || config.directories.length === 0) {
  errors.push("sources.json 没有博客目录")
}
if (!Array.isArray(config.feeds)) {
  errors.push("sources.json.feeds 必须是数组")
}
if (!Array.isArray(catalog.blogs) || catalog.blogs.length === 0) {
  errors.push("blog-catalog.json 没有博客")
}
if (data.count !== data.posts?.length) errors.push("count 与 posts.length 不一致")
if (data.blog_count !== catalog.blog_count) {
  errors.push("payload.blog_count 与目录快照不一致")
}
if (data.feed_count !== catalog.feed_count) {
  errors.push("payload.feed_count 与目录快照不一致")
}

const directoryKeys = new Set()
for (const directory of config.directories || []) {
  if (!directory.key || !directory.name || !directory.type || !directory.url) {
    errors.push("directory 缺少 key/name/type/url")
  }
  if (directoryKeys.has(directory.key)) {
    errors.push(`directory key 重复: ${directory.key}`)
  }
  directoryKeys.add(directory.key)
  if (!/^https?:\/\//.test(directory.url)) {
    errors.push(`directory url 不是 http(s): ${directory.url}`)
  }
}

const configuredFeeds = new Set()
for (const feed of config.feeds || []) {
  if (feed.enabled === false) continue
  if (!/^https?:\/\//.test(feed.url || "")) {
    errors.push(`配置 RSS 不是 http(s): ${feed.url || "(空)"}`)
    continue
  }
  if (configuredFeeds.has(feed.url)) {
    errors.push(`配置 RSS 重复: ${feed.url}`)
  }
  configuredFeeds.add(feed.url)
}

const ids = new Set()
const urls = new Set()
const postSourceKeys = new Set()
for (const post of data.posts || []) {
  if (!post.id || !post.title || !post.url) errors.push("post 缺少 id/title/url")
  if (
    /^(?:future blog post|test post|hello,? world!?|untitled(?: post)?|coming soon|placeholder(?: post)?)$/i.test(
      String(post.title || "").trim()
    )
  ) {
    errors.push(`快照包含占位文章: ${post.title}`)
  }
  if (ids.has(post.id)) errors.push(`post id 重复: ${post.id}`)
  if (urls.has(post.url)) errors.push(`post url 重复: ${post.url}`)
  ids.add(post.id)
  urls.add(post.url)
  if (!/^https?:\/\//.test(post.url)) {
    errors.push(`post url 不是 http(s): ${post.url}`)
  }
  if (!categories.has(post.category)) errors.push(`未知分类: ${post.category}`)
  if (post.cover) {
    if (!/^https?:\/\//.test(post.cover.url)) {
      errors.push(`封面不是 http(s): ${post.cover.url}`)
    }
    if (!(post.cover.width > 0) || !(post.cover.height > 0)) {
      errors.push(`封面尺寸无效: ${post.cover.url}`)
    }
  }
  if (post.sourceUrl && !/^https?:\/\//.test(post.sourceUrl)) {
    errors.push(`来源不是 http(s): ${post.sourceUrl}`)
  }
  if (post.sourceKey) postSourceKeys.add(post.sourceKey)
}

if (data.source_count !== postSourceKeys.size) {
  errors.push(
    `source_count 与文章来源数不一致: ${data.source_count} != ${postSourceKeys.size}`
  )
}

const firstPage = (data.posts || []).slice(0, 12)
const firstPageSources = firstPage.map((post) => post.sourceKey).filter(Boolean)
const diversityTarget = Math.min(12, postSourceKeys.size)
if (
  firstPage.length >= diversityTarget &&
  new Set(firstPageSources).size < diversityTarget
) {
  errors.push(`前 12 篇来源不足 ${diversityTarget} 个`)
}
const sourceCounts = [
  ...firstPageSources
    .reduce((map, key) => map.set(key, (map.get(key) || 0) + 1), new Map())
    .values(),
]
if (firstPage.length >= 10 && sourceCounts.some((count) => count > 2)) {
  errors.push("前 12 篇中单个来源超过 2 篇")
}

if (errors.length) {
  console.error(`data check failed (${errors.length})`)
  for (const error of errors) console.error(`- ${error}`)
  process.exitCode = 1
} else {
  console.log(
    `data ok: ${data.posts.length} posts, ${postSourceKeys.size} sources, ` +
      `${data.posts.filter((post) => post.cover).length} covers, ` +
      `${catalog.blog_count} blogs, ${catalog.feed_count} feeds`
  )
}
