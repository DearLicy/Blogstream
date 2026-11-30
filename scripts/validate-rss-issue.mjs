import { execFileSync } from "node:child_process"
import { readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import Parser from "rss-parser"
import { decode } from "he"
import { fetchText } from "./lib/safe-fetch.mjs"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const sourcesPath = resolve(root, "sources.json")
const catalogPath = resolve(root, "data/blog-catalog.json")
const dataScript = resolve(root, "scripts/fetch-feeds.mjs")
const dryRun = process.env.DRY_RUN === "1"
const parser = new Parser()
const REPOSITORY = process.env.GITHUB_REPOSITORY || "DearLicy/blogstream"
const USER_AGENT = `Mozilla/5.0 (compatible; blogstream/0.2; RSS validation; +https://github.com/${REPOSITORY})`
const MAX_FEED_BYTES = 3_000_000
const PAGES_WORKFLOW = process.env.PAGES_WORKFLOW || "pages.yml"

function field(body, name) {
  const marker = `### ${name}`
  const start = body.indexOf(marker)
  if (start < 0) return ""
  const after = body.slice(start + marker.length)
  const next = after.search(/\n###\s/)
  return (next >= 0 ? after.slice(0, next) : after).replace(/^\s*\n/, "").trim()
}

function plain(value = "") {
  return decode(
    String(value)
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  )
}

function parseTags(value) {
  return [
    ...new Set(
      String(value)
        .split(/[,，、]/)
        .map((tag) => tag.trim())
        .filter(Boolean)
    ),
  ].slice(0, 6)
}

function keyFor(feed) {
  const host = new URL(feed).hostname.replace(/^www\./, "")
  return (
    host
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || `rss-${Date.now()}`
  )
}

function normalizeFeed(raw) {
  let value = String(raw || "").trim()
  if (value.startsWith("feed://"))
    value = `https://${value.slice("feed://".length)}`
  const url = new URL(value)
  if (!/^https?:$/.test(url.protocol)) throw new Error("只支持 http/https RSS")
  url.hash = ""
  return url.toString()
}

async function validateFeed(feed) {
  const response = await fetchText(feed, {
    accept:
      "application/rss+xml, application/atom+xml, application/xml, text/xml",
    maxBytes: MAX_FEED_BYTES,
    timeoutMs: 15_000,
    userAgent: USER_AGENT,
  })
  const xml = response.text
  let parsed
  try {
    parsed = await parser.parseString(xml)
  } catch (error) {
    throw new Error(
      `RSS 解析失败：${error instanceof Error ? error.message : "XML 格式无效"}`
    )
  }
  const items = (parsed.items || []).filter(
    (item) => item.title && (item.link || item.guid)
  )
  if (!items.length) throw new Error("RSS 中没有可读取的文章条目")
  return {
    title: plain(parsed.title || parsed.link || "未命名 RSS"),
    items: items.length,
  }
}

function issueMatches(issue) {
  const labels = (issue.labels || []).map((label) =>
    typeof label === "string" ? label : label.name
  )
  return (
    labels.includes("rss-submission") ||
    String(issue.title || "").startsWith("[RSS]")
  )
}

async function github(path, init = {}) {
  const token = process.env.GITHUB_TOKEN
  const repository = process.env.GITHUB_REPOSITORY
  if (!token || !repository) return null
  const api = process.env.GITHUB_API_URL || "https://api.github.com"
  const response = await fetch(`${api}${path.replace("{repo}", repository)}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "user-agent": "blogstream-rss-validator",
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...init.headers,
    },
  })
  if (response.status === 422 && path.endsWith("/labels")) return response
  if (!response.ok)
    throw new Error(
      `GitHub API ${response.status}: ${(await response.text()).slice(0, 300)}`
    )
  return response
}

async function ensureLabel(name, color) {
  await github("/repos/{repo}/labels", {
    method: "POST",
    body: JSON.stringify({
      name,
      color,
      description: "blogstream RSS submission",
    }),
  })
}

async function commentAndClose(issueNumber, state, reason) {
  if (dryRun || !process.env.GITHUB_TOKEN) return
  await ensureLabel("rss-accepted", "2da44e")
  await ensureLabel("rss-invalid", "cf222e")
  await ensureLabel("rss-pending", "bf8700")
  await ensureLabel("rss-duplicate", "8250df")
  await github(`/repos/{repo}/issues/${issueNumber}/comments`, {
    method: "POST",
    body: JSON.stringify({ body: reason }),
  })
  await github(`/repos/{repo}/issues/${issueNumber}/labels`, {
    method: "POST",
    body: JSON.stringify({ labels: [state] }),
  })
  if (state !== "rss-pending") {
    await github(`/repos/{repo}/issues/${issueNumber}`, {
      method: "PATCH",
      body: JSON.stringify({
        state: "closed",
        state_reason: state === "rss-accepted" ? "completed" : "not_planned",
      }),
    })
  }
}

async function processIssue(issue) {
  if (!issueMatches(issue)) {
    console.log("not an RSS submission; skipped")
    return "skipped"
  }

  const labels = (issue.labels || []).map((label) =>
    typeof label === "string" ? label : label.name
  )
  const alreadyPending = labels.includes("rss-pending")
  const body = issue.body || ""
  const feedValue = field(body, "RSS / Atom 地址")
  const name = field(body, "博客名称")
  const site = field(body, "博客首页")
  const tags = parseTags(field(body, "标签"))
  const kindLabel = field(body, "来源类型") || "其他"
  const kind =
    {
      博客: "blog",
      资讯: "news",
      周刊: "newsletter",
      播客: "podcast",
      视频: "video",
      论坛: "forum",
      其他: "other",
    }[kindLabel] || "other"
  const permission = field(body, "收录说明")
  const issueNumber = issue.number

  if (!/- \[[xX]\]/.test(permission)) {
    await commentAndClose(
      issueNumber,
      "rss-invalid",
      "没有确认公开 RSS 收录说明，暂时不能收录。"
    )
    console.log("rejected: permission not checked")
    return "invalid"
  }

  let feed
  try {
    feed = normalizeFeed(feedValue)
  } catch (error) {
    await commentAndClose(
      issueNumber,
      "rss-invalid",
      `RSS 地址无效：${error.message}`
    )
    console.log("rejected: invalid url")
    return "invalid"
  }

  const config = JSON.parse(await readFile(sourcesPath, "utf8"))
  config.feeds ||= []
  const catalog = JSON.parse(
    await readFile(catalogPath, "utf8").catch(() => '{"blogs":[]}')
  )
  if (
    config.feeds.some((source) => source.url === feed) ||
    (catalog.blogs || []).some((blog) => blog.feedUrl === feed)
  ) {
    await commentAndClose(
      issueNumber,
      "rss-duplicate",
      `这个 RSS 已经收录：${feed}`
    )
    console.log("duplicate")
    return "duplicate"
  }

  let validation
  try {
    validation = await validateFeed(feed)
  } catch (error) {
    const transient = error?.transient === true
    const state = transient ? "rss-pending" : "rss-invalid"
    if (!(transient && alreadyPending)) {
      const reason = transient
        ? `RSS 暂时无法验证：${error.message}\n\n可能是 403、429、超时或站点临时故障，工作流会每天自动重试。`
        : `RSS 验证未通过：${error.message}\n\n请修正 RSS 地址或确认它不是本地/内网地址后重新打开 Issue。`
      await commentAndClose(issueNumber, state, reason)
    }
    console.log(transient ? "pending:" : "invalid:", error.message)
    return transient ? "pending" : "invalid"
  }

  const keyBase = keyFor(feed)
  let key = keyBase
  let suffix = 2
  while (
    config.feeds.some((source) => source.key === key) ||
    config.feeds.some((source) => source.url && keyFor(source.url) === key)
  ) {
    key = `${keyBase}-${suffix++}`
  }
  const source = {
    key,
    name: plain(name) || validation.title,
    url: feed,
    homepage: site || new URL(feed).origin,
    tags,
    kind,
    enabled: true,
  }

  if (dryRun) {
    console.log(
      JSON.stringify({ status: "accepted", feed, source, validation }, null, 2)
    )
    return "accepted"
  }

  config.feeds.push(source)
  await writeFile(sourcesPath, `${JSON.stringify(config, null, 2)}\n`)

  try {
    execFileSync(process.execPath, [dataScript], {
      cwd: root,
      stdio: "inherit",
      env: process.env,
    })
    execFileSync("git", ["config", "user.name", "blogstream-bot"], {
      cwd: root,
      stdio: "inherit",
    })
    execFileSync(
      "git",
      ["config", "user.email", "blogstream-bot@users.noreply.github.com"],
      { cwd: root, stdio: "inherit" }
    )
    execFileSync(
      "git",
      [
        "add",
        "sources.json",
        "data/blog-catalog.json",
        "data/crawl-state.json",
        "public/data/latest.json",
      ],
      {
        cwd: root,
        stdio: "inherit",
      }
    )
    execFileSync("git", ["commit", "-m", `data: add ${source.name} RSS`], {
      cwd: root,
      stdio: "inherit",
    })
    execFileSync("git", ["push"], { cwd: root, stdio: "inherit" })
  } catch (error) {
    await commentAndClose(
      issueNumber,
      "rss-pending",
      `RSS 验证通过，但更新站点数据失败：${error instanceof Error ? error.message : "未知错误"}\n\n工作流会每天自动重试。`
    )
    console.log("pending: publish failed")
    return "pending"
  }

  await commentAndClose(
    issueNumber,
    "rss-accepted",
    `已收录 **${source.name}**。\n\n- RSS：${feed}\n- 已读取条目：${validation.items}\n\n数据快照会在下一次 Pages 部署后显示。`
  )
  console.log("accepted")

  if (process.env.GITHUB_TOKEN) {
    const defaultBranch =
      process.env.DEFAULT_BRANCH || process.env.GITHUB_REF_NAME || "main"
    await github(
      `/repos/{repo}/actions/workflows/${PAGES_WORKFLOW}/dispatches`,
      {
        method: "POST",
        body: JSON.stringify({ ref: defaultBranch }),
      }
    ).catch((error) => console.warn(`pages dispatch failed: ${error.message}`))
  }
  return "accepted"
}

async function main() {
  if (process.env.VALIDATE_PENDING === "1") {
    if (!process.env.GITHUB_TOKEN || !process.env.GITHUB_REPOSITORY) {
      throw new Error(
        "VALIDATE_PENDING=1 需要 GITHUB_TOKEN 和 GITHUB_REPOSITORY"
      )
    }
    const response = await github(
      "/repos/{repo}/issues?state=open&labels=rss-pending&per_page=50"
    )
    const issues = await response.json()
    const submissions = issues.filter(
      (issue) => !issue.pull_request && issueMatches(issue)
    )
    console.log(`pending RSS submissions: ${submissions.length}`)
    for (const issue of submissions) await processIssue(issue)
    return
  }

  const eventPath = process.env.GITHUB_EVENT_PATH
  if (!eventPath) throw new Error("缺少 GITHUB_EVENT_PATH")
  const event = JSON.parse(await readFile(eventPath, "utf8"))
  if (!event.issue) return
  await processIssue(event.issue)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
