import assert from "node:assert/strict"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"
import AxeBuilder from "@axe-core/playwright"
import { preview } from "vite"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const basePath = process.env.SMOKE_BASE || "/blogstream/"
const port = Number(process.env.SMOKE_PORT || 4175)
process.env.VITE_BASE = basePath

const server = await preview({
  root,
  base: basePath,
  preview: { host: "127.0.0.1", port, strictPort: true },
})
const origin = `http://127.0.0.1:${port}`
const baseUrl = `${origin}${basePath}`
const browser = await chromium.launch({ headless: true })

function closeServer() {
  return new Promise((resolveClose) => server.httpServer.close(resolveClose))
}

try {
  const metadata = await fetch(`${baseUrl}data/latest.json`)
  assert.equal(metadata.status, 200)
  assert.match(metadata.headers.get("content-type") || "", /application\/json/)
  const payload = await metadata.json()
  assert.ok(payload.posts.length >= 20, "feed should contain at least 20 posts")
  assert.ok(
    new Set(payload.posts.slice(0, 12).map((post) => post.sourceKey)).size >= 5,
    "the first page should contain at least five sources"
  )
  const categoryToClick =
    ["产品", "生活", "技术", "阅读", "旅行"].find((category) =>
      payload.posts.some((post) => post.category === category)
    ) || "生活"

  for (const [name, width, height] of [
    ["mobile", 390, 844],
    ["tablet", 768, 900],
    ["desktop", 1440, 1000],
  ]) {
    const context = await browser.newContext({ viewport: { width, height } })
    const page = await context.newPage()
    const pageErrors = []
    page.on("pageerror", (error) => pageErrors.push(error.message))
    await page.goto(baseUrl, { waitUntil: "domcontentloaded" })
    await page.locator('main button[aria-haspopup="dialog"]').first().waitFor()
    await page.waitForTimeout(400)

    const layout = await page.evaluate(() => ({
      bodyWidth: document.body.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      cards: document.querySelectorAll('main button[aria-haspopup="dialog"]')
        .length,
      tabs: document.querySelectorAll('nav[aria-label="内容分类"] button')
        .length,
      bottomButtons: document.querySelectorAll("nav.fixed button").length,
      cardHeights: [
        ...document.querySelectorAll(
          'main button[aria-haspopup="dialog"] > div:first-child'
        ),
      ]
        .slice(0, 12)
        .map((element) => Math.round(element.getBoundingClientRect().height)),
    }))
    assert.ok(
      layout.bodyWidth <= layout.clientWidth,
      `${name} has horizontal overflow`
    )
    assert.ok(layout.cards >= 10, `${name} rendered too few cards`)
    assert.equal(layout.tabs, 7, `${name} should render all seven channels`)
    assert.equal(
      layout.bottomButtons,
      5,
      `${name} should render five primary nav items`
    )
    assert.ok(
      new Set(layout.cardHeights).size >= 3,
      `${name} card heights should vary`
    )

    const accessibility = await new AxeBuilder({ page }).analyze()
    assert.equal(
      accessibility.violations.length,
      0,
      `${name} has axe violations`
    )

    if (name === "mobile") {
      await page
        .getByRole("button", { name: categoryToClick, exact: true })
        .click()
      await page.waitForURL(
        (url) => new URL(url).searchParams.get("tab") === categoryToClick
      )
      await page
        .locator('main button[aria-haspopup="dialog"]')
        .first()
        .waitFor()

      await page.keyboard.press("Control+K")
      await page.locator("#mobile-search").waitFor({ state: "visible" })
      await page.keyboard.press("Escape")
      await page.locator("#mobile-search").waitFor({ state: "hidden" })

      await page.getByRole("button", { name: "更多" }).click()
      await page
        .getByText("意见反馈", { exact: true })
        .waitFor({ state: "visible" })
      await page
        .getByText("关于博流", { exact: true })
        .waitFor({ state: "visible" })
      await page.keyboard.press("Escape")

      await page.evaluate(() => {
        window.__blogstreamOpenedUrl = null
        window.open = (url) => {
          window.__blogstreamOpenedUrl = String(url)
          return null
        }
      })
      await page.getByRole("button", { name: "投稿 RSS" }).click()
      const issueLink = await page.evaluate(() => window.__blogstreamOpenedUrl)
      const issueUrl = new URL(issueLink)
      assert.equal(issueUrl.origin, "https://github.com")
      assert.equal(
        issueUrl.pathname.toLowerCase(),
        "/dearlicy/blogstream/issues/new"
      )
      assert.equal(issueUrl.searchParams.get("template"), "rss-submission.yml")
    }

    assert.deepEqual(pageErrors, [], `${name} raised runtime errors`)
    await context.close()
  }

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  })
  const page = await context.newPage()
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" })
  await page.locator('main button[aria-haspopup="dialog"]').first().click()
  await page.locator(".post-detail-shell").waitFor({ state: "visible" })
  await page.waitForTimeout(400)
  const detailRect = await page.locator(".post-dialog").evaluate((element) => {
    const rect = element.getBoundingClientRect()
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
  })
  assert.ok(detailRect.x >= -1 && detailRect.x + detailRect.width <= 391)
  assert.ok(detailRect.y >= 0 && detailRect.y + detailRect.height <= 845)
  const detailAccessibility = await new AxeBuilder({ page }).analyze()
  assert.equal(
    detailAccessibility.violations.length,
    0,
    "mobile detail has axe violations"
  )
  await page.locator(".post-detail-close").click()
  await page.locator(".post-detail-shell").waitFor({ state: "detached" })

  const serviceWorker = await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) return false
    return Promise.race([
      navigator.serviceWorker.ready.then(() => true),
      new Promise((resolveTimeout) =>
        setTimeout(() => resolveTimeout(false), 5_000)
      ),
    ])
  })
  assert.equal(serviceWorker, true, "service worker did not become ready")

  for (const path of ["manifest.webmanifest", "sw.js", "favicon.svg"]) {
    const response = await context.request.get(`${baseUrl}${path}`)
    assert.equal(response.status(), 200, `${path} should be reachable`)
  }

  await context.close()
  console.log(`smoke ok: ${baseUrl}`)
} finally {
  await browser.close()
  await closeServer()
}
