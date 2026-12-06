# 任务卡片（本批次）

规则：卡片完成并验证通过后立即删除，并修复其它卡片中指向它的依赖引用。编号只在本批次有效。

并行约束：`改动范围` 无交集且依赖全部完成才可并行；`src/styles/` 共享样式层只由 T11 改，其余卡片把样式放在各自视图目录内。

## T01 仓库骨架与构建链路

- **目标**：`pnpm build` 产出可被任意静态服务器托管的 `dist/`，五个路由可访问，`BASE_PATH` 注入生效。
- **改动范围**：`package.json`、`pnpm-lock.yaml`、`astro.config.*`、`tsconfig.json`、`.gitignore`、`src/pages/**`（外壳与五个空路由）、`src/styles/tokens.css`、`src/styles/layout.css`、`.github/workflows/deploy.yml`、`README.md`。不改数据抓取与指标逻辑。
- **依赖**：无
- **验收**：
  1. `pnpm build` 退出码 0，`dist/` 中存在五个路由的 HTML。
  2. `BASE_PATH=/repo/ pnpm build` 后，`dist/` 内不出现以裸 `/` 开头的内链或资源引用。
  3. `dist/` 中不存在 `_headers`、`_redirects`、Functions 目录。
- **回滚**：`git revert <sha>`
- **参考**：`docs/design/architecture.md`、`docs/design/build.md`

## T02 数据抓取与全量落盘

- **目标**：`pnpm data:rebuild` 生成 `data/draws.json`（3537 期全字段 + `meta`）；`pnpm data:update` 增量更新且不破坏已有数据。
- **改动范围**：`scripts/fetch/**`、`data/draws.json`。不改页面、不改指标。
- **依赖**：无
- **验收**：
  1. 生成数据 3537 条，`meta.count` 与数组长度一致，`firstIssue=2003001`、`lastIssue` 为最新期号。
  2. 连续运行两次，`data/draws.json` 字节完全一致（期号集合与内容格式化均幂等）。
  3. 文件体积 ≤ 400 KB，gzip 后 ≤ 100 KB。
  4. 抓取失败时不写入、不截断已有文件（构造一次假失败验证）。
- **回滚**：`git revert <sha>`；数据提交可单独 revert
- **参考**：`docs/design/10-data-pipeline.md`、`docs/db/10-db-draws.md`、`docs/api/00-api-index.md`

## T03 数据校验与快照比对

- **目标**：`pnpm data:verify` 输出校验报告，任一不变量或比对失败时退出码非 0。
- **改动范围**：`scripts/verify/**`。不改数据文件本身。
- **依赖**：T02
- **验收**：
  1. 七条不变量各构造一条反例，全部被拦下并报出期号。
  2. 与 `data/reference/ssq_history.csv` 比对覆盖 3422 期，报告显示 0 处不符。
  3. 正常数据退出码 0，报告含条数、期号区间、缺失（`partial`）期数。
- **回滚**：`git revert <sha>`
- **参考**：`docs/db/10-db-draws.md`、`docs/design/10-data-pipeline.md`

## T04 指标库与单元测试

- **目标**：17 项号码指标以纯函数实现并有单元测试覆盖，边界值明确。
- **改动范围**：`src/lib/indicators/**`、`tests/indicators/**`。不改视图与样式。
- **依赖**：T02
- **验收**：
  1. `pnpm test` 全绿，每个指标至少 1 条断言。
  2. 边界用例：和值 21 与 183、跨度 5 与 32、AC 值 0 与 10 均被覆盖。
  3. 遗漏类指标在窗口参数变化后结果随之变化（禁止缓存复用）。
- **回滚**：`git revert <sha>`
- **参考**：`docs/design/20-frontend.md` 指标口径表

## T05 开奖视图

- **目标**：首页展示最新一期完整信息与最近 30 期列表，移动端无溢出。
- **改动范围**：`src/pages/index.astro`、`src/views/result/**`。不改共享样式层。
- **依赖**：T01、T04
- **验收**：
  1. 375 px 宽度下页面 `scrollWidth === clientWidth`。
  2. 资金字段为 `null` 时显示「—」，并以 fixture 断言不出现 0。
  3. 顶部状态条期号与 `meta.lastIssue`、开奖日期一致。
  4. 点击列表行可展开该期奖级明细。
- **回滚**：`git revert <sha>`
- **参考**：`docs/design/20-frontend.md` 视图一

## T06 走势网格

- **目标**：`/trends` 展示 30/50/100 期号码网格，遗漏回填与全量历史一致。
- **改动范围**：`src/pages/trends.astro`、`src/views/grid/**`。不改共享样式层。
- **依赖**：T01、T04
- **验收**：
  1. 49 列齐备，行首列贴左、表头贴顶同时生效，无嵌套滚动条。
  2. 任取 3 个格子，遗漏值与用 `data/draws.json` 手算结果一致。
  3. 键盘可在网格容器内横向滚动；表格有 `caption` 与列头 `scope`。
  4. 100 期渲染实测数据（首屏耗时、滚动帧率）写入交付说明；若低于 50 fps 则登记候选并说明。
- **回滚**：`git revert <sha>`
- **参考**：`docs/design/20-frontend.md` 视图二

## T07 统计视图

- **目标**：`/stats` 展示 5 张图与 2 张表，窗口切换（30/50/100/全部）数据正确。
- **改动范围**：`src/pages/stats.astro`、`src/views/charts/**`、`tests/charts/**`。不改共享样式层。
- **依赖**：T01、T04、T06
- **验收**：
  1. 5 图 2 表齐全；窗口切换后图表实例销毁重建，数据与当前窗口一致。
  2. 资金图仅使用 `partial === false` 的期次，起点标注 2005001。
  3. 每张图有 `role="img"` 与 `aria-label`，并可展开等价数据表。
  4. 统计视图的 JS 增量 ≤ 28 KB gzip（构建产物实测）。
- **回滚**：`git revert <sha>`
- **参考**：`docs/design/20-frontend.md` 视图三

## T08 预测器

- **目标**：`/predict` 按选定策略与窗口生成 N 注，同种子可复现。
- **改动范围**：`src/pages/predict.astro`、`src/views/predict/**`、`src/lib/predict/strategies/**`、`src/lib/predict/rng*`。
- **依赖**：T01、T04
- **验收**：
  1. 同一 `seed` 两次生成逐球一致；换 `seed` 后号码变化。
  2. 五种策略各生成 1 注，号码结构合法（6 红升序互异、蓝球 1–16）。
  3. URL `n`/`s`/`seed` 往返一致，非法值回退不报错。
- **回滚**：`git revert <sha>`
- **参考**：`docs/design/30-predictor.md`、`docs/design/20-frontend.md` 视图四

## T09 回测

- **目标**：五策略横向回测，输出各级命中次数、命中率与 σ 偏差，并与随机基线并列。
- **改动范围**：`src/lib/predict/backtest/**`、`src/views/predict/backtest*`、`tests/predict/**`。
- **依赖**：T08
- **验收**：
  1. 3422 期快照、固定窗口 100、5 注/期时总注数为 16,610，四级/五级/六级命中与文档基线同量级。
  2. 用「越界访问即抛错」的探针数组断言回测不读取第 `t` 期及以后数据。
  3. 同参数重复点击结果与耗时一致；期望 < 5 注的奖级标注「样本不足」。
- **回滚**：`git revert <sha>`
- **参考**：`docs/design/30-predictor.md` 回测协议

## T10 关于页

- **目标**：`/about` 展示数据来源、更新时间、口径入口、缺失语义与免责声明。
- **改动范围**：`src/pages/about.astro`、`src/views/about/**`。
- **依赖**：T01、T02
- **验收**：
  1. 页面显示 `meta.source`、`fetchedAt`、`lastIssue`、`count`、`schemaVersion`，与数据文件一致。
  2. 页面内无硬编码日期（用搜索断言）。
  3. 含缺失语义（2003001–2004122）与免责声明。
- **回滚**：`git revert <sha>`
- **参考**：`docs/design/00-master-design.md`、`docs/db/10-db-draws.md`

## T11 移动端与可访问性收口

- **目标**：五视图在 375/768 px、深色模式、键盘操作下通过手测清单。
- **改动范围**：`src/styles/**`（共享层）、各视图的语义属性。不新增功能。
- **依赖**：T05、T06、T07、T08、T09、T10
- **验收**：
  1. `docs/design/test.md` 手测清单 10 项全部通过，逐项记录结果。
  2. 正文对比度 ≥ 4.5:1，交互元素焦点环可见。
  3. `prefers-color-scheme` 切换后图表重绘且无首屏闪烁。
- **回滚**：`git revert <sha>`
- **参考**：`docs/design/test.md`、`docs/design/20-frontend.md` 全局框架

## T12 部署与更新链路

- **目标**：push 到 `main` 自动发布到 GitHub Pages；本地数据更新链路可跑通。
- **改动范围**：`.github/workflows/**`（`release.yml` 除外）、`README.md`。不改 `src/`。
- **依赖**：T01、T02、T03
- **验收**：
  1. 仓库公开且 Pages 已启用；一次 push 后站点 URL 可访问五个路由。
  2. `deploy.yml` 注入 `BASE_PATH=/<repo>/`，构建产物与本地一致。
  3. 手动触发 `fetch-data` 一次并记录结果：成功则保留（不启用 schedule），失败则写明原因并不启用。
- **回滚**：`git revert <sha>`；Pages 部署可在仓库设置中回退到上一版本
- **参考**：`docs/design/build.md`
