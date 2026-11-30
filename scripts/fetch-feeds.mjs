import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import Parser from "rss-parser"
import { decode } from "he"
import { fetchText, safeFetch } from "./lib/safe-fetch.mjs"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const configFile = resolve(root, "sources.json")
const catalogFile = resolve(root, "data/blog-catalog.json")
const stateFile = resolve(root, "data/crawl-state.json")
const outputDir = resolve(root, "public/data")
const outputFile = resolve(outputDir, "latest.json")
const REPOSITORY = process.env.GITHUB_REPOSITORY || "DearLicy/blogstream"
const USER_AGENT = `Mozilla/5.0 (compatible; BlogStream/0.3; RSS discovery; low frequency; +https://github.com/${REPOSITORY})`
const MAX_FEED_BYTES = 4_000_000
const MAX_DIRECTORY_BYTES = 5_000_000
const MAX_HTML_BYTES = 700_000
const MAX_IMAGE_PROBE_BYTES = 256_000
const FEED_KINDS = new Set([
  "blog",
  "news",
  "newsletter",
  "podcast",
  "video",
  "forum",
  "other",
])

const DEFAULTS = {
  feedsPerRun: 300,
  discoverPerRun: 32,
  articlesPerFeed: 4,
  maxPosts: 480,
  retainPostsDays: 365,
  requestConcurrency: 6,
  articleHydrationLimit: 60,
  feedTimeoutMs: 15_000,
  directoryTimeoutMs: 30_000,
}

const parser = new Parser({
  customFields: {
    item: [
      ["media:content", "mediaContent"],
      ["media:thumbnail", "mediaThumbnail"],
      ["content:encoded", "contentEncoded"],
      ["dc:creator", "creator"],
      ["itunes:image", "itunesImage"],
    ],
  },
})

const IMAGE_DENYLIST = [
  "emoji",
  "smiley",
  "smilie",
  "gravatar",
  "feedburner",
  "feedsportal",
  "/~r/",
  "pixel",
  "1x1",
  "spacer",
  "blank.gif",
  "loading.gif",
  "loading.svg",
  "badge",
  "/avatar",
  "favicon",
  "logo",
  "icon",
]

const TAG_ALIASES = new Map([
  ["blog", "博客"],
  ["博客", "博客"],
  ["tech", "技术"],
  ["technology", "技术"],
  ["科技", "技术"],
  ["技术", "技术"],
  ["编程", "技术"],
  ["开发", "技术"],
  ["前端", "技术"],
  ["后端", "技术"],
  ["linux", "技术"],
  ["life", "生活"],
  ["数码", "技术"],
  ["生活", "生活"],
  ["随笔", "生活"],
  ["日常", "生活"],
  ["hybrid", "生活"],
  ["综合", "生活"],
  ["travel", "旅行"],
  ["旅行", "旅行"],
  ["旅游", "旅行"],
  ["reading", "阅读"],
  ["read", "阅读"],
  ["阅读", "阅读"],
  ["读书", "阅读"],
  ["book", "阅读"],
  ["product", "产品"],
  ["产品", "产品"],
  ["设计", "产品"],
  ["podcast", "播客"],
  ["播客", "播客"],
  ["newsletter", "周刊"],
  ["周刊", "周刊"],
  ["news", "资讯"],
  ["资讯", "资讯"],
])

function hash(value) {
  return createHash("sha1").update(value).digest("hex").slice(0, 12)
}

function hashNumber(value) {
  return Number.parseInt(hash(value).slice(0, 8), 16)
}

function nowSec() {
  return Math.floor(Date.now() / 1000)
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function truncate(value, max) {
  const chars = [...String(value || "")]
  return chars.length > max
    ? `${chars.slice(0, max).join("").trimEnd()}…`
    : chars.join("")
}

function scalar(value) {
  if (typeof value === "string" || typeof value === "number")
    return String(value)
  if (value && typeof value === "object") {
    return String(value._ || value.href || value.url || value.name || "")
  }
  return ""
}

function stripHtml(value = "") {
  return decode(
    scalar(value)
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/\s+/g, " ")
      .trim()
  )
    .replace(/\s*(查看全文|阅读全文|阅读原文|继续阅读)\s*$/i, "")
    .trim()
}

function cleanExcerpt(value) {
  let text = stripHtml(value)
  text = text
    .replace(
      /Matrix首页推荐Matrix是少数派的写作社区[\s\S]*?文章代表作者个人观点(?:\s*\.{3})?/gi,
      " "
    )
    .replace(/^本文(?:来自|首发于)[^。]{0,120}。?/i, " ")
    .replace(/^\s{0,3}>\s?/gm, "")
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\[![^\]]+\]/g, " ")
    .replace(/[*_~`]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
  return text.length >= 8 ? truncate(text, 150) : ""
}

function normalizeHttpUrl(raw, base) {
  const value = scalar(raw).trim()
  if (!value) return null
  try {
    const url = new URL(decode(value), base)
    if (!/^https?:$/.test(url.protocol)) return null
    url.hash = ""
    return url.toString()
  } catch {
    return null
  }
}

function plausibleCover(url) {
  const lower = String(url || "").toLowerCase()
  return (
    Boolean(lower) && !IMAGE_DENYLIST.some((entry) => lower.includes(entry))
  )
}

function siteKeyForUrl(raw) {
  try {
    const url = new URL(raw)
    return url.hostname.replace(/^www\./i, "").toLowerCase()
  } catch {
    return null
  }
}

function uniqueStrings(values, limit = 8) {
  return [
    ...new Set(
      values.map((value) => String(value || "").trim()).filter(Boolean)
    ),
  ].slice(0, limit)
}

function normalizeTag(raw) {
  const value = String(raw || "").trim()
  if (!value) return ""
  return TAG_ALIASES.get(value.toLowerCase()) || TAG_ALIASES.get(value) || value
}

function tagsFrom(value) {
  return uniqueStrings(
    String(value || "")
      .split(/[;,，、]/)
      .map(normalizeTag)
      .filter((tag) => tag && tag.toLowerCase() !== "go"),
    8
  )
}

async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, "utf8"))
  } catch {
    return fallback
  }
}

function numberFromEnv(name, fallback, min, max) {
  const value = Number(process.env[name])
  if (!Number.isFinite(value)) return fallback
  return clamp(Math.floor(value), min, max)
}

function crawlSettings(config) {
  const raw = { ...DEFAULTS, ...(config.crawl || {}) }
  return {
    feedsPerRun: numberFromEnv(
      "BLOGSTREAM_FEEDS_PER_RUN",
      raw.feedsPerRun,
      0,
      2000
    ),
    discoverPerRun: numberFromEnv(
      "BLOGSTREAM_DISCOVER_PER_RUN",
      raw.discoverPerRun,
      0,
      500
    ),
    articlesPerFeed: numberFromEnv(
      "BLOGSTREAM_ARTICLES_PER_FEED",
      raw.articlesPerFeed,
      1,
      10
    ),
    maxPosts: numberFromEnv("BLOGSTREAM_MAX_POSTS", raw.maxPosts, 12, 500),
    retainPostsDays: numberFromEnv(
      "BLOGSTREAM_RETAIN_POSTS_DAYS",
      raw.retainPostsDays,
      1,
      3650
    ),
    requestConcurrency: numberFromEnv(
      "BLOGSTREAM_REQUEST_CONCURRENCY",
      raw.requestConcurrency,
      1,
      24
    ),
    articleHydrationLimit: numberFromEnv(
      "BLOGSTREAM_ARTICLE_HYDRATION_LIMIT",
      raw.articleHydrationLimit,
      0,
      300
    ),
    feedTimeoutMs: numberFromEnv(
      "BLOGSTREAM_FEED_TIMEOUT_MS",
      raw.feedTimeoutMs,
      1000,
      120000
    ),
    directoryTimeoutMs: numberFromEnv(
      "BLOGSTREAM_DIRECTORY_TIMEOUT_MS",
      raw.directoryTimeoutMs,
      1000,
      120000
    ),
  }
}

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ""
  let quoted = false
  const source = String(text).replace(/^\uFEFF/, "")
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (char === '"') {
        quoted = false
      } else {
        field += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ",") {
      row.push(field)
      field = ""
    } else if (char === "\n") {
      row.push(field)
      rows.push(row)
      row = []
      field = ""
    } else if (char !== "\r") {
      field += char
    }
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

async function fetchWithFallback(directory, settings) {
  const urls = [directory.url, directory.fallbackUrl].filter(Boolean)
  let lastError
  for (const url of urls) {
    try {
      return await fetchText(url, {
        accept:
          directory.type === "csv"
            ? "text/csv, text/plain;q=0.9, */*;q=0.4"
            : "application/json, */*;q=0.4",
        maxBytes: MAX_DIRECTORY_BYTES,
        timeoutMs: settings.directoryTimeoutMs,
        userAgent: USER_AGENT,
      })
    } catch (error) {
      lastError = error
    }
  }
  throw lastError || new Error(`${directory.name} 无法读取`)
}

async function loadDirectory(directory, settings) {
  const response = await fetchWithFallback(directory, settings)
  if (directory.type === "travellings") {
    const payload = JSON.parse(response.text)
    if (!payload.success) {
      throw new Error(payload.msg || "开往 API 返回失败")
    }
    const liveStatuses = new Set(
      (directory.liveStatuses || ["RUN", "LOST"]).map((status) =>
        String(status).toUpperCase()
      )
    )
    const entries = []
    for (const member of payload.data || []) {
      const homepage = normalizeHttpUrl(member.url)
      if (!homepage) continue
      if (!liveStatuses.has(String(member.status || "").toUpperCase())) continue
      entries.push({
        name: stripHtml(member.name || ""),
        homepage,
        feedUrl: null,
        tags: tagsFrom(member.tag),
        status: String(member.status || "LISTED").toUpperCase(),
        kind: "blog",
        nameFromFeed: !stripHtml(member.name || ""),
      })
    }
    if (entries.length === 0) throw new Error(`${directory.name} 没有可用成员`)
    return { entries, synced: true, sourceUrl: response.url }
  }

  if (directory.type === "csv") {
    const rows = parseCsv(response.text)
    if (rows.length < 2) throw new Error(`${directory.name} CSV 没有数据`)
    const headers = rows[0].map((value) => value.trim().toLowerCase())
    const column = (...names) =>
      headers.findIndex((header) => names.includes(header))
    const addressColumn = column("address", "homepage", "url")
    const feedColumn = column("rss feed", "feed", "rss")
    const nameColumn = column("introduction", "name", "title")
    const tagsColumn = column("tags", "tag", "category")
    if (addressColumn < 0)
      throw new Error(`${directory.name} CSV 缺少 Address 列`)
    const entries = []
    for (const row of rows.slice(1)) {
      const homepage = normalizeHttpUrl(row[addressColumn])
      if (!homepage) continue
      const feedUrl =
        feedColumn >= 0 ? normalizeHttpUrl(row[feedColumn], homepage) : null
      const name = stripHtml(nameColumn >= 0 ? row[nameColumn] : "")
      entries.push({
        name,
        homepage,
        feedUrl,
        tags: tagsFrom(tagsColumn >= 0 ? row[tagsColumn] : ""),
        status: "LISTED",
        kind: "blog",
        nameFromFeed: !name,
      })
    }
    if (entries.length === 0) throw new Error(`${directory.name} 没有可用成员`)
    return { entries, synced: true, sourceUrl: response.url }
  }

  throw new Error(`未知目录类型：${directory.type}`)
}

function ensureBlog(map, input, options = {}) {
  const homepage =
    normalizeHttpUrl(input.homepage) ||
    (input.feedUrl ? new URL(input.feedUrl).origin : null)
  if (!homepage) return null
  const siteKey = siteKeyForUrl(homepage)
  if (!siteKey) return null
  let blog = map.get(siteKey)
  if (!blog) {
    blog = {
      siteKey,
      sourceKey: hash(`blog:${siteKey}`),
      name: input.name || siteKey,
      nameFromFeed: Boolean(input.nameFromFeed),
      homepage,
      iconUrl:
        normalizeHttpUrl(input.iconUrl) ||
        new URL("/favicon.ico", homepage).toString(),
      feedUrl: input.feedUrl || null,
      feedTitle: input.feedTitle || null,
      tags: [],
      directories: [],
      status: input.status || "LISTED",
      kind: FEED_KINDS.has(input.kind) ? input.kind : "other",
      priority: false,
    }
    map.set(siteKey, blog)
  }
  if (options.preferName && input.name) {
    blog.name = input.name
    blog.nameFromFeed = Boolean(input.nameFromFeed)
  } else if (!blog.name || blog.name === siteKey) {
    blog.name = input.name || blog.name
    blog.nameFromFeed = Boolean(input.nameFromFeed)
  }
  blog.homepage = input.homepage || blog.homepage
  if (input.iconUrl)
    blog.iconUrl = normalizeHttpUrl(input.iconUrl) || blog.iconUrl
  if (options.preferFeed && input.feedUrl) blog.feedUrl = input.feedUrl
  else blog.feedUrl ||= input.feedUrl || null
  if (input.feedTitle) blog.feedTitle = input.feedTitle
  if (options.preferKind) {
    blog.kind = FEED_KINDS.has(input.kind) ? input.kind : "other"
  }
  blog.status = input.status || blog.status
  blog.tags = uniqueStrings([...blog.tags, ...(input.tags || [])], 10)
  blog.directories = uniqueStrings(
    [...blog.directories, ...(input.directories || [])],
    10
  )
  if (options.priority) blog.priority = true
  return blog
}

function buildCatalog(
  config,
  directoryResults,
  previousCatalog,
  directoryErrors
) {
  const map = new Map()
  for (const result of directoryResults) {
    for (const entry of result.entries) {
      ensureBlog(
        map,
        {
          ...entry,
          directories: [result.directory.key],
        },
        { preferName: result.directory.key === "travellings" }
      )
    }
  }

  for (const error of directoryErrors) {
    for (const old of previousCatalog.blogs || []) {
      if (!old.directories?.includes(error.key)) continue
      ensureBlog(map, {
        ...old,
        directories: [error.key],
      })
    }
  }

  for (const feed of config.feeds || []) {
    if (feed.enabled === false) continue
    const feedUrl = normalizeHttpUrl(feed.url)
    if (!feedUrl) continue
    ensureBlog(
      map,
      {
        name: stripHtml(feed.name || ""),
        homepage: normalizeHttpUrl(feed.homepage) || new URL(feedUrl).origin,
        feedUrl,
        tags: tagsFrom(
          Array.isArray(feed.tags) ? feed.tags.join(",") : feed.tags
        ),
        kind: feed.kind || "other",
        status: "CONFIG",
        directories: ["config"],
      },
      { preferFeed: true, preferKind: true, priority: true }
    )
  }

  for (const blog of map.values()) {
    if (blog.feedUrl) continue
    const previous = (previousCatalog.blogs || []).find(
      (item) => item.siteKey === blog.siteKey
    )
    if (previous?.feedUrl) {
      blog.feedUrl = previous.feedUrl
      blog.feedTitle = previous.feedTitle || null
      blog.name = blog.name || previous.name
      blog.nameFromFeed = Boolean(blog.nameFromFeed || previous.nameFromFeed)
    }
  }

  const blogs = [...map.values()].sort((a, b) =>
    a.siteKey.localeCompare(b.siteKey)
  )
  const directories = config.directories
    .filter((directory) => directory.enabled !== false)
    .map((directory) => ({
      key: directory.key,
      name: directory.name,
      homepage: directory.homepage,
      blogCount: blogs.filter((blog) =>
        blog.directories.includes(directory.key)
      ).length,
    }))
  return {
    generated_at: new Date().toISOString(),
    blog_count: blogs.length,
    feed_count: blogs.filter((blog) => blog.feedUrl).length,
    directory_count: directories.length,
    directories,
    blogs,
  }
}

function feedOptions(settings, accept) {
  return {
    accept,
    maxBytes: MAX_FEED_BYTES,
    timeoutMs: settings.feedTimeoutMs,
    userAgent: USER_AGENT,
  }
}

function jsonFeedItems(items = []) {
  return items.map((item) => ({
    title: item.title,
    link: item.url || item.external_url,
    guid: item.id,
    contentEncoded: item.content_html,
    content: item.content_html || item.content_text,
    contentSnippet: item.summary,
    summary: item.summary,
    isoDate: item.date_published || item.date_modified,
    creator: item.authors?.[0]?.name,
    enclosure: item.attachments?.[0]
      ? {
          url: item.attachments[0].url,
          type: item.attachments[0].mime_type,
          length: item.attachments[0].size_in_bytes,
        }
      : undefined,
    categories: item.tags,
  }))
}

async function loadFeed(feedUrl, settings) {
  const response = await fetchText(
    feedUrl,
    feedOptions(
      settings,
      "application/rss+xml, application/atom+xml, application/feed+json, application/json, application/xml, text/xml;q=0.9, */*;q=0.4"
    )
  )
  const text = response.text.replace(/^\uFEFF/, "")
  let feed
  if (
    response.contentType.includes("json") ||
    text.trimStart().startsWith("{")
  ) {
    const json = JSON.parse(text)
    if (!Array.isArray(json.items)) throw new Error("JSON Feed 没有 items")
    feed = {
      title: json.title || "",
      description: json.description || "",
      link: json.home_page_url || response.url,
      image: json.icon || json.favicon || "",
      items: jsonFeedItems(json.items),
      format: "json",
    }
  } else {
    const parsed = await parser.parseString(text)
    if (!Array.isArray(parsed.items) || parsed.items.length === 0) {
      throw new Error("Feed 没有文章")
    }
    feed = {
      ...parsed,
      image:
        (typeof parsed.image === "string" ? parsed.image : parsed.image?.url) ||
        parsed.itunes?.image ||
        "",
      format: "xml",
    }
  }
  if (!feed.items?.length) throw new Error("Feed 没有文章")
  return { ...feed, feedUrl: response.url }
}

function attr(value, name) {
  if (!value) return undefined
  const match = new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, "i").exec(
    String(value)
  )
  return match?.[1]
}

function objectAttributes(value) {
  if (!value) return {}
  if (Array.isArray(value)) return objectAttributes(value[0])
  return value.$ || value
}

function imagesFromMarkup(markup, base, limit = 8) {
  if (!markup) return []
  const images = []
  const seen = new Set()
  const imgTags = String(markup).match(/<img\b[^>]*>/gi) || []
  for (const tag of imgTags) {
    const source =
      /(?:data-src|data-original|data-lazy-src|src)=["']([^"']+)["']/i.exec(
        tag
      )?.[1]
    const candidate = normalizeHttpUrl(source, base)
    if (!candidate || seen.has(candidate) || !plausibleCover(candidate))
      continue
    seen.add(candidate)
    images.push(candidate)
    if (images.length >= limit) break
  }
  return images
}

function coverCandidatesForItem(item, feed, baseUrl) {
  const candidates = []
  const seen = new Set()
  const push = (raw, width, height, type = "rss") => {
    const url = normalizeHttpUrl(raw, baseUrl)
    if (!url || seen.has(url) || !plausibleCover(url)) return
    seen.add(url)
    candidates.push({
      url,
      width: Number(width) || undefined,
      height: Number(height) || undefined,
      type,
    })
  }
  const enclosure = item.enclosure
  if (enclosure?.url && String(enclosure.type || "").startsWith("image/")) {
    push(
      enclosure.url,
      attr(enclosure, "width"),
      attr(enclosure, "height"),
      "enclosure"
    )
  }
  for (const raw of [item.mediaContent, item.mediaThumbnail].flat()) {
    const value = objectAttributes(raw)
    const type = value.type || value.medium || ""
    if (!type || /image/i.test(String(type))) {
      push(value.url, value.width, value.height, "media")
    }
  }
  const itemImage = objectAttributes(item.itunesImage)
  push(itemImage.href || itemImage.url, undefined, undefined, "itunes")
  const content = item.contentEncoded || item.content || item.summary || ""
  for (const image of imagesFromMarkup(content, baseUrl, 8)) {
    push(image, undefined, undefined, "content")
  }
  const feedImage = objectAttributes(feed.image)
  push(
    feedImage.href || feedImage.url || feed.image,
    undefined,
    undefined,
    "feed"
  )
  return candidates.slice(0, 12)
}

function categoryFor(text, tags, kind) {
  const rules = [
    ["旅行", /(旅行|旅游|徒步|山野|海岛|地图|火车|路线|风景|摄影)/],
    ["阅读", /(阅读|读书|书摘|书单|周刊|每周一书|文章|写作|翻译|专栏)/],
    [
      "产品",
      /(产品经理|产品设计|用户体验|用户研究|增长|运营|商业化|需求分析|交互设计)/,
    ],
    [
      "技术",
      /(ai|人工智能|编程|开发|代码|前端|后端|rust|javascript|typescript|github|软件|开源|算法|数据库|linux|docker|nas|服务器)/i,
    ],
    [
      "生活",
      /(生活|美食|日常|家居|植物|健康|运动|家庭|周末|一个人|电影|音乐|消费)/,
    ],
  ]
  const matched = rules.find(([, pattern]) => pattern.test(text))?.[0]
  if (matched) return matched
  const tagged = rules.find(([category]) => tags.includes(category))?.[0]
  if (tagged) return tagged
  if (kind === "podcast" || kind === "newsletter") return "阅读"
  if (kind === "news") return "生活"
  return "生活"
}

function tagsFor(blog, item, text, kind) {
  const tags = [...(blog.tags || [])]
  for (const raw of item.categories || []) {
    const tag = typeof raw === "string" ? raw : raw?._ || raw?.name
    if (tag && [...tag].length <= 12) tags.push(normalizeTag(tag))
  }
  for (const tag of [
    "AI",
    "RSS",
    "设计",
    "摄影",
    "旅行",
    "阅读",
    "开源",
    "产品",
    "效率",
    "前端",
  ]) {
    if (text.toLowerCase().includes(tag.toLowerCase())) tags.push(tag)
  }
  const kindLabel = {
    news: "资讯",
    newsletter: "周刊",
    podcast: "播客",
    video: "视频",
    forum: "论坛",
  }[kind]
  if (kindLabel) tags.push(kindLabel)
  return uniqueStrings(tags.map(normalizeTag), 4)
}

function relativeTime(timestamp) {
  if (!timestamp) return "时间未知"
  const diff = Math.max(0, Date.now() / 1000 - timestamp)
  if (diff < 60) return "刚刚"
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} 天前`
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
  }).format(timestamp * 1000)
}

function isPlaceholderPost(title, excerpt, url = "") {
  const cleanTitle = stripHtml(title).trim()
  const cleanText = cleanExcerpt(excerpt)
  if (
    /^(?:future blog post|test post|hello,? world!?|untitled(?: post)?|coming soon|placeholder(?: post)?)$/i.test(
      cleanTitle
    )
  ) {
    return true
  }
  if (
    /this post will show up by default|to disable scheduling of future posts|edit (?:the )?(?:_config\.yml|config\.yml)|your first post is loading|this is your first post/i.test(
      cleanText
    )
  ) {
    return true
  }
  return /\/future-blog-post(?:[/?#]|$)/i.test(url)
}

function postFromItem(item, blog, feed, settings) {
  const url = normalizeHttpUrl(
    item.link || item.guid,
    feed.feedUrl || blog.homepage
  )
  if (!url) return null
  const title = stripHtml(item.title || item.contentSnippet || "")
  if (!title) return null
  const rawContent =
    item.contentEncoded ||
    item.content ||
    item.contentSnippet ||
    item.summary ||
    ""
  let excerpt = cleanExcerpt(rawContent)
  if (isPlaceholderPost(title, excerpt, url)) return null
  const publishedAt =
    Math.floor(
      Date.parse(item.isoDate || item.pubDate || item.date || "") / 1000
    ) || 0
  const author =
    stripHtml(
      item.creator ||
        (typeof item.author === "string" ? item.author : item.author?.name) ||
        item["dc:creator"] ||
        blog.name
    ) || blog.name
  const text = `${title} ${excerpt}`
  const category = categoryFor(text, blog.tags || [], blog.kind)
  const post = {
    id: hash(`${blog.sourceKey}:${item.guid || item.id || url}:${title}`),
    title,
    excerpt: excerpt || "暂无摘要，打开原文阅读全文。",
    url,
    source: blog.name,
    sourceKey: blog.sourceKey,
    sourceUrl: blog.homepage,
    sourceIcon:
      blog.iconUrl || new URL("/favicon.ico", blog.homepage).toString(),
    sourceKind: blog.kind || "blog",
    directories: blog.directories || [],
    author,
    authorInitial: [...author][0] || blog.name[0] || "博",
    publishedAt,
    time: relativeTime(publishedAt),
    category,
    tags: tagsFor(blog, item, text, blog.kind),
    cover: null,
    heat: 60,
    _coverCandidates: coverCandidatesForItem(item, feed, url),
  }
  return post
}

async function mapLimit(items, limit, run) {
  const output = []
  let cursor = 0
  async function worker() {
    while (cursor < items.length) {
      const index = cursor++
      output[index] = await run(items[index], index)
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker)
  )
  return output
}

function feedLinks(html, homepage) {
  const links = []
  for (const tag of String(html).match(/<link\b[^>]*>/gi) || []) {
    const rel = attr(tag, "rel") || ""
    const type = attr(tag, "type") || ""
    if (!/alternate/i.test(rel)) continue
    if (!/(rss|atom|xml|feed\+json)/i.test(type)) continue
    const url = normalizeHttpUrl(attr(tag, "href"), homepage)
    if (url) links.push(url)
  }
  return uniqueStrings(links, 6)
}

function commonFeedUrls(homepage) {
  const base = new URL(homepage)
  const paths = [
    "/feed",
    "/feed/",
    "/rss",
    "/rss.xml",
    "/feed.xml",
    "/atom.xml",
    "/index.xml",
    "/?feed=rss2",
    "/feed.json",
  ]
  return paths.map((path) => new URL(path, base.origin).toString())
}

async function discoverFeed(blog, settings) {
  const candidates = []
  try {
    const response = await fetchText(blog.homepage, {
      accept: "text/html, application/xhtml+xml;q=0.9, */*;q=0.3",
      maxBytes: MAX_HTML_BYTES,
      timeoutMs: settings.feedTimeoutMs,
      userAgent: USER_AGENT,
      allowPartial: true,
    })
    candidates.push(...feedLinks(response.text, response.url))
  } catch {
    // Common paths still get a chance when the homepage itself fails.
  }
  candidates.push(...commonFeedUrls(blog.homepage))
  for (const candidate of uniqueStrings(candidates, 7)) {
    try {
      const feed = await loadFeed(candidate, settings)
      return { feed, feedUrl: feed.feedUrl || candidate }
    } catch {
      // Try the next candidate.
    }
  }
  return null
}

function imageType(contentType) {
  return (
    String(contentType || "").startsWith("image/") ||
    String(contentType || "").includes("octet-stream")
  )
}

function validImageSize(width, height) {
  return (
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width >= 80 &&
    height >= 80 &&
    width <= 20_000 &&
    height <= 20_000
  )
}

function jpegSize(buffer) {
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return null
  let offset = 2
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1
      continue
    }
    while (buffer[offset] === 0xff) offset += 1
    const marker = buffer[offset]
    offset += 1
    if (
      marker === 0xd8 ||
      marker === 0xd9 ||
      marker === 0x01 ||
      (marker >= 0xd0 && marker <= 0xd7)
    ) {
      continue
    }
    if (offset + 1 >= buffer.length) break
    const length = buffer.readUInt16BE(offset)
    if (length < 2 || offset + length > buffer.length) break
    const isFrame =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    if (isFrame) {
      return {
        width: buffer.readUInt16BE(offset + 5),
        height: buffer.readUInt16BE(offset + 3),
      }
    }
    offset += length
  }
  return null
}

function webpSize(buffer) {
  if (
    buffer.toString("ascii", 0, 4) !== "RIFF" ||
    buffer.toString("ascii", 8, 12) !== "WEBP"
  ) {
    return null
  }
  const kind = buffer.toString("ascii", 12, 16)
  if (kind === "VP8X" && buffer.length >= 30) {
    return {
      width: 1 + buffer.readUIntLE(24, 3),
      height: 1 + buffer.readUIntLE(27, 3),
    }
  }
  if (kind === "VP8L" && buffer.length >= 25 && buffer[20] === 0x2f) {
    const bits = buffer.readUInt32LE(21)
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    }
  }
  if (kind === "VP8 " && buffer.length >= 30) {
    const start = buffer.indexOf(Buffer.from([0x9d, 0x01, 0x2a]), 20)
    if (start >= 0 && start + 7 < buffer.length) {
      return {
        width: buffer.readUInt16LE(start + 3) & 0x3fff,
        height: buffer.readUInt16LE(start + 5) & 0x3fff,
      }
    }
  }
  return null
}

function avifSize(buffer) {
  const index = buffer.indexOf(Buffer.from("ispe", "ascii"))
  if (index < 0 || index + 16 > buffer.length) return null
  return {
    width: buffer.readUInt32BE(index + 8),
    height: buffer.readUInt32BE(index + 12),
  }
}

function svgSize(buffer) {
  const text = buffer.toString("utf8", 0, Math.min(buffer.length, 65_536))
  const viewBox =
    /viewBox=["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)\s*["']/i.exec(text)
  const width = /\bwidth=["']([\d.]+)(?:px)?["']/i.exec(text)?.[1]
  const height = /\bheight=["']([\d.]+)(?:px)?["']/i.exec(text)?.[1]
  return {
    width: Number(width || viewBox?.[1]),
    height: Number(height || viewBox?.[2]),
  }
}

function parseImageSize(buffer) {
  let size = null
  if (
    buffer.length >= 24 &&
    buffer[0] === 0x89 &&
    buffer.toString("ascii", 1, 4) === "PNG"
  ) {
    size = { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
  } else if (
    buffer.length >= 10 &&
    ["GIF87a", "GIF89a"].includes(buffer.toString("ascii", 0, 6))
  ) {
    size = { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) }
  } else if (buffer.length >= 26 && buffer.toString("ascii", 0, 2) === "BM") {
    size = {
      width: Math.abs(buffer.readInt32LE(18)),
      height: Math.abs(buffer.readInt32LE(22)),
    }
  } else {
    size =
      jpegSize(buffer) ||
      webpSize(buffer) ||
      avifSize(buffer) ||
      svgSize(buffer)
  }
  return size && validImageSize(size.width, size.height) ? size : null
}

const imageSizeCache = new Map()

async function probeImageSize(url, settings) {
  if (!url) return null
  if (!imageSizeCache.has(url)) {
    imageSizeCache.set(
      url,
      safeFetch(url, {
        accept: "image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.3",
        maxBytes: MAX_IMAGE_PROBE_BYTES,
        timeoutMs: 10_000,
        userAgent: USER_AGENT,
        headers: { range: `bytes=0-${MAX_IMAGE_PROBE_BYTES - 1}` },
        allowPartial: true,
      })
        .then((response) =>
          !response.contentType || imageType(response.contentType)
            ? parseImageSize(response.body)
            : null
        )
        .catch(() => null)
    )
  }
  return imageSizeCache.get(url)
}

async function withCoverDimensions(cover, settings) {
  if (!cover) return null
  if (cover.width && cover.height) return cover
  const observed = await probeImageSize(cover.url, settings)
  return {
    ...cover,
    width: observed?.width || cover.width || 1200,
    height: observed?.height || cover.height || 900,
  }
}

async function selectCover(candidates, settings) {
  const unique = [
    ...new Map(
      (candidates || []).filter(Boolean).map((cover) => [cover.url, cover])
    ).values(),
  ].slice(0, 12)
  for (const candidate of unique) {
    const sized = await withCoverDimensions(candidate, settings)
    if (!sized) continue
    const ratio = sized.height / sized.width
    if (
      sized.width >= 240 &&
      sized.height >= 120 &&
      ratio >= 0.28 &&
      ratio <= 3.4
    ) {
      return sized
    }
  }
  return null
}

function isPlaceholderIcon(rawUrl, homepage) {
  try {
    const icon = new URL(rawUrl)
    const site = new URL(homepage)
    return (
      icon.hostname.replace(/^www\./i, "").toLowerCase() ===
        site.hostname.replace(/^www\./i, "").toLowerCase() &&
      icon.pathname === "/favicon.ico" &&
      !icon.search
    )
  } catch {
    return true
  }
}

function pageIconUrl(html, baseUrl) {
  const tags = String(html).match(/<link\b[^>]*>/gi) || []
  const candidates = tags
    .map((tag) => {
      const rel = (attr(tag, "rel") || "").toLowerCase()
      if (!/(?:^|\s)(?:shortcut\s+)?icon(?:\s|$)|apple-touch-icon/i.test(rel))
        return null
      const url = normalizeHttpUrl(attr(tag, "href"), baseUrl)
      if (!url) return null
      const sizes = attr(tag, "sizes") || ""
      const size = Math.max(
        0,
        ...(sizes.match(/\d+/g) || []).map((value) => Number(value) || 0)
      )
      const score =
        size +
        (/apple-touch-icon/i.test(rel) ? 48 : 0) +
        (/\.svg(?:\?|$)/i.test(url) ? 96 : 0)
      return { url, score }
    })
    .filter(Boolean)
  return candidates.sort((a, b) => b.score - a.score)[0]?.url || null
}

async function hydrateSourceIcons(blogs, settings) {
  const candidates = blogs.filter(
    (blog) =>
      blog?.homepage &&
      (!blog.iconUrl || isPlaceholderIcon(blog.iconUrl, blog.homepage))
  )
  await mapLimit(candidates, 8, async (blog) => {
    try {
      const response = await fetchText(blog.homepage, {
        accept: "text/html, application/xhtml+xml;q=0.9, */*;q=0.3",
        maxBytes: MAX_HTML_BYTES,
        timeoutMs: settings.feedTimeoutMs,
        userAgent: USER_AGENT,
        allowPartial: true,
      })
      const iconUrl = pageIconUrl(response.text, response.url)
      if (iconUrl) blog.iconUrl = iconUrl
    } catch {
      // Keep the favicon fallback; the next crawl can retry this homepage.
    }
  })
}

async function articleMetadata(articleUrl, settings) {
  try {
    const response = await fetchText(articleUrl, {
      accept: "text/html, application/xhtml+xml;q=0.9, */*;q=0.3",
      maxBytes: MAX_HTML_BYTES,
      timeoutMs: settings.feedTimeoutMs,
      userAgent: USER_AGENT,
      allowPartial: true,
    })
    const html = response.text
    const meta = (property) => {
      const patterns = [
        new RegExp(
          `<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']+)["']`,
          "i"
        ),
        new RegExp(
          `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${property}["']`,
          "i"
        ),
      ]
      return patterns.map((pattern) => pattern.exec(html)?.[1]).find(Boolean)
    }
    const width = Number(meta("og:image:width"))
    const height = Number(meta("og:image:height"))
    const iconUrl = pageIconUrl(html, response.url)
    const covers = []
    const image =
      meta("og:image:secure_url") || meta("og:image") || meta("twitter:image")
    if (image) {
      const normalized = normalizeHttpUrl(image, response.url)
      covers.push({
        url: plausibleCover(normalized) ? normalized : null,
        width: width || undefined,
        height: height || undefined,
        type: "og",
      })
    }
    for (const url of imagesFromMarkup(html, response.url, 6)) {
      if (plausibleCover(url)) covers.push({ url, type: "article" })
    }
    return {
      covers: covers.filter((cover) => cover.url),
      iconUrl,
      description: cleanExcerpt(
        meta("og:description") ||
          meta("description") ||
          meta("twitter:description") ||
          ""
      ),
    }
  } catch {
    return { covers: [], iconUrl: null, description: "" }
  }
}

async function hydratePosts(posts, settings, blogsBySourceKey) {
  const selected = posts.slice(
    0,
    Math.min(posts.length, settings.maxPosts + 40)
  )
  await mapLimit(selected, 8, async (post) => {
    post.cover = await selectCover(post._coverCandidates, settings)
  })

  const articlePosts = selected.slice(0, settings.articleHydrationLimit)
  await mapLimit(articlePosts, 4, async (post) => {
    const metadata = await articleMetadata(post.url, settings)
    if (
      post.excerpt === "暂无摘要，打开原文阅读全文。" &&
      metadata.description
    ) {
      post.excerpt = metadata.description
    }
    if (metadata.iconUrl) {
      const blog = blogsBySourceKey.get(post.sourceKey)
      if (
        blog &&
        (!blog.iconUrl ||
          (isPlaceholderIcon(blog.iconUrl, blog.homepage) &&
            !isPlaceholderIcon(metadata.iconUrl, blog.homepage)))
      ) {
        blog.iconUrl = metadata.iconUrl
      }
      post.sourceIcon = blog?.iconUrl || metadata.iconUrl
    }
    const ogCover = await selectCover(
      metadata.covers.filter((cover) => cover.type === "og"),
      settings
    )
    if (ogCover) {
      post.cover = ogCover
    } else if (!post.cover && metadata.covers.length) {
      post.cover = await selectCover(
        [...(post._coverCandidates || []), ...metadata.covers],
        settings
      )
    }
  })

  for (const post of posts) delete post._coverCandidates
  return selected
}

function mergePreviousPosts(previous, current, blogs, settings) {
  const now = nowSec()
  const cutoff = now - settings.retainPostsDays * 86400
  const sourceKeys = new Set(blogs.map((blog) => blog.sourceKey))
  const merged = new Map()
  for (const post of [...previous, ...current]) {
    if (!post?.url || !post?.sourceKey || !sourceKeys.has(post.sourceKey))
      continue
    if (isPlaceholderPost(post.title, post.excerpt, post.url)) continue
    if (post.publishedAt && post.publishedAt < cutoff) continue
    post.title = stripHtml(post.title)
    post.excerpt =
      cleanExcerpt(post.excerpt) || "暂无摘要，打开原文阅读全文。"
    post.time = relativeTime(post.publishedAt)
    merged.set(post.url, post)
  }
  return [...merged.values()].sort(
    (a, b) => (b.publishedAt || 0) - (a.publishedAt || 0)
  )
}

function chooseLatest(posts, maxPosts) {
  const selected = []
  const counts = new Map()
  for (const post of posts) {
    const count = counts.get(post.sourceKey) || 0
    if (count >= 2) continue
    selected.push(post)
    counts.set(post.sourceKey, count + 1)
    if (selected.length >= maxPosts) return selected
  }
  for (const post of posts) {
    if (selected.includes(post)) continue
    selected.push(post)
    if (selected.length >= maxPosts) break
  }
  return selected
}

function interleaveBySource(posts) {
  const queues = new Map()
  for (const post of posts) {
    if (!queues.has(post.sourceKey)) queues.set(post.sourceKey, [])
    queues.get(post.sourceKey).push(post)
  }
  const lists = [...queues.values()]
  const output = []
  let index = 0
  while (output.length < posts.length) {
    let added = false
    for (const list of lists) {
      if (list[index]) {
        output.push(list[index])
        added = true
      }
    }
    if (!added) break
    index += 1
  }
  return output
}

function nextRetryAt(failures, now) {
  const delay = Math.min(7 * 86400, 6 * 3600 * 2 ** Math.min(failures, 5))
  return now + delay
}

async function main() {
  const config = JSON.parse(await readFile(configFile, "utf8"))
  const settings = crawlSettings(config)
  const previousCatalog = await readJson(catalogFile, {
    generated_at: null,
    blog_count: 0,
    feed_count: 0,
    directory_count: 0,
    directories: [],
    blogs: [],
  })
  const previousPayload = await readJson(outputFile, { posts: [] })
  const state = await readJson(stateFile, {
    updated_at: null,
    feeds: {},
    discovery: {},
  })
  state.feeds ||= {}
  state.discovery ||= {}
  const now = nowSec()

  const directoryResults = []
  const directoryErrors = []
  for (const directory of config.directories || []) {
    if (directory.enabled === false) continue
    try {
      const result = await loadDirectory(directory, settings)
      directoryResults.push({ directory, ...result, entries: result.entries })
      console.log(`✓ 目录 ${directory.name}: ${result.entries.length}`)
    } catch (error) {
      directoryErrors.push({
        key: directory.key,
        name: directory.name,
        error: error instanceof Error ? error.message : String(error),
      })
      console.warn(
        `✗ 目录 ${directory.name}: ${error instanceof Error ? error.message : error}`
      )
    }
  }

  const catalog = buildCatalog(
    config,
    directoryResults,
    previousCatalog,
    directoryErrors
  )
  const blogs = catalog.blogs
  const prefetched = new Map()

  const discoveryQueue = blogs
    .filter((blog) => !blog.feedUrl)
    .sort((a, b) => {
      const sa = state.discovery[a.sourceKey] || {}
      const sb = state.discovery[b.sourceKey] || {}
      return (
        (sa.nextRetryAt || 0) - (sb.nextRetryAt || 0) ||
        hashNumber(a.sourceKey) - hashNumber(b.sourceKey)
      )
    })
    .filter((blog) => {
      const entry = state.discovery[blog.sourceKey] || {}
      return (entry.nextRetryAt || 0) <= now
    })
    .slice(0, settings.discoverPerRun)

  await mapLimit(discoveryQueue, settings.requestConcurrency, async (blog) => {
    const result = await discoverFeed(blog, settings)
    const entry = state.discovery[blog.sourceKey] || {
      failures: 0,
      firstAttemptAt: now,
    }
    entry.lastAttemptAt = now
    if (result) {
      blog.feedUrl = result.feedUrl
      blog.feedTitle = result.feed.title || blog.feedTitle || null
      if (!blog.name || blog.name === blog.siteKey) {
        blog.name = blog.feedTitle || blog.siteKey
      }
      prefetched.set(blog.sourceKey, result.feed)
      entry.failures = 0
      entry.nextRetryAt = 0
      entry.discoveredAt = now
      console.log(`↗ 发现 RSS ${blog.name}: ${result.feedUrl}`)
    } else {
      entry.failures = (entry.failures || 0) + 1
      entry.nextRetryAt = now + 7 * 86400
      console.warn(`✗ 未找到 RSS ${blog.name}`)
    }
    state.discovery[blog.sourceKey] = entry
  })

  const feedQueue = blogs
    .filter((blog) => blog.feedUrl)
    .map((blog) => ({
      blog,
      entry: state.feeds[blog.sourceKey] || {},
    }))
    .filter(({ entry }) => (entry.nextRetryAt || 0) <= now)
    .sort((a, b) => {
      if (a.blog.priority !== b.blog.priority) return a.blog.priority ? -1 : 1
      return (
        (a.entry.lastCheckedAt || 0) - (b.entry.lastCheckedAt || 0) ||
        hashNumber(a.blog.sourceKey) - hashNumber(b.blog.sourceKey)
      )
    })
    .slice(0, settings.feedsPerRun)

  let failedFeeds = 0
  const configuredFailures = []
  const crawlResults = await mapLimit(
    feedQueue,
    settings.requestConcurrency,
    async ({ blog, entry }) => {
      try {
        const feed =
          prefetched.get(blog.sourceKey) ||
          (await loadFeed(blog.feedUrl, settings))
        if ((!blog.name || blog.name === blog.siteKey) && feed.title) {
          blog.name = feed.title
          blog.nameFromFeed = true
        }
        blog.feedTitle = feed.title || blog.feedTitle || null
        const posts = []
        for (const item of feed.items.slice(0, settings.articlesPerFeed)) {
          const post = postFromItem(item, blog, feed, settings)
          if (post) posts.push(post)
        }
        state.feeds[blog.sourceKey] = {
          lastCheckedAt: now,
          lastSuccessAt: now,
          failures: 0,
          nextRetryAt: 0,
          lastError: null,
        }
        console.log(`✓ ${blog.name}: ${posts.length}`)
        return { blog, posts, ok: true }
      } catch (error) {
        failedFeeds += 1
        const failures = (entry.failures || 0) + 1
        state.feeds[blog.sourceKey] = {
          lastCheckedAt: now,
          lastSuccessAt: entry.lastSuccessAt || 0,
          failures,
          nextRetryAt: nextRetryAt(failures, now),
          lastError: truncate(
            error instanceof Error ? error.message : String(error),
            200
          ),
        }
        if (blog.priority) configuredFailures.push(blog.name)
        console.warn(
          `✗ ${blog.name}: ${error instanceof Error ? error.message : error}`
        )
        return { blog, posts: [], ok: false }
      }
    }
  )

  const currentPosts = crawlResults.flatMap((result) => result.posts)
  const sortedCandidates = [...currentPosts].sort(
    (a, b) => (b.publishedAt || 0) - (a.publishedAt || 0)
  )
  const blogsBySourceKey = new Map(blogs.map((blog) => [blog.sourceKey, blog]))
  const activeSourceKeys = new Set(currentPosts.map((post) => post.sourceKey))
  await hydrateSourceIcons(
    blogs.filter((blog) => activeSourceKeys.has(blog.sourceKey)),
    settings
  )
  for (const post of currentPosts) {
    const blog = blogsBySourceKey.get(post.sourceKey)
    if (blog?.iconUrl) post.sourceIcon = blog.iconUrl
  }
  const hydrated = await hydratePosts(
    sortedCandidates,
    settings,
    blogsBySourceKey
  )
  if (process.env.BLOGSTREAM_DEBUG === "1") {
    console.log(
      `debug posts: current=${currentPosts.length} candidates=${sortedCandidates.length} hydrated=${hydrated.length}`
    )
  }
  const previousPosts = Array.isArray(previousPayload.posts)
    ? previousPayload.posts
    : []
  const merged = mergePreviousPosts(previousPosts, hydrated, blogs, settings)
  catalog.blog_count = blogs.length
  catalog.feed_count = blogs.filter((blog) => blog.feedUrl).length
  if (process.env.BLOGSTREAM_DEBUG === "1") {
    console.log(
      `debug posts: previous=${previousPosts.length} merged=${merged.length}`
    )
  }
  const selected = chooseLatest(merged, settings.maxPosts)
  if (selected.length === 0) {
    throw new Error("没有抓到可展示的文章；保留上一次快照")
  }
  const posts = interleaveBySource(selected)
  for (const post of posts) {
    const blog = blogsBySourceKey.get(post.sourceKey)
    post.tags = uniqueStrings(
      (post.tags || [])
        .map(normalizeTag)
        .filter((tag) => tag && tag.toLowerCase() !== "go"),
      4
    )
    post.sourceKind ||= blog?.kind || "blog"
    if (blog?.iconUrl) post.sourceIcon = blog.iconUrl
    post.directories = uniqueStrings(
      [...(post.directories || []), ...(blog?.directories || [])],
      4
    )
  }
  posts.forEach((post, index) => {
    post.heat = Math.max(
      50,
      99 - Math.round((index * 49) / Math.max(1, posts.length - 1))
    )
  })

  // Keep articles from the previous snapshot in the catalog for the merge on
  // the next run, but never put them into the public catalog file.
  const catalogForDisk = { ...catalog, blogs }
  const feedStateKeys = new Set(
    blogs.filter((blog) => blog.feedUrl).map((blog) => blog.sourceKey)
  )
  state.feeds = Object.fromEntries(
    Object.entries(state.feeds).filter(([key]) => feedStateKeys.has(key))
  )
  state.discovery = Object.fromEntries(
    Object.entries(state.discovery).filter(([key]) =>
      blogs.some((blog) => blog.sourceKey === key)
    )
  )
  state.updated_at = new Date().toISOString()

  const payload = {
    generated_at: new Date().toISOString(),
    count: posts.length,
    source_count: new Set(posts.map((post) => post.sourceKey)).size,
    blog_count: catalog.blog_count,
    feed_count: catalog.feed_count,
    directory_count: catalog.directory_count,
    configured_feed_count: (config.feeds || []).filter(
      (feed) => feed.enabled !== false
    ).length,
    checked_feeds: feedQueue.length,
    failed_feeds: failedFeeds,
    directories: catalog.directories,
    directory_errors: directoryErrors.map((error) => error.name),
    failed_sources: uniqueStrings(configuredFailures, 6),
    stale_sources: uniqueStrings(configuredFailures, 6),
    posts,
  }

  await mkdir(outputDir, { recursive: true })
  await mkdir(dirname(catalogFile), { recursive: true })
  await writeFile(catalogFile, `${JSON.stringify(catalogForDisk, null, 2)}\n`)
  await writeFile(stateFile, `${JSON.stringify(state, null, 2)}\n`)
  await writeFile(outputFile, `${JSON.stringify(payload, null, 2)}\n`)
  console.log(
    `wrote ${posts.length} posts from ${payload.source_count} sources; ` +
      `catalog ${catalog.blog_count} blogs / ${catalog.feed_count} feeds; ` +
      `checked ${feedQueue.length} feeds`
  )
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
