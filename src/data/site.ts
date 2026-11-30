export const siteName = "博流"
export const siteEnglishName = "BLOGSTREAM"
export const siteTagline = "让独立博客，连成一条流"

const repository =
  (import.meta.env.VITE_GITHUB_REPOSITORY as string | undefined)?.trim() ||
  "DearLicy/blogstream"

export const repositoryUrl = `https://github.com/${repository}`

export function issueUrl(template: string) {
  return `${repositoryUrl}/issues/new?template=${encodeURIComponent(template)}`
}
