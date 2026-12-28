# 游戏平台

静态的多语言小游戏门户：Astro 7 + React 19 + TypeScript + Tailwind 4，Phaser 4 用于动作类游戏，pnpm + Turborepo 管理工程，部署在 Cloudflare Pages。没有后端，玩家数据只保存在浏览器中。


## 常用命令

```powershell
pnpm install
pnpm dev              # http://localhost:4321
pnpm build            # 输出到 apps/web/dist
pnpm preview          # 预览构建结果
pnpm check            # 类型检查
pnpm test             # 单元测试
pnpm test:e2e         # 浏览器测试，先运行 pnpm build；Windows 上使用系统自带的 Edge
pnpm new:game my-game # 新建一款游戏（草稿）
# Windows 上也可使用 Chrome 执行回归
$env:PW_CHANNEL="chrome"
pnpm test:e2e
```

## 目录

| 位置 | 内容 |
|---|---|
| `apps/web` | 网站：页面、搜索、收藏、播放器、SEO、广告位 |
| `packages/game-sdk` | 游戏与网站的通信协议、存档、成绩、音效、公共界面 |
| `packages/games/src/<slug>` | 每款游戏一个文件夹，自动收录 |
| `apps/web/src/lib/challenges.ts` | 每日挑战：目标清单、按日期挑选、连续天数。新游戏想参与就在这里加一行 |

## 新增游戏

运行 `pnpm new:game my-game`，得到四个文件：

- `game.json`：分类、标签、编辑排名（`rank`，1 为第一）、各语言文案。可用各语种的 `aliases` 补充常用别称，搜索也会匹配本地化分类与合集名称。字段由 `packages/games/src/schema.ts` 校验，写错会使构建失败并指出位置。
- `main.ts`：游戏入口，收到 `shell`（界面、音效、成绩、存档）。
- `style.css`：该游戏自己的样式，必须用 `?inline` 引入，否则会影响其他游戏。
- `cover.svg`：640×400 封面，分享图由它自动生成。

未填写 `status` 时默认为草稿。发布前替换模板文案，分配唯一的编辑排名，核实 `input` 与实际操作方式一致。用 `scoreUnit` 设置记录单位（score 得分、time 秒、moves 步数、streak 连胜、level 关卡），用 `scoreOrder` 设置 high 或 low。site 和 page 为保留名称。

`status` 为 `draft` 时只在 `pnpm dev` 中可见，改为 `published` 后上线。规则代码建议放在单独的 `logic.ts`，便于写单元测试。不需要 Phaser 的动作类游戏可用 `canvas-stage.ts` 的 `arcade()`，它负责画布缩放、固定步长、输入、暂停和开始结束界面（见 `sky-stack`）；只有某款游戏用到的文案用 SDK 的 `localized()`（见 `corner-cafe/texts.ts`）。列表、搜索、分类、推荐、站点地图和 hreflang 会自动更新。

某种语言没有文案时，页面显示英文，canonical 指向英文页，并且不进入站点地图。

### 首次访问的语言

不带语言前缀的地址（如 `/`、`/games/snake/`）按浏览器偏好列表依次匹配，接着尝试浏览器默认语言与运行环境报告的区域语言。没有匹配时留在英文。首选英文、但偏好列表里还有其他支持的语言或时区属于这些语言的地区时，英文页面只显示提示条，不跳转；选“留在英文”后不再提示。手动切换语言会保留搜索词、筛选项和锚点。带前缀的地址（如 `/ja/`）从不跳转，只显示提示条。站内链接也不触发跳转。玩家手动选择的语言存在 `localStorage` 的 `lang` 中，优先于浏览器语言。脚本在 `Base.astro` 的 `<head>` 里，不判断访问者是不是爬虫；各语言之间的 hreflang 和 x-default 保持不变。

### 主题合集

`apps/web/src/i18n/collections.ts` 列出每个合集的游戏、各语言文案和入选理由。新增一项后，首页入口、合集目录（`/collections/`）、合集详情页、相关游戏页的链接和站点地图会自动更新。每个合集都要有自己的介绍和逐款理由，不要只换标题。

### 每日一题

数独带有每日模式，独立页面为 `/daily-sudoku/`（各语言文案在 `apps/web/src/i18n/daily.ts`），完成后可分享用时和连续天数。题目只由日期和 `DAILY_VERSION` 决定，按玩家设备的当地日期在零点更换，同一日期全球题目相同。当天进度、连续天数与自由模式分开保存。

改动 `generate`、`solve` 或 `shuffle` 后如果固定题目的测试失败，说明已公布的题目变了，此时把 `DAILY_VERSION` 加 1 并更新测试。其他游戏要做每日模式，可使用 SDK 的 `localDate`、`dailySeed`、`nextStreak`，并在 `game.json` 中设置 `"daily": true`，首页会自动出现入口。

### 推理图解

文案里可选填 `guide`，在详情页显示带小棋盘的例子。各语言的棋盘必须相同。`kind` 决定写法：

| kind | 写法 |
|---|---|
| `mines`（默认） | 数字为线索，`?` 未翻开，`F` 地雷，`S` 安全 |
| `sudoku` | 每行 9 个字符：数字，`.` 空格，`a` 到 `i` 为新填的 1 到 9，`x` 排除，`?` 重点位置 |
| `nonogram` | `"3 2:#++-......"`：`#` 已填，`x` 已知为空，`+` 新填，`-` 新确定为空 |
| `gomoku` | `X` 黑，`O` 白，`*` 要下的位置，`.` 空 |
| `tubes` | 每根试管 4 个字符，从底到顶，字母为颜色，`.` 空 |
| `tiles` | `"1 2 _ 3*"`：`_` 空格，`*` 要移动的方块 |

`packages/games/src/guides.test.ts` 用游戏自身的规则核对这些图解，改动棋盘后请运行测试。

## 搜索收录

每种语言单独决定是否收录：在 `game.json` 的对应语言里设 `"index": true`。未设置时页面照常可玩，但带有 noindex，也不进入站点地图。所有游戏（含首批 25 款）使用同一套检查规则。`packages/games/src/indexing.ts` 会检查收录条件，不满足时构建失败并说明缺什么。

| 字段 | 用途 |
|---|---|
| `seoTitle`、`seoDescription` | 搜索结果里的标题和描述，全站不能重复 |
| `facts` | 本站版本的规则细节和数值，必须与代码一致 |
| `stuck` | 常见卡点的问答 |
| `shots` | 截图说明，数量与截图相同 |
| `pick` | 前 10 名的入选理由 |
| `updated` | 内容有实质改动的日期，写入站点地图 |

- 截图放在游戏文件夹，命名为 `shot-1.webp`、`shot-2.webp`，尺寸 960×600，必须是真实游戏画面。
- 收录前请人工确认：亲自玩过；文案由熟悉该语言的人看过（日语的音译名尤其需要）；名称没有使用他人商标。
- 游戏少于 4 款的分类页暂不收录，达到 4 款后自动收录。
- 构建会检查重复的标题和描述、失效的站内链接，以及每个收录页至少有 3 个站内链接指向它。

### 上线后

1. 本地或 Cloudflare 构建都要设置 `SITE_URL`，否则 canonical 会指向 localhost。
2. 把 `pages.dev` 地址 301 跳转到正式域名，避免重复收录。
3. 在 Google Search Console 和 Bing Webmaster Tools 提交 `sitemap.xml`。
4. 设置 `INDEXNOW_KEY` 并部署后，可用 `pnpm indexnow` 通知支持 IndexNow 的搜索引擎。
5. 设置 `PUBLIC_MAKER_NAME` 和 `PUBLIC_CONTACT_EMAIL`，关于页会显示制作者和联系方式。

### 登记第三方素材

自研游戏若使用他人的代码、图像、音效或字体，在 `game.json` 的 `materials` 中逐项登记，内容会显示在致谢页。`commercial` 为 false 时无法发布。字段校验不能代替人工核实授权。

```json
"materials": [{ "kind": "audio", "name": "…", "author": "…", "url": "https://…", "license": "CC-BY-4.0", "changes": "无", "commercial": true }]
```

### 接入第三方授权游戏

把 `source` 改成下面这样，不需要 `main.ts`。游戏需使用独立来源，链接使用 HTTPS。上架前人工确认商用、嵌入、广告及素材授权。`license` 必填，并会显示在详情页和致谢页。

```json
{ "type": "external", "url": "https://…", "author": "…", "license": "可公开的许可摘要", "sdk": false }
```

## 修改品牌与配置

- 站名：`apps/web/src/config/site.ts`（现为暂定名 Nookade，上线前请查商标和域名）
- 颜色与字体：`apps/web/src/styles/global.css`
- 界面文字：`apps/web/src/i18n/ui.ts`；关于与隐私：`legal.ts`
- 环境变量：见 `apps/web/.env.example`

## 部署到 Cloudflare Pages

| 设置 | 值 |
|---|---|
| 构建命令 | `pnpm build` |
| 输出目录 | `apps/web/dist` |
| 环境变量 | `SITE_URL`（正式域名，必填）、`PNPM_VERSION=10.26.1` |

Node 版本由 `.nvmrc` 指定。免费版每个站点最多 20,000 个文件、单文件 25 MiB、构建 20 分钟。每次构建后 verify-dist.mjs 核对文件数、单个文件大小、站点地图、canonical 和语言链接，容量达到 80% 时预警。Pages 构建必须明确设置正式 HTTPS 根域名，不能使用示例域名。

预览分支的构建不含广告。正式分支默认为 `main`，如果不同，请设置 `PRODUCTION_BRANCH`。未启用广告时，构建检查会确认页面中没有广告代码。

## 广告

未设置 `PUBLIC_ADSENSE_CLIENT` 时，正式站点不加载任何广告代码，开发模式显示占位框。

1. 在 `.env` 或 Cloudflare 中填写客户端 ID、各广告位 ID 和 `ADSENSE_PUBLISHER_ID`（生成 `ads.txt`）。客户端 ca-pub- 后的 16 位数字必须与发布商 pub- 后的数字一致。
2. 面向欧洲经济区、英国和瑞士投放时，先在 AdSense 后台启用经 Google 认证的同意管理工具。
3. 关卡之间的广告需要 Google 批准 H5 Games Ads 后，再设置 `PUBLIC_H5_GAMES_ADS=1`。在关卡间暂停游戏并调用 `await client.requestAd('interstitial')`。目前没有让玩家确认奖励的界面，`rewarded` 请求返回 false。
4. 隐私页会自动显示广告说明，上线前请人工审阅。

## 约定

- 排行榜是编辑榜单，页面上已说明，不要伪造评分或玩家数量。
- 不要改动已上线游戏的文件夹名，它同时是网址和存档的键。
