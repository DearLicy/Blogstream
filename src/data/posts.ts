export const categories = [
  "推荐",
  "生活",
  "技术",
  "产品",
  "旅行",
  "阅读",
] as const
export type Category = (typeof categories)[number]

export type Post = {
  id: string
  title: string
  excerpt: string
  url: string
  source: string
  sourceKey: string
  sourceUrl?: string
  sourceKind?: string
  sourceIcon?: string
  directories?: string[]
  author: string
  authorInitial: string
  time: string
  publishedAt?: number
  category: Category
  tags: string[]
  cover?: {
    url: string
    width: number
    height: number
  }
  heat: number
}

const cover = (seed: string, width = 900, height = 1200) => ({
  url: `https://picsum.photos/seed/${seed}/${width}/${height}`,
  width,
  height,
})

export const posts: Post[] = [
  {
    id: "shanhai-01",
    title: "把周末交给一条没有名字的山路",
    excerpt:
      "从山脚出发的时候还在下雨，走到半山腰云忽然散开，整片山谷像被谁轻轻推开了一扇窗。",
    url: "https://example.com/shanhai",
    source: "山海笔记",
    sourceKey: "shanhai",
    author: "阿岚",
    authorInitial: "岚",
    time: "2 小时前",
    category: "旅行",
    tags: ["徒步", "山野", "周末"],
    cover: cover("mountain-road", 900, 1220),
    heat: 98,
  },
  {
    id: "pixel-02",
    title: "我重新设计了自己的工作台，效率没有变高但心情很好",
    excerpt:
      "桌面不是生产力工具，至少不应该是。它更像是一天开始前，给自己留的一小块呼吸空间。",
    url: "https://example.com/desk",
    source: "像素实验室",
    sourceKey: "pixel",
    author: "Mori",
    authorInitial: "M",
    time: "4 小时前",
    category: "生活",
    tags: ["桌面", "设计", "日常"],
    cover: cover("desk-setup", 1100, 840),
    heat: 91,
  },
  {
    id: "slow-03",
    title: "慢速周刊 Vol. 42：我们需要一点无用的东西",
    excerpt:
      "这周读到的最喜欢的一句话是：有用的东西让我们活下来，无用的东西让我们愿意活下去。",
    url: "https://example.com/weekly-42",
    source: "慢速周刊",
    sourceKey: "slow",
    author: "编辑部",
    authorInitial: "慢",
    time: "昨天",
    category: "阅读",
    tags: ["周刊", "阅读", "摘录"],
    cover: cover("magazine-paper", 1000, 1000),
    heat: 87,
  },
  {
    id: "south-04",
    title: "南方的雨，和一条很旧的街",
    excerpt:
      "雨把街边的招牌洗得发亮，卖糖水的小店还没有开门，门口那只橘猫先认出了我。",
    url: "https://example.com/south-rain",
    source: "南风手记",
    sourceKey: "south",
    author: "南风",
    authorInitial: "南",
    time: "昨天",
    category: "生活",
    tags: ["城市", "散步", "摄影"],
    cover: cover("rainy-street", 860, 1280),
    heat: 84,
  },
  {
    id: "tech-05",
    title: "为什么我又把 RSS 阅读器捡了起来",
    excerpt:
      "信息流越来越聪明，但我还是想要一个安静的地方，只按自己的节奏读东西。",
    url: "https://example.com/rss-reader",
    source: "一周观察",
    sourceKey: "weekly",
    author: "林深",
    authorInitial: "林",
    time: "2 天前",
    category: "技术",
    tags: ["RSS", "互联网", "工具"],
    cover: cover("old-computer", 1000, 1240),
    heat: 82,
  },
  {
    id: "travel-06",
    title: "在岛上住到第七天，终于不再看天气预报",
    excerpt:
      "岛上的天气没有预报那么重要。云来了就下雨，云走了就晒太阳，人的一天也跟着慢了下来。",
    url: "https://example.com/island",
    source: "山海笔记",
    sourceKey: "shanhai",
    author: "阿岚",
    authorInitial: "岚",
    time: "3 天前",
    category: "旅行",
    tags: ["海岛", "缓慢生活"],
    cover: cover("island-sea", 1080, 810),
    heat: 79,
  },
  {
    id: "life-07",
    title: "一个人吃饭，也可以很认真",
    excerpt:
      "把菜洗好，把水烧开，把喜欢的歌放一遍。一个人吃饭不是凑合，是把时间还给自己。",
    url: "https://example.com/eat-alone",
    source: "小城食记",
    sourceKey: "food",
    author: "小满",
    authorInitial: "满",
    time: "3 天前",
    category: "生活",
    tags: ["做饭", "一人食"],
    cover: cover("home-cooking", 920, 920),
    heat: 76,
  },
  {
    id: "tech-08",
    title: "用一块旧屏幕做电子日历",
    excerpt:
      "把闲置的平板变成每天都会看一眼的东西。没有通知，没有红点，只有日期、天气和今天要做的一件小事。",
    url: "https://example.com/eink-calendar",
    source: "像素实验室",
    sourceKey: "pixel",
    author: "Mori",
    authorInitial: "M",
    time: "4 天前",
    category: "技术",
    tags: ["硬件", "DIY", "日历"],
    cover: cover("eink-display", 900, 1200),
    heat: 73,
  },
  {
    id: "read-09",
    title: "关于「慢慢来」这件事，我最近才有点明白",
    excerpt:
      "以前总觉得慢是一种落后，后来发现，很多事情只有在慢下来之后，才有机会变得清楚。",
    url: "https://example.com/slow-down",
    source: "半页书",
    sourceKey: "reading",
    author: "一页",
    authorInitial: "页",
    time: "5 天前",
    category: "阅读",
    tags: ["随笔", "成长"],
    heat: 70,
  },
  {
    id: "travel-10",
    title: "坐绿皮火车去一座没有景点的小城",
    excerpt:
      "没有必须打卡的地方，也没有非吃不可的店，只在街上走了两天，却觉得这趟出门很值得。",
    url: "https://example.com/train-town",
    source: "南风手记",
    sourceKey: "south",
    author: "南风",
    authorInitial: "南",
    time: "5 天前",
    category: "旅行",
    tags: ["火车", "小城", "散步"],
    cover: cover("green-train", 1200, 800),
    heat: 68,
  },
  {
    id: "tech-11",
    title: "我给自己做了一个没有算法的首页",
    excerpt:
      "打开浏览器，看到的是我自己选的东西。没有热搜，没有推荐，没有下一条。",
    url: "https://example.com/no-algorithm",
    source: "一周观察",
    sourceKey: "weekly",
    author: "林深",
    authorInitial: "林",
    time: "6 天前",
    category: "技术",
    tags: ["产品", "互联网", "设计"],
    cover: cover("minimal-web", 1000, 1160),
    heat: 66,
  },
  {
    id: "life-12",
    title: "周末做了三件小事",
    excerpt:
      "换掉床单，给窗台的薄荷浇水，把冰箱里剩下的半颗卷心菜做成了一顿饭。",
    url: "https://example.com/weekend-three-things",
    source: "小城食记",
    sourceKey: "food",
    author: "小满",
    authorInitial: "满",
    time: "1 周前",
    category: "生活",
    tags: ["周末", "记录"],
    heat: 63,
  },
  {
    id: "read-13",
    title: "书摘：在人群中保持一小块自己的安静",
    excerpt: "不是逃离世界，而是在世界旁边给自己留一个位置。",
    url: "https://example.com/quiet-space",
    source: "半页书",
    sourceKey: "reading",
    author: "一页",
    authorInitial: "页",
    time: "1 周前",
    category: "阅读",
    tags: ["书摘", "安静"],
    cover: cover("book-window", 940, 1260),
    heat: 61,
  },
  {
    id: "life-14",
    title: "把阳台变成一个小小的植物角",
    excerpt:
      "阳光最好的位置留给薄荷和迷迭香，剩下的地方放一把椅子，刚好够坐下来发一会儿呆。",
    url: "https://example.com/balcony-garden",
    source: "山海笔记",
    sourceKey: "shanhai",
    author: "阿岚",
    authorInitial: "岚",
    time: "1 周前",
    category: "生活",
    tags: ["植物", "家"],
    cover: cover("balcony-plants", 1000, 1300),
    heat: 58,
  },
  {
    id: "tech-15",
    title: "写给非技术朋友看的 RSS 入门",
    excerpt:
      "你不需要自己搭服务器，也不需要懂代码。先把它当成一个不会替你决定的订阅收件箱。",
    url: "https://example.com/rss-intro",
    source: "一周观察",
    sourceKey: "weekly",
    author: "林深",
    authorInitial: "林",
    time: "1 周前",
    category: "技术",
    tags: ["RSS", "入门"],
    cover: cover("notebook-code", 1200, 900),
    heat: 55,
  },
  {
    id: "read-16",
    title: "最近反复想起的一句话",
    excerpt: "你不需要把每一天都过成值得记录的一天，有些日子只是用来经过的。",
    url: "https://example.com/one-sentence",
    source: "半页书",
    sourceKey: "reading",
    author: "一页",
    authorInitial: "页",
    time: "1 周前",
    category: "阅读",
    tags: ["句子", "随笔"],
    heat: 52,
  },
]
