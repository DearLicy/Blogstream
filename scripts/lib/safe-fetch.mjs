import { lookup } from "node:dns/promises"
import http from "node:http"
import https from "node:https"

const PRIVATE_HOST =
  /^(localhost|0\.0\.0\.0|127\.|10\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i

function normalizeHost(host) {
  return String(host)
    .replace(/^\[|\]$/g, "")
    .toLowerCase()
}

export function isPrivateAddress(address) {
  const value = normalizeHost(address)
  return (
    PRIVATE_HOST.test(value) ||
    value === "::1" ||
    value === "::" ||
    value.startsWith("::ffff:") ||
    /^f[cd]/i.test(value) ||
    /^fe[89ab]/i.test(value) ||
    /^ff/i.test(value)
  )
}

async function resolveHost(host) {
  const normalized = normalizeHost(host)
  if (!normalized || isPrivateAddress(normalized)) {
    throw new Error("不允许访问本地或内网地址")
  }
  let addresses
  try {
    addresses = await lookup(normalized, { all: true, verbatim: true })
  } catch (error) {
    error.transient = /EAI_AGAIN|ETIMEOUT|ESERVFAIL/i.test(
      String(error.code || "")
    )
    throw error
  }
  if (!addresses.length) throw new Error("域名无法解析")
  if (addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new Error("目标地址指向内网")
  }
  return addresses
}

function publicLookup(hostname, options, callback) {
  resolveHost(hostname)
    .then((addresses) => {
      if (options?.all) {
        callback(null, addresses)
        return
      }
      const preferred =
        addresses.find((entry) => entry.family === 4) || addresses[0]
      callback(null, preferred.address, preferred.family)
    })
    .catch(callback)
}

function requestOnce(
  rawUrl,
  { accept, maxBytes, timeoutMs, userAgent, headers, allowPartial }
) {
  return new Promise((resolve, reject) => {
    const url = new URL(rawUrl)
    if (url.username || url.password) {
      return reject(new Error("URL 不能包含用户名或密码"))
    }
    if (!/^https?:$/.test(url.protocol)) {
      return reject(new Error("只支持 http/https 地址"))
    }
    const client = url.protocol === "https:" ? https : http
    const request = client.request(
      url,
      {
        method: "GET",
        headers: {
          "user-agent": userAgent,
          accept,
          ...headers,
        },
        lookup: publicLookup,
        timeout: timeoutMs,
      },
      (response) => {
        const status = response.statusCode || 0
        if (status >= 300 && status < 400) {
          const location = response.headers.location
          response.resume()
          if (!location) return reject(new Error("重定向缺少 Location"))
          return resolve({ redirect: new URL(location, url).toString() })
        }
        if (status < 200 || status >= 300) {
          response.resume()
          const error = new Error(`HTTP ${status}`)
          error.status = status
          error.transient =
            status === 408 || status === 425 || status === 429 || status >= 500
          return reject(error)
        }
        const chunks = []
        let size = 0
        let settled = false
        response.on("data", (chunk) => {
          if (settled) return
          const remaining = maxBytes - size
          if (chunk.length > remaining) {
            if (allowPartial) {
              chunks.push(chunk.subarray(0, Math.max(0, remaining)))
              settled = true
              response.destroy()
              resolve({
                url: url.toString(),
                status,
                headers: response.headers,
                contentType: String(response.headers["content-type"] || ""),
                body: Buffer.concat(chunks),
                partial: true,
              })
            } else {
              response.destroy(new Error("响应内容过大"))
            }
            return
          }
          chunks.push(chunk)
          size += chunk.length
        })
        response.on("end", () => {
          if (settled) return
          settled = true
          resolve({
            url: url.toString(),
            status,
            headers: response.headers,
            contentType: String(response.headers["content-type"] || ""),
            body: Buffer.concat(chunks),
            partial: false,
          })
        })
        response.on("error", (error) => {
          if (!settled) reject(error)
        })
      }
    )
    request.on("timeout", () => {
      const error = new Error("请求超时")
      error.transient = true
      request.destroy(error)
    })
    request.on("error", (error) => {
      if (error.code && /EAI_AGAIN|ETIMEOUT|ESERVFAIL/i.test(error.code)) {
        error.transient = true
      }
      reject(error)
    })
    request.end()
  })
}

export async function safeFetch(
  rawUrl,
  {
    accept = "*/*",
    maxBytes = 3_000_000,
    timeoutMs = 15_000,
    userAgent = "BlogStream/0.1",
    headers = {},
    allowPartial = false,
  } = {}
) {
  if (!(maxBytes > 0) || !(timeoutMs > 0)) {
    throw new Error("maxBytes 和 timeoutMs 必须大于 0")
  }
  let current = rawUrl
  for (let hop = 0; hop <= 5; hop += 1) {
    const result = await requestOnce(current, {
      accept,
      maxBytes,
      timeoutMs,
      userAgent,
      headers,
      allowPartial,
    })
    if (!result.redirect) return result
    current = result.redirect
  }
  throw new Error("重定向次数过多")
}

function responseCharset(response) {
  const fromHeader = /charset\s*=\s*["']?([^;"'\s]+)/i.exec(
    response.contentType || ""
  )?.[1]
  const head = response.body.toString(
    "latin1",
    0,
    Math.min(1024, response.body.length)
  )
  const fromDocument =
    /<\?xml[^>]+encoding\s*=\s*["']([^"']+)/i.exec(head)?.[1] ||
    /<meta[^>]+charset\s*=\s*["']?([^;"'\s/>]+)/i.exec(head)?.[1]
  let charset = String(fromHeader || fromDocument || "utf-8")
    .trim()
    .toLowerCase()
  if (charset === "gb2312") charset = "gbk"
  return charset
}

export async function fetchText(rawUrl, options = {}) {
  const response = await safeFetch(rawUrl, options)
  let text
  try {
    text = new TextDecoder(responseCharset(response)).decode(response.body)
  } catch {
    text = response.body.toString("utf8")
  }
  return {
    ...response,
    text,
  }
}
