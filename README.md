# 博流 · BlogStream

> 让独立博客，连成一条流。

博流是一个纯 Web 的独立博客发现流。它先同步 [开往 Travellings](https://www.travellings.cn) 与 [中文独立博客列表](https://github.com/timqian/chinese-independent-blogs)，再沿着每个博客自己的 RSS 读取最新文章，用移动端优先的瀑布流呈现。也可以在配置里加入任意 RSS 来源。

品牌、文案、图标和视觉资产均为自有方案，不使用第三方社区的名称、Logo 或官方素材。

## 功能

- 响应式瀑布流：手机、平板和桌面按可用宽度动态计算列数，不留下空列
- 推荐、最新、生活、技术、产品、旅行、阅读频道
- 搜索、封面筛选、长摘要筛选，状态写入 URL
- 站内详情弹层，不使用 iframe；作者卡片展示博客图标、收录来源和双入口
- 站点图标优先读取博客主页的 `<link rel="icon">`，失败时依次回退到 favicon、图标服务与首字母
- 瀑布流、切换和详情弹层带克制的入场与悬停动画，并尊重减少动态效果设置
- 卡片用真实发布时间替代虚构点赞，不模拟登录、收藏或点赞
- 移动端四栏底部导航：首页、最新、分类、推荐
- “推荐博客”按钮直接打开当前仓库的博客推荐 Issue 表单
- 意见反馈放在顶部更多菜单，不再占用底部导航
- PWA manifest、service worker、离线缓存
- 生产子路径 GitHub Pages 部署
- axe 可访问性回归、Playwright 生产烟雾测试

## 技术栈

- React 19 + TypeScript + Vite 8
- Tailwind CSS v4 + Shadcn / Radix
- Node.js RSS 抓取器
- GitHub Actions + GitHub Pages
- GitHub Issue Forms + 自动 RSS 校验机器人

## 本地运行

```bash
npm install
npm run dev
```

生产构建与预览：

```bash
VITE_BASE=/blogstream/ npm run build
VITE_BASE=/blogstream/ npm run preview
```

质量检查：

```bash
npm run lint
npm run typecheck
npm run check:data
npx playwright install chromium
VITE_BASE=/blogstream/ npm run build
SMOKE_BASE=/blogstream/ npm run test:smoke
```

## 数据

抓取博客目录并生成静态快照：

```bash
npm run data
```

输出：

```text
data/blog-catalog.json        # 目录中发现的博客与 RSS 地址，仅供抓取
data/crawl-state.json         # 轮转、退避与发现状态
public/data/latest.json       # 前端读取的文章快照
```

### 博客目录

博流默认同步两个目录：

- **开往 Travellings**：`api.travellings.cn/all`，只收录 `RUN` / `LOST` 成员
- **中文独立博客列表**：仓库中的 `blogs-original.csv`，直接读取 RSS 和标签

同一博客出现在两个目录时只保留一个来源，并合并两边的标签。开往成员没有 RSS 时，工作流会读取主页的 `<link rel="alternate">`，再尝试 `/feed`、`/rss.xml`、`/atom.xml` 等常见地址。

### 自选 RSS

`feeds` 可以直接加入资讯、周刊、播客、视频或任意 RSS / Atom / JSON Feed：

```json
{
  "feeds": [
    {
      "name": "少数派",
      "url": "https://sspai.com/feed",
      "homepage": "https://sspai.com/",
      "kind": "news",
      "tags": ["科技", "效率"],
      "enabled": true
    }
  ]
}
```

`kind` 支持：

```text
blog | news | newsletter | podcast | video | forum | other
```

### 抓取策略

- 目录每天同步；已发现的 RSS 会写回 `data/blog-catalog.json`
- 单次默认检查 300 个 RSS，下一轮优先检查更久未访问的来源
- 失败采用指数退避，不会每轮重复请求失效博客
- 单次默认发现 32 个新 RSS，发现失败后 7 天再试
- 推荐流按来源轮换，前 12 篇尽量来自 12 个不同博客
- “最新”严格按 `publishedAt` 排序
- 每个 Feed 默认读取 4 条，最终快照默认保留 480 篇
- 只保存文章元数据和外部图片 URL，不下载、不转存图片
- 封面只读取文件头识别宽高，并跳过极端横条
- 过滤博客模板的占位文章，清理摘要中的 Markdown 引用符和演示文案
- 抓取失败时保留 365 天内的旧文章，避免一次网络波动清空瀑布流

可在运行前临时调整：

```bash
BLOGSTREAM_FEEDS_PER_RUN=40 \
BLOGSTREAM_DISCOVER_PER_RUN=8 \
BLOGSTREAM_MAX_POSTS=48 \
npm run data
```

所有目录、Feed 与抓取参数都在 `sources.json`。

## GitHub 自动流

- `ci.yml`：lint、类型检查、数据校验、生产构建、Playwright 与 axe 回归
- `crawl.yml`：每天同步目录、发现 RSS、轮转抓取文章，提交目录/状态/文章快照并触发 Pages 更新
- `validate-rss.yml`：处理 RSS 投稿 Issue，每天重试临时失败的源
- `pages.yml`：构建并发布 GitHub Pages

RSS 投稿流程：

1. 用户在站内点击“投稿”，直接打开当前仓库的 `rss-submission.yml` Issue 表单
2. 工作流检查权限确认、URL、公网地址、RSS XML 和文章条目
3. 格式错误、内网地址或空 RSS：评论说明并关闭为未计划
4. 403、429、5xx、超时：标记 `rss-pending`，保留 Issue 并每日重试
5. 验证通过：写入 `sources.json.feeds`、更新目录/状态/文章快照、提交、关闭为已完成并触发 Pages

验证器会对每个重定向再次检查目标，并把校验后的 DNS 地址固定到本次连接，避免投稿触发内网访问。

## Pages 部署

1. 仓库 Settings → Pages → Source 选择 **GitHub Actions**
2. push 到 `main`，或手动运行 `Deploy BlogStream`
3. 等待 workflow 完成，访问：

```text
https://<owner>.github.io/blogstream/
```

构建会自动注入：

```text
VITE_BASE=<Pages base path>
VITE_GITHUB_REPOSITORY=<current repository>
```

## URL 状态

```text
view=latest|categories|about
tab=推荐|生活|技术|产品|旅行|阅读
q=关键词
p=文章ID
cover=1
long=1
```

## 内容边界

站内不保存原文、评论或图片文件。详情只展示 RSS 元数据和摘要；“打开原文 / 去原文讨论”会把读者带到作者网站。
