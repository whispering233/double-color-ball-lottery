# 双色球数据站

个人实验性质的双色球历史数据站：展示 2003 年至今的全部开奖记录，提供号码统计与走势，
并用可复现、可回测的预测实验台对比五套选号策略与纯随机基线。

只读、无账号、无投注入口。

## 技术栈

- Astro 静态输出 + Preact islands（交互动画部分按需水合）
- Chart.js（按需注册）绘制聚合图表；走势网格是原生表格
- TypeScript，pnpm 管理依赖

## 本地开发

```bash
pnpm install
pnpm dev        # 本地开发服务器
pnpm build      # 产出静态站点到 dist/
pnpm preview    # 预览构建产物
```

构建期变量：

| 变量 | 用途 | 缺省 |
| :--- | :--- | :--- |
| `BASE_PATH` | 资源与内链前缀，GitHub Pages 项目站点为 `/<repo>/` | `/` |
| `SITE_URL` | 站点根地址，用于生成绝对 URL | 空 |

## 数据

全量开奖记录存放为仓库内的 JSON 事实源，由抓取脚本生成并校验，可 diff、可回滚。
派生指标（和值、遗漏等）不入库，由前端按当前窗口实时计算。

数据口径、缺失语义与校验规则见 `docs/db/`，抓取与更新流程见 `docs/design/10-data-pipeline.md`。

## 部署

推送到 `main` 由 GitHub Actions 构建并发布到 GitHub Pages；Cloudflare Pages 为远期目标。
`BASE_PATH` 由工作流的 `actions/configure-pages` 输出注入。细节见 `docs/design/build.md`。

## 文档

- 设计文档地图：`docs/docs-map.md`
- 版本变更：`CHANGELOG.md`

## 免责

本站为个人学习与实验用途，展示的数据与统计结果以中国福利彩票官方公告为准。
彩票开奖号码独立随机，任何选号或预测都无法提高中奖概率，本站内容不构成投注建议。
