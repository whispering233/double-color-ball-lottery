# 任务卡片（本批次）

规则：卡片完成并验证通过后立即删除，并修复其它卡片中指向它的依赖引用。编号只在本批次有效。

并行约束：`改动范围` 无交集且依赖全部完成才可并行；`src/styles/` 共享样式层只由 T15 与 T18（T18 仅删除旧 token 别名）改，其余卡片把样式放在各自视图目录内。`data/draws.json` 的变化不随本批次任务提交。

## T12 部署与更新链路

- **目标**：push 到 `main` 自动发布到 GitHub Pages；本地数据更新链路可跑通。
- **改动范围**：`.github/workflows/**`（`release.yml` 除外）。不改 `src/`。
- **依赖**：无
- **验收**：
  1. 仓库公开且 Pages 已启用；一次 push 后五个视图路由（`/`、`/history`、`/trends`、`/stats`、`/about`）可访问。
  2. `deploy.yml` 注入 `BASE_PATH=/<repo>/`，构建产物与本地一致。
  3. 手动触发 `fetch-data` 一次并记录结果：成功则保留（不启用 schedule），失败则写明原因并不启用。
- **回滚**：`git revert <sha>`；Pages 部署可在仓库设置中回退到上一版本
- **参考**：`docs/design/build.md`

### T14 预测算法与卦象数据

- **目标**：提供可单测的 4 注时段频率 + 1 注周易卦数预测库与 64 卦/后天八卦数据，号码规则与 `30-predictor.md` 一致（随机源可注入以便测试），不改现有页面。
- **改动范围**：`src/lib/predictor/**`、`src/lib/hexagram/**`、`tests/predictor/**`、`tests/hexagram/**`。不改 `src/lib/predict/**`、`src/views/**`、`src/pages/**`。
- **依赖**：无
- **验收**：
  1. `pnpm test` 全绿；新增用例覆盖 100/75/50/25 切片取整、红球按位置频率加权池公式与去重、周易卦数 x 取位/循环顺延/回退、蓝球同法、五注名称与输出合法性。
  2. 卦象数据自检：64 卦文王卦序唯一且序号 1–64 连续、6 爻自下而上（阳=1/阴=0）、后天八卦方位完整、x 映射卦象正确。
  3. 注入固定随机源时 4+1 五注与设计口径的期望结果一致（含至少一个重复顺延用例）；`pnpm build` 通过且原有用例不受影响。
- **回滚**：`git revert <sha>`；无数据迁移
- **参考**：`docs/design/30-predictor.md`、`docs/design/test.md`「单元测试（Vitest）」、`docs/ui/DESIGN.md`「Hexagram Glyph」

### T15 视觉基线与全局壳层

- **目标**：全站切换为赛博中华深色 token（dark-only、系统字体）；顶部面包屑展开菜单替代底部 tab；新增 `/history` 承接原 `/` 开奖内容；五个页面接入新壳层且构建通过（旧视图视觉迁移留给 T18）。
- **改动范围**：`src/styles/**`、`src/layouts/**`、`src/pages/history.astro`、`src/pages/{index,trends,stats,predict,about}.astro`（仅同步壳层调用与新增 history 页）。不改 `src/views/**`。
- **依赖**：无
- **验收**：
  1. `pnpm build` 通过，`dist/history/index.html` 含最新一期完整信息与历史列表；`/`、`/trends`、`/stats`、`/about` 接入新壳层；旧视图在深色 token 下仍可见（保留旧 token 别名映射）。
  2. 底部 tab 已移除；面包屑「更多」为独立 `<button>`，键盘 Enter/Space 展开、Escape/点击外部关闭，菜单可到达 `/history`、`/trends`、`/stats`、`/about`；`/` 上面包屑只呈现单个「预测」（`aria-current="page"`）。
  3. 无 `prefers-color-scheme` 浅色主题分支、根元素 `color-scheme: dark`、无 webfont；`BASE_PATH=/repo/` 构建下面包屑链接与静态资源均带前缀；375 px 无整页横向溢出。
- **回滚**：`git revert <sha>`；无数据迁移
- **参考**：`docs/design/20-frontend.md`「全局框架」、`docs/ui/DESIGN.md`「Breadcrumb Disclosure」、`docs/ui/prototype/README.md`「面包屑展开（任意页面）」

### T16 预测入口页与旧预测清理

- **目标**：`/` 改为预测入口（无动画版：待机态 → 点击 → 加载/计算 → 展示 5 注含第 5 注卦象 → 最新一期一行）；删除旧五策略/回测/旧预测视图与测试；`/predict` 输出静态跳转页到 `/`。
- **改动范围**：`src/pages/index.astro`、`src/pages/predict.astro`（改为跳转页）、`src/views/prediction/**`、`src/lib/predict/**`（删除）、`src/views/predict/**`（删除）、`tests/predict/**`（删除）、`tests/prediction/**`（新增）。不改 `src/styles/**`。
- **依赖**：T14（预测算法与卦象数据）、T15（视觉基线与全局壳层）
- **验收**：
  1. `pnpm build` 通过；`/` 首屏为待机态（不自动出号、不预生成结果）；点击「开始预测」（必要时加载全量数据）后展示 5 注：注名依次为全时段/近75%/近50%/近25%/周易卦数，号码合法，第 5 注显示文王卦序卦名与 6 爻；最下方紧凑展示最新一期开奖并链接 `/history`。
  2. 数据加载失败显示错误与重试且不生成结果；重复点击被忽略；`pnpm test` 全绿且旧预测/回测/seed/旧查询串相关测试与源码不再存在。
  3. `/predict` 产出静态跳转页指向 `/`（带 `BASE_PATH` 前缀）；`BASE_PATH=/repo/` 构建下链接正确；预测页不读取任何查询串参数。
- **回滚**：`git revert <sha>`；无数据迁移
- **参考**：`docs/design/20-frontend.md`「视图一：预测」、`docs/design/30-predictor.md`、`docs/design/test.md`「手测清单」第 4–5、7、12 条

### T17 预测动画

- **目标**：在预测入口接入赛博中华风预测动画：SVG 摇奖机/后天八卦盘/文王序 64 卦环/6 爻 + Canvas 2D 球群伪物理 + DOM/SVG WAAPI 分镜；提供跳过、`prefers-reduced-motion`、离屏/切页暂停与终态 `aria-live` 播报。
- **改动范围**：`src/views/prediction/**`、`tests/prediction/**`。不改 `src/styles/**`、不改其他视图与预测算法库。
- **依赖**：T16
- **验收**：
  1. `pnpm test` 全绿；新增动画计划纯函数用例覆盖阶段顺序与 5–7 秒总时长、跳过与 reduced-motion 终态一致、状态机与重复触发忽略。
  2. 手测：点击「开始预测」约 5–7 秒完成混球 → 第 1–4 注 → 第 5 注定格第 x 卦与 6 爻 → 定格；「跳过动画」立即呈现与播放完一致的终态；`prefers-reduced-motion` 直接终态；重复点击被忽略；终态号码为 DOM 文本且 `aria-live` 只播报一次；Canvas 层 `aria-hidden="true"`。
  3. 切后台或舞台离屏时动画暂停、恢复后继续；375 px 与桌面两栏无横向溢出；构建后全站 JS gzip ≤ 60 KB 且实测值记录在提交说明中。
- **回滚**：`git revert <sha>`；无数据迁移
- **参考**：`docs/ui/DESIGN.md`「Motion」「Lottery Machine」「Bagua Dial & 64 Ring」、`docs/ui/prototype/README.md`「预测动画分镜」「状态机」、`docs/design/test.md`「手测清单」第 6 条

### T18 旧页面视觉迁移

- **目标**：走势、统计、关于、历史开奖（含球体/列表/奖级组件）迁移到赛博中华深色 token 与零圆角/霓虹组件语言；移除统计页主题监听；删除旧 token 临时别名，全站样式仅引用新 token；功能与既有测试不变。
- **改动范围**：`src/views/result/**`、`src/views/grid/**`、`src/views/charts/**`、`src/views/about/**`、`src/styles/tokens.css`（仅删除旧 token 别名）。不改 `src/pages/**`、`src/layouts/**`、`src/lib/**`。
- **依赖**：T15（视觉基线与全局壳层）
- **验收**：
  1. `pnpm test` 全绿（指标、图表模型、网格、格式化用例不变）；`pnpm build` 通过；五个视图在 375 px 下无整页横向溢出，走势网格自身滚动与 sticky 正常。
  2. 手测清单（`test.md` 第 1–2、8–11 条）通过：历史开奖缺失资金显示「—」与展开奖级明细；走势窗口 30/50/100 与读屏摘要；统计 5 图 2 表含等价表格与 `role="img"`/`aria-label`、资金走势仅用 `partial === false` 期次、起点 2005001；关于页数据与 `meta` 一致。
  3. `grep` 确认无 `prefers-color-scheme` 媒体查询、无旧 token 别名残留；统计页不再监听主题切换；构建体积符合预算（首屏 JS ≤ 60 KB、统计视图 JS 增量 ≤ 28 KB）。
- **回滚**：`git revert <sha>`；无数据迁移
- **参考**：`docs/ui/DESIGN.md`、`docs/design/20-frontend.md`「视图二：历史开奖」至「视图五：关于」、`docs/design/test.md`「手测清单」

### T19 文档与收尾

- **目标**：同步 `README.md`、`CHANGELOG.md`（Unreleased）与设计/研究文档中的过期描述；完成最终构建验收（base 前缀、产物中立性、跳转页、体积预算）。
- **改动范围**：`README.md`、`CHANGELOG.md`、`docs/**`（仅文档同步）。不改 `src/`、`scripts/`。
- **依赖**：T17（预测动画）、T18（旧页面视觉迁移）
- **验收**：
  1. `pnpm test`、`pnpm build` 全绿；`BASE_PATH=/repo/` 构建下所有链接/资源/数据请求/`/predict` 跳转带前缀；`dist/` 无 `_headers`、`_redirects`、Functions、硬编码根路径、第三方 CDN 或 webfont。
  2. `README.md` 描述的新定位、路由、预测规则与技术栈与实现一致（无 Chart.js/五策略/回测等过期描述）；`CHANGELOG.md` 的 `Unreleased` 记录用户可见变更且不含卡片编号；docs 中过期引用清理完毕（含 `docs/research/20-reference-projects.md` 中与现行定位相反的预测建议注明已否决）。
  3. 构建实测记录：首屏 JS ≤ 60 KB gzip、首屏数据 ≤ 20 KB gzip、全量数据 ≤ 220 KB gzip。
- **回滚**：`git revert <sha>`；无数据迁移
- **参考**：`docs/design/test.md`「构建与数据校验」「性能预算」、`docs/design/build.md`、`docs/design/architecture.md`「体积预算」
