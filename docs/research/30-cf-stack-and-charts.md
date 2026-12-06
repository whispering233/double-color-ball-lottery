# Research: Cloudflare 部署 + 定期数据更新 + 移动端优先图表

> 抓取时间：本轮实时抓取官方文档（各页 `dateModified` 落在 2026-04 ~ 2026-11）。数字全部来自官方页面；标「估算」的是本研究推算，不是文档原文。

## Summary
三条路线都能在免费额度内跑完「双色球每周 3 期」这种低频更新：Cron+KV/D1 最灵活但运维与一致性成本最高，GitHub Actions 提交静态 JSON 换来「数据进 git」的审计与回滚，构建期抓取最省事但把失败风险压到构建上。数据体量（3600 期 × 20 字段）估算 ~0.8MB 原始 / ~150–250KB gzip，远低于 KV 25MiB 单值、D1 500MB 单库、Pages 25MiB 单文件等硬限制，真正需要分片的只有首屏性能而非平台限制。图表侧「十几张小图 + 少量交互 + 首屏敏感」推荐 Chart.js 4 树摇（备选 ECharts 子集 / 纯 SVG 自绘）；脚手架推荐 Astro（静态输出）或纯 Vite+TS，不用 Next.js SSR。大陆访问：官方只承诺 Enterprise + ICP 备案的 China Network，免费计划没有境内节点——这是可引用的事实，而「pages.dev 被墙」只有社区证据。

## 一、三条定时更新路线与取舍

| 维度 | (a) Cron Triggers + KV/D1/R2 | (b) GitHub Actions + 提交 JSON | (c) 构建期抓取、纯静态 |
|---|---|---|---|
| 免费额度 | Cron 5 个/账号、Workers 请求 100,000/天、CPU 10ms/次、子请求 50/次、Cron 单次时长上限 15 分钟 | 公开仓库标准 runner 免费不限分钟；schedule 仅跑默认分支 | Pages Free 500 次构建/月、并发 1、单次 20 分钟超时；Workers Builds Free 3,000 构建分钟/月 |
| 存储额度 | KV: 读 10 万/天、写 1,000/天、存 1GB、单值 25MiB；D1: 读 500 万行/天、写 10 万行/天、存 5GB、单库 500MB、10 库；R2: 10GB-月、ClassA 100 万、ClassB 1000 万 | 数据在 git 仓库（无配额） | 同 (b)，产物在 Pages |
| 一致性 | KV 最终一致：写入后其他节点最长约 60s 才可见（官方明示）；D1 单库单线程、主库强一致 | 新部署整体原子替换，所有用户看到同一版本 | 同 (b) |
| 回滚/可审计 | KV 无版本；D1 Time Travel 免费 7 天 / 付费 30 天；Cron Events 只留最近 100 次调用 | 数据进 git：diff/revert/blame 全有，回滚 = revert 或回退部署 | 数据不进 git（除非把产物提交），历史快照弱 |
| 运维复杂度 | 高：Worker 代码、绑定、密钥、静默失败监控（免费 Cron 无重试保证） | 中：一个 workflow + commit；注意公开仓库 60 天无活动 schedule 自动禁用 | 低：一次构建一次抓取；上游抖动会直接让构建失败或用旧数据 |

- **Cron 细节（官方）**：表达式按 **UTC** 执行，五字段；新增/修改触发器最长 15 分钟才生效，期间可能漏跑；Cron Events 只保留最近 100 次。对每周 3 期的源，建议抓取后做幂等 upsert（按期号主键），避免重复写。
- **(b) 的推荐接法**：Actions 里 `git commit` 后由 Pages Git 集成自动构建（500 次/月足够 30 次/月）；也可不改 git 而用 **Deploy Hooks**（官方文档明确举例「用 Cron Trigger 定时触发部署」）。注意：Actions 每 30 次/月的构建量远低于 500 上限，瓶颈不在这里。
- **(c) 的风险**：构建期 `fetch` 上游失败 → 要么 build 挂掉（无新版本），要么降级用仓库里上次缓存（等于又回到 (b) 的做法）。
- **平台方向提醒（官方）**：Pages 文档顶部已写「新的静态站点/全栈应用请从 Cloudflare Workers 开始」，Pages 仍受支持；因此 (b)/(c) 两条路线在 Workers Static Assets + Workers Builds 上同样成立（构建分钟 3,000/月）。

## 二、真实数据体量与硬限制

- **体量估算（估算，非文档）**：3600 期 × 20 字段，短键名 + 字符串号码，约 220 B/期 → **~790 KB 原始 JSON**；带缩进 ~1.1 MB；**gzip ~150–250 KB，brotli ~110–180 KB**。结论：一次性加载在 4G 上约 1–2 s，属于「可以不拆」的量级。
- **一次性 vs 分片的取舍**：首屏只需要「最近 N 期 + 几个聚合数字」，全量下载会把 TTI 拖后。建议：`latest.json`（最近 100 期，~22 KB 估算）+ 按 500 期分片的 `archive-*.json`（~110 KB/片 估算），按需 `fetch` 或 `IntersectionObserver` 懒加载。
- **官方硬限制（这些才是真正的天花板）**：

| 限制项 | 数值 | 来源 |
|---|---|---|
| KV 单 key 值 | 25 MiB（key 512 B，metadata 1024 B，同 key 写 1 次/秒） | KV Limits |
| D1 单库大小 | 500 MB（Free）/ 10 GB（Paid）；账号总存储 5 GB（Free） | D1 Limits |
| D1 单行/单值 | 2 MB；单条 SQL 100 KB；单次查询结果 50 MB（2026-11-04 起生效） | D1 Limits |
| D1 每次 Worker 调用查询数 | 50（Free）/ 1000（Paid） | D1 Limits |
| Pages 单文件 | 25 MiB；站点文件数 20,000（Free） | Pages Limits |
| Workers 静态资源 | 单文件 25 MiB；每版本 20,000 文件（Free） | Workers Limits |
| Worker 脚本体积 / 内存 | 64 MiB / 128 MB | Workers Limits |

## 三、移动端图表库对比（gzip 为 Bundlephobia 全量入口实测值，非树摇后）

| 库 | gzip（全量） | 移动端交互 | 可访问性 | SSR/静态兼容 | 维护 |
|---|---|---|---|---|---|
| ECharts 6.0.0 | 362 KB（min 1.1 MB） | 最强：tooltip/axisPointer/dataZoom(inside) 支持触摸双指缩放 | 内置 `aria.enabled` + `decal` 贴花（默认关闭，需注册 `AriaComponent`） | 官方 SSR：Node 端 `ssr:true` + `renderToSVGString()`；5.5+ 提供轻量客户端运行时做交互而不加载全量 | Apache 基金会，v6.0.0 2025-07、v6.1.0 2026-05，活跃 |
| Chart.js 4.4.7 | 67 KB（min 198 KB） | 好：默认 tooltip 跟随触摸，`interaction.mode` 可调；无内置缩放手势（需 hammerjs/chartjs-plugin-zoom） | 无内置：需手动 `<canvas role="img" aria-label>` + 回退内容（官方 Accessibility 页如此说明） | 纯 canvas，需 DOM；SSR 只能输出占位，客户端 hydrate | 活跃，文档 2026-11 更新 |
| uPlot 1.6.32 | 21.9 KB（min 50.8 KB，README 称 ~45 KB min） | 中：缩放极快，但**无内置拖拽平移**，触摸缩放要挂 demo 级插件 | 无 | 需 DOM/canvas | 单人维护，1.6.32（2026 初），稳定但节奏慢 |
| 纯 SVG 自绘 | 0（只有你的代码，估算 3–8 KB gzip） | 自己写：触摸 hit-test、tooltip 定位都要手写 | 最好：原生 `<title>/<desc>/role="img"`，键盘可聚焦 | 最佳：构建期直接产出静态 SVG，零 JS 首屏 | 取决于你 |
| Recharts 3.0.0 | 128 KB（min 464 KB，含 RTK/react-redux） | 好（React 生态） | 需自行加 role/aria | 依赖 React，`ResponsiveContainer` 需客户端尺寸 | 活跃（v3 于 2025-06） |
| LayerChart 2.0 | **未验证**（Bundlephobia 构建失败；估算 30–50 KB gzip） | 好（Svelte 5 + tooltip snippet） | 需自行加 | Svelte 5 SSR 友好（SVG） | 活跃 |

- **选择建议（十几张小图 + 少量交互 + 移动端优先 + 首屏敏感）**：首选 **Chart.js 4 树摇**（只注册 line/bar/doughnut + tooltip），实测全量 67 KB、树摇后估算 20–28 KB gzip，API 简单、触摸 tooltip 开箱可用；图表实例用 `IntersectionObserver` 懒初始化，首屏只画 1–2 张。若要强交互（双指缩放、axisPointer 联动）或需要内置 a11y，选 **ECharts 子集**（只 import core + Line/Bar + Tooltip/Grid + SVGRenderer，估算 30–45 KB gzip，比全量 362 KB 小一个数量级）。追求极致首屏且图表形态固定 → **构建期 SSR 出 SVG + 极少量 JS**，ECharts 的 SSR 方案可直接复用。uPlot 只在「单图上万点时序」时值得。Recharts/LayerChart 仅当项目已是 React/Svelte 时考虑，为十几张小图引入框架运行时不合算。

## 四、移动端优先的样式与构建

- **Cloudflare 支持哪些框架（官方列表）**：Astro、Angular、Analog、Blazor、Docusaurus、Eleventy、Ember、Gatsby、Hexo、Hono、Hugo、Jekyll、MkDocs、Next.js、Nuxt、Pelican、Preact、Qwik、React(Vite)、Remix、SolidStart、Sphinx、Static HTML、SvelteKit、VitePress、Vue。纯静态输出（SSG）直接上传 `dist`；SSR 需要 adapter/Functions，属于另一套复杂度。
- **要不要框架**：本场景（十几张小图、无路由后端、无 CMS）→ **Astro 静态输出**或**纯 Vite + TS**。Astro 默认产出零 JS 运行时，可用 islands 只给图表挂水合；纯 Vite+TS 更少抽象、产物最小，但要自己处理 HTML 模板与构建期数据注入。**Next.js 不推荐**：为静态图表站引入 SSR/RSC 与 Cloudflare 适配层，收益为负。
- **Tailwind vs 手写 CSS**：Tailwind v4 走 `@tailwindcss/vite` 插件（官方安装页）；优点是移动端断点/深色变体写起来快、产物按需生成（估算 8–15 KB gzip），缺点是 HTML 里类名噪音大、图表容器尺寸/媒体查询样式仍得写 CSS。本项目组件数少、图表样式多为 canvas/SVG 内部配置 → **手写 CSS（自定义属性 + `clamp()` 流体字号）+ 少量工具类**更划算；若团队已熟 Tailwind 则用 Tailwind，二者不冲突。
- **`prefers-color-scheme` 深色模式**：MDN 的 `@media (prefers-color-scheme: dark)` 是标准做法；工程上要给根元素设 `color-scheme: light dark` 以让表单/滚动条跟随，颜色用 CSS 变量在媒体查询里覆盖；图表颜色需在 JS 里读 `matchMedia('(prefers-color-scheme: dark)')` 并监听 `change` 重绘（canvas 图表不会自动跟随 CSS 变量）。避免首屏闪烁：把主题变量写在首屏内联 `<style>`，不要在 hydration 后再加 class。

## 五、Cloudflare 免费计划在「中国大陆访问」的实际表现

- **直接证据（官方）**：Cloudflare 明确说「要在大陆快速可靠地交付内容，必须在中国境内有基础设施」，而境内节点属于 **Cloudflare China Network**——它是 **Enterprise 计划的单独订阅**，由合作伙伴**京东云**运营，且**每个 apex 域名都必须有 ICP 备案/许可证**。官方 FAQ 还写明：作为美国公司，**Cloudflare 本身没有 MIIT 牌照**，牌照在京东云手里。
- **直接证据（官方）**：代理（proxied）记录返回的是 **anycast IP**，用于把流量分发到 Cloudflare 网络内的节点——即「就近接入」是网络层事实，但就近的节点集合里不含大陆（见上条）。
- **推断（明确标注）**：免费/Pro 计划没有大陆 PoP，因此大陆用户实际由香港/日本/新加坡/美西等境外节点服务，跨境链路质量（RST、丢包、晚高峰劣化）不由 Cloudflare 承诺也无法通过配置消除；这也是为什么「国内可访问性」在免费计划上只能算「通常能用、不稳定」。
- **社区证据（非官方，未验证）**：V2EX / LINUX DO / Cloudflare Community 上多方报告 `*.pages.dev`、`*.workers.dev` 默认域名在大陆经常超时或被重置，绑定**自有域名**后多数地区可访问但偏慢；另有 2026-12 的 Community 帖记录联通线路 IPv4 建连超时、TLS 重置（IPv6 反而 200）。**官方文档没有任何「pages.dev 被墙」的表述**，所以「必须自定义域名」目前只是社区一致经验 + 我们的推断，不是可引用的事实。
- **实践结论**：若大陆访问是硬需求，免费 Cloudflare 只能当「海外可用的托管」，大陆体验需另配（自有域名 + 国内 CDN/ESA/EdgeOne 或境内对象存储），或接受 Enterprise China Network 的成本与备案流程。

## 推荐技术栈（含备选）

- **首选**：Cloudflare Workers Static Assets（或现有 Pages）+ **Astro 静态输出** + **Chart.js 4 树摇** + 手写 CSS（CSS 变量 + `prefers-color-scheme`）+ **GitHub Actions 定时抓取 → 提交 `data/latest.json` + `data/archive-*.json` → Deploy Hook / Git 集成触发构建**。
  - 理由：数据进 git = 免费拿到审计与回滚；构建期不做网络抓取，构建可复现；前端只加载 JSON 静态资源，Workers 静态资源请求「免费且不限量」（官方）。
- **备选 A（交互更强）**：同上，图表换 **ECharts 子集**（core + Line/Bar + Tooltip/Grid + SVG renderer，开 `aria.enabled` + `decal`）。
- **备选 B（要「最新数据实时」/ 想练 Workers）**：**Cron Trigger 写 KV**（单 key `latest` + 分片 key），前端 `fetch('/api/latest')`；接受 KV ≤60s 最终一致，并用 D1 存历史以便查询与 Time Travel 回滚。
- **备选 C（极致首屏）**：构建期用 ECharts SSR 或手写 SVG 直接产出静态图，仅「查看详情」时按需加载图表 JS。

## 需要人工确认的未知项

1. **大陆可达性实测**：`pages.dev`/自定义域名在移动/联通/电信的当前表现，需要自己用多地探测或第三方监测跑一轮；官方无表态。
2. **数据源合法性与稳定性**：中国福彩官网接口的 robots/使用条款、是否有官方 API、限流与字段定义——本轮未调研。
3. **备案与合规**：若绑定自有域名并要大陆加速，是否需要 ICP 备案、备案主体资质。
4. **LayerChart 2.0 真实 gzip 体积**：Bundlephobia 构建失败，需要本地 `vite build` 实测。
5. **D1/KV 免费额度是否长期稳定**：官方承诺「Free 计划永远包含 D1 原型能力」，但具体额度历史上调整过（KV 命名空间 200→1,000），重大改版前需复核。
6. **Pages vs Workers 的额度归属**：Pages Functions 计入 Workers 请求配额已确认；但「Pages 500 次构建/月」与「Workers Builds 3,000 分钟/月」在迁移后如何折算，未在文档中找到对照。

## 矛盾与缺失证据

- **Cron Triggers 付费档数量**：当前 limits 页写 Paid `1,000`/账号，同一站点其他快照写 `250`，旧版文档写 `90`。免费档 `5` 三处一致，本次结论只依赖免费档数值。
- **Pages 是否「维护模式」**：官方页面横幅只说「新项目请从 Workers 开始，Pages 仍完全支持」，并未使用「maintenance mode」措辞；第三方资料把它写成已进入维护模式，属于过度解读。
- **缺失**：R2 强一致读的官方表述本轮未取到原文，故未写入一致性对比；Pages 部署后 CDN 缓存是否即时失效亦未取到官方说明（按「新部署 = 新资产哈希」推断）。

## Sources
- Kept: Workers Limits — 请求/CPU/子请求/Cron 数量/静态资源上限（https://developers.cloudflare.com/workers/platform/limits/）
- Kept: Workers Pricing — 免费 10 万请求/天、静态资源请求免费不限量（https://developers.cloudflare.com/workers/platform/pricing/）
- Kept: Cron Triggers — UTC、五字段、15 分钟传播、Cron Events 保留 100 次（https://developers.cloudflare.com/workers/configuration/cron-triggers/）
- Kept: KV Limits / KV Pricing / How KV works — 25MiB 单值、读写额度、≤60s 最终一致（https://developers.cloudflare.com/kv/platform/limits/ ・ https://developers.cloudflare.com/kv/platform/pricing/ ・ https://developers.cloudflare.com/kv/concepts/how-kv-works/）
- Kept: D1 Limits / D1 Pricing — 500MB 单库、5GB 账号、500 万行读/天、Time Travel 7 天（https://developers.cloudflare.com/d1/platform/limits/ ・ https://developers.cloudflare.com/d1/platform/pricing/）
- Kept: Pages Limits — 500 构建/月、25MiB 单文件、20,000 文件、Functions 计入 Workers 配额（https://developers.cloudflare.com/pages/platform/limits/）
- Kept: Workers Builds Limits & Pricing — 3,000 构建分钟/月（https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/）
- Kept: R2 Pricing — 10GB-月、ClassA 100 万、ClassB 1000 万、出站免费（https://developers.cloudflare.com/r2/pricing/）
- Kept: Deploy Hooks — 用 Cron 定时触发 Pages 部署（https://developers.cloudflare.com/pages/configuration/deploy-hooks/）
- Kept: Pages Framework guides / Pages 概览 — 官方框架清单与「新项目用 Workers」横幅（https://developers.cloudflare.com/pages/framework-guides/ ・ https://developers.cloudflare.com/pages/）
- Kept: GitHub Actions billing / events — 公开仓库标准 runner 免费、60 天无活动自动禁用 schedule（https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions ・ https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows）
- Kept: Cloudflare China Network + FAQ — Enterprise 单独订阅、ICP、无 MIIT 牌照（https://developers.cloudflare.com/china-network/ ・ https://developers.cloudflare.com/china-network/faq/）
- Kept: How Cloudflare DNS works — proxied 记录返回 anycast IP（https://developers.cloudflare.com/fundamentals/concepts/how-cloudflare-works/）
- Kept: ECharts Import / SSR / Aria — 树摇入口、`renderToSVGString`、5.5 轻量客户端运行时、aria+decal（https://echarts.apache.org/handbook/en/basics/import/ ・ https://echarts.apache.org/handbook/en/how-to/cross-platform/server/ ・ https://echarts.apache.org/handbook/en/best-practices/aria/）
- Kept: Chart.js Integration / Accessibility — 树摇注册、canvas 需手动 aria（https://www.chartjs.org/docs/latest/getting-started/integration.html ・ https://www.chartjs.org/docs/latest/general/accessibility.html）
- Kept: Bundlephobia API — 各库 min/gzip 实测（echarts 6.0.0 / chart.js 4.4.7 / uplot 1.6.32 / recharts 2.15.0 & 3.0.0）
- Kept: MDN prefers-color-scheme（https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme）・ Tailwind Vite 安装（https://tailwindcss.com/docs/installation/using-vite）
- Deprioritized: 华为云/CSDN/腾讯云开发者社区等中文二手文章 — 数字与官方一致但无新增，且部分把「5 个 Cron」与「单 Worker 3 个」混淆。
- Rejected: V2EX / LINUX DO / Cloudflare Community 关于大陆访问的帖子 — 仅作社区旁证，不作为事实依据（成本文「社区证据」标注）。

## Next steps
1. 用 3 地以上探测（如 itdog/boce）实测 `*.pages.dev` 与自有域名 + Cloudflare 代理的可用性，形成基线截图。
2. 本地 `vite build` + `gzip -c` 实测 Chart.js 树摇产物与 LayerChart 真实体积，替换本文估算值。
3. 抓取目标数据源，实测 3600 期 JSON 的真实字节数与 gzip 后大小，校准第二节估算。

## 后续更正（2026-12-07，实测）

本文第三节「Chart.js 树摇后约 20–28 KB gzip」的估算**不成立**。实际构建测量（chart.js 4.6.2，只注册 BarController/BarElement/LineController/LineElement/PointElement/CategoryScale/LinearScale）：**149,659 B 原始 / 52,328 B gzip**；加入 Tooltip 后 165,616 B / 57,294 B。

因此统计视图的实现改为**手写内联 SVG**（无图表库运行时，预计 10–15 KB gzip），5 张简单图表不值得付出 5 倍于应用本体的体积。Chart.js 在需要强交互（缩放、联动）时才值得重新评估。
