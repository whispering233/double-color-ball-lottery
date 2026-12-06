# 候选开发项

本文件只记录候选，不写验收与依赖；排期进入 `tasks.md` 时才补全六字段并分配编号。

## 部署与运维

- **候选：迁移到 Cloudflare Pages** — 价值：摆脱 GitHub Pages 的公开仓库限制与 `/<repo>/` 前缀；来源：`design/build.md`
- **候选：启用 Actions 定时抓取** — 价值：无人值守更新，免除本地开机；来源：`design/10-data-pipeline.md`、`design/build.md`
- **候选：自定义域名 + 访问可用性实测** — 价值：`*.github.io` 与 `*.pages.dev` 在大陆的可用性均无官方保证；来源：`research/30-cf-stack-and-charts.md`
- **候选：Actions 中固定第三方 action 的 commit SHA** — 价值：消除 mutable tag 供应链风险；来源：仓库静态检查告警

## 数据

- **候选：补充中奖地区与开奖公告链接** — 价值：官方接口独有字段，可做“一等奖分布地图”；来源：`db/10-db-draws.md`、`api/00-api-index.md`
- **候选：早期期次（2003–2004）资金字段回填** — 价值：把资金图表起点从 2005 前移到 2003；来源：`db/10-db-draws.md` 缺失语义
- **候选：数据健康检查页** — 价值：期号连续性、lastIssue 滞后天数、抓取耗时可视化；来源：`design/10-data-pipeline.md`

## 展示

- **候选：走势网格虚拟滚动** — 价值：支持“全部期次”视图（当前上限 100 期）；来源：`design/20-frontend.md`
- **候选：图表交互升级（ECharts 子集）** — 价值：双指缩放、跨图 axisPointer 联动；来源：`research/30-cf-stack-and-charts.md`
- **候选：分享卡片** — 价值：把某期或某注号码导出为图片；来源：`design/00-master-design.md` 非目标
- **候选：PWA 离线** — 价值：弱网下打开即用；来源：`research/20-reference-projects.md`

## 预测

- **候选：预测归档与长期命中记录** — 价值：用真实时间线复核策略，而非只靠回测；来源：`design/30-predictor.md` 不做项
- **候选：策略参数化（平滑项 α、EWMA 半衰期可调）** — 价值：把“实验台”做得更可玩；来源：`design/30-predictor.md`
- **候选：随机基线置信带可视化** — 价值：直接画出 3σ 区间，让“不可区分”肉眼可见；来源：`design/30-predictor.md` 判定阈值

## 工程

- **候选：CHANGELOG 条目生成脚本** — 价值：减少手写发版说明的重复劳动；来源：`design/build.md` 版本发布
- **候选：可视化回归截图** — 价值：五个视图在 375/768 px 的布局稳定性；来源：`design/test.md`
