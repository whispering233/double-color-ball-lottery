# 双色球数据站

个人实验性质的双色球历史数据站与娱乐向预测入口：展示 2003 年至今的全部开奖记录，
入口页可生成 5 注号码（4 注时段频率 + 1 注周易卦数）并播放八卦与摇奖机街机动效；
历史开奖、统计、关于收在顶部导航菜单中。

线上站点：<https://whispering233.github.io/double-color-ball-lottery/>

只读、无账号、无投注入口。预测结果每次随机生成，仅供娱乐，不构成投注建议。

## 路由

| 路径 | 内容 |
| :--- | :--- |
| `/` | 预测入口：整页单一舞台——摇奖机与后天八卦盘/文王卦序 64 卦环、5×(6+1) 圆形号码球矩阵、底部街机摇杆按钮 |
| `/history` | 历史开奖：最新一期完整信息、奖级明细与历史列表 |
| `/stats` | 频率、和值/跨度分布、资金走势与遗漏/结构排行 |
| `/about` | 数据来源、指标口径、缺失语义与免责 |
| `/predict` | 兼容跳转到 `/` |

## 技术栈

- Astro 静态输出 + Preact islands；全站唯一深色赛博中华主题（`docs/ui/DESIGN.md`）
- 顶部导航栏：当前页名 + 汉堡菜单（预测 / 历史开奖 / 统计 / 关于）
- 手写 SVG 图表与动画：结果球用 DOM/SVG，摇奖机穹顶球群用 Canvas 2D，零图表/动画库
- 系统字体回退，不加载 webfont；无第三方 CDN
- TypeScript，pnpm 管理依赖；Vitest 单元测试

## 本地开发

```bash
pnpm install
pnpm dev        # 本地开发服务器
pnpm build      # 产出静态站点到 dist/
pnpm preview    # 预览构建产物
pnpm test       # 单元测试
pnpm data:verify          # 数据校验（不变量、连续性、校验和、快照）
pnpm data:verify:selftest # 校验器反例自测
pnpm data:update          # 增量抓取（本地为唯一可用更新链路）
```

构建期变量：

| 变量 | 用途 | 缺省 |
| :--- | :--- | :--- |
| `BASE_PATH` | 资源与内链前缀，GitHub Pages 项目站点为 `/<repo>/` | `/` |
| `SITE_URL` | 站点根地址，用于生成绝对 URL | 空 |

## 数据

全量开奖记录存放为仓库内的 JSON 事实源，由抓取脚本生成并校验，可 diff、可回滚。
派生指标（和值、遗漏等）不入库，由前端按当前窗口实时计算；预测页首次使用时按需加载全量数据。

数据口径、缺失语义与校验规则见 `docs/db/`，抓取与更新流程见 `docs/design/10-data-pipeline.md`。
GitHub Actions `fetch-data` 工作流保留手动触发；因境外 runner 无法访问中彩网，未启用 `schedule`，本地 `pnpm data:update` 是唯一可用更新链路（见 `docs/design/build.md`）。

## 部署

推送到 `main` 由 GitHub Actions 构建并发布到 GitHub Pages（<https://whispering233.github.io/double-color-ball-lottery/>）；Cloudflare Pages 为远期目标。
`BASE_PATH` 由工作流的 `actions/configure-pages` 输出注入。细节见 `docs/design/build.md`。

## 文档

- 设计文档地图：`docs/docs-map.md`
- 视觉规范：`docs/ui/DESIGN.md`
- 版本变更：`CHANGELOG.md`

## 免责

本站为个人学习与实验用途，展示的数据与统计结果以中国福利彩票官方公告为准。
彩票开奖号码独立随机，任何选号或预测都无法提高中奖概率，本站内容不构成投注建议。
