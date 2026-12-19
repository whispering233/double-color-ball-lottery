# 双色球数据站 — 项目规则

## 项目速览

- Astro 静态多页 + Preact islands；手写 SVG 图表与动画，零图表/动画库、零 webfont、零第三方 CDN。
- 四个路由视图：`/` 预测入口、`/history` 历史开奖、`/stats` 统计、`/about` 关于；`/predict` 为静态跳转页到 `/`。
- 全站唯一深色赛博中华风；设计文档入口见 `docs/docs-map.md`，视觉规范见 `docs/ui/DESIGN.md`。
- 线上站点：<https://whispering233.github.io/double-color-ball-lottery/>。

## 常用命令

```bash
pnpm dev / build / preview / test
pnpm data:verify / data:verify:selftest / data:update / data:rebuild
```

## 硬性约束

- 静态托管（GitHub Pages，远期 Cloudflare Pages）：禁止 SSR、服务端 API、数据库、Functions、`_headers`、`_redirects`；所有路径带 `BASE_PATH` 前缀。
- 样式：具体色值/字号/间距只在 `src/styles/tokens.css` 定义；组件样式放在各自视图目录；面板/按钮/输入零圆角（球体、摇杆等物理对象例外）。
- 预测：娱乐向 4 注时段频率 + 1 注周易卦数（文王卦序卦名）；不做回测、不做种子复现；界面不展示时段/策略等程序侧文案，不宣称提高中奖率。
- 预测页：整页单一舞台，内部顺序固定为「摇奖机/八卦盘 → 5×(6+1) 圆形号码球矩阵 → 底部居中摇杆图标按钮」；375×812 与 375×667 一屏无纵向滚动；不显示标题、空态文案、结果区标题或最新开奖行。
- 预测动画总时长约 6.2s：球群 3.0s 冻结，第 35 球与 64 卦环停稳同在 5.8s，5.8–6.2s 仅光晕收敛；尊重 `prefers-reduced-motion`（直接 35 球终态），舞台离屏/页面隐藏时暂停。
- 数据：`data/draws.json` 为唯一事实源；`pnpm data:update` 是唯一可用更新链路；`fetch-data` Actions 手动触发因 runner 无法访问中彩网而不可用，未启用 `schedule`（见 `docs/design/build.md`）。
- 文档：设计文档不记录历史实现/决策选项、不复制实现代码；`docs/db/` 与事实源同 commit 同步；任务卡完成后立即删除。
- 版本发布：仅在用户要求时 bump `package.json` 版本；`CHANGELOG.md` 版本段日期必须等于实际推送日；tag 与 CHANGELOG 标题逐字一致（如 `v0.0.2`）；禁止随意添加 Contributor。
- 注释：除用户注释（`<human>` 开头）与必要工具注释外，不写其它注释。
