# 任务卡片（本批次）

规则：卡片完成并验证通过后立即删除，并修复其它卡片中指向它的依赖引用。编号只在本批次有效。

并行约束：`改动范围` 无交集且依赖全部完成才可并行；共享样式层 `src/styles/tokens.css` 的旧 token 别名只由 T18 删除，其余卡片把样式放在各自视图目录内。`data/draws.json` 的变化不随本批次任务提交。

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

### T19 文档与收尾

- **目标**：同步 `README.md`、`CHANGELOG.md`（Unreleased）与设计/研究文档中的过期描述；完成最终构建验收（base 前缀、产物中立性、跳转页、体积预算）。
- **改动范围**：`README.md`、`CHANGELOG.md`、`docs/**`（仅文档同步）。不改 `src/`、`scripts/`。
- **依赖**：无
- **验收**：
  1. `pnpm test`、`pnpm build` 全绿；`BASE_PATH=/repo/` 构建下所有链接/资源/数据请求/`/predict` 跳转带前缀；`dist/` 无 `_headers`、`_redirects`、Functions、硬编码根路径、第三方 CDN 或 webfont。
  2. `README.md` 描述的新定位、路由、预测规则与技术栈与实现一致（无 Chart.js/五策略/回测等过期描述）；`CHANGELOG.md` 的 `Unreleased` 记录用户可见变更且不含卡片编号；docs 中过期引用清理完毕（含 `docs/research/20-reference-projects.md` 中与现行定位相反的预测建议注明已否决）。
  3. 构建实测记录：首屏 JS ≤ 60 KB gzip、首屏数据 ≤ 20 KB gzip、全量数据 ≤ 220 KB gzip。
- **回滚**：`git revert <sha>`；无数据迁移
- **参考**：`docs/design/test.md`「构建与数据校验」「性能预算」、`docs/design/build.md`、`docs/design/architecture.md`「体积预算」
